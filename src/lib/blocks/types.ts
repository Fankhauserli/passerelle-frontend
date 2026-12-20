export type Discipline = 'exact' | 'natural' | 'humanities' | 'languages';

export interface TimelineItem {
	period: string;
	title: string;
	detail: string;
}

export interface KeyConceptItem {
	term: string;
	description: string;
}

export type ContentBlock =
	| { type: 'prose'; id: string; body_md: string }
	| { type: 'concept_grid'; id: string; title?: string; items: KeyConceptItem[] }
	| {
			type: 'comparison_table';
			id: string;
			title?: string;
			headers: string[];
			rows: string[][];
	  }
	| { type: 'timeline'; id: string; title?: string; items: TimelineItem[] }
	| { type: 'formula_plaque'; id: string; label?: string; tex: string }
	| { type: 'exam_trap'; id: string; title: string; body_md: string }
	| { type: 'quote'; id: string; text: string; attribution?: string }
	| { type: 'figure_plate'; id: string; filename: string; caption: string; figureNumber?: number }
	| { type: 'worked_example'; id: string; title: string; prompt_md?: string; steps: string[] }
	| { type: 'mermaid'; id: string; code: string; caption?: string }
	| {
			type: 'callout';
			id: string;
			kind: string;
			title: string;
			body_md: string;
			collapsible?: boolean;
	  };

export function disciplineForSubject(subjectSlug: string | null | undefined): Discipline {
	const s = (subjectSlug || '').toLowerCase();
	if (s === 'mathematik' || s === 'physik') return 'exact';
	if (s === 'biologie' || s === 'chemie') return 'natural';
	if (s === 'geschichte' || s === 'geografie') return 'humanities';
	return 'languages';
}

export const DISCIPLINE_META: Record<
	Discipline,
	{ edition: string; motto: string; accentClass: string; heroClass: string }
> = {
	exact: {
		edition: 'Blueprint & Formelsammlung',
		motto: 'Präzision · Herleitung · Modell',
		accentClass: 'discipline-exact',
		heroClass: 'blueprint-hero'
	},
	natural: {
		edition: 'Naturkundlicher Atlas',
		motto: 'Struktur · Prozess · System',
		accentClass: 'discipline-natural',
		heroClass: 'atlas-plate-hero'
	},
	humanities: {
		edition: 'Chronik & Raumfolio',
		motto: 'Epoche · Quelle · Raum',
		accentClass: 'discipline-humanities',
		heroClass: 'chronicle-hero'
	},
	languages: {
		edition: 'Literarischer Salon',
		motto: 'Text · Stil · Argument',
		accentClass: 'discipline-languages',
		heroClass: 'salon-hero'
	}
};
