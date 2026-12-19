import { Capacitor } from '@capacitor/core';

export const APP_REDIRECT_URI = 'ch.voyagera.passerelle://auth/callback';
export const APP_LOGOUT_URI = 'ch.voyagera.passerelle://auth/logout';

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
	return ((import.meta.env.VITE_OIDC_MOBILE_CLIENT_ID as string | undefined) || '').trim();
}

export function getOidcProjectId(): string {
	return ((import.meta.env.VITE_OIDC_PROJECT_ID as string | undefined) || '').trim();
}

export function resolveApiUrl(path: string): string {
	if (/^https?:\/\//i.test(path)) return path;
	const base = getApiBaseUrl();
	return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}
