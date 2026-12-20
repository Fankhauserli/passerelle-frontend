import { afterEach, describe, expect, it } from 'vitest';
import {
	claimOfflineCacheForUser,
	clearOfflineCache,
	clearOfflineCacheForUser,
	clearOfflineCacheIfOwned,
	getOfflineOwner,
	OFFLINE_OWNER_STORAGE_KEY,
	offlineChapterKey,
	offlineSketchId,
	type OfflineOwnerStorage
} from '$lib/api/offline';

function memoryStorage(
	initial: Record<string, string> = {},
	events: string[] = [],
	options: { failSetItem?: boolean; failRemoveItem?: boolean } = {}
): OfflineOwnerStorage {
	const map = new Map(Object.entries(initial));
	return {
		getItem(key) {
			return map.has(key) ? (map.get(key) ?? null) : null;
		},
		setItem(key, value) {
			if (options.failSetItem) throw new Error('quota');
			events.push(`set:${key}=${value}`);
			map.set(key, value);
		},
		removeItem(key) {
			if (options.failRemoveItem) throw new Error('blocked');
			events.push(`remove:${key}`);
			map.delete(key);
		}
	};
}

const originalIndexedDB = globalThis.indexedDB;

afterEach(() => {
	if (originalIndexedDB === undefined) {
		delete (globalThis as { indexedDB?: IDBFactory }).indexedDB;
	} else {
		globalThis.indexedDB = originalIndexedDB;
	}
});

