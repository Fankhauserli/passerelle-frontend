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

/** Cache record keys are namespaced by owner id so records can never cross users. */
export function offlineChapterKey(owner: string, slug: string): string {
	return `${encodeURIComponent(owner)}:chapter:${encodeURIComponent(slug)}`;
}

export function offlineSketchId(owner: string, scope: SketchScope, key: string): string {
	return `${encodeURIComponent(owner)}:sketch:${scope}:${encodeURIComponent(key)}`;
}

function requireOfflineOwner(): string | null {
	const owner = getOfflineOwner();
	return owner && owner.trim() ? owner : null;
}

/**
 * Clears the offline cache on login start when a previous owner is recorded.
 * A missing marker is cleared again by claimOfflineCacheForUser on profile load.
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
 * Associates the offline cache with the authenticated user. Any cache whose
 * ownership cannot be confirmed (missing marker, different owner, or storage
 * unavailable) is cleared before the new owner is recorded. Clear failures
 * propagate and leave the previous marker in place, so unverified cache stays
 * unreadable and is retried on the next load.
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
		// No marker can be read or written; fail closed by clearing and propagating failures.
		await clearCache();
		return;
	}
	if (owner !== userId) {
		// Includes owner === null: a missing marker is not proof the cache is empty.
		await clearCache();
	}
	try {
		storage.setItem(OFFLINE_OWNER_STORAGE_KEY, userId);
	} catch {
		// If no usable marker can be stored, reads stay disabled because every cache
		// access requires a matching marker; when coming from another owner the
		// cache has already been cleared above.
	}
}

/**
 * Clears cached offline content and forgets the recorded owner (logout/401).
 * The marker is retained when clearing fails so reads stay ownership-scoped and
 * a later login/profile load retries the clear.
 */
export async function clearOfflineCacheForUser(deps: OfflineCacheDeps = {}): Promise<void> {
	const storage = deps.storage === undefined ? getDefaultOwnerStorage() : deps.storage;
	const clearCache = deps.clearCache ?? clearOfflineCache;
	await clearCache();
	clearOfflineOwner(storage);
}

function ensureStores(db: IDBDatabase): void {
	if (!db.objectStoreNames.contains(STORE_CHAPTERS)) {
		db.createObjectStore(STORE_CHAPTERS, { keyPath: 'slug' });
	}
	if (!db.objectStoreNames.contains(STORE_SKETCHES)) {
		db.createObjectStore(STORE_SKETCHES, { keyPath: 'id' });
	}
}

function openDb(): Promise<IDBDatabase | null> {
	if (typeof indexedDB === 'undefined') return Promise.resolve(null);
	try {
		return new Promise((resolve) => {
			const req = indexedDB.open(DB_NAME, DB_VERSION);
			req.onupgradeneeded = () => ensureStores(req.result);
			req.onsuccess = () => resolve(req.result);
			req.onerror = () => resolve(null);
			req.onblocked = () => resolve(null);
		});
	} catch {
		return Promise.resolve(null);
	}
}

/** Strict open used by clear: failures reject instead of looking like an empty cache. */
function openDbForClear(): Promise<IDBDatabase | null> {
	if (typeof indexedDB === 'undefined') return Promise.resolve(null);
	try {
		return new Promise((resolve, reject) => {
			const req = indexedDB.open(DB_NAME, DB_VERSION);
			req.onupgradeneeded = () => ensureStores(req.result);
			req.onsuccess = () => resolve(req.result);
			req.onerror = () =>
				reject(req.error instanceof Error ? req.error : new Error('IndexedDB open failed'));
			req.onblocked = () => reject(new Error('IndexedDB open blocked'));
		});
	} catch (err) {
		return Promise.reject(err instanceof Error ? err : new Error('IndexedDB open threw'));
	}
}

/**
 * Stores only non-personal chapter study content offline (strips user notes, progress,
 * and objective check states so cached records never contain private learner data).
 * Records are keyed by owner and are only readable while that owner marker matches.
 */
