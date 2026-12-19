import { api } from '$lib/api/endpoints';
import { ApiError } from '$lib/api/client';
import { clearOfflineCache } from '$lib/api/offline';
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
			this.user = profile;
			return profile;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) {
				this.user = null;
				return null;
			}
			this.error = err instanceof Error ? err.message : 'Verbindungsfehler';
			return null;
		} finally {
			this.loading = false;
		}
	}

	async login(returnTo = '/'): Promise<void> {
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

	async logout(): Promise<void> {
		await clearOfflineCache();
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
