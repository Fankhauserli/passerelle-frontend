export type DrillDifficulty = 'basis' | 'pruefung' | 'challenge';

export type DrillFamilyId =
	| 'ableitung'
	| 'kurve'
	| 'integral'
	| 'vektor'
	| 'stochastik'
	| 'algebra'
	| 'funktionen'
	| 'trigonometrie'
	| 'folgen'
	| 'stereometrie'
	| 'physik-mech'
	| 'physik-wellen'
	| 'chemie-stoech'
	| 'chemie-ph'
	| 'chemie-atom'
	| 'chemie-gleichgewicht'
	| 'chemie-organik'
	| 'chemie-iupac'
	| 'bio-stammbaum'
	| 'bio-zelle'
	| 'bio-stoffwechsel'
	| 'bio-mensch'
	| 'bio-oeko-evo'
	| 'geschichte'
	| 'geografie'
	| 'deutsch'
	| 'englisch';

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
		id: 'algebra',
		label: 'Algebra & Gleichungen',
		subjectSlug: 'mathematik',
		shortDesc: 'Lineare/quadratische Gleichungen, Potenzen, Brüche & Systeme'
	},
	{
		id: 'funktionen',
		label: 'Funktionen & Funktionsklassen',
		subjectSlug: 'mathematik',
		shortDesc: 'Definitionsbereich, Transformationen, Verkettung & Umkehrfunktion'
	},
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
		id: 'trigonometrie',
		label: 'Trigonometrie & Geometrie',
		subjectSlug: 'mathematik',
		shortDesc: 'Sin/cos/tan, Einheitskreis, Sinus-/Kosinussatz & Gleichungen'
	},
	{
		id: 'folgen',
		label: 'Folgen, Reihen & Wachstum',
		subjectSlug: 'mathematik',
		shortDesc: 'Arithmetische/geometrische Folgen, Grenzwerte, Zins & Abnahme'
	},
	{
		id: 'stochastik',
		label: 'Stochastik',
		subjectSlug: 'mathematik',
		shortDesc: 'Binomialverteilung, E(X) & Bayes'
	},
	{
		id: 'stereometrie',
		label: 'Stereometrie, Planimetrie & Beweise',
		subjectSlug: 'mathematik',
		shortDesc: 'Volumen, Oberfläche, Pythagoras, Ähnlichkeit & Kehrsatz'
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
		id: 'chemie-atom',
		label: 'Chemie: Atombau, Bindungen & Periodensystem',
		subjectSlug: 'chemie',
		shortDesc: 'Elektronenkonfiguration, Orbitale, VSEPR & Polarität'
	},
	{
		id: 'chemie-stoech',
		label: 'Chemie: Stöchiometrie & Gasgesetz',
		subjectSlug: 'chemie',
		shortDesc: 'n=m/M, Konzentration & pV=nRT'
	},
	{
		id: 'chemie-gleichgewicht',
		label: 'Chemie: Kinetik, Energetik & Gleichgewicht',
		subjectSlug: 'chemie',
		shortDesc: 'Reaktionsgeschwindigkeit, ΔH, Kc & Le Chatelier'
	},
	{
		id: 'chemie-ph',
		label: 'Chemie: pH, Puffer, Löslichkeit & Nernst',
		subjectSlug: 'chemie',
		shortDesc: 'pH-Werte, Henderson-Hasselbalch, Redox & Potenziale'
	},
	{
		id: 'chemie-organik',
		label: 'Chemie: Organik, Biomoleküle & Kunststoffe',
		subjectSlug: 'chemie',
		shortDesc: 'Stoffklassen, Isomerie, Reaktionen & Polymere'
	},
	{
		id: 'chemie-iupac',
		label: 'Chemie: IUPAC-Nomenklatur',
		subjectSlug: 'chemie',
		shortDesc: 'Strukturformel benennen (Alkane bis Carbonsäuren)'
	},
	{
		id: 'bio-zelle',
		label: 'Biologie: Zellbiologie & Biomembranen',
		subjectSlug: 'biologie',
		shortDesc: 'Organellen, Osmose, Prokaryoten & Mikroskopie'
	},
	{
		id: 'bio-stoffwechsel',
		label: 'Biologie: Enzyme & Stoffwechsel',
		subjectSlug: 'biologie',
		shortDesc: 'Enzymkinetik, ATP, Zellatmung & Photosynthese'
	},
	{
		id: 'bio-stammbaum',
		label: 'Biologie: Stammbaumanalyse',
		subjectSlug: 'biologie',
		shortDesc: 'Interaktives Pedigree & Erbgang-Deduktion'
	},
	{
		id: 'bio-mensch',
		label: 'Biologie: Humanbiologie, Nerven & Immunsystem',
		subjectSlug: 'biologie',
		shortDesc: 'Kreislauf, Atmung, Organe, Nerven, Sinne & Immunabwehr'
	},
	{
		id: 'bio-oeko-evo',
		label: 'Biologie: Evolution & Ökologie',
		subjectSlug: 'biologie',
		shortDesc: 'Artbildung, Selektion, Hardy-Weinberg & Stoffkreisläufe'
	},
	{
		id: 'geschichte',
		label: 'Geschichte: Epochen & Quellenanalyse',
		subjectSlug: 'geschichte',
		shortDesc: 'Quellenanalyse, Revolutionen, Kriege & Schweizer Geschichte'
	},
	{
		id: 'geografie',
		label: 'Geografie: Systeme, Schweiz & Welt',
		subjectSlug: 'geografie',
		shortDesc: 'Plattentektonik, Klima, Schweiz, China & USA'
	},
	{
		id: 'deutsch',
		label: 'Deutsch: Literatur & Sprache',
		subjectSlug: 'deutsch',
		shortDesc: 'Epochen, Epik, Dramatik, Lyrik, Rhetorik & Schreiben'
	},
	{
		id: 'englisch',
		label: 'Englisch: Grammar, Writing & Skills',
		subjectSlug: 'englisch',
		shortDesc: 'Grammar C1, Reading, Academic Writing & Vocabulary'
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
