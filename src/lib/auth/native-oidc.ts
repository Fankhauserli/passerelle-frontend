import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { KeychainAccess, SecureStorage } from '@aparajita/capacitor-secure-storage';
import {
	APP_REDIRECT_URI,
	getOidcIssuer,
	getOidcMobileClientId,
	getOidcProjectId,
	isNativePlatform
} from '$lib/config';
import { generatePkcePair } from './pkce';

const TOKEN_STORAGE_KEY = 'passerelle_native_tokens';
const PKCE_STATE_KEY = 'passerelle_native_pkce';

export interface NativeTokens {
	access_token: string;
	refresh_token?: string;
	expires_at: number;
}

interface PendingPkce {
	codeVerifier: string;
	state: string;
}

let listenerRegistered = false;
let onAuthChangedCallback: (() => void) | null = null;
let refreshInFlight: Promise<string | null> | null = null;

/**
 * Native-only encrypted storage backed by OS Keychain (iOS) / Keystore (Android).
 * Web BFF NEVER calls this and keeps zero tokens in browser storage.
 */
async function secureGet(key: string): Promise<string | null> {
	if (!isNativePlatform()) return null;
	try {
		const raw = await SecureStorage.get(key, false, false);
		return typeof raw === 'string' ? raw : null;
	} catch {
		return null;
	}
}

async function secureSet(key: string, value: string): Promise<void> {
	if (!isNativePlatform()) return;
	await SecureStorage.set(key, value, false, false, KeychainAccess.whenUnlockedThisDeviceOnly);
}

async function secureRemove(key: string): Promise<void> {
	if (!isNativePlatform()) return;
	try {
		await SecureStorage.remove(key, false);
	} catch {
		// Key may not exist
	}
}

async function loadTokens(): Promise<NativeTokens | null> {
	const value = await secureGet(TOKEN_STORAGE_KEY);
	if (!value) return null;
	try {
		const parsed = JSON.parse(value) as NativeTokens;
		if (!parsed?.access_token) return null;
		return parsed;
	} catch {
		return null;
	}
}

async function saveTokens(tokens: NativeTokens): Promise<void> {
	await secureSet(TOKEN_STORAGE_KEY, JSON.stringify(tokens));
}

export async function clearNativeTokens(): Promise<void> {
	if (!isNativePlatform()) return;
	await secureRemove(TOKEN_STORAGE_KEY);
	await secureRemove(PKCE_STATE_KEY);
}

async function exchangeCodeForTokens(code: string, codeVerifier: string): Promise<NativeTokens> {
	const issuer = getOidcIssuer();
	const clientId = getOidcMobileClientId();
	const body = new URLSearchParams({
		grant_type: 'authorization_code',
		client_id: clientId,
		code,
		redirect_uri: APP_REDIRECT_URI,
		code_verifier: codeVerifier
	});

	const res = await fetch(`${issuer}/oauth/v2/token`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
		body
	});
	if (!res.ok) {
		throw new Error(`Token exchange failed (${res.status})`);
	}
	const data = (await res.json()) as {
		access_token: string;
		refresh_token?: string;
		expires_in?: number;
	};
	const expiresInSec = typeof data.expires_in === 'number' ? data.expires_in : 3600;
	return {
		access_token: data.access_token,
		refresh_token: data.refresh_token,
		expires_at: Date.now() + expiresInSec * 1000
	};
}

export async function refreshNativeToken(): Promise<string | null> {
	if (!isNativePlatform()) return null;
	if (refreshInFlight) return refreshInFlight;

	refreshInFlight = (async () => {
		try {
			const current = await loadTokens();
			if (!current?.refresh_token) return null;
			const issuer = getOidcIssuer();
			const clientId = getOidcMobileClientId();
			const body = new URLSearchParams({
				grant_type: 'refresh_token',
				client_id: clientId,
				refresh_token: current.refresh_token
			});
			const res = await fetch(`${issuer}/oauth/v2/token`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
				body
			});
			if (!res.ok) {
				await clearNativeTokens();
				return null;
			}
			const data = (await res.json()) as {
				access_token: string;
				refresh_token?: string;
				expires_in?: number;
			};
			const next: NativeTokens = {
				access_token: data.access_token,
				refresh_token: data.refresh_token ?? current.refresh_token,
				expires_at: Date.now() + (data.expires_in ?? 3600) * 1000
			};
			await saveTokens(next);
			return next.access_token;
		} catch {
			return null;
		} finally {
			refreshInFlight = null;
		}
	})();

	return refreshInFlight;
}

export async function getValidNativeAccessToken(): Promise<string | null> {
	if (!isNativePlatform()) return null;
	const tokens = await loadTokens();
	if (!tokens) return null;
	// Refresh 60s before expiration
	if (Date.now() >= tokens.expires_at - 60_000) {
		return refreshNativeToken();
	}
	return tokens.access_token;
}

export async function startNativeOidcLogin(): Promise<void> {
	if (!isNativePlatform()) return;
	const issuer = getOidcIssuer();
	const clientId = getOidcMobileClientId();
	const projectId = getOidcProjectId();
	const { codeVerifier, codeChallenge, state } = await generatePkcePair();

	const pending: PendingPkce = { codeVerifier, state };
	await secureSet(PKCE_STATE_KEY, JSON.stringify(pending));

	const scopes = ['openid', 'profile', 'email', 'offline_access'];
	if (projectId) {
		scopes.push(`urn:zitadel:iam:org:project:id:${projectId}:aud`);
		scopes.push('urn:zitadel:iam:org:projects:roles');
	}

	const params = new URLSearchParams({
		client_id: clientId,
		redirect_uri: APP_REDIRECT_URI,
		response_type: 'code',
		scope: scopes.join(' '),
		state,
		code_challenge: codeChallenge,
		code_challenge_method: 'S256'
	});

	await Browser.open({ url: `${issuer}/oauth/v2/authorize?${params.toString()}` });
}

export async function registerNativeAuthListener(onAuthChanged: () => void): Promise<void> {
	if (!isNativePlatform() || listenerRegistered) return;
	listenerRegistered = true;
	onAuthChangedCallback = onAuthChanged;

	await App.addListener('appUrlOpen', async ({ url }) => {
		let parsed: URL;
		try {
			parsed = new URL(url);
		} catch {
			return;
		}
		if (
			parsed.protocol !== 'ch.voyagera.passerelle:' ||
			parsed.hostname !== 'auth' ||
			parsed.pathname !== '/callback'
		) {
			return;
		}
		try {
			await Browser.close();
		} catch {
			// Browser may already be closed
		}
		try {
			const code = parsed.searchParams.get('code');
			const returnedState = parsed.searchParams.get('state');
			if (!code || !returnedState) return;

			const value = await secureGet(PKCE_STATE_KEY);
			await secureRemove(PKCE_STATE_KEY);
			if (!value) return;

			const pending = JSON.parse(value) as PendingPkce;
			if (!pending.state || pending.state !== returnedState) return;

			const tokens = await exchangeCodeForTokens(code, pending.codeVerifier);
			await saveTokens(tokens);
			onAuthChangedCallback?.();
		} catch {
			await clearNativeTokens();
		}
	});
}
