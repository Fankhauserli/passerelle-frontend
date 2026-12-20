export type DrillDifficulty = 'basis' | 'pruefung' | 'challenge';

export type DrillFamilyId =
	| 'ableitung'
	| 'kurve'
	| 'integral'
	| 'vektor'
	| 'stochastik'
	| 'physik-mech'
	| 'physik-wellen'
	| 'chemie-stoech'
	| 'chemie-ph'
	| 'bio-stammbaum'
	| 'chemie-iupac';

export interface PedigreeNode {
	id: string;
	sex: 'M' | 'F';
	affected: boolean;
	gen: 1 | 2 | 3;
	col: number; // 0..4 horizontal slot
	parents?: [string, string];
	partner?: string;
}

export interface PedigreeSpec {
	nodes: PedigreeNode[];
	hint: string;
}

export interface IupacSpec {
	carbons: number; // main chain 3..6
	branchPos?: number; // 1-indexed methyl position
	functionalGroup: 'alkan' | 'alken' | 'alkohol' | 'keton' | 'carbonsaeure';
	fgPos?: number;
}

export interface DrillQuestion {
	id: string;
	family: DrillFamilyId;
	subjectSlug: string;
	difficulty: DrillDifficulty;
	title: string;
	promptMd: string;
	answerKind: 'numeric' | 'choice';
	unit?: string;
	numericAnswer?: number;
	tolerance?: number; // relative or absolute tolerance
	choices?: string[];
	choiceAnswer?: string;
	stepsMd: string[];
	solutionSummaryMd: string;
	pedigree?: PedigreeSpec;
	iupac?: IupacSpec;
}

export interface DrillMeta {
	id: DrillFamilyId;
	label: string;
	subjectSlug: string;
	shortDesc: string;
}

export const DRILL_DIFFICULTIES: Array<{ id: DrillDifficulty; label: string }> = [
	{ id: 'basis', label: 'Basis' },
	{ id: 'pruefung', label: 'Prüfung' },
	{ id: 'challenge', label: 'Challenge' }
];

export const DRILL_FAMILIES: DrillMeta[] = [
	{
		id: 'ableitung',
		label: 'Ableitungen',
		subjectSlug: 'mathematik',
		shortDesc: 'Potenz-, Produkt-, Kettenregel & e/ln'
	},
	{
		id: 'kurve',
		label: 'Kurvendiskussion & Tangenten',
		subjectSlug: 'mathematik',
		shortDesc: 'Extremstellen, Tangentengleichung & Steigung'
	},
	{
		id: 'integral',
		label: 'Bestimmte Integrale',
		subjectSlug: 'mathematik',
		shortDesc: 'Stammfunktionen & Flächeninhalte'
	},
	{
		id: 'vektor',
		label: '3D-Vektoren',
		subjectSlug: 'mathematik',
		shortDesc: 'Skalarprodukt, Betrag & Kreuzprodukt'
	},
	{
		id: 'stochastik',
		label: 'Stochastik',
		subjectSlug: 'mathematik',
		shortDesc: 'Binomialverteilung, E(X) & Bayes'
	},
	{
		id: 'physik-mech',
		label: 'Physik: Mechanik & Gravitation',
		subjectSlug: 'physik',
		shortDesc: 'F=ma, Energie, Kreisbewegung & Kepler'
	},
	{
		id: 'physik-wellen',
		label: 'Physik: Optik, Induktion & Zerfall',
		subjectSlug: 'physik',
		shortDesc: 'Wellen, Photonen, Induktion & Halbwertszeit'
	},
	{
		id: 'chemie-stoech',
		label: 'Chemie: Stöchiometrie & Gasgesetz',
		subjectSlug: 'chemie',
		shortDesc: 'n=m/M, Konzentration & pV=nRT'
	},
	{
		id: 'chemie-ph',
		label: 'Chemie: pH, Puffer, Löslichkeit & Nernst',
		subjectSlug: 'chemie',
		shortDesc: 'pH-Werte, Henderson-Hasselbalch & Potenziale'
	},
	{
		id: 'bio-stammbaum',
		label: 'Biologie: Stammbaumanalyse',
		subjectSlug: 'biologie',
		shortDesc: 'Interaktives Pedigree & Erbgang-Deduktion'
	},
	{
		id: 'chemie-iupac',
		label: 'Chemie: IUPAC-Nomenklatur',
		subjectSlug: 'chemie',
		shortDesc: 'Strukturformel benennen (Alkane bis Carbonsäuren)'
	}
];

export type Rng = () => number;

export function randInt(rng: Rng, min: number, max: number): number {
	return Math.floor(rng() * (max - min + 1)) + min;
}

export function pick<T>(rng: Rng, arr: readonly T[]): T {
	return arr[Math.floor(rng() * arr.length)] ?? arr[0];
}

/** Fisher-Yates shuffle driven by the seeded RNG (keeps generated choice order varied). */
export function shuffle<T>(rng: Rng, arr: readonly T[]): T[] {
	const out = [...arr];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(rng() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}

export function roundTo(n: number, decimals = 2): number {
	const f = Math.pow(10, decimals);
	return Math.round(n * f) / f;
}
