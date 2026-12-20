import { getSubjectMeta } from '$lib/domain/subjects';
import type { TimelineItem } from './types';

export interface SubjectVisualLegendItem {
	term: string;
	text: string;
}

export interface SubjectVisualResolved {
	kind: string;
	subjectName: string;
	label: string;
	meta: string;
	title: string;
	description: string;
	legend: SubjectVisualLegendItem[];
	/** Chronology / epoch items derived from the chapter (if any). */
	items: TimelineItem[];
}

export interface SubjectVisualInput {
	subjectSlug: string | null | undefined;
	chapterSlug: string;
	chapterTitle: string;
	headings: string[];
	timelineItems: TimelineItem[];
}

const FALLBACK_EPOCHS: TimelineItem[] = [
	{ period: '1600–1720', title: 'Barock', detail: '' },
	{ period: '1720–1785', title: 'Aufklärung', detail: '' },
	{ period: '1765–1785', title: 'Sturm und Drang', detail: '' },
	{ period: '1786–1805', title: 'Weimarer Klassik', detail: '' },
	{ period: '1795–1835', title: 'Romantik', detail: '' },
	{ period: '1848–1890', title: 'Realismus', detail: '' }
];

function firstYear(period: string): number {
	const match = /\b(1[0-9]{3}|20[0-2][0-9])\b/.exec(period || '');
	return match ? Number(match[1]) : 9999;
}

function sortChronologically(items: TimelineItem[]): TimelineItem[] {
	return [...items].sort((a, b) => firstYear(a.period) - firstYear(b.period));
}

