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
	biology: 'biologie',
	geschichte: 'geschichte',
	history: 'geschichte',
	geografie: 'geografie',
	geographie: 'geografie',
	geography: 'geografie',
	deutsch: 'deutsch',
	german: 'deutsch',
	englisch: 'englisch',
	english: 'englisch'
};

/**
 * Priority order matters when a chapter title mentions two topics:
 * e.g. Chemie "Reaktionskinetik ... Gleichgewicht" maps to Gleichgewicht
 * and Biologie "Botanik, Sinnesorgane und Stammbaumanalyse" maps to Stammbaumanalyse.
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
			family: 'trigonometrie',
			pattern:
				/trigonometrie|sinus|kosinus|tangens|sinussatz|kosinussatz|einheitskreis|bogenmass|gradmass|\bwinkel\b|\bgrad\b/
		},
		{
			family: 'folgen',
			pattern:
				/\bfolge\b|\bfolgen\b|\breihe\b|\breihen\b|wachstum|arithmetisch|geometrisch|grenzwert|rekursiv|zins|abnahme/
		},
		{
			family: 'stereometrie',
			pattern:
				/stereometrie|planimetrie|beweis|volumen|oberflaeche|kegel|zylinder|pyramide|prisma|quader|kugel|pythagoras|aehnlich|kongruenz|flaecheninhalt|umfang/
		},
		{
			family: 'algebra',
			pattern:
				/algebra|gleichung|quadratisch|potenz|wurzel|bruch|ungleichung|gleichungssystem|faktorisier|exponentengesetz|binom|grundlagen/
		},
		{
			family: 'funktionen',
			pattern:
				/funktion|funktionsklasse|definitionsbereich|wertebereich|umkehrfunktion|verkettung|exponentialfunktion|logarithmusfunktion/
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
			family: 'chemie-atom',
			pattern:
				/atombau|orbital|periodensystem|\bpse\b|elektronegativitaet|isotop|elektronenkonfiguration|quantenzahl|molekuelgeometrie|vsepr|chemische bindung|ionenbindung|kovalente bindung|lewis/
		},
		{
			family: 'chemie-ph',
			pattern:
				/saeure|\bbase\b|\bbasen\b|\bph\b|puffer|loeslichkeit|loeslichkeitsprodukt|nernst|redox|elektrochemie|neutralisation|titration/
		},
		{
			family: 'chemie-gleichgewicht',
			pattern:
				/gleichgewicht|kinetik|energetik|reaktionsgeschwindigkeit|aktivierungsenergie|katalysator|le chatelier|enthalpie|exotherm|endotherm/
		},
		{
			family: 'chemie-iupac',
			pattern: /iupac|nomenklatur|benennung|kohlenwasserstoff|alkane|alkene|carbonsaeure/
		},
		{
			family: 'chemie-organik',
			pattern:
				/organisch|organische chemie|biomolekuel|kunststoff|makromolekul|isomer|stoffklasse|funktionelle gruppe|veresterung|markownikow|polymer|kohlenhydrat|aminosaeure|peptid/
		},
		{
			family: 'chemie-stoech',
			pattern:
				/stoech|stoch|mol\b|molare|molmasse|gasgesetz|reaktion|ausbeute|konzentration|verduennung|stoffmenge|reaktionsgleichung/
		}
	],
	biologie: [
		{
			family: 'bio-stammbaum',
			pattern:
				/genetik|stammbaum|erbgang|erblich|vererbung|meiose|mitose|proteinbiosynthese|dna|rna|mutation|transkription|translation|zellteilung|chromosom|allel|molekularbiologie/
		},
		{
			family: 'bio-zelle',
			pattern:
				/zellbiolog|\bzelle\b|\bzellen\b|biomembran|organell|prokaryot|eukaryot|mikroskop|osmose|diffusion|endosymbiose|zellwand|chloroplast|mitochond/
		},
		{
			family: 'bio-stoffwechsel',
			pattern:
				/enzym|stoffwechsel|glykolyse|citratzyklus|zellatmung|photosynthese|fotosynthese|gaerung|anaerob|aerob|\batp\b/
		},
		{
			family: 'bio-mensch',
			pattern:
				/humanbiolog|kreislauf|blut|herz|verdauung|niere|nervensystem|\bnerv\b|sinnesorgan|hormon|immun|gesundheit|infektion|impf|allerg|\bauge\b|\bohr\b|atmung/
		},
		{
			family: 'bio-oeko-evo',
			pattern:
				/evolution|artbildung|selektion|hardy|oekolog|oekosystem|stoffkreislauf|stoffkreislaeufe|nahrungsnetz|nahrungskette|biosphaere|populations|sukzession/
		}
	],
	geschichte: [
		{
			family: 'geschichte',
			pattern:
				/geschichte|quelle|quellenanalyse|aufklaerung|revolution|industrialisierung|schweiz|1798|1848|imperialismus|weltkrieg|zwischenkriegszeit|totalitarismus|holocaust|kalter krieg|dekolonisation|zeitgeschichte|integration|globalisierung|methodik|kongress/
		}
	],
	geografie: [
		{
			family: 'geografie',
			pattern:
				/geografie|plattentektonik|vulkan|geomorphologie|atmosphaere|wetter|klima|hydrologie|gletscher|naturgefahr|bevoelkerung|demografie|urbanisierung|siedlung|raumplanung|wirtschaft|globalisierung|ressourcen|schweiz|china|usa|bodenkunde|geologie|atlas/
		}
	],
	deutsch: [
		{
			family: 'deutsch',
			pattern:
				/literatur|epoche|epik|erzaehltext|dramatik|dramentheorie|szenenanalyse|lyrik|gedicht|stilmittel|schreibform|eroerterung|essay|textanalyse|sprachreflexion|rhetorik|stilistik|muendliche|lektuere/
		}
	],
	englisch: [
		{
			family: 'englisch',
			pattern:
				/english|grammar|reading|comprehension|text analysis|academic|writing|essay|comment|summary|vocabulary|idiom|collocation|literary|oral|exam|reading list/
		}
	]
};

/** Guaranteed fallback family per canonical subject (so every live chapter resolves). */
export const DRILL_SUBJECT_FALLBACKS: Record<string, DrillFamilyId> = {
	mathematik: 'algebra',
	physik: 'physik-mech',
	chemie: 'chemie-stoech',
	biologie: 'bio-zelle',
	geschichte: 'geschichte',
	geografie: 'geografie',
	deutsch: 'deutsch',
	englisch: 'englisch'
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
 * Every known subject falls back to a genuinely relevant family, so the embedded
 * ChapterDrill never hits a dead end for any of the 69 live chapters.
 * Returns null only for unknown/missing subjects.
 */
export function resolveDrillFamily(input: DrillContextInput): DrillFamilyId | null {
	const subject = canonicalDrillSubject(input.subjectSlug);
	if (!subject) return null;
	const haystack = normalizeDrillText(
		[input.chapterSlug, input.chapterTitle].filter((v) => Boolean(v)).join(' ')
	);
	if (haystack) {
		for (const rule of DRILL_CONTEXT_RULES[subject] ?? []) {
			if (rule.pattern.test(haystack)) return rule.family;
		}
	}
	return DRILL_SUBJECT_FALLBACKS[subject] ?? null;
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
