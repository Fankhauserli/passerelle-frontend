import type { ChapterDetail, SketchPayload, SketchScope } from '$lib/types';

const DB_NAME = 'passerelle-offline-v1';
const DB_VERSION = 2;
const STORE_CHAPTERS = 'chapters';
const STORE_SKETCHES = 'sketches';
export const OFFLINE_OWNER_STORAGE_KEY = 'passerelle-offline-owner';

export interface OfflineOwnerStorage {
	getItem(key: string): string | null;
	setItem(key: string, value: string): void;
	removeItem(key: string): void;
}

interface OfflineCacheDeps {
	storage?: OfflineOwnerStorage | null;
	clearCache?: () => Promise<void>;
}

function getDefaultOwnerStorage(): OfflineOwnerStorage | null {
	try {
		if (typeof localStorage === 'undefined') return null;
		return localStorage;
	} catch {
		return null;
	}
}

function readOwnerState(storage: OfflineOwnerStorage | null): {
	available: boolean;
	owner: string | null;
} {
	if (!storage) return { available: false, owner: null };
	try {
		const raw = storage.getItem(OFFLINE_OWNER_STORAGE_KEY);
		return {
			available: true,
			owner: typeof raw === 'string' && raw.trim() ? raw : null
		};
	} catch {
		return { available: false, owner: null };
	}
}

export function getOfflineOwner(
	storage: OfflineOwnerStorage | null = getDefaultOwnerStorage()
): string | null {
	return readOwnerState(storage).owner;
}

export function clearOfflineOwner(
	storage: OfflineOwnerStorage | null = getDefaultOwnerStorage()
): void {
	if (!storage) return;
	try {
		storage.removeItem(OFFLINE_OWNER_STORAGE_KEY);
	} catch {
		// Storage unavailable
	}
}

/**
 * Clears the offline cache on login start only when it belongs to a previously
 * recorded owner. A first-ever login has no owner marker and keeps its (empty)
 * cache untouched.
 */
export async function clearOfflineCacheIfOwned(deps: OfflineCacheDeps = {}): Promise<boolean> {
	const storage = deps.storage === undefined ? getDefaultOwnerStorage() : deps.storage;
	const clearCache = deps.clearCache ?? clearOfflineCache;
	const { owner } = readOwnerState(storage);
	if (!owner) return false;
	try {
		await clearCache();
	} catch {
		// Keep the ownership marker so the next login/profile load retries clearing.
		return false;
	}
	clearOfflineOwner(storage);
	return true;
}

/**
 * Associates the offline cache with the authenticated user. If a different
 * owner was previously recorded, the cache is cleared before the new owner is
 * recorded. When localStorage is unavailable or unreadable, fail closed by
 * clearing the cache because ownership cannot be verified.
 */
export async function claimOfflineCacheForUser(
	userId: string,
	deps: OfflineCacheDeps = {}
): Promise<void> {
	if (!userId) return;
	const storage = deps.storage === undefined ? getDefaultOwnerStorage() : deps.storage;
	const clearCache = deps.clearCache ?? clearOfflineCache;
	const { available, owner } = readOwnerState(storage);
	if (!available || !storage) {
		try {
			await clearCache();
		} catch {
			// Cache could not be cleared; nothing owned can be exposed without storage.
		}
		return;
	}
	if (owner !== null && owner !== userId) {
		try {
			await clearCache();
		} catch {
			// Leave the previous owner marker so the next profile load retries the clear.
			return;
		}
	}
	try {
		storage.setItem(OFFLINE_OWNER_STORAGE_KEY, userId);
	} catch {
		// Storage may be unavailable (private mode/quota); no ownership marker is stored.
	}
}

/** Clears cached offline content and forgets the recorded owner (logout/401). */
export async function clearOfflineCacheForUser(deps: OfflineCacheDeps = {}): Promise<void> {
	const storage = deps.storage === undefined ? getDefaultOwnerStorage() : deps.storage;
	const clearCache = deps.clearCache ?? clearOfflineCache;
	try {
		await clearCache();
	} catch {
		// Best effort; the ownership marker is still removed below.
	}
	clearOfflineOwner(storage);
}

