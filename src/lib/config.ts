import { Capacitor } from '@capacitor/core';

export const APP_REDIRECT_URI = 'ch.voyagera.passerelle://auth/callback';
export const APP_LOGOUT_URI = 'ch.voyagera.passerelle://auth/logout';

/**
 * Public identifiers for the dedicated Zitadel "Passerelle Mobile" native app.
 *
 * These are OAuth/OIDC *public* client identifiers (not secrets): the native
 * app is registered with `app_type = NATIVE`, `auth_method_type = NONE`
 * (Authorization Code + PKCE S256, no client secret), so the client ID is
 * intentionally embedded in every shipped native bundle. The project ID is
 * likewise a public Zitadel identifier used for the project audience/roles
 * scopes in `buildNativeAuthorizeUrl`.
 *
 * Source of truth: `voyagera-ch/infra` `terraform/zitadel/passerelle.tf`
 * (`zitadel_application_oidc.passerelle_mobile`, `zitadel_project.passerelle`)
 * and the synced `passerelle-oidc` Kubernetes secret
 * (`OIDC_MOBILE_CLIENT_ID` / `OIDC_PROJECT_ID`).
 *
 * Redirect URI limitation: the Zitadel app only has
 * `ch.voyagera.passerelle://auth/callback` (and logout `.../auth/logout`)
 * registered. If the app scheme or callback path changes, the Zitadel
 * application must be updated in infra first, otherwise Zitadel rejects the
 * authorize request with `invalid_request` / redirect-URI mismatch.
 *
 * Build-time `VITE_OIDC_MOBILE_CLIENT_ID` / `VITE_OIDC_PROJECT_ID` overrides
 * remain supported for staging/other Zitadel deployments; when unset or empty
 * (e.g. repository/CI variables not configured) the public production values
 * below are baked in so the shipped bundle never has an empty client ID.
 */
export const DEFAULT_OIDC_MOBILE_CLIENT_ID = '404622801442439367';
export const DEFAULT_OIDC_PROJECT_ID = '404622801308221639';

export function isNativePlatform(): boolean {
	try {
		return Capacitor.isNativePlatform();
	} catch {
		return false;
	}
}

export function getApiBaseUrl(): string {
	const configured = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
	if (configured) return configured.replace(/\/+$/, '');
	if (isNativePlatform()) {
		return 'https://passerelle.voyagera.ch';
	}
	return '';
}

export function getOidcIssuer(): string {
	const configured = (import.meta.env.VITE_OIDC_ISSUER as string | undefined)?.trim();
	return (configured || 'https://auth.voyagera.ch').replace(/\/+$/, '');
}

export function getOidcMobileClientId(): string {
	const configured = (import.meta.env.VITE_OIDC_MOBILE_CLIENT_ID as string | undefined)?.trim();
	return configured || DEFAULT_OIDC_MOBILE_CLIENT_ID;
}

export function getOidcProjectId(): string {
	const configured = (import.meta.env.VITE_OIDC_PROJECT_ID as string | undefined)?.trim();
	return configured || DEFAULT_OIDC_PROJECT_ID;
}

export function resolveApiUrl(path: string): string {
	const raw = (path || '').trim();
	if (!raw) return '';
	// Reject unsafe schemes (file:, javascript:, data:, vbscript:, etc.)
	if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(raw) && !/^https?:\/\//i.test(raw)) {
		return '';
	}
	if (/^https?:\/\//i.test(raw)) return raw;
	const base = getApiBaseUrl();
	return `${base}${raw.startsWith('/') ? raw : `/${raw}`}`;
}
