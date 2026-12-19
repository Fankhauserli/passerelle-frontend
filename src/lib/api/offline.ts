import type { ChapterDetail } from '$lib/types';

const DB_NAME = 'passerelle-offline-v1';
const DB_VERSION = 1;
const STORE_CHAPTERS = 'chapters';

function openDb(): Promise<IDBDatabase | null> {
	if (typeof indexedDB === 'undefined') return Promise.resolve(null);
	return new Promise((resolve) => {
		const req = indexedDB.open(DB_NAME, DB_VERSION);
		req.onupgradeneeded = () => {
			const db = req.result;
			if (!db.objectStoreNames.contains(STORE_CHAPTERS)) {
				db.createObjectStore(STORE_CHAPTERS, { keyPath: 'slug' });
			}
		};
		req.onsuccess = () => resolve(req.result);
		req.onerror = () => resolve(null);
	});
}

/**
 * Stores only non-personal chapter study content offline (strips user notes, progress,
 * and objective check states so cached records never contain private learner data).
 * Also cleared unconditionally on logout.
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

export async function clearOfflineCache(): Promise<void> {
	const db = await openDb();
	if (db) {
		await new Promise<void>((resolve) => {
			const tx = db.transaction(STORE_CHAPTERS, 'readwrite');
			tx.objectStore(STORE_CHAPTERS).clear();
			tx.oncomplete = () => resolve();
			tx.onerror = () => resolve();
		});
	}
	if (typeof caches !== 'undefined') {
		const keys = await caches.keys();
		await Promise.all(keys.map((k) => caches.delete(k)));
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
