import { DRILL_FAMILIES, type DrillFamilyId, type DrillMeta } from './types';

export interface DrillContextInput {
	subjectSlug?: string | null;
	chapterSlug?: string | null;
	chapterTitle?: string | null;
}

interface ContextRule {
	family: DrillFamilyId;
	pattern: RegExp;
}

const SUBJECT_ALIASES: Record<string, string> = {
	mathematik: 'mathematik',
	mathe: 'mathematik',
	math: 'mathematik',
	mathematics: 'mathematik',
	physik: 'physik',
	physics: 'physik',
	chemie: 'chemie',
	chemistry: 'chemie',
	biologie: 'biologie',
	biology: 'biologie'
};

/**
 * Priority order matters when a chapter title mentions two topics:
 * e.g. "Säuren und Redox" maps to Stöchiometrie because Redox comes first in its rule list.
 */
export const DRILL_CONTEXT_RULES: Record<string, readonly ContextRule[]> = {
	mathematik: [
		{
			family: 'stochastik',
			pattern:
				/stochastik|wahrscheinlich|zufall|statistik|binomial|bayes|kombinatorik|verteilung|laplace/
		},
		{
			family: 'vektor',
			pattern:
				/vektor|skalarprodukt|kreuzprodukt|raumgeometrie|analytische geometrie|geraden? im raum|ebenen? im raum|orthogonal/
		},
		{
			family: 'integral',
			pattern: /integral|stammfunktion|flaecheninhalt|flaeche unter/
		},
		{
			family: 'kurve',
			pattern: /kurvendiskussion|kurve|extrem|wendepunkt|tangent|monoton|normale|graph/
		},
		{
			family: 'ableitung',
			pattern:
				/differential|ableitung|steigung|kettenregel|produktregel|quotientenregel|aenderungsrate/
		}
	],
	physik: [
		{
			family: 'physik-wellen',
			pattern:
				/optik|welle|wellen|schall|licht|photon|atom|kern|radioaktiv|zerfall|halbwertszeit|induktion|magnet|elektromagnet|quant|interferenz|brechung|linse|strahlung|schwingung|elektrizitaet|elektrisch|spannung|strom/
		},
		{
			family: 'physik-mech',
			pattern:
				/mechanik|kraft|energie|gravitation|bewegung|kinematik|dynamik|newton|kreisbewegung|kepler|arbeit|leistung|impuls|reibung|freier fall/
		}
	],
	chemie: [
		{
			family: 'chemie-iupac',
			pattern:
				/iupac|nomenklatur|benennung|kohlenwasserstoff|organische chemie|alkane|alkene|carbonsaeure/
		},
		{
			family: 'chemie-stoech',
			pattern:
				/stoech|stoch|mol\b|molare|molmasse|gasgesetz|bindung|redox|gleichgewicht|reaktion|ausbeute|konzentration|verduennung|stoffmenge|reaktionsgleichung/
		},
		{
			family: 'chemie-ph',
			pattern:
				/saeure|\bbase\b|\bbasen\b|\bph\b|puffer|loeslichkeit|loeslichkeitsprodukt|nernst|neutralisation|titration/
		}
	],
	biologie: [
		{
			family: 'bio-stammbaum',
			pattern:
				/genetik|stammbaum|erbgang|erblich|vererbung|meiose|mitose|proteinbiosynthese|dna|rna|mutation|transkription|translation|zellteilung|chromosom|allel|molekularbiologie/
		}
	]
};

export function normalizeDrillText(input: string): string {
	return input
		.toLowerCase()
		.replace(/ä/g, 'ae')
		.replace(/ö/g, 'oe')
		.replace(/ü/g, 'ue')
		.replace(/ß/g, 'ss')
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[^a-z0-9]+/g, ' ')
		.trim();
}

export function canonicalDrillSubject(subjectSlug: string | null | undefined): string | null {
	if (!subjectSlug) return null;
	return SUBJECT_ALIASES[normalizeDrillText(subjectSlug).replace(/\s+/g, '')] ?? null;
}

/**
 * Resolve the drill family matching a chapter's subject + slug/title.
 * Returns null for subjects without a family signal so callers can show the quiet /ueben fallback.
 */
export function resolveDrillFamily(input: DrillContextInput): DrillFamilyId | null {
	const subject = canonicalDrillSubject(input.subjectSlug);
	if (!subject) return null;
	const haystack = normalizeDrillText(
		[input.chapterSlug, input.chapterTitle].filter((v) => Boolean(v)).join(' ')
	);
	if (!haystack) return null;
	for (const rule of DRILL_CONTEXT_RULES[subject] ?? []) {
		if (rule.pattern.test(haystack)) return rule.family;
	}
	return null;
}

export function drillFamilyForChapter(
	subjectSlug: string | null | undefined,
	chapterSlug?: string | null,
	chapterTitle?: string | null
): DrillFamilyId | null {
	return resolveDrillFamily({ subjectSlug, chapterSlug, chapterTitle });
}

export function resolveDrillMeta(input: DrillContextInput): DrillMeta | null {
	const family = resolveDrillFamily(input);
	if (!family) return null;
	return DRILL_FAMILIES.find((fam) => fam.id === family) ?? null;
}
