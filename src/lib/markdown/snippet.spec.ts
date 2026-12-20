import { describe, expect, it } from 'vitest';
import {
	cleanSearchTitle,
	parseTranscriptSnippetNote,
	renderSearchSnippet,
	sanitizeSearchSnippet
} from './snippet';

describe('cleanSearchTitle', () => {
	it('strips paired bold, italic, and nested emphasis markers', () => {
		expect(cleanSearchTitle('**Photosynthese**')).toBe('Photosynthese');
		expect(cleanSearchTitle('__Photosynthese__')).toBe('Photosynthese');
		expect(cleanSearchTitle('*Photosynthese*')).toBe('Photosynthese');
		expect(cleanSearchTitle('_Photosynthese_')).toBe('Photosynthese');
		expect(cleanSearchTitle('***Fett und kursiv***')).toBe('Fett und kursiv');
		expect(cleanSearchTitle('**_Zelle_**')).toBe('Zelle');
		expect(cleanSearchTitle('Die **Kettenregel** und *Ableitung*')).toBe(
			'Die Kettenregel und Ableitung'
		);
	});

	it('strips standalone or unbalanced emphasis markers', () => {
		expect(cleanSearchTitle('*Photosynthese')).toBe('Photosynthese');
		expect(cleanSearchTitle('Photosynthese**')).toBe('Photosynthese');
		expect(cleanSearchTitle('_Photosynthese')).toBe('Photosynthese');
		expect(cleanSearchTitle('Photosynthese_')).toBe('Photosynthese');
		expect(cleanSearchTitle('Photosynthese *')).toBe('Photosynthese');
		expect(cleanSearchTitle('A _ B')).toBe('A B');
	});

	it('strips inline code backticks and leading heading/quote markers', () => {
		expect(cleanSearchTitle('`Photosynthese`')).toBe('Photosynthese');
		expect(cleanSearchTitle('Die `Zelle` im `Licht`')).toBe('Die Zelle im Licht');
		expect(cleanSearchTitle('## Photosynthese')).toBe('Photosynthese');
		expect(cleanSearchTitle('### **Photosynthese**')).toBe('Photosynthese');
		expect(cleanSearchTitle('> Zitat zur Photosynthese')).toBe('Zitat zur Photosynthese');
		expect(cleanSearchTitle('> ## Photosynthese')).toBe('Photosynthese');
	});

	it('collapses whitespace and newlines', () => {
		expect(cleanSearchTitle('  Photosynthese\n\n  und   Zellatmung  ')).toBe(
			'Photosynthese und Zellatmung'
		);
	});

	it('preserves underscores inside identifiers and handles empty input', () => {
		expect(cleanSearchTitle('EP01_Biologie_Zelle')).toBe('EP01_Biologie_Zelle');
		expect(cleanSearchTitle('')).toBe('');
		expect(cleanSearchTitle(null)).toBe('');
		expect(cleanSearchTitle(undefined)).toBe('');
	});

	it('strips raw podcast episode prefixes from podcast results', () => {
		expect(
			cleanSearchTitle(
				'Podcast EP08: Intuition hinter Ableiten, Kurvendiskussion, Optimierung & Integral',
				'podcast',
				'EP08_Mathematik_Analysis_Differential_und_Integral'
			)
		).toBe('Intuition hinter Ableiten, Kurvendiskussion, Optimierung & Integral');
		expect(
			cleanSearchTitle(
				'Podcast EP07: Schwerpunkt Sommer 2027: China (+ Winter 2027 USA)',
				'podcast'
			)
		).toBe('Schwerpunkt Sommer 2027: China (+ Winter 2027 USA)');
		expect(
			cleanSearchTitle('Podcast EP20: Kapitel 4: Schweizer Geschichte 1848 bis heute', 'podcast')
		).toBe('Kapitel 4: Schweizer Geschichte 1848 bis heute');
		expect(cleanSearchTitle('Podcast EP08: **Intuition** & `Ableitung`', 'podcast')).toBe(
			'Intuition & Ableitung'
		);
	});

	it('strips duplicate EPxx — Podcast EPxx prefixes from transcript titles and keeps speakers', () => {
		expect(
			cleanSearchTitle(
				'EP08 — Podcast EP08: Intuition hinter Ableiten, Kurvendiskussion, Optimierung & Integral (ALEX)',
				'transcript',
				'EP08_Mathematik_Analysis_Differential_und_Integral'
			)
		).toBe('Intuition hinter Ableiten, Kurvendiskussion, Optimierung & Integral (ALEX)');
		expect(
			cleanSearchTitle(
				'EP01 — Podcast EP01: Zelle, Osmose, Enzyme, Zellatmung & Photosynthese (ALEX)',
				'transcript'
			)
		).toBe('Zelle, Osmose, Enzyme, Zellatmung & Photosynthese (ALEX)');
		expect(
			cleanSearchTitle('EP08 – Podcast EP08: Analysis – Ableiten & Integrieren', 'podcast')
		).toBe('Analysis – Ableiten & Integrieren');
		expect(
			cleanSearchTitle(
				'EP01 Podcast EP01: Zelle, Osmose, Enzyme, Zellatmung & Photosynthese',
				'podcast'
			)
		).toBe('Zelle, Osmose, Enzyme, Zellatmung & Photosynthese');
	});

	it('is idempotent on clean podcast titles and leaves other kinds Markdown-cleaned', () => {
		expect(
			cleanSearchTitle(
				'Intuition hinter Ableiten, Kurvendiskussion, Optimierung & Integral',
				'podcast'
			)
		).toBe('Intuition hinter Ableiten, Kurvendiskussion, Optimierung & Integral');
		expect(cleanSearchTitle('**Differentialrechnung** und `Kettenregel`', 'chapter')).toBe(
			'Differentialrechnung und Kettenregel'
		);
		expect(cleanSearchTitle('Was ist Photosynthese?', 'flashcard')).toBe('Was ist Photosynthese?');
		// Unmistakable duplicate episode labels are cleaned even without kind context.
		expect(cleanSearchTitle('Podcast EP08: Intuition & Integral')).toBe('Intuition & Integral');
		expect(cleanSearchTitle('EP08 — Podcast EP08: Intuition (ALEX)')).toBe('Intuition (ALEX)');
		expect(cleanSearchTitle('EP01 Podcast EP01: Zelle, Osmose, Enzyme')).toBe(
			'Zelle, Osmose, Enzyme'
		);
	});
});