function cleanHeading(heading: string): string {
	return heading
		.replace(/^\d+(?:\.\d+)*\s*[.)]?\s*/, '')
		.replace(/\*\*/g, '')
		.replace(/`/g, '')
		.trim();
}

/**
 * Extracts chronological stations from real chapter data: timeline tables/bullets
 * already parsed from the markdown, or dated section headings such as
 * "2.1 Barock (ca. 1600–1720)" / "4.1 Vom Staatenbund zum Bundesstaat (1798–1848)".
 */
export function deriveTimelineItems(
	headings: string[],
	timelineItems: TimelineItem[],
	limit = 6
): TimelineItem[] {
	const datedHeadings: TimelineItem[] = [];
	for (const heading of headings) {
		const cleaned = cleanHeading(heading);
		const match = /^(.+?)\s*\((?:(?:ca\.?|um|ab)\s*)?(\d{3,4})\s*[–—-]\s*(\d{2,4})\)/i.exec(
			cleaned
		);
		if (match) {
			datedHeadings.push({
				period: `${match[2]}–${match[3]}`,
				title: match[1].trim(),
				detail: ''
			});
		}
	}

	if (datedHeadings.length >= 3) {
		return sortChronologically(datedHeadings).slice(0, limit);
	}

	if (timelineItems.length >= 2) {
		const cleaned = timelineItems
			.map((item) => {
				const rawPeriod = (item.period || '').trim();
				const rawTitle = (item.title || '').trim();
				const named = /^(.+?)\s*\(([^)]*\d{3,4}[^)]*)\)\s*$/.exec(rawPeriod);
				if (named) {
					const years = named[2].replace(/[^0-9–—-]/g, '').trim() || named[2];
					return {
						period: years,
						title: named[1].replace(/[*_`]/g, '').trim(),
						detail: ''
					};
				}
				let shortTitle = rawTitle || rawPeriod;
				if (shortTitle.length > 58) {
					const cut = shortTitle.split(/[:—–(]/)[0].trim();
					shortTitle = cut.length >= 6 ? cut : `${shortTitle.slice(0, 56)}…`;
				}
				return {
					period: rawPeriod || rawTitle,
					title: shortTitle.replace(/[*_`]/g, '').trim(),
					detail: ''
				};
			})
			.filter((item) => item.period || item.title);
		if (cleaned.length >= 2) return sortChronologically(cleaned).slice(0, limit);
	}

	if (datedHeadings.length >= 2) {
		return sortChronologically(datedHeadings).slice(0, limit);
	}

	return [];
}

function copy(
	kind: string,
	label: string,
	meta: string,
	title: string,
	description: string,
	legend: SubjectVisualLegendItem[],
	items: TimelineItem[] = []
): SubjectVisualResolved {
	return { kind, subjectName: '', label, meta, title, description, legend, items };
}

function matches(text: string, pattern: RegExp): boolean {
	return pattern.test(text);
}

function resolveMathematik(text: string): SubjectVisualResolved {
	if (
		matches(
			text,
			/differential|ableit|kurvendiskussion|grenzwert|stetigkeit|tangent|optimier|l.?hôpital|steckbrief/
		)
	) {
		return copy(
			'math-differential',
			'Analysis · Ableitung',
			'MODELL · f / f′ / f″',
			'Vom Graphen zur Steigung',
			'Der Verlauf von f(x) bestimmt die Steigung f′(x): Wo die Kurve steigt, liegt f′(x) über der Achse; an Extremstellen wird f′(x) = 0.',
			[
				{ term: 'f(x)', text: 'Ausgangsfunktion und Verlauf' },
				{ term: 'f′(x)', text: 'Steigung und Monotonie' },
				{ term: 'Tangente', text: 'Momentane Änderungsrate an x₀' }
			]
		);
	}
	if (matches(text, /integral|fläche|flaeche|stammfunktion|hauptsatz|riemann/)) {
		return copy(
			'math-integral',
			'Analysis · Integral',
			'MODELL · FLÄCHE',
			'Fläche unter der Kurve',
			'Das bestimmte Integral summiert unendlich schmale Streifen unter f(x). Die Stammfunktion F liefert den Flächeninhalt zwischen den Grenzen a und b.',
			[
				{ term: 'f(x)', text: 'Randfunktion des Flächenstücks' },
				{ term: '[a; b]', text: 'Integrationsgrenzen' },
				{ term: 'F(b) − F(a)', text: 'Wert des bestimmten Integrals' }
			]
		);
	}
	if (matches(text, /vektor|gerade|ebene|raum|skalar|kreuzprodukt|kugel|schnittwinkel/)) {
		return copy(
			'math-vectors',
			'Geometrie · Raum',
			'MODELL · VEKTOREN',
			'Vektoren, Geraden und Ebenen',
			'Im Raum beschreiben Vektoren Richtung und Länge. Geraden und Ebenen entstehen als Punktmengen mit Parametern; Skalar- und Kreuzprodukt prüfen Lage und Winkel.',
			[
				{ term: 'v', text: 'Vektor mit Länge und Orientierung' },
				{ term: 'E', text: 'Ebene mit Normalenvektor n' },
				{ term: 'a × b', text: 'Kreuzprodukt: Fläche des Parallelogramms' }
			]
		);
	}
	if (
		matches(text, /stochastik|wahrsch|binomial|normal|kombinatorik|erwartung|zufall|verteilung/)
	) {
		return copy(
			'math-stochastic',
			'Stochastik · Verteilung',
			'MODELL · DICHTE',
			'Verteilung und Erwartungswert',
			'Die Wahrscheinlichkeitsdichte ordnet Intervallen Wahrscheinlichkeiten zu. μ markiert das Zentrum, σ die Streuung — Flächen unter der Kurve sind Wahrscheinlichkeiten.',
			[
				{ term: 'μ', text: 'Erwartungswert als Symmetriezentrum' },
				{ term: 'σ', text: 'Standardabweichung als Streuungsmass' },
				{ term: 'P(a ≤ X ≤ b)', text: 'Fläche unter der Dichte' }
			]
		);
	}
	if (
		matches(text, /trigonometrie|einheitskreis|sinus|cosinus|geometrie|planimetrie|stereometrie/)
	) {
		return copy(
			'math-trig',
			'Geometrie · Winkel',
			'MODELL · EINHEITSKREIS',
			'Winkel, Einheitskreis und Periodizität',
			'Am Einheitskreis werden Sinus und Cosinus zu Koordinaten eines Punktes. Das Bogenmass verbindet Winkel und Bogenlänge; periodische Funktionen beschreiben Schwingungen.',
			[
				{ term: 'sin φ', text: 'Senkrechte Koordinate am Einheitskreis' },
				{ term: 'cos φ', text: 'Waagrechte Koordinate am Einheitskreis' },
				{ term: '2π', text: 'Eine volle Periode im Bogenmass' }
			]
		);
	}
	if (matches(text, /folge|reihe|wachstum|logarithm|exponent/)) {
		return copy(
			'math-growth',
			'Analysis · Wachstum',
			'MODELL · FOLGEN',
			'Wachstum und Grenzverhalten',
			'Folgen nähern sich einem Grenzwert oder wachsen unbegrenzt; Reihen summieren ihre Glieder. Exponentielles Wachstum verdoppelt in konstanten Zeiträumen.',
			[
				{ term: 'aₙ', text: 'Folgenglieder mit wachsendem Index' },
				{ term: 'q', text: 'Konstanter Wachstumsfaktor' },
				{ term: 'S', text: 'Grenzwert der Partialsummen' }
			]
		);
	}
	return copy(
		'math-functions',
		'Analysis · Funktionen',
		'MODELL · GRAPHEN',
		'Funktionen und ihre Graphen',
		'Jede Funktionsklasse hat eine charakteristische Gestalt. Schnittpunkte zweier Graphen entsprechen den Lösungen der zugehörigen Gleichung f(x) = g(x).',
		[
			{ term: 'f(x)', text: 'Lineare Funktion mit konstanter Steigung' },
			{ term: 'g(x)', text: 'Quadratische Funktion mit Scheitelpunkt' },
			{ term: 'Schnitt', text: 'Gemeinsame Lösung beider Gleichungen' }
		]
	);
}

function resolvePhysik(text: string): SubjectVisualResolved {
	if (matches(text, /thermo|wärme|waerme|gas|entropie|kreisprozess/)) {
		return copy(
			'phys-thermo',
			'Thermodynamik',
			'MODELL · p-V-DIAGRAMM',
			'Zustandsänderungen im p-V-Diagramm',
			'Ein Zustand wird durch Druck p, Volumen V und Temperatur T beschrieben. Die Fläche unter der Kurve entspricht der verrichteten Arbeit.',
			[
				{ term: 'p', text: 'Druck auf der senkrechten Achse' },
				{ term: 'V', text: 'Volumen auf der waagrechten Achse' },
				{ term: 'W', text: 'Arbeit als eingeschlossene Fläche' }
			]
		);
	}
	if (
		matches(text, /elektro|strom|magnet|induktion|lorentz|feld|kondensator|spannung|widerstand/)
	) {
		return copy(
			'phys-electro',
			'Elektrizitätslehre',
			'MODELL · FELD',
			'Felder, Ladungen und Induktion',
			'Elektrische Feldlinien verlaufen von positiver zu negativer Ladung. Bewegte Ladungen erfahren im Magnetfeld die Lorentzkraft; veränderliche Flüsse induzieren Spannung.',
			[
				{ term: '+ / −', text: 'Positive und negative Ladung' },
				{ term: 'E', text: 'Elektrisches Feld zwischen den Ladungen' },
				{ term: 'F_L', text: 'Lorentzkraft auf eine bewegte Ladung' }
			]
		);
	}
	if (matches(text, /spalt|beugung|interferenz|wellenoptik/)) {
		return copy(
			'phys-optics-wave',
			'Wellenoptik',
			'MODELL · DOPPELSPALT',
			'Interferenz am Doppelspalt',
			'Wellen aus zwei Spalten überlagern sich auf dem Schirm. Gangunterschiede von ganzzahligen Wellenlängen erzeugen Maxima, halbe Wellenlängen Minima.',
			[
				{ term: 'Δs', text: 'Gangunterschied der beiden Wellen' },
				{ term: 'd', text: 'Abstand der beiden Spalte' },
				{ term: 'Max / Min', text: 'Verstärkung und Auslöschung auf dem Schirm' }
			]
		);
	}
	if (matches(text, /optik|linse|brechung|spiegel|brennweit|abbildung/)) {
		return copy(
			'phys-optics',
			'Optik',
			'MODELL · LINSE',
			'Strahlen und Wellenoptik',
			'An einer Sammellinse vereinigen sich achsenparallele Strahlen im Brennpunkt. Der Strahlengang bestimmt Bildweite, Bildgrösse und Abbildungsmassstab.',
			[
				{ term: 'F', text: 'Brennpunkt mit Brennweite f' },
				{ term: 'B', text: 'Bildpunkt aus dem Strahlenschnitt' },
				{ term: 'G', text: 'Gegenstand vor der Linse' }
			]
		);
	}
	if (matches(text, /schwingung|welle|akustik|frequenz|resonanz|harmonisch/)) {
		return copy(
			'phys-waves',
			'Schwingungen & Wellen',
			'MODELL · WELLE',
			'Schwingung und Welle',
			'Eine Schwingung wiederholt sich periodisch; als Welle breitet sie sich räumlich aus. Amplitude, Wellenlänge und Frequenz legen die Welle fest.',
			[
				{ term: 'A', text: 'Amplitude als maximale Auslenkung' },
				{ term: 'λ', text: 'Wellenlänge einer vollen Periode' },
				{ term: 'T', text: 'Periodendauer einer Schwingung' }
			]
		);
	}
	if (matches(text, /atom|kern|radioaktiv|zerfall|quant|photon|halbwerts|strahlung/)) {
		return copy(
			'phys-quantum',
			'Atom- & Kernphysik',
			'MODELL · ZERFALL',
			'Kernzerfall und Halbwertszeit',
			'Radioaktive Kerne zerfallen exponentiell: Nach jeder Halbwertszeit halbiert sich die verbleibende Menge. Die Aktivität folgt demselben Gesetz.',
			[
				{ term: 'N₀', text: 'Ausgangsmenge der Kerne' },
				{ term: 'T½', text: 'Halbwertszeit' },
				{ term: 'N(t)', text: 'Verbleibende Menge nach der Zeit t' }
			]
		);
	}
	return copy(
		'phys-mechanics',
		'Mechanik',
		'MODELL · KRÄFTE',
		'Kräfte und Bewegung',
		'Kräfte sind Vektoren: Auf der schiefen Ebene zerlegt man die Gewichtskraft in Hang- und Normalkomponente. Die resultierende Kraft bestimmt die Beschleunigung.',
		[
			{ term: 'F_G', text: 'Gewichtskraft senkrecht nach unten' },
			{ term: 'F_H', text: 'Hangabtriebskraft entlang der Ebene' },
			{ term: 'F_N', text: 'Normalkraft senkrecht zur Unterlage' }
		]
	);
}

function resolveChemie(text: string): SubjectVisualResolved {
	if (matches(text, /redox|elektrochemie|galvan|elektrode|\boxid|reduktion|batterie/)) {
		return copy(
			'chem-redox',
			'Redox & Elektrochemie',
			'MODELL · GALVANISCHE ZELLE',
			'Redoxreaktion und galvanische Zelle',
			'Oxidation und Reduktion laufen gekoppelt ab. In einer galvanischen Zelle erzwingt der Elektronenfluss über den äusseren Stromkreis eine Spannung.',
			[
				{ term: 'Anode', text: 'Oxidation — Elektronenabgabe' },
				{ term: 'Kathode', text: 'Reduktion — Elektronenaufnahme' },
				{ term: 'U', text: 'Zellspannung aus dem Redoxpotential' }
			]
		);
	}
	if (
		matches(
			text,
			/organisch|stoffklasse|biomolekül|biomolekuel|kunststoff|polymer|alkohol|alkan|carbon|proteine|kohlenhydrate/
		)
	) {
		return copy(
			'chem-organic',
			'Organische Chemie',
			'MODELL · STRUKTUR',
			'Strukturen und Stoffklassen',
			'Kohlenstoff bildet Ketten, Ringe und Mehrfachbindungen. Funktionelle Gruppen bestimmen die Stoffklasse und die typischen Reaktionen.',
			[
				{ term: 'C-Gerüst', text: 'Kette oder Ring aus Kohlenstoffatomen' },
				{ term: '–OH', text: 'Hydroxylgruppe kennzeichnet Alkohole' },
				{ term: '–COOH', text: 'Carboxylgruppe kennzeichnet Carbonsäuren' }
			]
		);
	}
	if (matches(text, /atombau|orbital|\bpse\b|periodensystem|elektronenkonfig|schalenmodell/)) {
		return copy(
			'chem-atom',
			'Atombau',
			'MODELL · SCHALEN',
			'Schalenmodell und Periodensystem',
			'Elektronen besetzen Schalen mit steigender Energie. Die Zahl der Valenzelektronen bestimmt die Stellung im Periodensystem und das Reaktionsverhalten.',
			[
				{ term: 'Kern', text: 'Protonen und Neutronen im Zentrum' },
				{ term: 'Schale', text: 'Besetzungsmuster mit 2n² Elektronen' },
				{ term: 'Valenz', text: 'Äusserste Schale bestimmt die Reaktivität' }
			]
		);
	}
	if (matches(text, /bindung|molekül|molekuel|vsepr|geometrie|dipol|elektronegativ/)) {
		return copy(
			'chem-bonding',
			'Struktur & Bindung',
			'MODELL · TETRAEDER',
			'Elektronenpaare und Molekülgeometrie',
			'Kovalente Bindungen entstehen durch gemeinsame Elektronenpaare. Die Abstossung dieser Paare bestimmt Bindungswinkel und räumliche Gestalt.',
			[
				{ term: 'Bindungspaar', text: 'Gemeinsames Elektronenpaar zweier Atome' },
				{ term: 'Freies Paar', text: 'Nicht bindendes Paar am Zentralatom' },
				{ term: '109,5°', text: 'Tetraederwinkel bei vier Bindungspaaren' }
			]
		);
	}
	if (
		matches(
			text,
			/gleichgewicht|kinetik|energetik|katalys|stoechiometrie|stöchiometrie|reaktion|\bmol\b|stoffmenge|molare|molmasse|molvolumen/
		)
	) {
		return copy(
			'chem-equilibrium',
			'Kinetik & Gleichgewicht',
			'MODELL · ENERGIE',
			'Reaktionsenergie und Gleichgewicht',
			'Die Aktivierungsenergie ist die Hürde zwischen Edukten und Produkten. Ein Katalysator senkt sie; ΔH entscheidet über exotherm oder endotherm.',
			[
				{ term: 'E_A', text: 'Aktivierungsenergie der Reaktion' },
				{ term: 'ΔH', text: 'Reaktionsenthalpie zwischen Edukt und Produkt' },
				{ term: 'Katalysator', text: 'Senkt E_A über einen neuen Reaktionsweg' }
			]
		);
	}
	if (matches(text, /säure|saeure|base|ph|puffer|titration|protolyse|indikator/)) {
		return copy(
			'chem-acids',
			'Säuren & Basen',
			'MODELL · pH / TITRATION',
			'pH-Skala und Titrationskurve',
			'Der pH-Wert beschreibt die Protonenkonzentration auf einer logarithmischen Skala. Bei der Titration markiert der Äquivalenzpunkt den steilen Anstieg.',
			[
				{ term: 'pH 7', text: 'Neutralpunkt bei 25 °C' },
				{ term: 'pK_S', text: 'Halbäquivalenzpunkt im Pufferbereich' },
				{ term: 'Äquivalenz', text: 'Stoffmengen von Säure und Base gleich' }
			]
		);
	}
	if (matches(text, /redox|elektrochemie|galvan|elektrode|oxid|reduktion|batterie/)) {
		return copy(
			'chem-redox',
			'Redox & Elektrochemie',
			'MODELL · GALVANISCHE ZELLE',
			'Redoxreaktion und galvanische Zelle',
			'Oxidation und Reduktion laufen gekoppelt ab. In einer galvanischen Zelle erzwingt der Elektronenfluss über den äusseren Stromkreis eine Spannung.',
			[
				{ term: 'Anode', text: 'Oxidation — Elektronenabgabe' },
				{ term: 'Kathode', text: 'Reduktion — Elektronenaufnahme' },
				{ term: 'U', text: 'Zellspannung aus dem Redoxpotential' }
			]
		);
	}
	if (
		matches(
			text,
			/organisch|stoffklasse|biomolekül|biomolekuel|kunststoff|polymer|alkohol|alkan|carbon|proteine|kohlenhydrate/
		)
	) {
		return copy(
			'chem-organic',
			'Organische Chemie',
			'MODELL · STRUKTUR',
			'Strukturen und Stoffklassen',
			'Kohlenstoff bildet Ketten, Ringe und Mehrfachbindungen. Funktionelle Gruppen bestimmen die Stoffklasse und die typischen Reaktionen.',
			[
				{ term: 'C-Gerüst', text: 'Kette oder Ring aus Kohlenstoffatomen' },
				{ term: '–OH', text: 'Hydroxylgruppe kennzeichnet Alkohole' },
				{ term: '–COOH', text: 'Carboxylgruppe kennzeichnet Carbonsäuren' }
			]
		);
	}
	return copy(
		'chem-atom',
		'Atombau',
		'MODELL · SCHALEN',
		'Schalenmodell und Periodensystem',
		'Elektronen besetzen Schalen mit steigender Energie. Die Zahl der Valenzelektronen bestimmt die Stellung im Periodensystem und das Reaktionsverhalten.',
		[
			{ term: 'Kern', text: 'Protonen und Neutronen im Zentrum' },
			{ term: 'Schale', text: 'Besetzungsmuster mit 2n² Elektronen' },
			{ term: 'Valenz', text: 'Äusserste Schale bestimmt die Reaktivität' }
		]
	);
}

function resolveBiologie(text: string): SubjectVisualResolved {
	if (
		matches(
			text,
			/humanbiologie|kreislauf|blutkreislauf|\bblut\b|\bherz\b|verdauung|\bniere\b|atmungssystem/
		)
	) {
		return copy(
			'bio-human',
			'Humanbiologie',
			'MODELL · KREISLAUF',
			'Kreislauf und Gasaustausch',
			'Das Herz treibt den doppelten Kreislauf an: Lungenkreislauf für den Gasaustausch, Körperkreislauf für die Versorgung der Organe.',
			[
				{ term: 'Lunge', text: 'O₂-Aufnahme und CO₂-Abgabe' },
				{ term: 'Herz', text: 'Pumpe für zwei hintereinandergeschaltete Kreisläufe' },
				{ term: 'Gewebe', text: 'Stoffaustausch über Kapillaren' }
			]
		);
	}
	if (matches(text, /zellbiolog|biomembran|organell|zellzyklus|mitose|zellteilung/)) {
		return copy(
			'bio-cell',
			'Zellbiologie',
			'MODELL · ZELLE',
			'Aufbau der Zelle',
			'Die Biomembran trennt Reaktionsräume und reguliert den Stofftransport. Organellen übernehmen Arbeitsteilung: Kern, Mitochondrien, ER und Golgi.',
			[
				{ term: 'Kern', text: 'Speichert DNA und steuert die Transkription' },
				{ term: 'Mitochondrium', text: 'Erzeugt ATP durch Zellatmung' },
				{ term: 'Membran', text: 'Selektive Barriere mit Transportproteinen' }
			]
		);
	}
	if (matches(text, /immun|gesundheit|abwehr|impf/)) {
		return copy(
			'bio-immune',
			'Immunbiologie',
			'MODELL · ANTIKÖRPER',
			'Abwehr und Immunantwort',
			'Das Immunsystem erkennt Antigene und bildet passgenaue Antikörper. Die spezifische Abwehr baut dabei ein immunologisches Gedächtnis auf.',
			[
				{ term: 'Antigen', text: 'Erkennungsmerkmal auf Krankheitserregern' },
				{ term: 'Antikörper', text: 'Y-förmiges Protein mit passgenauer Bindungsstelle' },
				{ term: 'Gedächtnis', text: 'Schnellere Abwehr beim zweiten Kontakt' }
			]
		);
	}
	if (matches(text, /enzym|stoffwechsel|atmung|photosynthese/)) {
		return copy(
			'bio-metabolism',
			'Stoffwechsel',
			'MODELL · ENZYM',
			'Enzyme und Energiestoffwechsel',
			'Enzyme senken die Aktivierungsenergie und passen als Schlüssel zum Substrat. ATP koppelt exergone Abbaureaktionen an endergone Aufbauprozesse.',
			[
				{ term: 'Substrat', text: 'Passt in das aktive Zentrum des Enzyms' },
				{ term: 'E_A', text: 'Durch das Enzym abgesenkte Aktivierungsenergie' },
				{ term: 'ATP', text: 'Universeller Energieträger der Zelle' }
			]
		);
	}
	if (
		matches(
			text,
			/genetik|meiose|gentechnik|dna|proteinbiosynthese|chromosom|vererbung|molekulargenetik|allele|erbanlage|punnett/
		)
	) {
		return copy(
			'bio-genetics',
			'Genetik',
			'MODELL · DNA & PUNNETT',
			'Genetik: Vom Gen zum Merkmal',
			'Die DNA trägt die Erbinformation; Transkription und Translation setzen sie in Proteine um. Bei der Vererbung kombinieren sich Allele nach den Mendelschen Regeln.',
			[
				{ term: 'DNA', text: 'Doppelhelix mit komplementären Basenpaaren' },
				{ term: 'Punnett', text: 'Kombination der elterlichen Allele' },
				{ term: '3 : 1', text: 'Phänotypisches Verhältnis bei Aa × Aa' }
			]
		);
	}
	if (matches(text, /nerv|sinnes|hormon|reiz|synapse|gehirn/)) {
		return copy(
			'bio-nervous',
			'Neurobiologie',
			'MODELL · AKTIONSPOTENTIAL',
			'Erregung und Signalübertragung',
			'An der Membran entsteht durch Ionenströme ein Aktionspotential. An der Synapse wird das elektrische Signal in Botenstoffe übersetzt.',
			[
				{ term: 'Ruhepotential', text: 'Ungereizter Zustand bei etwa −70 mV' },
				{ term: 'Depolarisation', text: 'Natrium-Einstrom und Auslösung des Spikes' },
				{ term: 'Schwelle', text: 'Ab etwa −55 mV wird das Signal weitergegeben' }
			]
		);
	}
	if (matches(text, /humanbiologie|kreislauf|blut|herz|verdauung|atmung|niere/)) {
		return copy(
			'bio-human',
			'Humanbiologie',
			'MODELL · KREISLAUF',
			'Kreislauf und Gasaustausch',
			'Das Herz treibt den doppelten Kreislauf an: Lungenkreislauf für den Gasaustausch, Körperkreislauf für die Versorgung der Organe.',
			[
				{ term: 'Lunge', text: 'O₂-Aufnahme und CO₂-Abgabe' },
				{ term: 'Herz', text: 'Pumpe für zwei hintereinandergeschaltete Kreisläufe' },
				{ term: 'Gewebe', text: 'Stoffaustausch über Kapillaren' }
			]
		);
	}
	if (matches(text, /evolution|artbildung|selektion|stammbaum|phylogen/)) {
		return copy(
			'bio-evolution',
			'Evolution',
			'MODELL · STAMMBAUM',
			'Stammbaum und Selektion',
			'Arten entstehen durch Isolation und Selektion aus gemeinsamen Vorfahren. Verwandtschaft lässt sich als verzweigter Stammbaum darstellen.',
			[
				{ term: 'Wurzel', text: 'Gemeinsamer Vorfahre aller Linien' },
				{ term: 'Knoten', text: 'Artbildungsereignis durch Isolation' },
				{ term: 'Ast', text: 'Entwicklungslinie mit eigenen Anpassungen' }
			]
		);
	}
	if (matches(text, /ökologie|oekologie|stoffkreislauf|nahrung|biosphäre|biosphaere|population/)) {
		return copy(
			'bio-ecology',
			'Ökologie',
			'MODELL · TROPHIE',
			'Energiefluss im Ökosystem',
			'Energie fliesst gerichtet durch die Trophieebenen und nimmt ab; Materie kreist dagegen in biogeochemischen Kreisläufen.',
			[
				{ term: 'Produzenten', text: 'Binden Energie durch Photosynthese' },
				{ term: 'Konsumenten', text: 'Nehmen Energie über das Nahrungsnetz auf' },
				{ term: 'Destruenten', text: 'Schliessen Stoffkreisläufe durch Abbau' }
			]
		);
	}
	return copy(
		'bio-cell',
		'Zellbiologie',
		'MODELL · ZELLE',
		'Aufbau der Zelle',
		'Die Biomembran trennt Reaktionsräume und reguliert den Stofftransport. Organellen übernehmen Arbeitsteilung: Kern, Mitochondrien, ER und Golgi.',
		[
			{ term: 'Kern', text: 'Speichert DNA und steuert die Transkription' },
			{ term: 'Mitochondrium', text: 'Erzeugt ATP durch Zellatmung' },
			{ term: 'Membran', text: 'Selektive Barriere mit Transportproteinen' }
		]
	);
}

function resolveGeschichte(
	text: string,
	items: TimelineItem[],
	headings: string[]
): SubjectVisualResolved {
	if (items.length >= 2 && !matches(text, /methodik|quellenanalyse|quellenkritik/)) {
		return copy(
			'hist-chronology',
			'Chronologie',
			'ZEITLEISTE · KAPITELDATEN',
			'Stationen im zeitlichen Verlauf',
			'Die zentralen Daten und Ereignisse dieses Kapitels in chronologischer Ordnung — gelesen aus den Tabellen und Abschnitten des Kapitels.',
			[
				{ term: 'Datum', text: 'Jahreszahl oder Zeitraum' },
				{ term: 'Station', text: 'Ereignis, Epoche oder Entwicklung' },
				{ term: 'Ablauf', text: 'Vom Ausgangspunkt zur Gegenwart' }
			],
			items
		);
	}
	if (!matches(text, /methodik|quellenanalyse|quellenkritik/)) {
		const sectionHints = headings
			.map((h) =>
				h
					.replace(/^\d+(?:\.\d+)*\s*[.)]?\s*/, '')
					.replace(/\*\*/g, '')
					.trim()
			)
			.filter(
				(h) =>
					h.length > 6 &&
					!/^(lernziele|musterbeispiele|übungsaufgaben|uebungsaufgaben|active recall|vernetzungen|selbsttest)/i.test(
						h
					)
			)
			.slice(0, 4)
			.map((title, idx) => ({
				period: `TEIL ${String(idx + 1).padStart(2, '0')}`,
				title,
				detail: ''
			}));
		if (sectionHints.length >= 2) {
			return copy(
				'hist-structure',
				'Kapitelstruktur',
				'LEITFRAGEN · ABSCHNITTE',
				'Leitfragen und Stationen',
				'Die Abschnitte dieses Kapitels führen von den Ursachen über den Verlauf zu den Folgen und Bewertungen — Struktur direkt aus dem Kapitel gelesen.',
				[
					{ term: 'Ursachen', text: 'Ausgangsbedingungen, Kräfte und Konflikte' },
					{ term: 'Verlauf', text: 'Ereignisse, Phasen und Entwicklungen' },
					{ term: 'Folgen', text: 'Wirkungen, Bewertung und Nachwirken' }
				],
				sectionHints
			);
		}
	}
	return copy(
		'hist-method',
		'Historische Methode',
		'MODELL · QUELLENKRITIK',
		'Vom Befund zur Deutung',
		'Historische Aussagen entstehen in vier Schritten: Frage, Quellenkritik, Kontext und Deutung. Jede Deutung bleibt an den Quellenbefund gebunden.',
		[
			{ term: 'Frage', text: 'Leitfrage, die die Untersuchung strukturiert' },
			{ term: 'Quelle', text: 'Herkunft, Perspektive und Absicht prüfen' },
			{ term: 'Kontext', text: 'Zeit, Raum, Akteure und Machtverhältnisse' },
			{ term: 'Deutung', text: 'Begründetes Urteil mit Belegen und Abwägung' }
		]
	);
}

function resolveGeografie(text: string): SubjectVisualResolved {
	if (matches(text, /plattentektonik|vulkan|geomorph|tektonik|erdbeben|gebirge/)) {
		return copy(
			'geo-tectonics',
			'Geomorphologie',
			'MODELL · PLATTEN',
			'Plattenkollision und Reliefbildung',
			'An konvergenten Plattengrenzen taucht eine Platte ab oder kollidiert; dabei entstehen Faltengebirge, Vulkane und Erdbeben.',
			[
				{ term: 'Platte', text: 'Starre Lithosphärenplatte über zähem Erdmantel' },
				{ term: 'Subduktion', text: 'Abtauchen und Aufschmelzen der Platte' },
				{ term: 'Vulkan', text: 'Magmenaufstieg an der Kollisionszone' }
			]
		);
	}
	if (matches(text, /schweiz|jura|mittelland|alpen|wasserschloss|neat/)) {
		return copy(
			'geo-switzerland',
			'Geografie der Schweiz',
			'MODELL · GROSSLANDSCHAFTEN',
			'Die drei Grosslandschaften',
			'Jura, Mittelland und Alpen unterscheiden sich in Relief, Geologie, Besiedlung und Wirtschaft. Zusammen bilden sie den stark gegliederten Raum der Schweiz.',
			[
				{ term: 'Jura', text: '10 % Fläche · Kalkstein und Falten' },
				{ term: 'Mittelland', text: '30 % Fläche · Wirtschafts- und Verkehrsachse' },
				{ term: 'Alpen', text: '60 % Fläche · Hochgebirge und Wasserkraft' }
			]
		);
	}
	if (
		matches(
			text,
			/atmosphaere|atmosphäre|wetter|klima|hydrologie|gletscher|naturgefahren|wasser|föhn|foehn|niederschlag/
		)
	) {
		return copy(
			'geo-climate',
			'Klima & Wasser',
			'MODELL · KLIMADIAGRAMM',
			'Klima und Wasserhaushalt',
			'Temperatur und Niederschlag bestimmen Klimazonen und Vegetation. Am Relief entstehen Luv- und Lee-Effekte sowie Gletscher und Hochwasserrisiken.',
			[
				{ term: 'Temperatur', text: 'Jahresgang der Monatsmittel' },
				{ term: 'Niederschlag', text: 'Monatssummen als Balken' },
				{ term: 'Luv / Lee', text: 'Steigungsregen und Regenschatten' }
			]
		);
	}
	return copy(
		'geo-population',
		'Bevölkerung & Raum',
		'MODELL · PYRAMIDE',
		'Bevölkerung und Raumstruktur',
		'Bevölkerungspyramiden zeigen Altersaufbau und demografischen Wandel. Urbanisierung und wirtschaftliche Disparitäten prägen die Raumstruktur.',
		[
			{ term: 'Junge', text: 'Geburtenstarke Jahrgänge und Bildungsbedarf' },
			{ term: 'Erwerbsalter', text: 'Arbeitskräfte, Konsum und Mobilität' },
			{ term: 'Ältere', text: 'Rentenalter, Gesundheit und Versorgung' }
		]
	);
}

function resolveDeutsch(text: string, items: TimelineItem[]): SubjectVisualResolved {
	if (matches(text, /literaturgeschichte|epochen|epoche/)) {
		const epochs = items.length >= 2 ? items : FALLBACK_EPOCHS;
		return copy(
			'de-epochs',
			'Literaturgeschichte',
			'EPOCHEN · ÜBERBLICK',
			'Epochen und Gegenbewegungen',
			'Literarische Epochen lösen einander oft als Gegenbewegung ab: Auf Vernunft folgt Gefühl, auf Idealismus die Wendung zur Wirklichkeit.',
			[
				{ term: 'Epoche', text: 'Zeitraum mit eigenem Welt- und Menschenbild' },
				{ term: 'Gegenbewegung', text: 'Reaktion auf die vorhergehende Strömung' },
				{ term: 'Motiv', text: 'Typische Themen, Gattungen und Formen' }
			],
			epochs
		);
	}
	if (matches(text, /dramatik|drama|szene|theater|freytag/)) {
		return copy(
			'de-drama',
			'Dramenanalyse',
			'MODELL · FREYTAG',
			'Aufbau des Dramas',
			'Die Handlung steigt vom Konflikt zum Höhepunkt und fällt danach zur Lösung. Fünf Stationen strukturieren das geschlossene Drama.',
			[
				{ term: 'Exposition', text: 'Ausgangslage, Figuren und Konflikt' },
				{ term: 'Höhepunkt', text: 'Entscheidung und Umschwung der Handlung' },
				{ term: 'Lösung', text: 'Katastrophe oder Versöhnung und Deutung' }
			]
		);
	}
	if (matches(text, /lyrik|gedicht|stilmittel|metrik|reim/)) {
		return copy(
			'de-lyric',
			'Lyrikanalyse',
			'MODELL · SCHICHTEN',
			'Gedichtanalyse in Schichten',
			'Vom äusseren Aufbau über Rhythmus und Reim zu Bildern und Stilmitteln: Erst die Schichten zusammen ergeben eine begründete Deutung.',
			[
				{ term: 'Form', text: 'Strophen, Verse, Metrum und Reimschema' },
				{ term: 'Sprache', text: 'Bilder, Stilmittel und Klang' },
				{ term: 'Deutung', text: 'Thema, Stimmung und Wirkung' }
			]
		);
	}
	if (matches(text, /epik|erzähl|erzaehl|roman|novelle|erzähler/)) {
		return copy(
			'de-epic',
			'Epikanalyse',
			'MODELL · ZEIT',
			'Erzählzeit und erzählte Zeit',
			'Ein Text kann Jahre in wenigen Seiten raffen oder Minuten über viele Seiten dehnen. Erzähler, Perspektive und Zeitgestaltung prägen die Wirkung.',
			[
				{ term: 'Erzählte Zeit', text: 'Zeitraum der Handlung' },
				{ term: 'Erzählzeit', text: 'Dauer der Lektüre und des Textes' },
				{ term: 'Perspektive', text: 'Auktorial, personal oder neutral' }
			]
		);
	}
	if (matches(text, /muendlich|mündlich|lektüre|lektuere/)) {
		return copy(
			'de-oral',
			'Mündliche Prüfung',
			'MODELL · 15 MINUTEN',
			'Ablauf der mündlichen Prüfung',
			'Fünfzehn Minuten gut strukturiert: ein klarer Einstieg, präzise Textkenntnis und eine begründete Diskussion.',
			[
				{ term: 'Einstieg', text: 'Werk, Autor und Leitfrage in Kürze' },
				{ term: 'Analyse', text: 'Inhalt, Form und Deutung am Text belegen' },
				{ term: 'Diskussion', text: 'Fragen abwägen und Position beziehen' }
			]
		);
	}
	return copy(
		'de-argument',
		'Schreiben & Rhetorik',
		'MODELL · ARGUMENTATION',
		'Argumentationsgang',
		'Eine überzeugende Erörterung führt von der These über Argumente und Belege zur Schlussfolgerung. Jeder Schritt stützt den nächsten.',
		[
			{ term: 'These', text: 'Klare Ausgangsposition' },
			{ term: 'Argument', text: 'Behauptung mit Begründung' },
			{ term: 'Beleg', text: 'Beispiel, Zitat oder Erfahrung' },
			{ term: 'Schluss', text: 'Folgerung und Ausblick' }
		]
	);
}

function resolveEnglisch(text: string): SubjectVisualResolved {
	if (matches(text, /grammar|tense|grammatik|c1|language in use|syntax/)) {
		return copy(
			'eng-grammar',
			'Grammar',
			'REFERENCE · TENSE / ASPECT',
			'Tense and Aspect',
			'English tenses combine time (past, present, future) with aspect (simple, progressive, perfect). The grid shows the core forms at a glance.',
			[
				{ term: 'Simple', text: 'Facts, habits and completed events' },
				{ term: 'Progressive', text: 'Actions in progress at a reference time' },
				{ term: 'Perfect', text: 'A connection between two points in time' }
			]
		);
	}
	if (matches(text, /writing|essay|comment|summary|academic/)) {
		return copy(
			'eng-writing',
			'Academic Writing',
			'MODEL · ESSAY',
			'Essay architecture',
			'A clear essay moves through introduction, body and conclusion. Each paragraph makes one point and supports it with evidence.',
			[
				{ term: 'Introduction', text: 'Hook, context and thesis statement' },
				{ term: 'Body', text: 'Point, evidence and explanation in each paragraph' },
				{ term: 'Conclusion', text: 'Synthesis and wider relevance' }
			]
		);
	}
	if (matches(text, /vocabulary|idiom|collocation|false friends|wortschatz/)) {
		return copy(
			'eng-vocabulary',
			'Vocabulary',
			'REFERENCE · REGISTER',
			'Register and collocation',
			'Word choice depends on register and company: formal, neutral or informal, and the words that naturally appear together.',
			[
				{ term: 'Formal', text: 'Academic, official and written contexts' },
				{ term: 'Neutral', text: 'Everyday standard English' },
				{ term: 'Informal', text: 'Spoken language and idioms' }
			]
		);
	}
	if (matches(text, /oral exam|reading list|muendlich|mündlich/)) {
		return copy(
			'eng-oral',
			'Oral Exam',
			'MODEL · BLUEPRINT',
			'Oral exam blueprint',
			'Prepare a book in three layers: a precise plot summary, a close analysis of one scene, and a personal evaluation.',
			[
				{ term: 'Plot', text: 'Setting, conflict and narrative arc' },
				{ term: 'Analysis', text: 'Character, narrative technique and theme' },
				{ term: 'Response', text: 'Evaluation and links to other texts' }
			]
		);
	}
	if (matches(text, /literary|literature|novel|poem|drama/)) {
		return copy(
			'eng-literary',
			'Literary Analysis',
			'MODEL · READING LENSES',
			'Literary analysis map',
			'Literary texts can be read through several lenses. Setting, character, narrative voice and theme work together to create meaning.',
			[
				{ term: 'Setting', text: 'Time, place and atmosphere' },
				{ term: 'Character', text: 'Conflict, motivation and development' },
				{ term: 'Voice & theme', text: 'Narration, style and central message' }
			]
		);
	}
	return copy(
		'eng-reading',
		'Reading & Analysis',
		'MODEL · CLOSE READING',
		'Reading between the lines',
		'Text analysis moves from what a text says to how it works and why it is written that way. Purpose, tone and structure guide the interpretation.',
		[
			{ term: 'Purpose', text: 'Why the author writes and who is addressed' },
			{ term: 'Tone', text: 'Attitude, register and stylistic choices' },
			{ term: 'Structure', text: 'Argument, paragraphs and rhetorical devices' }
		]
	);
}

/**
 * Resolves a subject-tailored orientation plate from chapter metadata and
 * content structure. Purely frontend, deterministic and safe to render offline.
 */
export function resolveSubjectVisual(input: SubjectVisualInput): SubjectVisualResolved | null {
	const subjectSlug = (input.subjectSlug || '').toLowerCase();
	const meta = getSubjectMeta(subjectSlug);
	if (!meta) return null;

	const headings = input.headings || [];
	const derivedTimeline = deriveTimelineItems(headings, input.timelineItems || []);
	// The chapter slug and title are the reliable topic signal; incidental
	// mentions in section headings (e.g. "Genexpression" in cell biology) must
	// not flip the subject plate to an unrelated topic.
	const text = `${input.chapterSlug} ${input.chapterTitle}`.toLowerCase().replace(/[_-]+/g, ' ');

	let resolved: SubjectVisualResolved;
	switch (subjectSlug) {
		case 'mathematik':
			resolved = resolveMathematik(text);
			break;
		case 'physik':
			resolved = resolvePhysik(text);
			break;
		case 'chemie':
			resolved = resolveChemie(text);
			break;
		case 'biologie':
			resolved = resolveBiologie(text);
			break;
		case 'geschichte':
			resolved = resolveGeschichte(text, derivedTimeline, headings);
			break;
		case 'geografie':
			resolved = resolveGeografie(text);
			break;
		case 'deutsch':
			resolved = resolveDeutsch(text, derivedTimeline);
			break;
		case 'englisch':
			resolved = resolveEnglisch(text);
			break;
		default:
			return null;
	}

	resolved.subjectName = meta.name;
	return resolved;
}
