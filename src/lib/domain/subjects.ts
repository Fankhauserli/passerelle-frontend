import type { BmGap, ChapterStatus, ErrorCategory, Pruefungsbereich } from '$lib/types';

export interface SubjectMeta {
	slug: string;
	short: string;
	name: string;
	pruefungsbereich: Pruefungsbereich;
	colorVar: string;
	bmGapSummary: string;
	order: number;
}

export const SUBJECTS: SubjectMeta[] = [
	{
		slug: 'mathematik',
		short: 'MA',
		name: 'Mathematik',
		pruefungsbereich: 'mathematik',
		colorVar: 'var(--subject-math)',
		bmGapSummary: 'Mittel–Hoch',
		order: 1
	},
	{
		slug: 'physik',
		short: 'PH',
		name: 'Physik',
		pruefungsbereich: 'naturwissenschaften',
		colorVar: 'var(--subject-phys)',
		bmGapSummary: 'Niedrig–Mittel',
		order: 2
	},
	{
		slug: 'chemie',
		short: 'CH',
		name: 'Chemie',
		pruefungsbereich: 'naturwissenschaften',
		colorVar: 'var(--subject-chem)',
		bmGapSummary: 'Hoch',
		order: 3
	},
	{
		slug: 'biologie',
		short: 'BI',
		name: 'Biologie',
		pruefungsbereich: 'naturwissenschaften',
		colorVar: 'var(--subject-bio)',
		bmGapSummary: 'Sehr hoch',
		order: 4
	},
	{
		slug: 'geschichte',
		short: 'GS',
		name: 'Geschichte',
		pruefungsbereich: 'geistes_sozial',
		colorVar: 'var(--subject-gs)',
		bmGapSummary: 'Hoch',
		order: 5
	},
	{
		slug: 'geografie',
		short: 'GG',
		name: 'Geografie',
		pruefungsbereich: 'geistes_sozial',
		colorVar: 'var(--subject-geo)',
		bmGapSummary: 'Sehr hoch',
		order: 6
	},
	{
		slug: 'deutsch',
		short: 'DE',
		name: 'Deutsch',
		pruefungsbereich: 'deutsch',
		colorVar: 'var(--subject-de)',
		bmGapSummary: 'Mittel',
		order: 7
	},
	{
		slug: 'englisch',
		short: 'EN',
		name: 'Englisch',
		pruefungsbereich: 'englisch',
		colorVar: 'var(--subject-en)',
		bmGapSummary: 'Mittel',
		order: 8
	}
];

export const SUBJECT_BY_SLUG = new Map(SUBJECTS.map((s) => [s.slug, s]));

export function getSubjectMeta(slug: string | null | undefined): SubjectMeta | undefined {
	if (!slug) return undefined;
	return SUBJECT_BY_SLUG.get(slug.toLowerCase());
}

export const PRUEFUNGSBEREICHE: Array<{ key: Pruefungsbereich; label: string; short: string }> = [
	{ key: 'mathematik', label: 'Mathematik', short: 'MA' },
	{ key: 'naturwissenschaften', label: 'Naturwissenschaften', short: 'NW' },
	{ key: 'geistes_sozial', label: 'Geistes- & Sozialwissenschaften', short: 'GS/GG' },
	{ key: 'deutsch', label: 'Deutsch', short: 'DE' },
	{ key: 'englisch', label: 'Englisch', short: 'EN' }
];

export const STATUS_LABELS: Record<ChapterStatus, string> = {
	offen: 'Offen',
	in_arbeit: 'In Arbeit',
	wiederholen: 'Wiederholen',
	gemeistert: 'Gemeistert'
};

export const BM_GAP_LABELS: Record<BmGap, string> = {
	niedrig: 'Gap: niedrig',
	mittel: 'Gap: mittel',
	hoch: 'Gap: hoch',
	'sehr hoch': 'Gap: sehr hoch'
};

export const ERROR_CATEGORY_LABELS: Record<ErrorCategory, string> = {
	wissensluecke: 'Wissenslücke',
	fluechtigkeit: 'Flüchtigkeitsfehler',
	zeit: 'Zeitdruck',
	lesefehler: 'Lesefehler'
};

export const DEFAULT_EXAM_DATES = {
	registration_open: '2027-04-20',
	registration_close: '2027-06-01',
	written_start: '2027-08-09',
	written_end: '2027-08-13',
	oral_start: '2027-08-28',
	oral_end: '2027-09-04',
	regional_geo_focus: 'China'
};
