/**
 * Public legal metadata. Override via Vite env at build time when the operator
 * details or legal texts change; the consent version is stored server-side in
 * `user_consents` and must match backend `LEGAL_CONSENT_VERSION`.
 */
const env = import.meta.env;

export const LEGAL_VERSION = '2026-12-23';
export const LEGAL_UPDATED = '23. Dezember 2026';
export const LEGAL_SITE = 'passerelle.voyagera.ch';

export const LEGAL_OPERATOR: string =
	(env.VITE_LEGAL_OPERATOR as string | undefined)?.trim() || 'Linus Fankhauser (Voyagera)';
export const LEGAL_ADDRESS: string =
	(env.VITE_LEGAL_ADDRESS as string | undefined)?.trim() || 'Zürich, Schweiz';
export const LEGAL_EMAIL: string =
	(env.VITE_LEGAL_EMAIL as string | undefined)?.trim() || 'linus.fankhauser@proton.me';
export const LEGAL_EU_REPRESENTATIVE: string =
	(env.VITE_LEGAL_EU_REPRESENTATIVE as string | undefined)?.trim() || '';

export const LEGAL_DOCS = [
	{ href: '/datenschutz', label: 'Datenschutz' },
	{ href: '/nutzungsbedingungen', label: 'Nutzungsbedingungen' },
	{ href: '/impressum', label: 'Impressum' },
	{ href: '/barrierefreiheit', label: 'Barrierefreiheit' }
] as const;