describe('search snippet entity handling', () => {
	it('decodes numeric slash entities once so no literal entity is visible', () => {
		const raw =
			'Produkt-, Quotienten- und <mark>Kettenregel</mark>), Ableitungen von e^x, ln(x), sin(x), cos(x), die komplette Kurvendiskussion, Tangenten&#x2F;Normalen, Extremwertaufgaben';
		const safe = sanitizeSearchSnippet(raw);
		expect(safe).toContain('Tangenten/Normalen');
		expect(safe).toContain('<mark>Kettenregel</mark>');
		expect(safe).not.toContain('&#x2F;');
		expect(safe).not.toContain('&amp;#x2F;');

		const rendered = renderSearchSnippet(raw);
		expect(rendered).toContain('Tangenten/Normalen');
		expect(rendered).not.toContain('&#x2F;');
		expect(rendered).not.toContain('&amp;#x2F;');
	});

	it('decodes decimal slash, apostrophes, and keeps named entities single-escaped', () => {
		expect(renderSearchSnippet('Tangenten&#47;Normalen')).toBe('Tangenten/Normalen');
		const rendered = renderSearchSnippet(
			'Atmung &amp; Photosynthese &lt; 500 m ist f&#x27;(x) und 3&#39;'
		);
		expect(rendered).toBe('Atmung &amp; Photosynthese &lt; 500 m ist f&#39;(x) und 3&#39;');
		expect(rendered).not.toContain('&amp;amp;');
		expect(rendered).not.toContain('&amp;lt;');
		expect(sanitizeSearchSnippet('&amp; &lt; &gt; &quot;')).toBe('&amp; &lt; &gt; &quot;');
	});

	it('renders math snippets with entities while preserving mark highlights', () => {
		const raw =
			"Die <mark>Kettenregel</mark>: $f'(x)$ zu Tangenten&#x2F;Normalen &amp; <mark>Ableitung</mark>";
		const html = renderSearchSnippet(raw);
		expect(html).toContain('katex');
		expect(html).toContain('Tangenten/Normalen');
		expect(html).toContain('&amp;');
		expect(html).toContain('<mark>Kettenregel</mark>');
		expect(html).toContain('<mark>Ableitung</mark>');
		expect(html).not.toContain('&#x2F;');
	});

	it('keeps script and XSS payloads safe when entities are present', () => {
		const raw =
			'<script>alert(1)</script><img src=x onerror=alert(2)> &#x3C;script&#x3E;alert(3)&#x3C;/script&#x3E; <mark>sicher</mark>';
		const safe = sanitizeSearchSnippet(raw);
		expect(safe).toContain('<mark>sicher</mark>');
		expect(safe).not.toContain('<script');
		expect(safe).not.toContain('<img');
		expect(safe).not.toContain('onerror');
		expect(safe).toContain('&lt;script&gt;');

		const rendered = renderSearchSnippet(raw);
		expect(rendered).toContain('<mark>sicher</mark>');
		expect(rendered).not.toContain('<script');
		expect(rendered).not.toContain('<img');
		expect(rendered).not.toContain('onerror');
		expect(rendered).toContain('&lt;script&gt;');
	});
});

describe('parseTranscriptSnippetNote', () => {
	it('leaves clean snippets untouched', () => {
		expect(parseTranscriptSnippetNote('Die <mark>Photosynthese</mark> liefert Glukose.')).toEqual({
			snippet: 'Die <mark>Photosynthese</mark> liefert Glukose.',
			count: null
		});
	});

	it('extracts the legacy trailing hit note and strips it from the snippet', () => {
		expect(
			parseTranscriptSnippetNote(
				'Die <mark>Photosynthese</mark> liefert Glukose. · 3 Treffer in dieser Folge'
			)
		).toEqual({
			snippet: 'Die <mark>Photosynthese</mark> liefert Glukose.',
			count: 3
		});
		expect(parseTranscriptSnippetNote('2 Treffer in dieser Folge')).toEqual({
			snippet: '',
			count: 2
		});
	});

	it('handles missing or malformed notes gracefully', () => {
		expect(parseTranscriptSnippetNote('')).toEqual({ snippet: '', count: null });
		expect(parseTranscriptSnippetNote(null)).toEqual({ snippet: '', count: null });
		expect(parseTranscriptSnippetNote('Text mit 0 Treffer in dieser Folge')).toEqual({
			snippet: 'Text mit 0 Treffer in dieser Folge',
			count: null
		});
		expect(parseTranscriptSnippetNote('Ein Treffer in dieser Folge bleibt Text')).toEqual({
			snippet: 'Ein Treffer in dieser Folge bleibt Text',
			count: null
		});
	});
});
