import { describe, expect, it } from 'vitest';
import { DRILL_FAMILIES } from './types';
import {
	canonicalDrillSubject,
	DRILL_CONTEXT_RULES,
	drillFamilyForChapter,
	normalizeDrillText,
	resolveDrillFamily
} from './context';

describe('drill context mapping (subject + chapter slug/title → family)', () => {
	const cases: Array<[string, string, string, string | null]> = [
		['mathematik', '02_Ableitungsregeln', 'Ableitungsregeln und Steigung', 'ableitung'],
		['mathematik', '03_Differentialrechnung', 'Differentialrechnung', 'ableitung'],
		[
			'mathematik',
			'03_Differentialrechnung_und_Kurvendiskussion',
			'Differentialrechnung und Kurvendiskussion',
			'kurve'
		],
		['mathematik', '04_Extremstellen', 'Extremstellen und Wendepunkte', 'kurve'],
		['mathematik', '05_Integralrechnung', 'Bestimmte Integrale und Stammfunktionen', 'integral'],
		['mathematik', '06_Vektorgeometrie', '3D-Vektoren und Skalarprodukt', 'vektor'],
		['mathematik', '07_Stochastik', 'Wahrscheinlichkeit und Binomialverteilung', 'stochastik'],
		['physik', '02_Mechanik', 'Mechanik: Kraft und Energie', 'physik-mech'],
		['physik', '03_Gravitation', 'Gravitation und Kepler', 'physik-mech'],
		['physik', '04_Optik', 'Optik und Wellen', 'physik-wellen'],
		['physik', '05_Radioaktivitaet', 'Atomphysik und radioaktiver Zerfall', 'physik-wellen'],
		['physik', '06_Induktion', 'Elektromagnetische Induktion', 'physik-wellen'],
		['chemie', '02_IUPAC', 'IUPAC-Nomenklatur organischer Verbindungen', 'chemie-iupac'],
		['chemie', '03_Saeuren', 'Säuren, Basen und pH-Werte', 'chemie-ph'],
		['chemie', '04_Puffer', 'Puffer und Henderson-Hasselbalch', 'chemie-ph'],
		['chemie', '05_Stoechiometrie', 'Stöchiometrie und Gasgesetz', 'chemie-stoech'],
		['chemie', '06_Bindungen', 'Chemische Bindungen', 'chemie-stoech'],
		['chemie', '07_Redox', 'Redoxreaktionen und Gleichgewicht', 'chemie-stoech'],
		['biologie', '02_Genetik', 'Genetik und Stammbaumanalyse', 'bio-stammbaum'],
		['biologie', '03_Meiose', 'Meiose und Vererbung', 'bio-stammbaum'],
		['biologie', '04_Proteinbiosynthese', 'Proteinbiosynthese', 'bio-stammbaum'],
		['biologie', '01_Zellbiologie', 'Zellbiologie und Biomembranen', null],
		['geschichte', '01_Revolution', 'Revolutionen', null],
		['geografie', '01_China', 'China', null],
		['deutsch', '01_Literatur', 'Literaturgeschichte', null],
		['englisch', '01_Text', 'Text analysis', null],
		['', '', '', null]
	];

	for (const [subjectSlug, chapterSlug, chapterTitle, expected] of cases) {
		it(`${subjectSlug || '(none)'} · ${chapterSlug || chapterTitle || '(empty)'} → ${expected ?? 'fallback'}`, () => {
			expect(drillFamilyForChapter(subjectSlug, chapterSlug, chapterTitle)).toBe(expected);
			expect(resolveDrillFamily({ subjectSlug, chapterSlug, chapterTitle })).toBe(expected);
		});
	}

	it('matches on slug alone or title alone, with umlauts and case folded', () => {
		expect(resolveDrillFamily({ subjectSlug: 'Mathematik', chapterSlug: 'Stochastik' })).toBe(
			'stochastik'
		);
		expect(resolveDrillFamily({ subjectSlug: 'CHEMIE', chapterTitle: 'Säuren & Puffer' })).toBe(
			'chemie-ph'
		);
		expect(resolveDrillFamily({ subjectSlug: 'physik', chapterTitle: 'Wellenlehre' })).toBe(
			'physik-wellen'
		);
		expect(normalizeDrillText('Stöchiometrie & Säuren')).toBe('stoechiometrie saeuren');
		expect(canonicalDrillSubject('mathe')).toBe('mathematik');
	});

	it('only references valid drill family ids', () => {
		const valid = new Set(DRILL_FAMILIES.map((f) => f.id));
		for (const rules of Object.values(DRILL_CONTEXT_RULES)) {
			for (const rule of rules) {
				expect(valid.has(rule.family)).toBe(true);
			}
		}
	});
});
