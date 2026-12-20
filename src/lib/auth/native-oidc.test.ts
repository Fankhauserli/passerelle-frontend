import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	DEFAULT_OIDC_MOBILE_CLIENT_ID,
	DEFAULT_OIDC_PROJECT_ID,
	getOidcIssuer,
	getOidcMobileClientId,
	getOidcProjectId
} from '$lib/config';
import {
	NATIVE_ID_TOKEN_ALLOWED_ALGORITHMS,
	buildNativeAuthorizeUrl,
	generateOidcNonce,
	parsePendingPkce,
	validateNativeIdToken
} from './native-oidc';

const ISSUER = 'https://auth.voyagera.ch';
const CLIENT_ID = 'passerelle-mobile';
const NOW_MS = 1_700_000_000_000;
const NOW_SEC = NOW_MS / 1000;

function base64Url(value: unknown): string {
	const text = typeof value === 'string' ? value : JSON.stringify(value);
	const bytes = new TextEncoder().encode(text);
	let binary = '';
	for (const byte of bytes) binary += String.fromCharCode(byte);
	return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function makeIdToken(
	payload: Record<string, unknown>,
	header: Record<string, unknown> = { alg: 'RS256', kid: 'key-1', typ: 'JWT' },
	signature = base64Url('signature')
): string {
	return `${base64Url(header)}.${base64Url(payload)}.${signature}`;
}

function validPayload(overrides: Record<string, unknown> = {}): Record<string, unknown> {
	return {
		iss: ISSUER,
		aud: CLIENT_ID,
		sub: 'user-1',
		nonce: 'expected-nonce-value',
		exp: NOW_SEC + 300,
		...overrides
	};
}

describe('native OIDC build configuration', () => {
	afterEach(() => {
		vi.unstubAllEnvs();
	});

	it('bakes public production mobile client and project IDs when env vars are unset/empty', () => {
		vi.stubEnv('VITE_OIDC_MOBILE_CLIENT_ID', '');
		vi.stubEnv('VITE_OIDC_PROJECT_ID', '');

		expect(DEFAULT_OIDC_MOBILE_CLIENT_ID).toBe('404622801442439367');
		expect(DEFAULT_OIDC_PROJECT_ID).toBe('404622801308221639');
		expect(getOidcMobileClientId()).toBe(DEFAULT_OIDC_MOBILE_CLIENT_ID);
		expect(getOidcProjectId()).toBe(DEFAULT_OIDC_PROJECT_ID);
		// Non-empty, numeric Zitadel IDs (never placeholders or empty strings).
		expect(getOidcMobileClientId()).toMatch(/^[1-9]\d{14,19}$/);
		expect(getOidcProjectId()).toMatch(/^[1-9]\d{14,19}$/);
	});

	it('prefers trimmed build-time overrides when provided', () => {
		vi.stubEnv('VITE_OIDC_MOBILE_CLIENT_ID', '  404622801442439999  ');
		vi.stubEnv('VITE_OIDC_PROJECT_ID', ' 404622801308221888 ');

		expect(getOidcMobileClientId()).toBe('404622801442439999');
		expect(getOidcProjectId()).toBe('404622801308221888');
	});

	it('builds a production authorize URL with non-empty default client and project scopes', () => {
		vi.stubEnv('VITE_OIDC_MOBILE_CLIENT_ID', '');
		vi.stubEnv('VITE_OIDC_PROJECT_ID', '');
		vi.stubEnv('VITE_OIDC_ISSUER', '');

		const url = new URL(
			buildNativeAuthorizeUrl({
				issuer: getOidcIssuer(),
				clientId: getOidcMobileClientId(),
				projectId: getOidcProjectId(),
				state: 'state-abc',
				nonce: 'nonce-xyz',
				codeChallenge: 'challenge-123'
			})
		);
		expect(url.origin).toBe('https://auth.voyagera.ch');
		expect(url.searchParams.get('client_id')).toBe(DEFAULT_OIDC_MOBILE_CLIENT_ID);
		expect(url.searchParams.get('client_id')).not.toBe('');
		const scope = url.searchParams.get('scope') ?? '';
		expect(scope).toContain(`urn:zitadel:iam:org:project:id:${DEFAULT_OIDC_PROJECT_ID}:aud`);
		expect(scope).toContain('urn:zitadel:iam:org:projects:roles');
	});
});

describe('native OIDC nonce generation', () => {
	it('generates unique 32-byte base64url nonces (no padding or unsafe chars)', () => {
		const seen = new Set<string>();
		for (let i = 0; i < 200; i++) {
			const nonce = generateOidcNonce();
			expect(nonce).toMatch(/^[A-Za-z0-9_-]{43}$/);
			const padded = nonce.replace(/-/g, '+').replace(/_/g, '/') + '=';
			expect(atob(padded)).toHaveLength(32);
			seen.add(nonce);
		}
		expect(seen.size).toBe(200);
	});
});

describe('native OIDC authorize URL', () => {
	it('includes state, nonce and PKCE S256 plus Zitadel project scopes', () => {
		const url = new URL(
			buildNativeAuthorizeUrl({
				issuer: `${ISSUER}/`,
				clientId: CLIENT_ID,
				projectId: 'project-42',
				state: 'state-abc',
				nonce: 'nonce-xyz',
				codeChallenge: 'challenge-123'
			})
		);
		expect(`${url.origin}${url.pathname}`).toBe(`${ISSUER}/oauth/v2/authorize`);
		expect(url.searchParams.get('client_id')).toBe(CLIENT_ID);
		expect(url.searchParams.get('redirect_uri')).toBe('ch.voyagera.passerelle://auth/callback');
		expect(url.searchParams.get('response_type')).toBe('code');
		expect(url.searchParams.get('state')).toBe('state-abc');
		expect(url.searchParams.get('nonce')).toBe('nonce-xyz');
		expect(url.searchParams.get('code_challenge')).toBe('challenge-123');
		expect(url.searchParams.get('code_challenge_method')).toBe('S256');
		const scope = url.searchParams.get('scope') ?? '';
		expect(scope.split(' ')).toEqual(
			expect.arrayContaining([
				'openid',
				'profile',
				'email',
				'offline_access',
				'urn:zitadel:iam:org:project:id:project-42:aud',
				'urn:zitadel:iam:org:projects:roles'
			])
		);
	});
});

describe('native OIDC pending PKCE state parsing', () => {
	it('accepts pending state that includes a nonce', () => {
		expect(parsePendingPkce(JSON.stringify({ codeVerifier: 'v', state: 's', nonce: 'n' }))).toEqual(
			{ codeVerifier: 'v', state: 's', nonce: 'n' }
		);
	});

	it('fails closed for legacy/malformed pending entries', () => {
		expect(parsePendingPkce(JSON.stringify({ codeVerifier: 'v', state: 's' }))).toBeNull();
		expect(
			parsePendingPkce(JSON.stringify({ codeVerifier: 'v', state: 's', nonce: '' }))
		).toBeNull();
		expect(parsePendingPkce(JSON.stringify({ state: 's', nonce: 'n' }))).toBeNull();
		expect(parsePendingPkce(JSON.stringify({ codeVerifier: 'v', nonce: 'n' }))).toBeNull();
		expect(parsePendingPkce('not-json')).toBeNull();
		expect(parsePendingPkce('[]')).toBeNull();
		expect(parsePendingPkce(null)).toBeNull();
	});
});

describe('native OIDC ID token validation', () => {
	const options = {
		expectedNonce: 'expected-nonce-value',
		expectedIssuer: ISSUER,
		expectedAudience: CLIENT_ID,
		nowMs: NOW_MS
	};

	it('accepts a valid ID token with a matching nonce', () => {
		const token = makeIdToken(validPayload());
		expect(validateNativeIdToken(token, options)).toMatchObject({
			iss: ISSUER,
			nonce: 'expected-nonce-value'
		});
	});

	it('accepts only the allowlisted RS256, ES256 and EdDSA algorithms', () => {
		expect(NATIVE_ID_TOKEN_ALLOWED_ALGORITHMS).toEqual(['RS256', 'ES256', 'EdDSA']);
		for (const alg of NATIVE_ID_TOKEN_ALLOWED_ALGORITHMS) {
			const token = makeIdToken(validPayload(), { alg, typ: 'JWT' });
			expect(validateNativeIdToken(token, options).nonce).toBe('expected-nonce-value');
		}
	});

	it('rejects none, symmetric and unknown/unsupported algorithms', () => {
		const rejected = [
			'none',
			'NONE',
			'HS256',
			'HS384',
			'HS512',
			'RS384',
			'RS512',
			'PS256',
			'ES384',
			'ES512',
			'Ed25519',
			'RS256 '
		];
		for (const alg of rejected) {
			expect(() =>
				validateNativeIdToken(makeIdToken(validPayload(), { alg, kid: 'key-1' }), options)
			).toThrow(/algorithm not allowed/i);
		}
		// Missing/non-string alg is still malformed rather than allowed.
		for (const header of [{ kid: 'key-1' }, { alg: '', kid: 'key-1' }, { alg: 256 }]) {
			expect(() => validateNativeIdToken(makeIdToken(validPayload(), header), options)).toThrow(
				/malformed/i
			);
		}
	});

	it('accepts an aud array containing the configured mobile client', () => {
		const token = makeIdToken(validPayload({ aud: ['other-client', CLIENT_ID] }));
		expect(validateNativeIdToken(token, options).aud).toEqual(['other-client', CLIENT_ID]);
	});

	it('rejects a missing ID token', () => {
		expect(() => validateNativeIdToken(undefined, options)).toThrow(/missing/i);
		expect(() => validateNativeIdToken('', options)).toThrow(/missing/i);
		expect(() => validateNativeIdToken(null, options)).toThrow(/missing/i);
	});

	it('rejects a missing or mismatched nonce claim', () => {
		const withoutNonce = validPayload();
		delete withoutNonce.nonce;
		expect(() => validateNativeIdToken(makeIdToken(withoutNonce), options)).toThrow(/nonce/i);
		expect(() =>
			validateNativeIdToken(makeIdToken(validPayload({ nonce: 'other-nonce' })), options)
		).toThrow(/nonce/i);
		expect(() =>
			validateNativeIdToken(makeIdToken(validPayload()), { ...options, expectedNonce: '' })
		).toThrow(/missing/i);
	});

	it('rejects malformed tokens safely', () => {
		const valid = makeIdToken(validPayload());
		const [header, payload] = valid.split('.');
		const malformed = [
			'not-a-jwt',
			'header.payload',
			`${header}.${payload}.`,
			`${header}.${payload}.bad!sig`,
			`${header}.${base64Url('not-json')}.${base64Url('sig')}`,
			`${header}.${base64Url([])}.${base64Url('sig')}`,
			`${header}.${base64Url('null')}.${base64Url('sig')}`,
			`${header}.${base64Url('[]')}.${base64Url('sig')}`,
			`${base64Url([])}.${payload}.${base64Url('sig')}`,
			`${base64Url({ alg: '' })}.${payload}.${base64Url('sig')}`,
			`${base64Url({ alg: 123 })}.${payload}.${base64Url('sig')}`,
			`${base64Url({ kid: 'no-alg' })}.${payload}.${base64Url('sig')}`
		];
		for (const token of malformed) {
			expect(() => validateNativeIdToken(token, options)).toThrow(/malformed/i);
		}
	});

	it('rejects wrong issuer and audience', () => {
		expect(() =>
			validateNativeIdToken(makeIdToken(validPayload({ iss: 'https://evil.example' })), options)
		).toThrow(/issuer/i);
		expect(() =>
			validateNativeIdToken(makeIdToken(validPayload({ aud: 'other-client' })), options)
		).toThrow(/audience/i);
		expect(() => validateNativeIdToken(makeIdToken(validPayload({ aud: [] })), options)).toThrow(
			/audience/i
		);
		expect(() =>
			validateNativeIdToken(makeIdToken(validPayload({ aud: [CLIENT_ID, 42] })), options)
		).toThrow(/audience/i);
		expect(() =>
			validateNativeIdToken(makeIdToken(validPayload()), { ...options, expectedAudience: '' })
		).toThrow(/missing/i);
	});

	it('enforces exp/nbf with a small leeway', () => {
		expect(() =>
			validateNativeIdToken(makeIdToken(validPayload({ exp: NOW_SEC - 61 })), options)
		).toThrow(/expired/i);
		expect(() =>
			validateNativeIdToken(makeIdToken(validPayload({ exp: NOW_SEC - 30 })), options)
		).not.toThrow();
		const noExp = validPayload();
		delete noExp.exp;
		expect(() => validateNativeIdToken(makeIdToken(noExp), options)).toThrow(/expired/i);
		expect(() =>
			validateNativeIdToken(makeIdToken(validPayload({ exp: 'soon' })), options)
		).toThrow(/expired/i);

		expect(() =>
			validateNativeIdToken(makeIdToken(validPayload({ nbf: NOW_SEC + 120 })), options)
		).toThrow(/not yet valid/i);
		expect(() =>
			validateNativeIdToken(makeIdToken(validPayload({ nbf: 'later' })), options)
		).toThrow(/not yet valid/i);
		expect(() =>
			validateNativeIdToken(makeIdToken(validPayload({ nbf: NOW_SEC - 10 })), options)
		).not.toThrow();
	});
});
