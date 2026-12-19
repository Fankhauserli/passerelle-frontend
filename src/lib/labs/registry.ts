import type { LabMeta, LabSubjectSlug } from './types';

export const LAB_REGISTRY: LabMeta[] = [
	{
		id: 'vec3d',
		title: 'Vektorgeometrie im Raum',
		subject: 'mathematik',
		kind: '3d',
		summary:
			'Interaktive 3D-Darstellung von Vektoren a, b, Kreuzprodukt a × b, Zwischenwinkel und optionaler Ebene E mit Live-Berechnungen.',
		chapterSlugs: ['05_Vektorgeometrie_im_Raum'],
		examHint: 'Skalarprodukt, Kreuzprodukt, Flächeninhalt des Parallelogramms & Normalenform.'
	},
	{
		id: 'calculus-plot',
		title: 'Kurvendiskussion & Integral',
		subject: 'mathematik',
		kind: '2d',
		summary:
			"Funktionsklassen f(x), erste und zweite Ableitung f'(x), f''(x), beweglicher Tangentenpunkt x₀ und schattiertes bestimmtes Integral [a, b].",
		chapterSlugs: [
			'02_Funktionen_und_Funktionsklassen',
			'03_Differentialrechnung_und_Kurvendiskussion',
			'04_Integralrechnung_und_Flaechen'
		],
		examHint:
			'Extremstellen, Wendepunkte, Tangentengleichung und Hauptsatz der Differential- & Integralrechnung.'
	},
	{
		id: 'stochastik-dist',
		title: 'Binomial- & Normalverteilung',
		subject: 'mathematik',
		kind: '2d',
		summary:
			'Diskretes Histogramm B(n, p) mit Normalapproximation N(μ, σ), Laplace-Bedingung und kumulativer Wahrscheinlichkeit P(X ≤ k).',
		chapterSlugs: ['07_Stochastik_Kombinatorik_und_Wahrscheinlichkeit'],
		examHint:
			'Erwartungswert μ = np, Standardabweichung σ = √(np(1−p)) und Laplace-Bedingung σ > 3.'
	},
	{
		id: 'lorentz-3d',
		title: 'Lorentzkraft & Bahnkurve',
		subject: 'physik',
		kind: '3d',
		summary:
			'Geladenes Teilchen im homogenen Magnetfeld B: Live-Vektoren v, B, F = q(v × B) und resultierende Schrauben- bzw. Kreisbahn.',
		chapterSlugs: [
			'04_Elektrostatik_und_Elektrischer_Strom',
			'05_Magnetismus_und_Elektromagnetische_Induktion'
		],
		examHint:
			'Drei-Finger-Regel (Rechte Hand für positive, Linke für negative Ladungen) & Zyklotronradius r = mv/(|q|B).'
	},
	{
		id: 'wave-optics',
		title: 'Doppelspalt & Wellenoptik',
		subject: 'physik',
		kind: '2d',
		summary:
			'Echtzeit-Interferenzmuster am Doppelspalt mit Intensitätsprofil I(y), Wellenlänge λ, Spaltabstand d und Schirmabstand L.',
		chapterSlugs: ['06_Schwingungen_Wellen_und_Akustik', '07_Geometrische_und_Wellenoptik'],
		examHint: 'Konstruktive Maxima bei Δs = k·λ, Abstand benachbarter Maxima Δy ≈ λ·L/d.'
	},
	{
		id: 'vsepr-3d',
		title: 'VSEPR-Molekülgeometrie',
		subject: 'chemie',
		kind: '3d',
		summary:
			'Drehbare 3D-Modelle von CH₄, H₂O, NH₃, CO₂, BF₃ und SF₆ inklusive Bindungswinkeln, freien Elektronenpaaren und Dipolvektor.',
		chapterSlugs: ['02_Chemische_Bindungen_und_Molekuelgeometrie'],
		examHint:
			'Elektronenpaarabstossung bestimmt Raumstruktur; Symmetrie entscheidet über Gesamtdipol.'
	},
	{
		id: 'titration-lab',
		title: 'Säure-Base-Titration',
		subject: 'chemie',
		kind: '2d',
		summary:
			'Starke und schwache Säure-Base-Titrationskurven mit Pufferbereich (pH = pKs), Äquivalenzpunkt und Indikator-Farbstreifen.',
		chapterSlugs: ['05_Saeuren_Basen_pH_und_Puffer'],
		examHint: 'Am Halbäquivalenzpunkt gilt pH = pKs; Wahl des Indikators nach Umschlagbereich.'
	},
	{
		id: 'cell-3d',
		title: 'Tier- & Pflanzenzelle 3D',
		subject: 'biologie',
		kind: '3d',
		summary:
			'Umschaltbares 3D-Zellmodell (Eukaryoten) mit auswählbaren Organellen, Aufbauhinweisen und gezielten Passerelle-Prüfungsnotizen.',
		chapterSlugs: ['01_Zellbiologie_und_Biomembranen'],
		examHint: 'Pflanzenzelle zusätzlich mit Zellwand, Chloroplasten und grosser Zentralvakuole.'
	},
	{
		id: 'dna-3d',
		title: 'DNA-Doppelhelix & Expression',
		subject: 'biologie',
		kind: '3d',
		summary:
			"Drehbare DNA-Doppelhelix mit A–T / G–C Basenpaarung, antiparallelen 5'→3'-Strängen und Live-Transkription (DNA → mRNA → Aminosäure).",
		chapterSlugs: [
			'03_Molekulargenetik_und_Proteinbiosynthese',
			'04_Klassische_Genetik_Meiose_und_Gentechnik'
		],
		examHint:
			"A–T: 2 Wasserstoffbrücken; G–C: 3 Wasserstoffbrücken. Codogener Strang 3'→5' → mRNA 5'→3'."
	},
	{
		id: 'bio-sim',
		title: 'Aktionspotential & Räuber-Beute',
		subject: 'biologie',
		kind: '2d',
		summary:
			'Umschaltbarer Simulator für das neuronale Aktionspotential (Membranpotential & Na⁺/K⁺-Leitfähigkeit) sowie das Lotka-Volterra-Modell.',
		chapterSlugs: [
			'06_Nervensystem_Sinnesorgane_und_Hormonsystem',
			'09_Oekologie_und_Stoffkreislaeufe'
		],
		examHint:
			'Alles-oder-Nichts-Prinzip ab Schwellenwert (~−55 mV); phasenverschobene Räuber-Beute-Zyklen.'
	},
	{
		id: 'globe-3d',
		title: 'Erde: Tektonik, Wind & Fokus 2027',
		subject: 'geografie',
		kind: '3d',
		summary:
			'Interaktiver Globus mit vereinfachten Plattengrenzen, Passat-/Westwindgürteln (Hadley & Coriolis) sowie klickbaren Regionen China 2027, USA & Schweiz.',
		chapterSlugs: [
			'01_Plattentektonik_Vulkanismus_und_Geomorphologie',
			'02_Atmosphaere_Wetter_und_Klimazonen',
			'08_Regionalgeografie_China_2027_und_USA'
		],
		examHint:
			'Regionalgeografie Sommersession 2027 Schwerpunkt: China im Vergleich zu USA & Schweiz.'
	},
	{
		id: 'epoch-timeline',
		title: 'Epochen-Synchronachse 1789–2027',
		subject: 'geschichte',
		kind: '2d',
		summary:
			'Synchronisierte Zeitachse aus Schweizer/Weltgeschichte und deutschen Literaturepochen mit interaktivem Filter und Detailansicht.',
		chapterSlugs: [
			'02_Aufklaerung_und_Franzoesische_Revolution',
			'03_Industrialisierung_und_Soziale_Frage',
			'04_Schweizer_Geschichte_1848_und_Moderne_Schweiz',
			'05_Imperialismus_und_Erster_Weltkrieg',
			'06_Zwischenkriegszeit_und_Totalitarismus',
			'07_Zweiter_Weltkrieg_und_Holocaust',
			'08_Kalter_Krieg_und_Dekolonisation',
			'09_Zeitgeschichte_Europa_und_Globalisierung',
			'01_Literaturgeschichte_Epochen_Ueberblick'
		],
		examHint:
			'Verknüpfe historische Umbrüche (1848, 1914, 1945) direkt mit literarischen Strömungen.'
	}
];

