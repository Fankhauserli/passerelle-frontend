import { describe, expect, it } from 'vitest';
import { tokenizeMath } from './math-tokenizer';
import { extractCallouts, resolveWikilinkHref, transformObsidianInline } from './obsidian';
import { MARKDOWN_URI_SAFE_ATTRS, renderAcademicMarkdown, renderInlineMathText } from './renderer';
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

	it('keeps valid inline math that starts with digits or spaces (live DB regressions)', () => {
		const cases = [
			'$1 - 5\\,\\mu\\text{m}$',
			'$0 \\cdot \\infty$',
			'$10 - 50\\,\\mu\\text{m}$',
			'$0 \\le a < b$',
			'$7 - 10,\\text{nm}$',
			'$3 : 1$',
			'$2 \\times 3$'
		];
		for (const expr of cases) {
			const { tokens, markdown } = tokenizeMath(`Text ${expr} Ende`);
			expect(tokens, expr).toHaveLength(1);
			expect(tokens[0].tex).toBe(expr.slice(1, -1));
			expect(tokens[0].display).toBe(false);
			expect(markdown).not.toContain('\\text');
		}
	});

	it('keeps inline math whose closing dollar is preceded by source padding', () => {
		const cases = [
			'$\\text{Br–Br} \\xrightarrow{h\\nu} 2\\;\\text{Br}\\cdot $',
			'$\\text{CH}_3\\text{–}\\dot{\\text{C}}\\text{H–CH}_3+\\text{Br}_2\\longrightarrow \\text{CH}_3\\text{–CHBr–CH}_3+\\text{Br}\\cdot $'
		];
		for (const expr of cases) {
			const { tokens, markdown } = tokenizeMath(`Text ${expr} Ende`);
			expect(tokens, expr).toHaveLength(1);
			expect(tokens[0].tex).toBe(expr.slice(1, -1).trim());
			expect(tokens[0].display).toBe(false);
			expect(markdown).not.toContain('\\text');
		}
		// Currency with padding remains rejected.
		for (const src of ['$5 $10', 'Preis $5 und $10', '$10 bis $20']) {
			expect(tokenizeMath(src).tokens, src).toHaveLength(0);
		}
	});

	it('still ignores currency patterns without math syntax', () => {
		const cases = [
			'Preis ist $50 und $20.',
			'$5 and $10',
			'Preis: $5.50',
			'USD$5',
			'$10 bis $20',
			'Kosten $5 and 10$'
		];
		for (const src of cases) {
			const { tokens } = tokenizeMath(src);
			expect(tokens, src).toHaveLength(0);
		}
	});

	it('preserves live numeric math like $3$ while rejecting adjacent currency digits', () => {
		expect(tokenizeMath('um $3$ Einheiten').tokens).toHaveLength(1);
		expect(tokenizeMath('um $3$ Einheiten').tokens[0].tex).toBe('3');
		expect(tokenizeMath('$5$10').tokens).toHaveLength(0);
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

	it('renders live digit-leading formulas through the full KaTeX pipeline', () => {
		const src = 'Klein: $1 - 5\\,\\mu\\text{m}$, Typ $0 \\cdot \\infty$ und $0 \\le a < b$.';
		const res = renderAcademicMarkdown(src);
		expect(res.mathErrors).toHaveLength(0);
		expect(res.html).toContain('katex');
		expect(res.html).not.toContain('$1 - 5');
		expect(res.html).not.toContain('$0 \\cdot');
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

	it('renders outline headings with inline math and escapes raw HTML', () => {
		const html = renderInlineMathText('4.1 Tangente und Normale im Punkt $P(x_0 \\mid f(x_0))$');
		expect(html).toContain('katex');
		expect(html).not.toContain('$P(');
		expect(html).not.toContain('math-block-plate');

		const safe = renderInlineMathText('<img src=x onerror=alert(1)> $x^2$');
		expect(safe).not.toContain('<img');
		expect(safe).toContain('&lt;img');
		expect(safe).toContain('katex');
	});

	it('renders GFM task lists as accessible disabled checkboxes with type, checked and classes', () => {
		const src =
			'- [ ] Offene Aufgabe mit **fett**\n- [x] Erledigte Aufgabe mit [[01_Zellbiologie_und_Biomembranen|Zelle]]\n';
		const res = renderAcademicMarkdown(src);
		expect(res.html).toContain('<ul class="contains-task-list">');
		expect(res.html).toContain(
			'<li class="task-list-item"><input type="checkbox" disabled aria-label="Offene Aufgabe mit fett"> Offene Aufgabe mit <strong>fett</strong></li>'
		);
		expect(res.html).toContain(
			'<li class="task-list-item"><input type="checkbox" disabled checked aria-label="Erledigte Aufgabe mit Zelle">'
		);
		expect(res.html).not.toContain('[ ]');
		expect(res.html).not.toContain('[x]');
	});

	it('renders loose task-list items with the checkbox inside the first paragraph', () => {
		const res = renderAcademicMarkdown(
			'- [ ] Erstes Item.\n\n- [x] Zweites Item.\n\n  Zweiter Absatz.\n'
		);
		expect(res.html).toContain(
			'<li class="task-list-item"><p><input type="checkbox" disabled aria-label="Erstes Item."> Erstes Item.</p>'
		);
		expect(res.html).toMatch(
			/<li class="task-list-item"><p><input type="checkbox" disabled checked aria-label="Zweites Item\.[^"]*">/
		);
	});

	it('escapes task-item aria-labels so item text cannot break out of the attribute', () => {
		const res = renderAcademicMarkdown('- [ ] " onmouseover="alert(1) & <b>fett</b>');
		const input = res.html.match(/<input[^>]*>/)?.[0] ?? '';
		expect(input).toContain('type="checkbox"');
		expect(input).toContain('disabled');
		expect(input).toContain('aria-label="&quot; onmouseover=&quot;alert(1) &amp; fett"');
		expect(input).not.toContain('onmouseover="alert(1)"');
	});

	it('declares task-list input attributes as URI-safe for the DOMPurify allowlist', () => {
		expect(MARKDOWN_URI_SAFE_ATTRS).toEqual(
			expect.arrayContaining(['type', 'checked', 'disabled', 'aria-label'])
		);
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
