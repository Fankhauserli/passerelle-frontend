import { api } from '$lib/api/endpoints';
import { ApiError } from '$lib/api/client';
import {
	claimOfflineCacheForUser,
	clearOfflineCacheForUser,
	clearOfflineCacheIfOwned
} from '$lib/api/offline';
import {
	clearNativeTokens,
	registerNativeAuthListener,
	startNativeOidcLogin
} from '$lib/auth/native-oidc';
import { isNativePlatform, resolveApiUrl } from '$lib/config';
import type { UserProfile } from '$lib/types';

class SessionStore {
	user = $state<UserProfile | null>(null);
	loading = $state<boolean>(true);
	error = $state<string | null>(null);
	initialized = false;

	async init(): Promise<void> {
		if (this.initialized) return;
		this.initialized = true;
		if (isNativePlatform()) {
			await registerNativeAuthListener(() => {
				void this.refresh();
			});
		}
		await this.refresh();
	}

	async refresh(): Promise<UserProfile | null> {
		this.loading = true;
		this.error = null;
		try {
			const profile = await api.me();
			await claimOfflineCacheForUser(profile.id);
			this.user = profile;
			return profile;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) {
				this.user = null;
				try {
					await clearOfflineCacheForUser();
				} catch {
					// Marker stays in place when clearing fails; unauthenticated cache reads are blocked.
				}
				return null;
			}
			this.user = null;
			this.error = err instanceof Error ? err.message : 'Verbindungsfehler';
			return null;
		} finally {
			this.loading = false;
		}
	}

	async login(returnTo = '/'): Promise<void> {
		// Drop cached offline content belonging to a previous owner before a new login.
		await clearOfflineCacheIfOwned();
		if (isNativePlatform()) {
			await startNativeOidcLogin();
			return;
		}
		const safeReturn =
			returnTo.startsWith('/') &&
			!returnTo.startsWith('//') &&
			!returnTo.startsWith('/\\') &&
			!/[\r\n\0]/.test(returnTo) &&
			!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(returnTo)
				? returnTo
				: '/';
		window.location.href = resolveApiUrl(`/auth/login?return_to=${encodeURIComponent(safeReturn)}`);
	}

	async acceptLegalConsent(): Promise<UserProfile> {
		const profile = await api.acceptLegalConsent();
		this.user = profile;
		return profile;
	}

	async deleteAccount(): Promise<void> {
		const res = await api.deleteMe();
		try {
			await clearOfflineCacheForUser();
		} catch {
			// Marker retained when clearing fails; account is already deleted server-side.
		}
		this.user = null;
		if (isNativePlatform()) {
			await clearNativeTokens();
			window.location.href = '/login?deleted=1';
			return;
		}
		window.location.href = res?.logout_url || '/login?deleted=1';
	}

	async logout(): Promise<void> {
		try {
			await clearOfflineCacheForUser();
		} catch {
			// Marker is retained when clearing fails; the next login retries the clear.
		}
		this.user = null;
		if (isNativePlatform()) {
			await clearNativeTokens();
			this.user = null;
			return;
		}
		try {
			const res = await api.logout();
			this.user = null;
			if (res?.logout_url) {
				window.location.href = res.logout_url;
				return;
			}
		} catch {
			this.user = null;
		}
		window.location.href = '/login';
	}
}

export const sessionStore = new SessionStore();