function openDb(): Promise<IDBDatabase | null> {
	if (typeof indexedDB === 'undefined') return Promise.resolve(null);
	try {
		return new Promise((resolve) => {
			const req = indexedDB.open(DB_NAME, DB_VERSION);
			req.onupgradeneeded = () => {
				const db = req.result;
				if (!db.objectStoreNames.contains(STORE_CHAPTERS)) {
					db.createObjectStore(STORE_CHAPTERS, { keyPath: 'slug' });
				}
				if (!db.objectStoreNames.contains(STORE_SKETCHES)) {
					db.createObjectStore(STORE_SKETCHES, { keyPath: 'id' });
				}
			};
			req.onsuccess = () => resolve(req.result);
			req.onerror = () => resolve(null);
			req.onblocked = () => resolve(null);
		});
	} catch {
		return Promise.resolve(null);
	}
}

/**
 * Stores only non-personal chapter study content offline (strips user notes, progress,
 * and objective check states so cached records never contain private learner data).
 * Cleared on logout/401 and whenever the authenticated user changes.
 */
export async function cacheChapterOffline(chapter: ChapterDetail): Promise<void> {
	const db = await openDb();
	if (!db) return;
	const sanitized: ChapterDetail = {
		...chapter,
		note: { body_markdown: '', updated_at: null },
		progress: { status: 'offen', scroll_pct: 0, last_opened_at: null, completed_at: null },
		objectives: chapter.objectives.map((o) => ({ ...o, checked: false }))
	};
	return new Promise((resolve) => {
		const tx = db.transaction(STORE_CHAPTERS, 'readwrite');
		tx.objectStore(STORE_CHAPTERS).put({
			slug: chapter.slug,
			cached_at: Date.now(),
			data: sanitized
		});
		tx.oncomplete = () => resolve();
		tx.onerror = () => resolve();
	});
}

export async function getOfflineChapter(slug: string): Promise<ChapterDetail | null> {
	const db = await openDb();
	if (!db) return null;
	return new Promise((resolve) => {
		const tx = db.transaction(STORE_CHAPTERS, 'readonly');
		const req = tx.objectStore(STORE_CHAPTERS).get(slug);
		req.onsuccess = () => {
			const record = req.result as { data?: ChapterDetail } | undefined;
			resolve(record?.data ?? null);
		};
		req.onerror = () => resolve(null);
	});
}

export async function getOfflineCacheStats(): Promise<{ chapters: number }> {
	const db = await openDb();
	if (!db) return { chapters: 0 };
	return new Promise((resolve) => {
		const tx = db.transaction(STORE_CHAPTERS, 'readonly');
		const req = tx.objectStore(STORE_CHAPTERS).count();
		req.onsuccess = () => resolve({ chapters: req.result || 0 });
		req.onerror = () => resolve({ chapters: 0 });
	});
}

export async function saveOfflineSketch(
	scope: SketchScope,
	key: string,
	payload: SketchPayload
): Promise<void> {
	const db = await openDb();
	if (!db) return;
	return new Promise((resolve) => {
		const tx = db.transaction(STORE_SKETCHES, 'readwrite');
		tx.objectStore(STORE_SKETCHES).put({
			id: `${scope}:${key}`,
			updated_at: Date.now(),
			data: payload
		});
		tx.oncomplete = () => resolve();
		tx.onerror = () => resolve();
	});
}

export async function getOfflineSketch(
	scope: SketchScope,
	key: string
): Promise<SketchPayload | null> {
	const db = await openDb();
	if (!db) return null;
	return new Promise((resolve) => {
		const tx = db.transaction(STORE_SKETCHES, 'readonly');
		const req = tx.objectStore(STORE_SKETCHES).get(`${scope}:${key}`);
		req.onsuccess = () => {
			const record = req.result as { data?: SketchPayload } | undefined;
			resolve(record?.data ?? null);
		};
		req.onerror = () => resolve(null);
	});
}

export async function clearOfflineCache(): Promise<void> {
	const db = await openDb();
	if (db) {
		await new Promise<void>((resolve) => {
			try {
				const storeNames = Array.from(db.objectStoreNames);
				if (storeNames.length === 0) {
					resolve();
					return;
				}
				const tx = db.transaction(storeNames, 'readwrite');
				for (const name of storeNames) {
					tx.objectStore(name).clear();
				}
				tx.oncomplete = () => resolve();
				tx.onerror = () => resolve();
				tx.onabort = () => resolve();
			} catch {
				resolve();
			}
		});
		db.close();
	}
	if (typeof caches !== 'undefined') {
		try {
			const keys = await caches.keys();
			await Promise.all(keys.map((k) => caches.delete(k)));
		} catch {
			// Cache Storage unavailable
		}
	}
}

export async function registerServiceWorker(): Promise<void> {
	if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
	try {
		await navigator.serviceWorker.register('/service-worker.js');
	} catch {
		// Non-fatal in dev or unsupported contexts
	}
}