describe('offline cache ownership isolation', () => {
	it('clears whenever the owner marker is missing, then records the new owner', async () => {
		const events: string[] = [];
		const storage = memoryStorage({}, events);
		await claimOfflineCacheForUser('user-a', {
			storage,
			clearCache: async () => {
				events.push('clear');
			}
		});
		expect(events).toEqual(['clear', `set:${OFFLINE_OWNER_STORAGE_KEY}=user-a`]);
		expect(getOfflineOwner(storage)).toBe('user-a');
	});

	it('keeps the cache when the same user profile loads again', async () => {
		const storage = memoryStorage({ [OFFLINE_OWNER_STORAGE_KEY]: 'user-a' });
		let clears = 0;
		await claimOfflineCacheForUser('user-a', {
			storage,
			clearCache: async () => {
				clears += 1;
			}
		});
		expect(clears).toBe(0);
		expect(getOfflineOwner(storage)).toBe('user-a');
	});

	it('clears before recording a new owner on account switch', async () => {
		const events: string[] = [];
		const storage = memoryStorage({ [OFFLINE_OWNER_STORAGE_KEY]: 'user-a' }, events);
		await claimOfflineCacheForUser('user-b', {
			storage,
			clearCache: async () => {
				events.push('clear');
			}
		});
		expect(events).toEqual(['clear', `set:${OFFLINE_OWNER_STORAGE_KEY}=user-b`]);
		expect(getOfflineOwner(storage)).toBe('user-b');
	});

	it('propagates clear failure on account switch and keeps the old marker', async () => {
		const events: string[] = [];
		const storage = memoryStorage({ [OFFLINE_OWNER_STORAGE_KEY]: 'user-a' }, events);
		await expect(
			claimOfflineCacheForUser('user-b', {
				storage,
				clearCache: async () => {
					throw new Error('idb blocked');
				}
			})
		).rejects.toThrow('idb blocked');
		expect(getOfflineOwner(storage)).toBe('user-a');
		expect(events).toEqual([]);
	});

	it('propagates clear failure when ownership cannot be verified at all', async () => {
		await expect(
			claimOfflineCacheForUser('user-a', {
				storage: null,
				clearCache: async () => {
					throw new Error('clear failed');
				}
			})
		).rejects.toThrow('clear failed');
	});

	it('fails closed when local storage is unavailable or unreadable', async () => {
		let clears = 0;
		await claimOfflineCacheForUser('user-a', {
			storage: null,
			clearCache: async () => {
				clears += 1;
			}
		});
		expect(clears).toBe(1);

		const broken: OfflineOwnerStorage = {
			getItem() {
				throw new Error('blocked');
			},
			setItem() {
				throw new Error('blocked');
			},
			removeItem() {
				throw new Error('blocked');
			}
		};
		await claimOfflineCacheForUser('user-a', {
			storage: broken,
			clearCache: async () => {
				clears += 1;
			}
		});
		expect(clears).toBe(2);
	});

	it('stays fail-closed when setItem fails after clearing a previous owner', async () => {
		let clears = 0;
		const storage = memoryStorage({ [OFFLINE_OWNER_STORAGE_KEY]: 'user-a' }, [], {
			failSetItem: true
		});
		await claimOfflineCacheForUser('user-b', {
			storage,
			clearCache: async () => {
				clears += 1;
			}
		});
		expect(clears).toBe(1);
		expect(getOfflineOwner(storage)).toBe('user-a');
	});

	it('clears and forgets the owner on login start only if an owner was recorded', async () => {
		const events: string[] = [];
		const fresh = memoryStorage({}, events);
		let clears = 0;
		const clearedFresh = await clearOfflineCacheIfOwned({
			storage: fresh,
			clearCache: async () => {
				clears += 1;
			}
		});
		expect(clearedFresh).toBe(false);
		expect(clears).toBe(0);

		const owned = memoryStorage({ [OFFLINE_OWNER_STORAGE_KEY]: 'user-a' }, events);
		const clearedOwned = await clearOfflineCacheIfOwned({
			storage: owned,
			clearCache: async () => {
				clears += 1;
			}
		});
		expect(clearedOwned).toBe(true);
		expect(clears).toBe(1);
		expect(getOfflineOwner(owned)).toBeNull();
	});

	it('retains the marker when clearOfflineCacheIfOwned cannot clear', async () => {
		const storage = memoryStorage({ [OFFLINE_OWNER_STORAGE_KEY]: 'user-a' });
		const cleared = await clearOfflineCacheIfOwned({
			storage,
			clearCache: async () => {
				throw new Error('idb blocked');
			}
		});
		expect(cleared).toBe(false);
		expect(getOfflineOwner(storage)).toBe('user-a');
	});

	it('clears cache and owner on logout/401', async () => {
		const events: string[] = [];
		const storage = memoryStorage({ [OFFLINE_OWNER_STORAGE_KEY]: 'user-a' }, events);
		await clearOfflineCacheForUser({
			storage,
			clearCache: async () => {
				events.push('clear');
			}
		});
		expect(events).toEqual(['clear', `remove:${OFFLINE_OWNER_STORAGE_KEY}`]);
		expect(getOfflineOwner(storage)).toBeNull();
	});

	it('propagates logout clear failure and retains the owner marker', async () => {
		const events: string[] = [];
		const storage = memoryStorage({ [OFFLINE_OWNER_STORAGE_KEY]: 'user-a' }, events);
		await expect(
			clearOfflineCacheForUser({
				storage,
				clearCache: async () => {
					throw new Error('idb blocked');
				}
			})
		).rejects.toThrow('idb blocked');
		expect(getOfflineOwner(storage)).toBe('user-a');
		expect(events).toEqual([]);
	});

	it('namespaces chapter and sketch cache keys by owner', () => {
		expect(offlineChapterKey('user-a', 'math:03')).not.toBe(offlineChapterKey('user-b', 'math:03'));
		expect(offlineChapterKey('user-a', 'math:03')).toBe('user-a:chapter:math%3A03');
		expect(offlineSketchId('user-a', 'scratch', 'k:1')).not.toBe(
			offlineSketchId('user-b', 'scratch', 'k:1')
		);
		expect(offlineSketchId('user-a', 'chapter', '1')).not.toBe(
			offlineSketchId('user-a', 'scratch', '1')
		);
	});
});

describe('clearOfflineCache failure handling', () => {
	it('rejects when IndexedDB cannot be opened instead of reporting an empty cache', async () => {
		globalThis.indexedDB = {
			open() {
				const req: { error?: unknown; onerror?: () => void } = {
					error: new Error('open failed')
				};
				queueMicrotask(() => req.onerror?.());
				return req;
			}
		} as unknown as IDBFactory;
		await expect(clearOfflineCache()).rejects.toThrow('open failed');
	});

	it('rejects when the IndexedDB clear transaction fails', async () => {
		let closed = false;
		const db = {
			objectStoreNames: ['chapters'],
			transaction() {
				const tx: {
					error?: unknown;
					onerror?: () => void;
					objectStore: () => { clear: () => void };
				} = {
					error: new Error('tx failed'),
					objectStore: () => ({ clear: () => {} })
				};
				queueMicrotask(() => tx.onerror?.());
				return tx;
			},
			close() {
				closed = true;
			}
		};
		globalThis.indexedDB = {
			open() {
				const req: { result?: unknown; onsuccess?: () => void } = { result: db };
				queueMicrotask(() => req.onsuccess?.());
				return req;
			}
		} as unknown as IDBFactory;
		await expect(clearOfflineCache()).rejects.toThrow('tx failed');
		expect(closed).toBe(true);
	});
});
