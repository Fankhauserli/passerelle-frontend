import { describe, expect, it } from 'vitest';
import { tokenizeMath } from './math-tokenizer';
import { extractCallouts, resolveWikilinkHref, transformObsidianInline } from './obsidian';
import { renderAcademicMarkdown } from './renderer';
import { sanitizeSearchSnippet } from './snippet';

describe('Pre-Markdown Math Tokenizer', () => {
	it('protects display math with underscores and double backslashes', () => {
		const src = `Before\n\n$$\nf'(x_0) = \\lim_{h \\to 0} \\frac{f(x_0+h) - f(x_0)}{h} \\\\\n= 2x_0\n$$\n\nAfter`;
		const { markdown, tokens } = tokenizeMath(src);
		expect(tokens).toHaveLength(1);
		expect(tokens[0].display).toBe(true);
		expect(tokens[0].tex).toContain('x_0');
		expect(tokens[0].tex).toContain('\\\\');
		expect(markdown).not.toContain('x_0');
	});

	it('protects inline math without corrupting underscores', () => {
		const src = `Gegeben sind $a_1, a_2, \\dots, a_n$ und $x_{max}$.`;
		const { tokens } = tokenizeMath(src);
		expect(tokens).toHaveLength(2);
		expect(tokens[0].tex).toBe('a_1, a_2, \\dots, a_n');
		expect(tokens[1].tex).toBe('x_{max}');
	});

	it('skips fenced code blocks, inline code, and currency amounts', () => {
		const src = 'Preis ist $50 und $20.\n\n`const x = "$a$";`\n\n```\n$notmath$\n```\n';
		const { tokens } = tokenizeMath(src);
		expect(tokens).toHaveLength(0);
	});
});

describe('Obsidian Callouts, Wikilinks & Embeds', () => {
	it('unescapes escaped table pipes inside wikilinks', () => {
		const out = transformObsidianInline('| [[01_Zellbiologie_und_Biomembranen\\|Bio 01 Zelle]] |');
		expect(out).toContain('href="/kapitel/01_Zellbiologie_und_Biomembranen"');
		expect(out).toContain('>Bio 01 Zelle</a>');
	});

	it('resolves podcast and probetest wikilinks to dedicated routes', () => {
		expect(resolveWikilinkHref('EP08_Mathematik_Analysis_Differential_und_Integral')).toBe(
			'/podcasts/EP08_Mathematik_Analysis_Differential_und_Integral'
		);
		expect(resolveWikilinkHref('01_Probetest_Mathematik_Schriftlich_und_Muendlich')).toBe(
			'/probetests/01_Probetest_Mathematik_Schriftlich_und_Muendlich'
		);
	});

	it('converts image and MP3 embeds to interactive buttons', () => {
		const img = transformObsidianInline('![[Grafik_Bio_Zelle.jpg]]');
		expect(img).toContain('data-lightbox-src="/api/media/diagrams/Grafik_Bio_Zelle.jpg"');
		const mp3 = transformObsidianInline('![[EP01_Biologie_Zelle.mp3]]');
		expect(mp3).toContain('data-audio-file="EP01_Biologie_Zelle.mp3"');
	});

	it('rejects path traversal filenames inside embeds', () => {
		const evil = transformObsidianInline('![[../../etc/passwd.png]]');
		expect(evil).not.toContain('data-lightbox-src');
	});

	it('extracts collapsible [!success]- callouts and preserves body', () => {
		const src = `> [!success]- Musterlösung anzeigen\n> Das Ergebnis ist $x = 4$.`;
		const { callouts } = extractCallouts(src);
		expect(callouts).toHaveLength(1);
		expect(callouts[0].type).toBe('success');
		expect(callouts[0].collapsible).toBe(true);
		expect(callouts[0].defaultOpen).toBe(false);
	});
});

describe('Full Academic Markdown Renderer', () => {
	it('renders KaTeX formulas with zero errors and nested callouts closed by default', () => {
		const src = `## Analysis\n\n> [!question] Aufgabe 1\n> Berechne $\\int_0^1 x^2\\,\\mathrm{d}x$.\n>\n> > [!success]- Lösung\n> > $$\\int_0^1 x^2\\,\\mathrm{d}x = \\frac{1}{3}$$\n`;
		const res = renderAcademicMarkdown(src);
		expect(res.mathErrors).toHaveLength(0);
		expect(res.html).toContain('katex');
		expect(res.html).not.toContain('katex-error');
		expect(res.html).toContain('<details class="obsidian-callout callout-success">');
		expect(res.html).not.toContain('callout-success" open');
	});

	it('extracts Mermaid blocks without crashing', () => {
		const src = '```mermaid\nflowchart TD\n  A[Start] --> B[Ziel]\n```';
		const res = renderAcademicMarkdown(src);
		expect(res.mermaidBlocks).toHaveLength(1);
		expect(res.mermaidBlocks[0].code).toContain('flowchart TD');
		expect(res.html).toContain('data-mermaid-id="passerelle-mermaid-0"');
	});

	it('disables KaTeX trust so javascript: hrefs cannot be emitted', () => {
		const src = '$\\href{javascript:alert(1)}{click}$';
		const res = renderAcademicMarkdown(src);
		expect(res.html).not.toContain('href="javascript:');
	});

	it('sanitizes search highlight snippets allowing only bare <mark> tags', () => {
		const raw =
			'Die <mark>Kettenregel</mark> gilt <script>alert(1)</script><img src=x onerror=alert(2)>!';
		const safe = sanitizeSearchSnippet(raw);
		expect(safe).toContain('<mark>Kettenregel</mark>');
		expect(safe).not.toContain('<script');
		expect(safe).not.toContain('<img');
		expect(safe).not.toContain('onerror');
	});
});
