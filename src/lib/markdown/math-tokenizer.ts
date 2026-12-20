export interface MathToken {
	id: string;
	display: boolean;
	tex: string;
}

export interface TokenizeMathResult {
	markdown: string;
	tokens: MathToken[];
}

const MATH_SYNTAX_RE =
	/\\|[{}^_]|[=<>≤≥≠≈≡→←↔⇒⇔·×÷±∓∞∑∏∫√∂∇∆|°′″%‰]|[\u0370-\u03ff]|\d\s*[-+*/:–−]\s*\d|(?:^|\s)[A-Za-z](?:\s|$)/;

/**
 * True when a `$...$` candidate contains clear LaTeX/math syntax rather than
 * plain prose/currency text. Used only to override the currency heuristic.
 */
function hasMathSyntax(tex: string): boolean {
	return MATH_SYNTAX_RE.test(tex);
}

/**
 * Pre-Markdown math tokenizer protecting $$...$$ and $...$ formulas BEFORE
 * Marked runs so underscores (`_`), double backslashes (`\\`), asterisks (`*`),
 * and braces inside LaTeX are never corrupted by Markdown emphasis or escaping.
 *
 * Skips fenced code blocks (``` / ~~~) and inline code spans (`...`).
 * Handles escaped dollar signs (`\$`) and avoids triggering inline math on
 * currency patterns like `$50` or `$5 und $10`.
 */
export function tokenizeMath(source: string): TokenizeMathResult {
	const tokens: MathToken[] = [];
	const out: string[] = [];
	const len = source.length;
	let i = 0;

	const makePlaceholder = (tex: string, display: boolean): string => {
		const idx = tokens.length;
		const id = `PASSERELLEMATH${idx}END`;
		tokens.push({ id, display, tex });
		return id;
	};

	while (i < len) {
		const ch = source[i];

		// Fenced code blocks (``` or ~~~) at start of line
		if (
			(ch === '`' || ch === '~') &&
			source.slice(i, i + 3) === ch.repeat(3) &&
			(i === 0 || source[i - 1] === '\n')
		) {
			const fence = ch.repeat(3);
			const end = source.indexOf(`\n${fence}`, i + 3);
			if (end !== -1) {
				const closeLineEnd = source.indexOf('\n', end + 4);
				const stop = closeLineEnd === -1 ? len : closeLineEnd + 1;
				out.push(source.slice(i, stop));
				i = stop;
				continue;
			}
			out.push(source.slice(i));
			break;
		}

		// Inline code span
		if (ch === '`') {
			let tickCount = 1;
			while (i + tickCount < len && source[i + tickCount] === '`') tickCount++;
			const ticks = '`'.repeat(tickCount);
			const closeIdx = source.indexOf(ticks, i + tickCount);
			if (closeIdx !== -1) {
				out.push(source.slice(i, closeIdx + tickCount));
				i = closeIdx + tickCount;
				continue;
			}
			out.push(ticks);
			i += tickCount;
			continue;
		}

		// Escaped dollar sign
		if (ch === '\\' && source[i + 1] === '$') {
			out.push('\\$');
			i += 2;
			continue;
		}

		// Display math $$...$$
		if (ch === '$' && source[i + 1] === '$') {
			const closeIdx = findClosingDoubleDollar(source, i + 2);
			if (closeIdx !== -1) {
				const tex = source.slice(i + 2, closeIdx).trim();
				out.push(makePlaceholder(tex, true));
				i = closeIdx + 2;
				continue;
			}
			out.push('$$');
			i += 2;
			continue;
		}

		// Inline math $...$
		if (ch === '$' && source[i + 1] !== undefined) {
			const next = source[i + 1];
			// Do not open inline math if followed by whitespace or newline
			if (next !== ' ' && next !== '\t' && next !== '\n' && next !== '\r') {
				const closeIdx = findClosingSingleDollar(source, i + 1);
				if (closeIdx !== -1) {
					const tex = source.slice(i + 1, closeIdx).trim();
					const prev = source[i - 1];
					const afterClose = source[closeIdx + 1];
					// Avoid currency false positives like "$5 and $10", "$5.50", "USD$5"
					// or "$10 bis $20", while still accepting valid math that merely
					// starts with digits/space (e.g. "$1 - 5\,\mu\text{m}$").
					const hasMath = hasMathSyntax(tex);
					const startsLikeCurrency = /^\d+(?:[.,'’]\d+)?\s/.test(tex) && !hasMath;
					const adjacentCurrency =
						!hasMath &&
						((prev !== undefined && /[0-9]/.test(prev)) ||
							(afterClose !== undefined && /[0-9]/.test(afterClose)));
					const looksLikeCurrency = startsLikeCurrency || adjacentCurrency;
					if (!looksLikeCurrency && tex.length > 0) {
						out.push(makePlaceholder(tex, false));
						i = closeIdx + 1;
						continue;
					}
				}
			}
		}

		out.push(ch);
		i++;
	}

	return { markdown: out.join(''), tokens };
}

function findClosingDoubleDollar(source: string, start: number): number {
	let i = start;
	while (i < source.length - 1) {
		if (source[i] === '\\') {
			i += 2;
			continue;
		}
		if (source[i] === '$' && source[i + 1] === '$') {
			return i;
		}
		i++;
	}
	return -1;
}

function findClosingSingleDollar(source: string, start: number): number {
	let i = start;
	while (i < source.length) {
		const ch = source[i];
		if (ch === '\\') {
			i += 2;
			continue;
		}
		// Inline math cannot cross blank lines
		if (ch === '\n' && (source[i + 1] === '\n' || source[i + 1] === '\r')) {
			return -1;
		}
		if (ch === '$') {
			// Avoid matching $$ inside inline math
			if (source[i + 1] === '$') {
				return -1;
			}
			// Allow a whitespace-preceded closing `$` here; the caller's
			// currency heuristic rejects plain amounts like `$5 und $10`, while
			// valid LaTeX with trailing source padding (e.g. `...\cdot $`) is kept.
			return i;
		}
		i++;
	}
	return -1;
}
