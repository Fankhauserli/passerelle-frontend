import { describe, expect, it } from 'vitest';
import {
	inferLabIdsForChapter,
	parseStructuredChapter,
	stripObsidianClutter
} from './studio-parser';
import type { ChapterDetail } from '$lib/types';

describe('Learning Studio structured parser', () => {
	it('maps key Passerelle chapters to the 12 interactive labs', () => {
		expect(inferLabIdsForChapter('05_Vektorgeometrie_im_Raum')).toContain('vec3d');
		expect(inferLabIdsForChapter('03_Differentialrechnung_und_Kurvendiskussion')).toContain(
			'calculus-plot'
		);
		expect(inferLabIdsForChapter('07_Stochastik_Kombinatorik_und_Wahrscheinlichkeit')).toContain(
			'stochastik-dist'
		);
		expect(inferLabIdsForChapter('02_Chemische_Bindungen_und_Molekuelgeometrie')).toContain(
			'vsepr-3d'
		);
		expect(inferLabIdsForChapter('05_Saeuren_Basen_pH_und_Puffer')).toContain('titration-lab');
		expect(inferLabIdsForChapter('01_Zellbiologie_und_Biomembranen')).toContain('cell-3d');
		expect(inferLabIdsForChapter('03_Molekulargenetik_und_Proteinbiosynthese')).toContain('dna-3d');
		expect(inferLabIdsForChapter('08_Regionalgeografie_China_2027_und_USA')).toContain('globe-3d');
		expect(inferLabIdsForChapter('04_Schweizer_Geschichte_1848_und_Moderne_Schweiz')).toContain(
			'epoch-timeline'
		);
	});

	it('strips Obsidian nav arrows and dataviewjs blocks', () => {
		const raw = `⬅️ [[01_Algebra|Zurück]] | 🏠 [[00_HOME_Passerelle_2027|Home]]\n\n\`\`\`dataviewjs\ndv.table()\n\`\`\`\n\n## Ableitung\n\nText`;
		const cleaned = stripObsidianClutter(raw);
		expect(cleaned).not.toContain('dataviewjs');
		expect(cleaned).not.toContain('⬅️');
		expect(cleaned).toContain('## Ableitung');
	});

	it('extracts gibb_context, podcasts, figures, exercises, lernziele & flashcards', () => {
		const md = `---
title: Test
---
# 03 Differentialrechnung

> [!tip] Passenden Audio-Podcast anhören: [[EP08_Mathematik_Analysis_Differential_und_Integral|EP08]]
> ![[EP08_Mathematik_Analysis_Differential_und_Integral.mp3]]

> [!abstract] Visuelle Übersicht
> ![[Grafik_Mathe_Kurvendiskussion_Integral.jpg]]

> [!tip] GIBB Technische BM (TALS) Kontext
> Analysis ist im BM-TALS Rahmenlehrplan kein Pflichtstoff.

## Lernziele (SMK-Richtlinien)
- [ ] Differentialquotient definieren

## Ableitung

Der Differenzenquotient misst die mittlere Änderungsrate.

> [!question] Aufgabe 1
> Leite $f(x)=x^2$ ab.
> > [!success]- Lösung anzeigen
> > $f'(x)=2x$

#flashcards
**Ableitung von $e^x$** :: $e^x$
`;
		const ch = {
			slug: '03_Differentialrechnung_und_Kurvendiskussion',
			body_markdown: md
		} as ChapterDetail;
		const st = parseStructuredChapter(ch);
		expect(st.gibb_context).toContain('BM-TALS');
		expect(st.linked_podcasts).toHaveLength(1);
		expect(st.linked_podcasts[0].episode_slug).toBe(
			'EP08_Mathematik_Analysis_Differential_und_Integral'
		);
		expect(st.featured_figures).toHaveLength(1);
		expect(st.lernziele).toHaveLength(1);
		expect(st.exercises).toHaveLength(1);
		expect(st.exercises[0].prompt_md).toContain('x^2');
		expect(st.exercises[0].solution_md).toContain('2x');
		expect(st.chapter_flashcards).toHaveLength(1);
		expect(st.lab_ids).toContain('calculus-plot');
		expect(st.sections.some((s) => s.heading === 'Ableitung')).toBe(true);
	});
});
