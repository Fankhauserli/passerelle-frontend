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
import { generatePkcePair, generateRandomString } from './pkce';

const TOKEN_STORAGE_KEY = 'passerelle_native_tokens';
const PKCE_STATE_KEY = 'passerelle_native_pkce';
const ID_TOKEN_LEEWAY_SECONDS = 60;

export interface NativeTokens {
	access_token: string;
	refresh_token?: string;
	expires_at: number;
}

export interface PendingPkce {
	codeVerifier: string;
	state: string;
	nonce: string;
}

export interface IdTokenValidationOptions {
	expectedNonce: string;
	expectedIssuer: string;
	expectedAudience: string;
	nowMs?: number;
	leewaySeconds?: number;
}

const BASE64URL_RE = /^[A-Za-z0-9_-]+$/;

/**
 * Strict ID-token signature algorithm allowlist, mirroring the backend
 * (`passerelle-backend` `src/auth/oidc.rs::ALLOWED_ALGORITHMS`) and the
 * algorithms advertised by Zitadel discovery. Everything else — including
 * `none`, symmetric `HS*` and any unknown/unsupported algorithm — is rejected
 * before claims are inspected.
 */
export const NATIVE_ID_TOKEN_ALLOWED_ALGORITHMS = Object.freeze([
	'RS256',
	'ES256',
	'EdDSA'
] as const);
const ALLOWED_ALGORITHM_SET: ReadonlySet<string> = new Set(NATIVE_ID_TOKEN_ALLOWED_ALGORITHMS);

/** Generate a CSPRNG nonce (32 bytes, base64url without padding). */
export function generateOidcNonce(): string {
	return generateRandomString(32);
}

function base64UrlDecodeToString(segment: string): string {
	if (!segment || !BASE64URL_RE.test(segment) || segment.length % 4 === 1) {
		throw new Error('Native OIDC ID token malformed');
	}
	const padded = segment + '='.repeat((4 - (segment.length % 4)) % 4);
	let binary: string;
	try {
		binary = atob(padded.replace(/-/g, '+').replace(/_/g, '/'));
	} catch {
		throw new Error('Native OIDC ID token malformed');
	}
	const bytes = new Uint8Array(binary.length);
	for (let i = 0; i < binary.length; i++) {
		bytes[i] = binary.charCodeAt(i);
	}
	try {
		return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
	} catch {
		throw new Error('Native OIDC ID token malformed');
	}
}

function parseJsonObject(segment: string): Record<string, unknown> {
	let parsed: unknown;
	try {
		parsed = JSON.parse(base64UrlDecodeToString(segment));
	} catch (err) {
		if (err instanceof Error && err.message === 'Native OIDC ID token malformed') throw err;
		throw new Error('Native OIDC ID token malformed', { cause: err });
	}
	if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
		throw new Error('Native OIDC ID token malformed');
	}
	return parsed as Record<string, unknown>;
}

/**
 * Decode and validate the claims of a native OIDC ID token.
 *
 * This validates the `nonce` binding plus `iss`, `aud`, `exp` and (when present)
 * `nbf` against the configured issuer/client. It does not verify the JWT
 * signature locally; API calls still require an access token verified by the
 * backend against Zitadel's JWKS, and the ID token is only used as local
 * defense-in-depth for the login response.
 */
