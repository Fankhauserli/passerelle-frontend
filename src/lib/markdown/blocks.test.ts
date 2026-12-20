import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseSectionBlocks, splitTableRow } from './blocks';
import { parseStructuredChapter } from './studio-parser';
import { disciplineForSubject } from '$lib/blocks/types';
import type { ChapterDetail, StructuredSection } from '$lib/types';

function makeSection(
	body_md: string,
	overrides: Partial<StructuredSection> = {}
): StructuredSection {
	return {
		id: 'sec-test',
		heading: 'Test',
		level: 2,
		body_md,
		callouts: [],
		...overrides
	};
}

describe('parseSectionBlocks', () => {
	it('passes through backend-emitted blocks[] directly when present', () => {
		const sec = makeSection('fallback text', {
			blocks: [
				{
					type: 'formula_plaque',
					id: 'fx-1',
					label: 'Kettenregel',
					tex: "(f(g(x)))' = f'(g(x))g'(x)"
				},
				{ type: 'figure_plate', id: 'fig-1', filename: 'Grafik_Zelle.png', caption: '' }
			]
		});
		const res = parseSectionBlocks(sec, 2);
		expect(res.blocks).toHaveLength(2);
		expect(res.blocks[0].type).toBe('formula_plaque');
		expect(res.blocks[1].type).toBe('figure_plate');
		if (res.blocks[1].type === 'figure_plate') {
			expect(res.blocks[1].figureNumber).toBe(3);
			expect(res.blocks[1].caption).toBe('Zelle');
		}
		expect(res.figuresUsed).toBe(1);
	});

	it('normalizes exact passerelle-backend structured.rs block payloads (no ids, renamed fields)', () => {
		const backendBlocks = [
			{ type: 'prose', markdown: 'Einleitung zu **Ableitungen**.' },
			{ type: 'formula_plaque', label: 'Differentialquotient', latex: "f'(x_0) = \\lim_{h\\to 0}" },
			{
				type: 'timeline',
				events: [
					{ year: '1798', title: 'Helvetik', description: 'Zentralstaat' },
					{ year: '1848', title: 'Bundesverfassung', description: 'Bundesstaat' }
				]
			},
			{
				type: 'worked_example',
				title: 'Ableitung',
				body_md: 'Leite $x^2$ ab.',
				steps: ['Potenzregel', '$2x$']
			},
			{ type: 'mermaid', code: 'flowchart LR\nA-->B' },
			{ type: 'figure_plate', filename: 'Grafik_Test.png', caption: '' }
		] as unknown as StructuredSection['blocks'];

		const { blocks, figuresUsed } = parseSectionBlocks(
			makeSection('', { blocks: backendBlocks }),
			0
		);
		expect(blocks).toHaveLength(6);
		expect(blocks.every((b) => Boolean(b.id))).toBe(true);
		expect(blocks[0]).toMatchObject({ type: 'prose', body_md: 'Einleitung zu **Ableitungen**.' });
		expect(blocks[1]).toMatchObject({
			type: 'formula_plaque',
			label: 'Differentialquotient',
			tex: "f'(x_0) = \\lim_{h\\to 0}"
		});
		expect(blocks[2]).toMatchObject({
			type: 'timeline',
			items: [
				{ period: '1798', title: 'Helvetik', detail: 'Zentralstaat' },
				{ period: '1848', title: 'Bundesverfassung', detail: 'Bundesstaat' }
			]
		});
		expect(blocks[3]).toMatchObject({
			type: 'worked_example',
			title: 'Ableitung',
			prompt_md: 'Leite $x^2$ ab.',
			steps: ['Potenzregel', '$2x$']
		});
		expect(blocks[4].type).toBe('mermaid');
		expect(blocks[4].id).toMatch(/^passerelle-mermaid-/);
		expect(figuresUsed).toBe(1);
	});

	it('classifies formulas, exam traps, worked examples, quotes, figures, tables, timelines, and concept grids', () => {
		const md = [
			'**Produktregel**',
			'$$',
			"(u \\cdot v)' = u'v + uv'",
			'$$',
			'',
			'> [!warning] Vorzeichenfehler vermeiden',
			'> Bei Minusklammern alle Terme drehen.',
			'',
			'> [!example] Ableitung berechnen',
			"> Bestimme $f'(x)$ für $f(x) = x^2 \\sin(x)$.",
			'> 1. Faktoren $u=x^2$, $v=\\sin(x)$ wählen.',
			'> 2. Produktregel anwenden: $2x\\sin(x) + x^2\\cos(x)$.',
			'',
			'> «Habe Mut, dich deines eigenen Verstandes zu bedienen!»',
			'> — Immanuel Kant',
			'',
			'![[Grafik_Ableitung.png|Tangentensteigung]]',
			'',
			'| Merkmal | Mitose | Meiose |',
			'| --- | --- | --- |',
			'| Zellteilungen | 1 | 2 |',
			'| Erbgut | ✅ identisch | ❌ rekombiniert |',
			'',
			'- **1798–1803: Helvetische Republik** — Zentralstaat nach französischem Vorbild',
			'- **1803–1815: Mediation** — Rückkehr zum föderalen Staatenbund',
			'- **1848: Bundesverfassung** — Gründung des modernen Bundesstaats',
			'',
			'- **Zellkern:** Steuert Genexpression und enthält DNA.',
			'- **Mitochondrium:** Erzeugt ATP durch Zellatmung.',
			'- **Ribosom:** Übersetzt mRNA in Proteine.'
		].join('\n');

		const { blocks, figuresUsed } = parseSectionBlocks(makeSection(md));
		const types = blocks.map((b) => b.type);

		expect(types).toContain('formula_plaque');
		expect(types).toContain('exam_trap');
		expect(types).toContain('worked_example');
		expect(types).toContain('quote');
		expect(types).toContain('figure_plate');
		expect(types).toContain('comparison_table');
		expect(types).toContain('timeline');
		expect(types).toContain('concept_grid');
		expect(figuresUsed).toBe(1);

		const fx = blocks.find((b) => b.type === 'formula_plaque');
		expect(fx && fx.type === 'formula_plaque' ? fx.label : null).toBe('Produktregel');

		const ex = blocks.find((b) => b.type === 'worked_example');
		expect(ex && ex.type === 'worked_example' ? ex.steps.length : 0).toBe(2);

		const tl = blocks.find((b) => b.type === 'timeline');
		expect(tl && tl.type === 'timeline' ? tl.items.length : 0).toBe(3);

		const cg = blocks.find((b) => b.type === 'concept_grid');
		expect(cg && cg.type === 'concept_grid' ? cg.items.length : 0).toBe(3);
	});

	it('splits table rows without breaking pipes inside inline or display math', () => {
		expect(splitTableRow('| Wert | $\\ln|x|$ |')).toEqual(['Wert', '$\\ln|x|$']);
		expect(splitTableRow('| $\\ln|x|$ | $\\frac{a}{b}$ |')).toEqual([
			'$\\ln|x|$',
			'$\\frac{a}{b}$'
		]);
		expect(splitTableRow('| Wert | $$\\ln|x|$$ |')).toEqual(['Wert', '$$\\ln|x|$$']);
		expect(splitTableRow('| Wert | $0 \\cdot \\infty$ |')).toEqual(['Wert', '$0 \\cdot \\infty$']);
		expect(splitTableRow('| Wert | a \\| b |')).toEqual(['Wert', 'a | b']);
		expect(splitTableRow('| Preis | $5 | 10 |')).toEqual(['Preis', '$5', '10']);
	});

	it('preserves math pipes in fallback Markdown tables', () => {
		const md = ['| Wert | Formel |', '| --- | --- |', '| Für $x > 0$ | $\\ln|x|$ |'].join('\n');
		const { blocks } = parseSectionBlocks(makeSection(md));
		expect(blocks).toHaveLength(1);
		expect(blocks[0].type).toBe('comparison_table');
		if (blocks[0].type === 'comparison_table') {
			expect(blocks[0].headers).toEqual(['Wert', 'Formel']);
			expect(blocks[0].rows).toEqual([['Für $x > 0$', '$\\ln|x|$']]);
		}
	});

	it('repairs already-split backend structured table cells containing math pipes', () => {
		const blocks = [
			{
				type: 'comparison_table',
				headers: ['Funktion', 'Für $x > 0$ (für $\\ln', 'x', '$ gilt ebenfalls $\\frac{1}{x}$)'],
				rows: [['$x$', 'Für $x > 0$ (für $\\ln', 'x', '$ gilt ebenfalls $\\frac{1}{x}$)']]
			}
		] as unknown as StructuredSection['blocks'];
		const res = parseSectionBlocks(makeSection('', { blocks }));
		expect(res.blocks).toHaveLength(1);
		expect(res.blocks[0].type).toBe('comparison_table');
		if (res.blocks[0].type === 'comparison_table') {
			expect(res.blocks[0].headers).toEqual([
				'Funktion',
				'Für $x > 0$ (für $\\ln|x|$ gilt ebenfalls $\\frac{1}{x}$)'
			]);
			expect(res.blocks[0].rows).toEqual([
				['$x$', 'Für $x > 0$ (für $\\ln|x|$ gilt ebenfalls $\\frac{1}{x}$)']
			]);
		}
	});

	it('maps all 8 subjects to the 4 editorial disciplines', () => {
		expect(disciplineForSubject('mathematik')).toBe('exact');
		expect(disciplineForSubject('physik')).toBe('exact');
		expect(disciplineForSubject('biologie')).toBe('natural');
		expect(disciplineForSubject('chemie')).toBe('natural');
		expect(disciplineForSubject('geschichte')).toBe('humanities');
		expect(disciplineForSubject('geografie')).toBe('humanities');
		expect(disciplineForSubject('deutsch')).toBe('languages');
		expect(disciplineForSubject('englisch')).toBe('languages');
	});

	it('produces rich varied blocks from real vault chapters when available', () => {
		const vault = '/home/fankhauserli/Work/Obsidian/Pasarelle';
		const samples = [
			'01_Mathematik/03_Differentialrechnung_und_Kurvendiskussion.md',
			'04_Biologie/01_Zellbiologie_und_Biomembranen.md',
			'05_Geschichte/04_Schweizer_Geschichte_1848_und_Moderne_Schweiz.md',
			'07_Deutsch/01_Literaturgeschichte_Epochen_Ueberblick.md'
		];
		const available = samples.filter((rel) => fs.existsSync(path.join(vault, rel)));
		if (available.length === 0) return;

		for (const rel of available) {
			const md = fs.readFileSync(path.join(vault, rel), 'utf8');
			const chapter: ChapterDetail = {
				slug: path.basename(rel, '.md'),
				doc_type: 'chapter',
				subject_slug: rel.split('/')[0].replace(/^\d+_/, '').toLowerCase(),
				chapter_number: 1,
				title: path.basename(rel, '.md'),
				bm_gap: 'hoch',
				estimated_hours: 4,
				tags: [],
				body_markdown: md,
				toc: [],
				objectives: [],
				media_refs: [],
				outgoing_links: [],
				backlinks: [],
				related_podcasts: [],
				progress: { status: 'offen', scroll_pct: 0, last_opened_at: null, completed_at: null },
				note: { body_markdown: '', updated_at: null },
				prev_chapter: null,
				next_chapter: null
			};
			const studio = parseStructuredChapter(chapter);
			const allBlocks = studio.sections.flatMap((s) => parseSectionBlocks(s).blocks);
			const distinctTypes = new Set(allBlocks.map((b) => b.type));
			expect(distinctTypes.size, `${rel} should yield varied block types`).toBeGreaterThanOrEqual(
				2
			);
		}
	});
});
