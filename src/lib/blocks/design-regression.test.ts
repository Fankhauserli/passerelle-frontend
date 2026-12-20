import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { DISCIPLINE_META, type Discipline } from './types';
import { formulaFallbackHtml, renderFormulaPlaqueHtml } from './formula';

const ROOT = process.cwd();
const layoutCss = fs.readFileSync(path.join(ROOT, 'src/routes/layout.css'), 'utf8');
const chapterCss = fs.readFileSync(path.join(ROOT, 'src/lib/blocks/faden-chapter.css'), 'utf8');
const chapterPage = fs.readFileSync(
	path.join(ROOT, 'src/routes/kapitel/[slug]/+page.svelte'),
	'utf8'
);
const quoteComponent = fs.readFileSync(
	path.join(ROOT, 'src/lib/blocks/LiteraryQuoteSpread.svelte'),
	'utf8'
);
const formulaComponent = fs.readFileSync(
	path.join(ROOT, 'src/lib/blocks/FormulaPlaque.svelte'),
	'utf8'
);

function cssBlock(css: string, selector: string): string {
	const start = css.indexOf(selector);
	expect(start, `selector ${selector} missing`).toBeGreaterThanOrEqual(0);
	const open = css.indexOf('{', start);
	const close = css.indexOf('}', open);
	return css.slice(open + 1, close);
}

function parseTokens(css: string, selector: string): Record<string, string> {
	const tokens: Record<string, string> = {};
	let from = 0;
	while (true) {
		const start = css.indexOf(selector, from);
		if (start === -1) break;
		const open = css.indexOf('{', start);
		const close = css.indexOf('}', open);
		const body = css.slice(open + 1, close);
		for (const match of body.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) {
			tokens[match[1]] = match[2];
		}
		from = close + 1;
	}
	return tokens;
}

