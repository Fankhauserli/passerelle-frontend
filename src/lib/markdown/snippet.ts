import DOMPurify from 'dompurify';
import { escapeHtml } from './obsidian';

const OPEN_TOKEN = 'PASSERELLEMARKOPEN';
const CLOSE_TOKEN = 'PASSERELLEMARKCLOSE';

/**
 * Sanitizes a search highlight snippet so ONLY bare `<mark>...</mark>` survives.
 * All other HTML tags, scripts, attributes, and event handlers are stripped.
 */
export function sanitizeSearchSnippet(raw: string | null | undefined): string {
	if (!raw) return '';
	if (typeof window !== 'undefined' && DOMPurify?.sanitize) {
		return DOMPurify.sanitize(raw, {
			ALLOWED_TAGS: ['mark'],
			ALLOWED_ATTR: []
		});
	}
	// SSR / Node fallback: preserve bare <mark> markers, strip all other tags/scripts, escape text
	const marked = raw.replace(/<mark>/gi, OPEN_TOKEN).replace(/<\/mark>/gi, CLOSE_TOKEN);
	const stripped = marked
		.replace(/<script[\s\S]*?<\/script>/gi, '')
		.replace(/<style[\s\S]*?<\/style>/gi, '')
		.replace(/<[^>]*>/g, '');
	return escapeHtml(stripped).split(OPEN_TOKEN).join('<mark>').split(CLOSE_TOKEN).join('</mark>');
}
