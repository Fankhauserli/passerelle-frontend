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

/**
 * Defense-in-depth cleanup for search-result titles. Strips Markdown heading/quote
 * markers, emphasis markers (`**`, `__`, `*`, `_`), and inline-code backticks so raw
 * vault syntax never leaks into the UI, then collapses whitespace.
 *
 * Returns plain text. Callers must render it through Svelte text interpolation
 * (never `{@html}`) so HTML stays escaped.
 */
export function cleanSearchTitle(raw: string | null | undefined): string {
	if (!raw) return '';

	// Strip leading heading / blockquote markers line by line, then join.
	let text = String(raw)
		.split(/\r?\n/)
		.map((line) => line.replace(/^\s{0,3}(?:(?:#{1,6}\s*)|(?:>\s?))+/g, ''))
		.join(' ');

	// Inline-code delimiters (paired or stray).
	text = text.replace(/`+/g, '');

	// Unwrap paired emphasis until stable so nested markers resolve too.
	let previous = '';
	while (text !== previous) {
		previous = text;
		text = text
			.replace(/\*\*\*(?=\S)([\s\S]*?\S)\*\*\*/g, '$1')
			.replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g, '$1')
			.replace(/\*(?=\S)([^*]*?\S)\*/g, '$1')
			.replace(/(^|[^\p{L}\p{N}_])__(?=\S)([^_]*?\S)__(?=$|[^\p{L}\p{N}_])/gu, '$1$2')
			.replace(/(^|[^\p{L}\p{N}_])_(?=\S)([^_]*?\S)_(?=$|[^\p{L}\p{N}_])/gu, '$1$2');
	}

	// Strip remaining standalone emphasis markers. Underscores inside identifiers
	// (e.g. `EP01_Biologie`) are content, not emphasis, and stay intact.
	text = text.replace(/\*+/g, '').replace(/(?<![\p{L}\p{N}])_+|_+(?![\p{L}\p{N}])/gu, '');

	return text.replace(/\s+/g, ' ').trim();
}

export interface TranscriptSnippetParts {
	snippet: string;
	count: number | null;
}

/**
 * Parses the legacy note appended to collapsed transcript snippets
 * ("… · 3 Treffer in dieser Folge") so the UI can render "3 Textstellen" as its own
 * metadata and keep the snippet free of duplicated status copy. Newer backends send a
 * structured `group_count` instead, in which case the snippet is returned unchanged.
 */
export function parseTranscriptSnippetNote(raw: string | null | undefined): TranscriptSnippetParts {
	if (!raw) return { snippet: '', count: null };
	let text = String(raw).trim();
	let count: number | null = null;

	const trailing = text.match(/(?:^|\s·\s|\s)\s*(\d+)\s+Treffer in dieser Folge\s*$/i);
	if (trailing) {
		const parsed = Number.parseInt(trailing[1], 10);
		if (Number.isFinite(parsed) && parsed > 0) {
			count = parsed;
			text = text.slice(0, trailing.index).trim();
		}
	}

	// Drop a dangling separator left behind after removing the note.
	text = text.replace(/\s*·\s*$/, '').trim();
	return { snippet: text, count };
}
