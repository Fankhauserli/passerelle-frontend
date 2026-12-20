import katex from 'katex';
import { escapeHtml } from '$lib/markdown/obsidian';

/**
 * Safe TeX fallback used when KaTeX cannot render a formula plaque. The raw
 * TeX is HTML-escaped so `{@html}` can never inject tags/attributes.
 */
export function formulaFallbackHtml(tex: unknown): string {
	let source: string;
	try {
		source = typeof tex === 'string' ? tex : String(tex ?? '');
	} catch {
		source = '[Formel nicht darstellbar]';
	}
	return `<code class="formula-fallback">${escapeHtml(source)}</code>`;
}

/**
 * Renders a display formula for FormulaPlaque. KaTeX runs with `trust: false`
 * and `throwOnError: false`; if anything still throws we fall back to escaped
 * plain TeX text instead of returning raw input to `{@html}`.
 */
export function renderFormulaPlaqueHtml(tex: unknown): string {
	try {
		const source = typeof tex === 'string' ? tex : String(tex ?? '');
		return katex.renderToString(source, {
			displayMode: true,
			throwOnError: false,
			strict: 'ignore',
			trust: false,
			output: 'htmlAndMathml'
		});
	} catch {
		return formulaFallbackHtml(tex);
	}
}