function normalizeChapterKey(input: string): string {
	const clean = input.trim().replace(/\\/g, '/').replace(/\.md$/i, '');
	const parts = clean.split('/');
	const last = parts[parts.length - 1] ?? clean;
	return last
		.toLowerCase()
		.replace(/ä/g, 'ae')
		.replace(/ö/g, 'oe')
		.replace(/ü/g, 'ue')
		.replace(/ß/g, 'ss')
		.replace(/[^a-z0-9]+/g, '_')
		.replace(/^_+|_+$/g, '');
}

const LAB_BY_ID = new Map(LAB_REGISTRY.map((lab) => [lab.id, lab]));

export function getLabById(id: string | null | undefined): LabMeta | undefined {
	if (!id) return undefined;
	return LAB_BY_ID.get(id.trim());
}

export function getLabsForChapter(slug: string | null | undefined): LabMeta[] {
	if (!slug) return [];
	const targetKey = normalizeChapterKey(slug);
	return LAB_REGISTRY.filter((lab) =>
		lab.chapterSlugs.some((candidate) => {
			const cKey = normalizeChapterKey(candidate);
			return cKey === targetKey || targetKey.endsWith(cKey) || cKey.endsWith(targetKey);
		})
	);
}

export function getLabsForSubject(subject: LabSubjectSlug | string | null | undefined): LabMeta[] {
	if (!subject) return [];
	const key = subject.toLowerCase();
	if (key === 'deutsch') {
		return LAB_REGISTRY.filter((lab) => lab.subject === 'deutsch' || lab.id === 'epoch-timeline');
	}
	return LAB_REGISTRY.filter((lab) => lab.subject === key);
}
