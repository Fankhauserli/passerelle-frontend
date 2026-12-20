import { describe, expect, it } from 'vitest';
import {
	claimOfflineCacheForUser,
	clearOfflineCacheForUser,
	clearOfflineCacheIfOwned,
	getOfflineOwner,
	OFFLINE_OWNER_STORAGE_KEY,
	type OfflineOwnerStorage
} from '$lib/api/offline';

function memoryStorage(
	initial: Record<string, string> = {},
	events: string[] = []
): OfflineOwnerStorage {
	const map = new Map(Object.entries(initial));
	return {
		getItem(key) {
			return map.has(key) ? (map.get(key) ?? null) : null;
		},
		setItem(key, value) {
			events.push(`set:${key}=${value}`);
			map.set(key, value);
		},
		removeItem(key) {
			events.push(`remove:${key}`);
			map.delete(key);
		}
	};
}

describe('offline cache ownership isolation', () => {
	it('does not clear on first login when no prior owner exists, then records the owner', async () => {
		const events: string[] = [];
		const storage = memoryStorage({}, events);
		let clears = 0;
		await claimOfflineCacheForUser('user-a', {
			storage,
			clearCache: async () => {
				clears += 1;
			}
		});
		expect(clears).toBe(0);
		expect(getOfflineOwner(storage)).toBe('user-a');
		expect(events).toEqual([`set:${OFFLINE_OWNER_STORAGE_KEY}=user-a`]);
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
});