export async function cacheChapterOffline(chapter: ChapterDetail): Promise<void> {
	const owner = requireOfflineOwner();
	if (!owner) return;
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
			slug: offlineChapterKey(owner, chapter.slug),
			owner,
			cached_at: Date.now(),
			data: sanitized
		});
		tx.oncomplete = () => resolve();
		tx.onerror = () => resolve();
	});
}

export async function getOfflineChapter(slug: string): Promise<ChapterDetail | null> {
	const owner = requireOfflineOwner();
	if (!owner) return null;
	const db = await openDb();
	if (!db) return null;
	return new Promise((resolve) => {
		const tx = db.transaction(STORE_CHAPTERS, 'readonly');
		const req = tx.objectStore(STORE_CHAPTERS).get(offlineChapterKey(owner, slug));
		req.onsuccess = () => {
			const record = req.result as { owner?: string; data?: ChapterDetail } | undefined;
			if (!record || (record.owner !== undefined && record.owner !== owner)) {
				resolve(null);
				return;
			}
			resolve(record.data ?? null);
		};
		req.onerror = () => resolve(null);
	});
}

export async function getOfflineCacheStats(): Promise<{ chapters: number }> {
	const owner = requireOfflineOwner();
	if (!owner) return { chapters: 0 };
	const db = await openDb();
	if (!db) return { chapters: 0 };
	const prefix = `${encodeURIComponent(owner)}:chapter:`;
	return new Promise((resolve) => {
		const tx = db.transaction(STORE_CHAPTERS, 'readonly');
		const req = tx.objectStore(STORE_CHAPTERS).getAllKeys();
		req.onsuccess = () => {
			const keys = Array.isArray(req.result) ? req.result : [];
			resolve({
				chapters: keys.filter((k) => typeof k === 'string' && k.startsWith(prefix)).length
			});
		};
		req.onerror = () => resolve({ chapters: 0 });
	});
}

export async function saveOfflineSketch(
	scope: SketchScope,
	key: string,
	payload: SketchPayload
): Promise<void> {
	const owner = requireOfflineOwner();
	if (!owner) return;
	const db = await openDb();
	if (!db) return;
	return new Promise((resolve) => {
		const tx = db.transaction(STORE_SKETCHES, 'readwrite');
		tx.objectStore(STORE_SKETCHES).put({
			id: offlineSketchId(owner, scope, key),
			owner,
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
	const owner = requireOfflineOwner();
	if (!owner) return null;
	const db = await openDb();
	if (!db) return null;
	return new Promise((resolve) => {
		const tx = db.transaction(STORE_SKETCHES, 'readonly');
		const req = tx.objectStore(STORE_SKETCHES).get(offlineSketchId(owner, scope, key));
		req.onsuccess = () => {
			const record = req.result as { owner?: string; data?: SketchPayload } | undefined;
			if (!record || (record.owner !== undefined && record.owner !== owner)) {
				resolve(null);
				return;
			}
			resolve(record.data ?? null);
		};
		req.onerror = () => resolve(null);
	});
}

/**
 * Clears cached offline content. Fails (rejects) when IndexedDB/Cache Storage
 * cannot be cleared so callers retain the owner marker and retry instead of
 * assuming the cache is empty.
 */
export async function clearOfflineCache(): Promise<void> {
	const db = await openDbForClear();
	if (db) {
		try {
			await new Promise<void>((resolve, reject) => {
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
				tx.onerror = () =>
					reject(tx.error instanceof Error ? tx.error : new Error('IndexedDB clear failed'));
				tx.onabort = () =>
					reject(tx.error instanceof Error ? tx.error : new Error('IndexedDB clear aborted'));
			});
		} finally {
			db.close();
		}
	}
	if (typeof caches !== 'undefined') {
		const keys = await caches.keys();
		const deleted = await Promise.all(keys.map((k) => caches.delete(k)));
		if (deleted.some((ok) => !ok)) {
			throw new Error('Cache Storage deletion failed');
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