function channel(value: number): number {
	const c = value / 255;
	return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
	const h = hex.replace('#', '');
	const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
	return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrast(fg: string, bg: string): number {
	const a = luminance(fg);
	const b = luminance(bg);
	return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

describe('WCAG AA theme tokens', () => {
	const light = parseTokens(layoutCss, ":root,\n[data-theme='light'] {");
	const dark = parseTokens(layoutCss, "[data-theme='dark'] {");

	const textTokens = [
		'fg',
		'fg-secondary',
		'fg-muted',
		'accent',
		'accent-2',
		'success',
		'warning',
		'danger',
		'info',
		'subject-math',
		'subject-phys',
		'subject-chem',
		'subject-bio',
		'subject-gs',
		'subject-geo',
		'subject-de',
		'subject-en'
	];
	const surfaces = ['bg', 'surface', 'surface-elevated', 'surface-sunken'];

	it('darkens --accent-2 for ≥4.5:1 on every light surface (was 4.48:1 on sunken)', () => {
		expect(light['accent-2']).toBe('#38665a');
		expect(contrast('#3f6f63', light['surface-sunken'])).toBeLessThan(4.5);
		expect(contrast(light['accent-2'], light['surface-sunken'])).toBeGreaterThanOrEqual(4.5);
		expect(contrast(light['accent-2'], light['surface-sunken'])).toBeGreaterThanOrEqual(5.1);
		for (const soft of [
			'accent-soft',
			'success-soft',
			'warning-soft',
			'danger-soft',
			'info-soft'
		]) {
			expect(
				contrast(light['accent-2'], light[soft]),
				`accent-2 on ${soft}`
			).toBeGreaterThanOrEqual(4.5);
		}
	});

	it('keeps every light text token ≥4.5:1 on bg/surface/elevated/sunken', () => {
		for (const token of textTokens) {
			expect(light[token], `missing light --${token}`).toBeTruthy();
			for (const surface of surfaces) {
				const ratio = contrast(light[token], light[surface]);
				expect(
					ratio,
					`light --${token} on --${surface} = ${ratio.toFixed(2)}`
				).toBeGreaterThanOrEqual(4.5);
			}
		}
	});

	it('keeps dark mode text tokens ≥4.5:1 on dark surfaces', () => {
		expect(dark['accent-2']).toBe('#9fc9b8');
		for (const token of textTokens) {
			expect(dark[token], `missing dark --${token}`).toBeTruthy();
			for (const surface of surfaces) {
				const ratio = contrast(dark[token], dark[surface]);
				expect(
					ratio,
					`dark --${token} on --${surface} = ${ratio.toFixed(2)}`
				).toBeGreaterThanOrEqual(4.5);
			}
		}
	});

	it('uses neutral pencil token names (no legacy ochre/vermilion names)', () => {
		for (const token of [
			'pencil-ink',
			'pencil-sage',
			'pencil-cobalt',
			'pencil-petrol',
			'pencil-slate'
		]) {
			expect(light[token], `missing light --${token}`).toBeTruthy();
			expect(dark[token], `missing dark --${token}`).toBeTruthy();
		}
		expect(layoutCss).not.toContain('--pencil-ochre');
		expect(layoutCss).not.toContain('--pencil-vermilion');
	});
});

describe('Disciplinary editorial layouts', () => {
	const expected: Record<Discipline, { accent: string; hero: string }> = {
		exact: { accent: 'discipline-exact', hero: 'blueprint-hero' },
		natural: { accent: 'discipline-natural', hero: 'atlas-plate-hero' },
		humanities: { accent: 'discipline-humanities', hero: 'chronicle-hero' },
		languages: { accent: 'discipline-languages', hero: 'salon-hero' }
	};

	it('maps all 4 disciplines to root + hero classes, and applies them on the chapter template', () => {
		for (const discipline of Object.keys(expected) as Discipline[]) {
			expect(DISCIPLINE_META[discipline].accentClass).toBe(expected[discipline].accent);
			expect(DISCIPLINE_META[discipline].heroClass).toBe(expected[discipline].hero);
			expect(layoutCss).toContain(
				`.faden-chapter.${expected[discipline].accent} .${expected[discipline].hero}`
			);
		}
		// Chapter root carries the discipline class + data attribute; the header carries the hero variant.
		expect(chapterPage).toContain(
			'class={`faden-chapter reading-scale-${uiStore.fontSize} ${disciplineMeta.accentClass}`}'
		);
		expect(chapterPage).toContain('data-discipline={discipline}');
		expect(chapterPage).toContain('<header class={`faden-header ${disciplineMeta.heroClass}`}>');
	});

	it('implements genuinely distinct layouts/typography per discipline', () => {
		const exact = cssBlock(layoutCss, '.faden-chapter.discipline-exact .blueprint-hero {');
		expect(exact).toContain('display: grid');
		expect(exact).toContain('grid-template-areas');
		expect(layoutCss).toContain('.faden-chapter.discipline-exact .stage-title {');
		expect(layoutCss).toContain('font-family: var(--font-sans);');

		const natural = cssBlock(layoutCss, '.faden-chapter.discipline-natural .atlas-plate-hero {');
		expect(natural).toContain('display: grid');
		expect(natural).toContain("'title lede'");
		expect(layoutCss).toContain('.faden-chapter.discipline-natural .sv-plate,');
		expect(layoutCss).toContain('.faden-chapter.discipline-natural .stage-title {');

		const humanities = cssBlock(
			layoutCss,
			'.faden-chapter.discipline-humanities .chronicle-hero {'
		);
		expect(humanities).toContain('display: grid');
		expect(humanities).toContain("'title title'");
		expect(layoutCss).toContain('.discipline-humanities');
		expect(layoutCss).toContain('.faden-stage:first-of-type');
		expect(layoutCss).toContain('::first-letter');

		const languages = cssBlock(layoutCss, '.faden-chapter.discipline-languages .salon-hero {');
		expect(languages).toContain('text-align: center');
		expect(languages).toContain('align-items: center');
		expect(layoutCss).toContain('.faden-chapter.discipline-languages .stage-title {');
		expect(layoutCss).toContain('font-style: italic');
		expect(layoutCss).toContain('max-width: 64ch');
	});

	it('collapses the multi-column heroes on narrow screens', () => {
		expect(layoutCss).toMatch(
			/@media \(max-width: 760px\)[\s\S]*discipline-exact[\s\S]*grid-template-areas/
		);
		expect(layoutCss).toMatch(/@media \(max-width: 980px\)[\s\S]*discipline-natural \.sv-body/);
	});
});

describe('Quote, rail and formula hardening guards', () => {
	it('renders LiteraryQuoteSpread text and attribution via MarkdownView, not raw interpolation', () => {
		expect(quoteComponent).toContain(
			"import MarkdownView from '$lib/components/MarkdownView.svelte'"
		);
		expect(quoteComponent).toContain('resolveQuotePresentation');
		expect(quoteComponent).toContain(
			'<MarkdownView markdown={quote.text} inline variant="faden" />'
		);
		expect(quoteComponent).toContain(
			'<MarkdownView markdown={quote.attribution} inline variant="faden" />'
		);
		expect(quoteComponent).not.toContain('<blockquote>{text}</blockquote>');
	});

	it('escapes raw TeX fallback and never lets crafted TeX inject HTML/attributes', () => {
		const evil = '</span><img src=x onerror="globalThis.__xss=1">';
		const fallback = formulaFallbackHtml(evil);
		expect(fallback).toContain('&lt;/span&gt;&lt;img');
		expect(fallback).not.toContain('<img');
		expect(fallback).not.toContain('onerror="globalThis');
		const rendered = renderFormulaPlaqueHtml(evil);
		expect(rendered).not.toContain('<img');
		expect(rendered).not.toMatch(/<img[^>]*onerror/i);
		expect(rendered).not.toContain('<script');
		expect(formulaComponent).toContain('renderFormulaPlaqueHtml');
		expect(formulaComponent).not.toContain('return tex;');
	});

	it('keeps the rail compact and scrollable so stages are not silently clipped', () => {
		expect(chapterCss).toContain('.rail-stages {');
		expect(chapterCss).toMatch(/overflow-y: auto;[\s\S]*scrollbar-gutter: stable;/);
		expect(chapterCss).toMatch(/\.rail-stage \{[\s\S]*min-height: 32px;/);
		// Rail must stay sticky and the mobile layout must reset overflow.
		expect(chapterCss).toMatch(/\.faden-rail \{[\s\S]*position: sticky;/);
		expect(chapterCss).toMatch(
			/@media \(max-width: 980px\)[\s\S]*\.rail-stages \{[\s\S]*overflow: visible;/
		);
	});
});