export function validateNativeIdToken(
	idToken: string | null | undefined,
	options: IdTokenValidationOptions
): Record<string, unknown> {
	if (
		typeof idToken !== 'string' ||
		!idToken ||
		typeof options.expectedNonce !== 'string' ||
		!options.expectedNonce ||
		typeof options.expectedIssuer !== 'string' ||
		!options.expectedIssuer ||
		typeof options.expectedAudience !== 'string' ||
		!options.expectedAudience
	) {
		throw new Error('Native OIDC ID token missing');
	}

	const parts = idToken.split('.');
	if (parts.length !== 3 || !parts[2] || !BASE64URL_RE.test(parts[2])) {
		throw new Error('Native OIDC ID token malformed');
	}
	const header = parseJsonObject(parts[0]);
	if (typeof header.alg !== 'string' || !header.alg) {
		throw new Error('Native OIDC ID token malformed');
	}
	if (!ALLOWED_ALGORITHM_SET.has(header.alg)) {
		throw new Error('Native OIDC ID token algorithm not allowed');
	}
	const claims = parseJsonObject(parts[1]);

	if (claims.nonce !== options.expectedNonce) {
		throw new Error('Native OIDC ID token nonce mismatch');
	}
	if (claims.iss !== options.expectedIssuer) {
		throw new Error('Native OIDC ID token issuer mismatch');
	}

	const aud = claims.aud;
	const audienceMatches =
		(typeof aud === 'string' && aud === options.expectedAudience) ||
		(Array.isArray(aud) &&
			aud.length > 0 &&
			aud.every((entry) => typeof entry === 'string') &&
			aud.includes(options.expectedAudience));
	if (!audienceMatches) {
		throw new Error('Native OIDC ID token audience mismatch');
	}

	const nowSec = (options.nowMs ?? Date.now()) / 1000;
	const leeway = options.leewaySeconds ?? ID_TOKEN_LEEWAY_SECONDS;
	if (typeof claims.exp !== 'number' || !Number.isFinite(claims.exp)) {
		throw new Error('Native OIDC ID token expired');
	}
	if (nowSec >= claims.exp + leeway) {
		throw new Error('Native OIDC ID token expired');
	}
	if (claims.nbf !== undefined) {
		if (typeof claims.nbf !== 'number' || !Number.isFinite(claims.nbf)) {
			throw new Error('Native OIDC ID token not yet valid');
		}
		if (nowSec + leeway < claims.nbf) {
			throw new Error('Native OIDC ID token not yet valid');
		}
	}

	return claims;
}

/** Parse stored PKCE pending state; old entries without a nonce fail closed. */
export function parsePendingPkce(raw: string | null | undefined): PendingPkce | null {
	if (typeof raw !== 'string' || !raw) return null;
	let parsed: unknown;
	try {
		parsed = JSON.parse(raw);
	} catch {
		return null;
	}
	if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
	const candidate = parsed as Partial<PendingPkce>;
	if (
		typeof candidate.codeVerifier !== 'string' ||
		!candidate.codeVerifier ||
		typeof candidate.state !== 'string' ||
		!candidate.state ||
		typeof candidate.nonce !== 'string' ||
		!candidate.nonce
	) {
		return null;
	}
	return {
		codeVerifier: candidate.codeVerifier,
		state: candidate.state,
		nonce: candidate.nonce
	};
}

export function buildNativeAuthorizeUrl(options: {
	issuer: string;
	clientId: string;
	projectId: string;
	state: string;
	nonce: string;
	codeChallenge: string;
}): string {
	const scopes = ['openid', 'profile', 'email', 'offline_access'];
	if (options.projectId) {
		scopes.push(`urn:zitadel:iam:org:project:id:${options.projectId}:aud`);
		scopes.push('urn:zitadel:iam:org:projects:roles');
	}
	const params = new URLSearchParams({
		client_id: options.clientId,
		redirect_uri: APP_REDIRECT_URI,
		response_type: 'code',
		scope: scopes.join(' '),
		state: options.state,
		nonce: options.nonce,
		code_challenge: options.codeChallenge,
		code_challenge_method: 'S256'
	});
	return `${options.issuer.replace(/\/+$/, '')}/oauth/v2/authorize?${params.toString()}`;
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

async function exchangeCodeForTokens(
	code: string,
	codeVerifier: string
): Promise<{ tokens: NativeTokens; idToken?: string }> {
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
		id_token?: string;
	};
	const expiresInSec = typeof data.expires_in === 'number' ? data.expires_in : 3600;
	return {
		tokens: {
			access_token: data.access_token,
			refresh_token: data.refresh_token,
			expires_at: Date.now() + expiresInSec * 1000
		},
		idToken: data.id_token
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
	const nonce = generateOidcNonce();

	const pending: PendingPkce = { codeVerifier, state, nonce };
	await secureSet(PKCE_STATE_KEY, JSON.stringify(pending));

	const authorizeUrl = buildNativeAuthorizeUrl({
		issuer,
		clientId,
		projectId,
		state,
		nonce,
		codeChallenge
	});

	await Browser.open({ url: authorizeUrl });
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

			const pending = parsePendingPkce(value);
			if (!pending || pending.state !== returnedState) return;

			const { tokens, idToken } = await exchangeCodeForTokens(code, pending.codeVerifier);
			validateNativeIdToken(idToken, {
				expectedNonce: pending.nonce,
				expectedIssuer: getOidcIssuer(),
				expectedAudience: getOidcMobileClientId()
			});
			await saveTokens(tokens);
			onAuthChangedCallback?.();
		} catch {
			await clearNativeTokens();
		}
	});
}
