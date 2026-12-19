export type LabKind = '3d' | '2d';

export type LabSubjectSlug =
	| 'mathematik'
	| 'physik'
	| 'chemie'
	| 'biologie'
	| 'geschichte'
	| 'geografie'
	| 'deutsch'
	| 'englisch';

export interface LabMeta {
	id: string;
	title: string;
	subject: LabSubjectSlug;
	kind: LabKind;
	summary: string;
	chapterSlugs: string[];
	examHint?: string;
}

export interface LabPalette {
	isDark: boolean;
	bg: string;
	surface: string;
	surfaceElevated: string;
	surfaceSunken: string;
	fg: string;
	fgSecondary: string;
	fgMuted: string;
	border: string;
	borderStrong: string;
	accent: string;
	success: string;
	warning: string;
	danger: string;
	info: string;
	math: string;
	phys: string;
	chem: string;
	bio: string;
	gs: string;
	geo: string;
	de: string;
	en: string;
}
