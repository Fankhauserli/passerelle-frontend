import { describe, expect, it } from 'vitest';
import { DRILL_FAMILIES, type DrillFamilyId } from './types';
import {
	canonicalDrillSubject,
	DRILL_CONTEXT_RULES,
	DRILL_SUBJECT_FALLBACKS,
	drillFamilyForChapter,
	normalizeDrillText,
	resolveDrillFamily
} from './context';
import { DRILL_SUBJECT_GROUPS, DRILL_FAMILY_BY_ID, familyShortLabel } from './groups';

export const LIVE_CHAPTERS: Array<
	[subject: string, slug: string, title: string, expected: DrillFamilyId]
> = [
	[
		'mathematik',
		'01_Algebra_Gleichungen_und_Grundlagen',
		'01 Algebra, Gleichungen und Grundlagen',
		'algebra'
	],
	[
		'mathematik',
		'02_Funktionen_und_Funktionsklassen',
		'02 Funktionen und Funktionsklassen',
		'funktionen'
	],
	[
		'mathematik',
		'03_Differentialrechnung_und_Kurvendiskussion',
		'03 Differentialrechnung und Kurvendiskussion',
		'ableitung'
	],
	['mathematik', '04_Integralrechnung_und_Flaechen', '04 Integralrechnung und Flächen', 'integral'],
	['mathematik', '05_Vektorgeometrie_im_Raum', '05 Vektorgeometrie im Raum', 'vektor'],
	[
		'mathematik',
		'06_Trigonometrie_und_Geometrie',
		'06 Trigonometrie und Geometrie',
		'trigonometrie'
	],
	[
		'mathematik',
		'07_Stochastik_Kombinatorik_und_Wahrscheinlichkeit',
		'07 Stochastik, Kombinatorik und Wahrscheinlichkeit',
		'stochastik'
	],
	['mathematik', '08_Folgen_Reihen_und_Wachstum', '08 Folgen, Reihen und Wachstum', 'folgen'],
	[
		'mathematik',
		'09_Stereometrie_Planimetrie_und_Beweise',
		'09 Stereometrie, Planimetrie und Beweise',
		'stereometrie'
	],
	[
		'physik',
		'01_Kinematik_und_Dynamik_Mechanik',
		'01 Kinematik und Dynamik (Mechanik)',
		'physik-mech'
	],
	[
		'physik',
		'02_Arbeit_Energie_Impuls_und_Drehbewegung',
		'02 Arbeit, Energie, Impuls, Drehbewegung und Hydrostatik',
		'physik-mech'
	],
	['physik', '03_Thermodynamik_und_Waermelehre', '03 Thermodynamik und Wärmelehre', 'physik-mech'],
	[
		'physik',
		'04_Elektrostatik_und_Elektrischer_Strom',
		'04 Elektrostatik und Elektrischer Strom',
		'physik-wellen'
	],
	[
		'physik',
		'05_Magnetismus_und_Elektromagnetische_Induktion',
		'05 Magnetismus und Elektromagnetische Induktion',
		'physik-wellen'
	],
	[
		'physik',
		'06_Schwingungen_Wellen_und_Akustik',
		'06 Schwingungen, Wellen und Akustik',
		'physik-wellen'
	],
	['physik', '07_Geometrische_und_Wellenoptik', '07 Geometrische und Wellenoptik', 'physik-wellen'],
	[
		'physik',
		'08_Atom_Kernphysik_und_Radioaktivitaet',
		'08 Atom-, Kernphysik und Radioaktivität',
		'physik-wellen'
	],
	[
		'physik',
		'09_Kreisbewegung_Gravitation_Hydrostatik_und_Quanten',
		'09 Kreisbewegung, Gravitation, Hydrostatik und Quanten',
		'physik-wellen'
	],
	[
		'chemie',
		'01_Atombau_Orbitalmodell_und_PSE',
		'Atombau, Orbitalmodell und Periodensystem (PSE)',
		'chemie-atom'
	],
	[
		'chemie',
		'02_Chemische_Bindungen_und_Molekuelgeometrie',
		'Chemische Bindungen und Molekülgeometrie',
		'chemie-atom'
	],
	[
		'chemie',
		'03_Stoechiometrie_und_Chemische_Reaktionen',
		'Stöchiometrie und Chemische Reaktionen',
		'chemie-stoech'
	],
	[
		'chemie',
		'04_Reaktionskinetik_Energetik_und_Gleichgewicht',
		'Reaktionskinetik, Energetik und Chemisches Gleichgewicht',
		'chemie-gleichgewicht'
	],
	[
		'chemie',
		'05_Saeuren_Basen_pH_und_Puffer',
		'Säuren, Basen, pH-Berechnungen und Puffersysteme',
		'chemie-ph'
	],
	[
		'chemie',
		'06_Redoxreaktionen_und_Elektrochemie',
		'Redoxreaktionen und Elektrochemie',
		'chemie-ph'
	],
	[
		'chemie',
		'07_Organische_Chemie_Stoffklassen_und_Reaktionen',
		'Organische Chemie: Stoffklassen, Isomerie und Reaktionen',
		'chemie-organik'
	],
	[
		'chemie',
		'08_Biomolekuele_und_Kunststoffe',
		'Biomoleküle und Kunststoffe (Makromoleküle)',
		'chemie-organik'
	],
	[
		'chemie',
		'09_IUPAC_Reaktionsmechanismen_und_Quantitative_Analytik',
		'09 IUPAC, Reaktionsmechanismen und Quantitative Analytik',
		'chemie-iupac'
	],
	['biologie', '01_Zellbiologie_und_Biomembranen', '01 Zellbiologie und Biomembranen', 'bio-zelle'],
	[
		'biologie',
		'02_Enzyme_und_Stoffwechsel_Atmung_Photosynthese',
		'02 Enzyme und Stoffwechsel (Atmung & Photosynthese)',
		'bio-stoffwechsel'
	],
	[
		'biologie',
		'03_Molekulargenetik_und_Proteinbiosynthese',
		'03 Molekulargenetik und Proteinbiosynthese',
		'bio-stammbaum'
	],
	[
		'biologie',
		'04_Klassische_Genetik_Meiose_und_Gentechnik',
		'04 Klassische Genetik, Meiose und Gentechnik',
		'bio-stammbaum'
	],
	[
		'biologie',
		'05_Humanbiologie_Kreislauf_Atmung_Verdauung',
		'05 Humanbiologie: Kreislauf, Atmung, Verdauung und Niere',
		'bio-mensch'
	],
	[
		'biologie',
		'06_Nervensystem_Sinnesorgane_und_Hormonsystem',
		'06 Nervensystem, Sinnesorgane und Hormonsystem',
		'bio-mensch'
	],
	['biologie', '07_Immunsystem_und_Gesundheit', '07 Immunsystem und Gesundheit', 'bio-mensch'],
	[
		'biologie',
		'08_Evolutionsbiologie_und_Artbildung',
		'08 Evolutionsbiologie und Artbildung',
		'bio-oeko-evo'
	],
	[
		'biologie',
		'09_Oekologie_und_Stoffkreislaeufe',
		'09 Ökologie und Stoffkreisläufe',
		'bio-oeko-evo'
	],
	[
		'biologie',
		'10_Botanik_Sinnesorgane_und_Stammbaumanalyse',
		'10 Botanik, Sinnesorgane und Stammbaumanalyse',
		'bio-stammbaum'
	],
	[
		'geschichte',
		'01_Historische_Methodik_und_Quellenanalyse',
		'Historische Methodik und Quellenanalyse',
		'geschichte'
	],
	[
		'geschichte',
		'02_Aufklaerung_und_Franzoesische_Revolution',
		'Aufklärung, Französische Revolution und Wiener Kongress',
		'geschichte'
	],
	[
		'geschichte',
		'03_Industrialisierung_und_Soziale_Frage',
		'Industrialisierung und Soziale Frage',
		'geschichte'
	],
	[
		'geschichte',
		'04_Schweizer_Geschichte_1848_und_Moderne_Schweiz',
		'Schweizer Geschichte: Von 1798 über 1848 zur modernen Schweiz',
		'geschichte'
	],
	[
		'geschichte',
		'05_Imperialismus_und_Erster_Weltkrieg',
		'Imperialismus und Erster Weltkrieg',
		'geschichte'
	],
	[
		'geschichte',
		'06_Zwischenkriegszeit_und_Totalitarismus',
		'Zwischenkriegszeit und Totalitarismus (1918–1939)',
		'geschichte'
	],
	[
		'geschichte',
		'07_Zweiter_Weltkrieg_und_Holocaust',
		'Zweiter Weltkrieg und Holocaust (1939–1945)',
		'geschichte'
	],
	[
		'geschichte',
		'08_Kalter_Krieg_und_Dekolonisation',
		'Kalter Krieg und Dekolonisation (1945–1991)',
		'geschichte'
	],
	[
		'geschichte',
		'09_Zeitgeschichte_Europa_und_Globalisierung',
		'Zeitgeschichte, Europäische Integration und Globalisierung (ab 1950/1991)',
		'geschichte'
	],
	[
		'geschichte',
		'10_Originalquellen_und_Quellenanalyse_Training',
		'10 Originalquellen und Quellenanalyse Training',
		'geschichte'
	],
	[
		'geografie',
		'01_Plattentektonik_Vulkanismus_und_Geomorphologie',
		'01 Plattentektonik, Vulkanismus und Geomorphologie',
		'geografie'
	],
	[
		'geografie',
		'02_Atmosphaere_Wetter_und_Klimazonen',
		'02 Atmosphäre, Wetter und Klimazonen',
		'geografie'
	],
	[
		'geografie',
		'03_Hydrologie_Gletscher_und_Naturgefahren',
		'03 Hydrologie, Gletscher und Naturgefahren',
		'geografie'
	],
	[
		'geografie',
		'04_Bevoelkerungsgeografie_und_Demografie',
		'04 Bevölkerungsgeografie und Demografie',
		'geografie'
	],
	[
		'geografie',
		'05_Urbanisierung_Siedlungs_und_Raumplanung',
		'05 Urbanisierung, Siedlungs- und Raumplanung',
		'geografie'
	],
	[
		'geografie',
		'06_Wirtschaftsgeografie_Globalisierung_und_Ressourcen',
		'06 Wirtschaftsgeografie, Globalisierung und Ressourcen',
		'geografie'
	],
	['geografie', '07_Geografie_der_Schweiz', '07 Geografie der Schweiz', 'geografie'],
	[
		'geografie',
		'08_Regionalgeografie_China_2027_und_USA',
		'08 Regionalgeografie: China (Sommer 2027) & USA (Winter 2027)',
		'geografie'
	],
	[
		'geografie',
		'09_Bodenkunde_Geologie_Schweiz_und_Atlas_Praxis',
		'09 Bodenkunde, Geologie Schweiz und Atlas-Praxis',
		'geografie'
	],
	[
		'deutsch',
		'01_Literaturgeschichte_Epochen_Ueberblick',
		'Literaturgeschichte: Epochen im Überblick',
		'deutsch'
	],
	['deutsch', '02_Epik_Analyse_von_Erzaehltexten', 'Epik: Analyse von Erzähltexten', 'deutsch'],
	[
		'deutsch',
		'03_Dramatik_Dramentheorie_und_Szenenanalyse',
		'Dramatik: Dramentheorie und Szenenanalyse',
		'deutsch'
	],
	[
		'deutsch',
		'04_Lyrik_Gedichtanalyse_und_Stilmittel',
		'Lyrik: Gedichtanalyse und Stilmittel',
		'deutsch'
	],
	[
		'deutsch',
		'05_Schreibformen_Eroerterung_Essay_und_Textanalyse',
		'Schreibformen: Erörterung, Essay und Textanalyse',
		'deutsch'
	],
	[
		'deutsch',
		'06_Sprachreflexion_Rhetorik_und_Stilistik',
		'Sprachreflexion, Rhetorik und Stilistik',
		'deutsch'
	],
	[
		'deutsch',
		'07_Muendliche_Pruefung_und_Lektuereliste_2027',
		'Mündliche Prüfung und Lektüreliste 2027',
		'deutsch'
	],
	[
		'englisch',
		'01_Advanced_Grammar_C1_Reference',
		'01 Advanced Grammar (C1 Reference)',
		'englisch'
	],
	[
		'englisch',
		'02_Reading_Comprehension_and_Text_Analysis',
		'02 Reading Comprehension & Text Analysis',
		'englisch'
	],
	[
		'englisch',
		'03_Academic_Writing_Essay_Comment_Summary',
		'03 Academic Writing: Essay, Comment & Summary',
		'englisch'
	],
	[
		'englisch',
		'04_Vocabulary_Idioms_and_Collocations',
		'04 Vocabulary, Idioms & Collocations (C1)',
		'englisch'
	],
	['englisch', '05_Literary_Analysis_in_English', '05 Literary Analysis in English', 'englisch'],
	['englisch', '06_Oral_Exam_and_Reading_List_2027', '06 Oral Exam & Reading List 2027', 'englisch']
];

