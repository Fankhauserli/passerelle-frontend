import DOMPurify from 'dompurify';
import { cleanPodcastTitle } from '$lib/domain/format';
import { escapeHtml } from './obsidian';
import { renderInlineMathText } from './renderer';

const OPEN_TOKEN = 'PASSERELLEMARKOPEN';
const CLOSE_TOKEN = 'PASSERELLEMARKCLOSE';

const NAMED_ENTITIES: Record<string, string> = {
	lt: '<',
	gt: '>',
	quot: '"',
	apos: "'",
	amp: '&',
	nbsp: '\u00a0'
};

/**
 * Decodes HTML character references in a single pass (never recursively), matching how the
 * browser/DOMPurify parses entities. Handles the numeric entities OpenSearch's HTML encoder
 * emits (notably `&#x2F;` for `/`) and the named entities produced by our backend sanitizer.
 */
function decodeEntitiesOnce(input: string): string {
	return input.replace(
		/&(#x[0-9a-fA-F]{1,6}|#\d{1,7}|[a-zA-Z][a-zA-Z0-9]{1,31});/g,
		(match: string, body: string) => {
			if (body.startsWith('#')) {
				const isHex = body[1] === 'x' || body[1] === 'X';
				const codePoint = Number.parseInt(body.slice(isHex ? 2 : 1), isHex ? 16 : 10);
				if (
					!Number.isFinite(codePoint) ||
					codePoint < 0 ||
					codePoint > 0x10ffff ||
					(codePoint >= 0xd800 && codePoint <= 0xdfff)
				) {
					return match;
				}
				try {
					return String.fromCodePoint(codePoint);
				} catch {
					return match;
				}
			}
			return NAMED_ENTITIES[body.toLowerCase()] ?? match;
		}
	);
}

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
	// SSR / Node fallback: preserve bare <mark> markers, strip all other tags/scripts,
	// decode entities once, then escape text so visible output matches the browser path.
	const marked = raw.replace(/<mark>/gi, OPEN_TOKEN).replace(/<\/mark>/gi, CLOSE_TOKEN);
	const stripped = marked
		.replace(/<script[\s\S]*?<\/script>/gi, '')
		.replace(/<style[\s\S]*?<\/style>/gi, '')
		.replace(/<[^>]*>/g, '');
	const decoded = decodeEntitiesOnce(stripped);
	return escapeHtml(decoded).split(OPEN_TOKEN).join('<mark>').split(CLOSE_TOKEN).join('</mark>');
}

function decodeEntities(input: string): string {
	if (typeof document !== 'undefined') {
		const ta = document.createElement('textarea');
		ta.innerHTML = input;
		return ta.value;
	}
	return decodeEntitiesOnce(input);
}

/**
 * Renders a sanitized search snippet for display: preserves `<mark>` highlights
 * and turns inline `$...$` math (present in chapter snippets) into KaTeX so raw
 * LaTeX never leaks into search results. Output is safe for `{@html}`: only
 * sanitized `<mark>` tags and KaTeX (`trust: false`) HTML are emitted.
 */
export function renderSearchSnippet(raw: string | null | undefined): string {
	const safe = sanitizeSearchSnippet(raw);
	if (!safe) return '';
	if (!/\$[^$\n]+\$/.test(safe)) return safe;
	const out: string[] = [];
	const parts = safe.split(/(<mark>|<\/mark>)/gi);
	for (const part of parts) {
		if (!part) continue;
		if (/^<\/?mark>$/i.test(part)) {
			out.push(part.toLowerCase());
			continue;
		}
		if (/\$[^$\n]+\$/.test(part)) {
			out.push(renderInlineMathText(decodeEntities(part)));
		} else {
			out.push(part);
		}
	}
	return out.join('');
}

const DUPLICATE_EP_PREFIX_RE =
	/^(?:Podcast\s+EP\d{2}|EP\d{2}\s*[-–—]?\s*Podcast\s+EP\d{2})\s*[:–—-]*\s*/i;

/**
 * Strips only unmistakable redundant episode labels (`Podcast EP08:`,
 * `EP08 — Podcast EP08:`) so no search row ever shows duplicate episode prefixes,
 * even if a caller has no kind context.
 */
function stripDuplicateEpisodePrefix(input: string): string {
	let text = input;
	while (DUPLICATE_EP_PREFIX_RE.test(text)) {
		const next = text.replace(DUPLICATE_EP_PREFIX_RE, '').trim();
		if (next === text) break;
		text = next;
	}
	return text || input;
}

function cleanMarkdownSearchTitle(raw: string): string {
	// Strip leading heading / blockquote markers line by line, then join.
	let text = raw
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

/**
 * Defense-in-depth cleanup for search-result titles. Strips Markdown heading/quote
 * markers, emphasis markers (`**`, `__`, `*`, `_`), and inline-code backticks so raw
 * vault syntax never leaks into the UI, then collapses whitespace.
 *
 * Unmistakable redundant `Podcast EPxx:` / duplicate `EPxx — Podcast EPxx:` prefixes
 * are always removed; podcast and transcript results additionally reuse
 * `cleanPodcastTitle` for full title normalization. Speaker suffixes such as `(ALEX)`
 * are kept.
 *
 * Returns plain text. Callers must render it through Svelte text interpolation
 * (never `{@html}` directly) or `renderInlineMathText` so HTML stays escaped.
 */
export function cleanSearchTitle(
	raw: string | null | undefined,
	kind?: string | null,
	slug?: string | null
): string {
	if (!raw) return '';
	const cleaned = cleanMarkdownSearchTitle(String(raw));
	if (!cleaned) return '';
	const normalizedKind = kind?.toLowerCase();
	if (normalizedKind === 'podcast' || normalizedKind === 'transcript') {
		return cleanPodcastTitle(slug || cleaned, cleaned).title || cleaned;
	}
	return stripDuplicateEpisodePrefix(cleaned);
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
