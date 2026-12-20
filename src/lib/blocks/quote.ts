/**
 * Normalizes a literary quote payload for both frontend-parsed and
 * backend-structured blocks.
 *
 * Older backend syncs split single-line blockquotes on " – " and treated the
 * remainder of the sentence as `attribution` (e.g. "nötigenfalls durch
 * **Truppenaufgebot**."). Newer payloads carry a real source/author label.
 * We keep valid attributions, merge sentence-like continuations back into the
 * quote text with the original en dash, and accept common alias keys.
 */
export interface QuotePresentation {
	text: string;
	attribution?: string;
}

const CITATION_START = /^(?:vgl|ebd|zit|ca|hg|hrsg|art|bd|nr|s|abb|tab|kap|fn)\.\s*/i;
const CITATION_MARKER = /\b(?:Art\.|S\.|Bd\.|Nr\.|vgl\.|Hrsg\.|Hg\.|Abb\.|Tab\.)\b/;

function asNonEmptyString(value: unknown): string | undefined {
	if (typeof value !== 'string') return undefined;
	const trimmed = value.trim();
	return trimmed ? trimmed : undefined;
}

function isSentenceContinuation(attr: string): boolean {
	const trimmed = attr.trim();
	if (!trimmed) return true;
	const citationLike = CITATION_START.test(trimmed) || CITATION_MARKER.test(trimmed);
	if (trimmed.length > 80 && !citationLike) return true;
	if (/\n/.test(trimmed)) return true;
	// A clause like "nötigenfalls durch **Truppenaufgebot**." starts lower-case
	// and closes a sentence; real citations rarely do both.
	if (!citationLike && /^[a-zäöüß]/u.test(trimmed) && /[.!?…]["»«)]*$/u.test(trimmed)) {
		return true;
	}
	// Long lower-case clauses are sentence continuations, not citations.
	if (!citationLike && trimmed.length > 60 && /^[a-zäöüß]/u.test(trimmed)) return true;
	// Multiple sentences are prose, not a citation label.
	if (!citationLike && /\p{Lu}[^.!?]*[.!?]\s+\p{Lu}/u.test(trimmed)) return true;
	return false;
}

function stripAttributionDecorations(attr: string): string {
	return attr
		.trim()
		.replace(/^(?:—|–|-|~)\s*/, '')
		.trim();
}

export function resolveQuotePresentation(text: unknown, attribution?: unknown): QuotePresentation {
	const rawText = asNonEmptyString(text) ?? '';
	const aliasAttribute = attribution ?? undefined;
	const rawAttr =
		typeof aliasAttribute === 'string' ? stripAttributionDecorations(aliasAttribute) : '';

	if (!rawAttr || isSentenceContinuation(rawAttr)) {
		if (!rawAttr) return { text: rawText };
		const base = rawText.replace(/\s+$/u, '');
		const joiner = /[.!?…»"“)]$/u.test(base) || /^[,.;:!?]/u.test(rawAttr) ? ' ' : ' – ';
		return { text: `${base}${joiner}${rawAttr}`.trim() };
	}

	return { text: rawText, attribution: rawAttr };
}

/**
 * Accepts either an explicit attribution string or a raw backend block with
 * `attribution` / `source` / `author` / `cite` / `speaker` aliases.
 */
export function resolveQuoteFields(raw: Record<string, unknown>): QuotePresentation {
	const text =
		asNonEmptyString(raw.text) ??
		asNonEmptyString(raw.quote) ??
		asNonEmptyString(raw.quote_text) ??
		'';
	const candidates = [raw.attribution, raw.source, raw.author, raw.cite, raw.speaker];
	const attr = candidates.find((value) => typeof value === 'string' && value.trim());
	return resolveQuotePresentation(text, attr);
}