describe('drill context mapping (subject + chapter slug/title → family)', () => {
	const cases: Array<[string, string, string, string | null]> = [
		['mathematik', '02_Ableitungsregeln', 'Ableitungsregeln und Steigung', 'ableitung'],
		['mathematik', '03_Differentialrechnung', 'Differentialrechnung', 'ableitung'],
		[
			'mathematik',
			'03_Differentialrechnung_und_Kurvendiskussion',
			'Differentialrechnung und Kurvendiskussion',
			'ableitung'
		],
		['mathematik', '03_Kurvendiskussion', 'Kurvendiskussion und Tangenten', 'kurve'],
		['mathematik', '04_Extremstellen', 'Extremstellen und Wendepunkte', 'kurve'],
		['mathematik', '05_Integralrechnung', 'Bestimmte Integrale und Stammfunktionen', 'integral'],
		['mathematik', '06_Vektorgeometrie', '3D-Vektoren und Skalarprodukt', 'vektor'],
		['mathematik', '07_Stochastik', 'Wahrscheinlichkeit und Binomialverteilung', 'stochastik'],
		['mathematik', '01_Algebra', 'Algebra und Gleichungen', 'algebra'],
		['mathematik', '02_Funktionen', 'Funktionen und Funktionsklassen', 'funktionen'],
		['mathematik', '06_Trigonometrie', 'Trigonometrie und Geometrie', 'trigonometrie'],
		['mathematik', '08_Folgen', 'Folgen, Reihen und Wachstum', 'folgen'],
		['mathematik', '09_Stereometrie', 'Stereometrie, Planimetrie und Beweise', 'stereometrie'],
		['physik', '02_Mechanik', 'Mechanik: Kraft und Energie', 'physik-mech'],
		['physik', '03_Gravitation', 'Gravitation und Kepler', 'physik-mech'],
		['physik', '04_Optik', 'Optik und Wellen', 'physik-wellen'],
		['physik', '05_Radioaktivitaet', 'Atomphysik und radioaktiver Zerfall', 'physik-wellen'],
		['physik', '06_Induktion', 'Elektromagnetische Induktion', 'physik-wellen'],
		['chemie', '01_Atombau', 'Atombau, Orbitalmodell und PSE', 'chemie-atom'],
		['chemie', '02_Bindungen', 'Chemische Bindungen und Molekülgeometrie', 'chemie-atom'],
		['chemie', '02_IUPAC', 'IUPAC-Nomenklatur organischer Verbindungen', 'chemie-iupac'],
		['chemie', '03_Saeuren', 'Säuren, Basen und pH-Werte', 'chemie-ph'],
		['chemie', '04_Puffer', 'Puffer und Henderson-Hasselbalch', 'chemie-ph'],
		['chemie', '04_Gleichgewicht', 'Reaktionskinetik und Gleichgewicht', 'chemie-gleichgewicht'],
		['chemie', '05_Stoechiometrie', 'Stöchiometrie und Gasgesetz', 'chemie-stoech'],
		['chemie', '06_Bindungen', 'Chemische Bindungen', 'chemie-atom'],
		['chemie', '06_Redox', 'Redoxreaktionen und Elektrochemie', 'chemie-ph'],
		['chemie', '07_Organik', 'Organische Chemie: Stoffklassen und Reaktionen', 'chemie-organik'],
		['chemie', '08_Biomolekuele', 'Biomoleküle und Kunststoffe', 'chemie-organik'],
		['biologie', '02_Genetik', 'Genetik und Stammbaumanalyse', 'bio-stammbaum'],
		['biologie', '03_Meiose', 'Meiose und Vererbung', 'bio-stammbaum'],
		['biologie', '04_Proteinbiosynthese', 'Proteinbiosynthese', 'bio-stammbaum'],
		['biologie', '01_Zellbiologie', 'Zellbiologie und Biomembranen', 'bio-zelle'],
		['biologie', '02_Enzyme', 'Enzyme und Stoffwechsel', 'bio-stoffwechsel'],
		[
			'biologie',
			'05_Humanbiologie',
			'Humanbiologie: Kreislauf, Atmung, Verdauung und Niere',
			'bio-mensch'
		],
		['biologie', '06_Nervensystem', 'Nervensystem, Sinnesorgane und Hormonsystem', 'bio-mensch'],
		['biologie', '07_Immunsystem', 'Immunsystem und Gesundheit', 'bio-mensch'],
		['biologie', '08_Evolution', 'Evolutionsbiologie und Artbildung', 'bio-oeko-evo'],
		['biologie', '09_Oekologie', 'Ökologie und Stoffkreisläufe', 'bio-oeko-evo'],
		['biologie', '10_Botanik', 'Botanik, Sinnesorgane und Stammbaumanalyse', 'bio-stammbaum'],
		['geschichte', '01_Revolution', 'Revolutionen', 'geschichte'],
		['geografie', '01_China', 'China', 'geografie'],
		['deutsch', '01_Literatur', 'Literaturgeschichte', 'deutsch'],
		['englisch', '01_Text', 'Text analysis', 'englisch'],
		['', '', '', null]
	];

	for (const [subjectSlug, chapterSlug, chapterTitle, expected] of cases) {
		it(`${subjectSlug || '(none)'} · ${chapterSlug || chapterTitle || '(empty)'} → ${expected ?? 'fallback'}`, () => {
			expect(drillFamilyForChapter(subjectSlug, chapterSlug, chapterTitle)).toBe(expected);
			expect(resolveDrillFamily({ subjectSlug, chapterSlug, chapterTitle })).toBe(expected);
		});
	}

	it('maps all 69 live chapters to a non-null, expected drill family (69/69 coverage)', () => {
		expect(LIVE_CHAPTERS).toHaveLength(69);
		const counts: Record<string, { total: number; mapped: number }> = {};
		for (const [subject, slug, title, expected] of LIVE_CHAPTERS) {
			const resolved = resolveDrillFamily({
				subjectSlug: subject,
				chapterSlug: slug,
				chapterTitle: title
			});
			expect(resolved, `${subject} · ${slug}`).toBe(expected);
			expect(resolved, `${subject} · ${slug}`).not.toBeNull();
			expect(
				resolveDrillFamily({ subjectSlug: subject, chapterSlug: slug }),
				`${subject} slug-only ${slug}`
			).toBe(expected);
			expect(
				resolveDrillFamily({ subjectSlug: subject, chapterTitle: title }),
				`${subject} title-only ${slug}`
			).toBe(expected);
			counts[subject] ??= { total: 0, mapped: 0 };
			counts[subject].total++;
			if (resolved) counts[subject].mapped++;
		}
		expect(counts).toEqual({
			mathematik: { total: 9, mapped: 9 },
			physik: { total: 9, mapped: 9 },
			chemie: { total: 9, mapped: 9 },
			biologie: { total: 10, mapped: 10 },
			geschichte: { total: 10, mapped: 10 },
			geografie: { total: 9, mapped: 9 },
			deutsch: { total: 7, mapped: 7 },
			englisch: { total: 6, mapped: 6 }
		});
	});

	it('maps Differentialrechnung to ableitung and uses 26 distinct families across the 69 chapters', () => {
		// Mathematik has 10 families but only 9 live chapters, so at most 9 math families
		// can appear in embedded mappings; `ableitung` is now used and `kurve` remains
		// reachable for explicit Kurvendiskussion-only chapter titles (tested above).
		expect(
			resolveDrillFamily({
				subjectSlug: 'mathematik',
				chapterSlug: '03_Differentialrechnung_und_Kurvendiskussion',
				chapterTitle: '03 Differentialrechnung und Kurvendiskussion'
			})
		).toBe('ableitung');
		const used = new Set(
			LIVE_CHAPTERS.map(([subject, slug, title]) =>
				resolveDrillFamily({ subjectSlug: subject, chapterSlug: slug, chapterTitle: title })
			)
		);
		expect(used.has('ableitung')).toBe(true);
		expect(used.size).toBe(26);
	});

	it('applies sensible specific mappings for the previously unmapped chapters', () => {
		expect(
			resolveDrillFamily({
				subjectSlug: 'biologie',
				chapterSlug: '01_Zellbiologie_und_Biomembranen'
			})
		).toBe('bio-zelle');
		expect(
			resolveDrillFamily({
				subjectSlug: 'biologie',
				chapterSlug: '02_Enzyme_und_Stoffwechsel_Atmung_Photosynthese'
			})
		).toBe('bio-stoffwechsel');
		expect(
			resolveDrillFamily({
				subjectSlug: 'mathematik',
				chapterSlug: '01_Algebra_Gleichungen_und_Grundlagen'
			})
		).toBe('algebra');
		expect(
			resolveDrillFamily({
				subjectSlug: 'mathematik',
				chapterSlug: '02_Funktionen_und_Funktionsklassen'
			})
		).toBe('funktionen');
		expect(
			resolveDrillFamily({
				subjectSlug: 'mathematik',
				chapterSlug: '06_Trigonometrie_und_Geometrie'
			})
		).toBe('trigonometrie');
		expect(
			resolveDrillFamily({
				subjectSlug: 'mathematik',
				chapterSlug: '08_Folgen_Reihen_und_Wachstum'
			})
		).toBe('folgen');
		expect(
			resolveDrillFamily({
				subjectSlug: 'mathematik',
				chapterSlug: '09_Stereometrie_Planimetrie_und_Beweise'
			})
		).toBe('stereometrie');
		expect(
			resolveDrillFamily({ subjectSlug: 'chemie', chapterSlug: '01_Atombau_Orbitalmodell_und_PSE' })
		).toBe('chemie-atom');
		expect(
			resolveDrillFamily({
				subjectSlug: 'chemie',
				chapterSlug: '02_Chemische_Bindungen_und_Molekuelgeometrie'
			})
		).toBe('chemie-atom');
		expect(
			resolveDrillFamily({
				subjectSlug: 'chemie',
				chapterSlug: '04_Reaktionskinetik_Energetik_und_Gleichgewicht'
			})
		).toBe('chemie-gleichgewicht');
		expect(
			resolveDrillFamily({
				subjectSlug: 'chemie',
				chapterSlug: '06_Redoxreaktionen_und_Elektrochemie'
			})
		).toBe('chemie-ph');
		expect(
			resolveDrillFamily({
				subjectSlug: 'chemie',
				chapterSlug: '07_Organische_Chemie_Stoffklassen_und_Reaktionen'
			})
		).toBe('chemie-organik');
		expect(
			resolveDrillFamily({ subjectSlug: 'chemie', chapterSlug: '08_Biomolekuele_und_Kunststoffe' })
		).toBe('chemie-organik');
		expect(
			resolveDrillFamily({
				subjectSlug: 'chemie',
				chapterSlug: '09_IUPAC_Reaktionsmechanismen_und_Quantitative_Analytik'
			})
		).toBe('chemie-iupac');
		expect(
			resolveDrillFamily({
				subjectSlug: 'geschichte',
				chapterSlug: '04_Schweizer_Geschichte_1848_und_Moderne_Schweiz'
			})
		).toBe('geschichte');
		expect(
			resolveDrillFamily({
				subjectSlug: 'geografie',
				chapterSlug: '01_Plattentektonik_Vulkanismus_und_Geomorphologie'
			})
		).toBe('geografie');
		expect(
			resolveDrillFamily({
				subjectSlug: 'deutsch',
				chapterSlug: '02_Epik_Analyse_von_Erzaehltexten'
			})
		).toBe('deutsch');
		expect(
			resolveDrillFamily({
				subjectSlug: 'englisch',
				chapterSlug: '03_Academic_Writing_Essay_Comment_Summary'
			})
		).toBe('englisch');
	});

	it('uses per-subject fallbacks for unknown chapters and empty haystacks', () => {
		expect(resolveDrillFamily({ subjectSlug: 'mathematik', chapterSlug: '99_Unbekannt' })).toBe(
			'algebra'
		);
		expect(resolveDrillFamily({ subjectSlug: 'physik', chapterSlug: '99_Unbekannt' })).toBe(
			'physik-mech'
		);
		expect(resolveDrillFamily({ subjectSlug: 'chemie', chapterSlug: '99_Unbekannt' })).toBe(
			'chemie-stoech'
		);
		expect(resolveDrillFamily({ subjectSlug: 'biologie', chapterSlug: '99_Unbekannt' })).toBe(
			'bio-zelle'
		);
		expect(resolveDrillFamily({ subjectSlug: 'geschichte', chapterSlug: '99_Unbekannt' })).toBe(
			'geschichte'
		);
		expect(resolveDrillFamily({ subjectSlug: 'geografie', chapterSlug: '99_Unbekannt' })).toBe(
			'geografie'
		);
		expect(resolveDrillFamily({ subjectSlug: 'deutsch', chapterSlug: '99_Unbekannt' })).toBe(
			'deutsch'
		);
		expect(resolveDrillFamily({ subjectSlug: 'englisch', chapterSlug: '99_Unbekannt' })).toBe(
			'englisch'
		);
		expect(resolveDrillFamily({ subjectSlug: 'biologie' })).toBe('bio-zelle');
		expect(resolveDrillFamily({ subjectSlug: 'Chemie' })).toBe('chemie-stoech');
		expect(resolveDrillFamily({ subjectSlug: 'unbekannt', chapterSlug: 'x' })).toBeNull();
	});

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
		expect(canonicalDrillSubject('Geographie')).toBe('geografie');
		expect(canonicalDrillSubject('English')).toBe('englisch');
	});

	it('only references valid drill family ids and covers every family with metadata', () => {
		expect(DRILL_FAMILIES).toHaveLength(27);
		expect(new Set(DRILL_FAMILIES.map((f) => f.id)).size).toBe(27);
		const valid = new Set(DRILL_FAMILIES.map((f) => f.id));
		for (const rules of Object.values(DRILL_CONTEXT_RULES)) {
			for (const rule of rules) {
				expect(valid.has(rule.family)).toBe(true);
			}
		}
		for (const family of Object.values(DRILL_SUBJECT_FALLBACKS)) {
			expect(valid.has(family)).toBe(true);
		}
		const subjects = new Set(DRILL_FAMILIES.map((f) => f.subjectSlug));
		expect([...subjects].sort()).toEqual(
			[
				'biologie',
				'chemie',
				'deutsch',
				'englisch',
				'geografie',
				'geschichte',
				'mathematik',
				'physik'
			].sort()
		);
		for (const subject of subjects) {
			expect(DRILL_CONTEXT_RULES[subject]?.length, `${subject} rules`).toBeGreaterThan(0);
			expect(DRILL_SUBJECT_FALLBACKS[subject], `${subject} fallback`).toBeTruthy();
		}
	});

	it('groups all 27 families into the 8 subject groups with clean short labels', () => {
		expect(DRILL_SUBJECT_GROUPS).toHaveLength(8);
		expect(DRILL_SUBJECT_GROUPS.map((g) => g.slug)).toEqual([
			'mathematik',
			'physik',
			'chemie',
			'biologie',
			'geschichte',
			'geografie',
			'deutsch',
			'englisch'
		]);
		expect(DRILL_SUBJECT_GROUPS.map((g) => g.families.length)).toEqual([10, 2, 6, 5, 1, 1, 1, 1]);
		expect(DRILL_SUBJECT_GROUPS.reduce((sum, g) => sum + g.families.length, 0)).toBe(27);
		expect(DRILL_SUBJECT_GROUPS.find((g) => g.slug === 'geschichte')?.name).toBe('Geschichte');
		expect(DRILL_SUBJECT_GROUPS.find((g) => g.slug === 'geografie')?.name).toBe('Geografie');
		expect(DRILL_SUBJECT_GROUPS.find((g) => g.slug === 'deutsch')?.name).toBe('Deutsch');
		expect(DRILL_SUBJECT_GROUPS.find((g) => g.slug === 'englisch')?.name).toBe('Englisch');
		expect(familyShortLabel(DRILL_FAMILY_BY_ID['chemie-atom'])).toBe(
			'Atombau, Bindungen & Periodensystem'
		);
		expect(familyShortLabel(DRILL_FAMILY_BY_ID['bio-zelle'])).toBe('Zellbiologie & Biomembranen');
		expect(familyShortLabel(DRILL_FAMILY_BY_ID['geschichte'])).toBe('Epochen & Quellenanalyse');
		expect(familyShortLabel(DRILL_FAMILY_BY_ID['algebra'])).toBe('Algebra & Gleichungen');
	});
});
