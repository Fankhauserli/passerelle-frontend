import { pick, type DrillFamilyId, type DrillQuestion, type Rng } from './types';

interface PromptVariety {
	/** Topic-specific scenario/context openers (text-only, no digits so normalized prompts stay distinct). */
	intros: readonly string[];
	/** Topic-specific formulation/instruction closers. */
	outros: readonly string[];
}

/**
 * Family-specific scenario and formulation pools.
 * Multiplying the existing archetypes/item banks by these textually distinct
 * intros × outros yields well over 50 normalized prompt templates per family
 * without changing the mathematical/chemical/biological answer of a question.
 */
export const STEM_PROMPT_VARIETY: Partial<Record<DrillFamilyId, PromptVariety>> = {
	algebra: {
		intros: [
			'In einer Algebra-Aufgabe:',
			'Bei einer Übung zu Gleichungen und Grundlagen:',
			'In einer Prüfungsvorbereitung zur Algebra:',
			'Beim Lösen einer algebraischen Aufgabe:',
			'In einem Lernset zu Termen und Gleichungen:',
			'Bei einer Anwendung der Gleichungslehre:',
			'In einer Wiederholung zu Potenzen und Gleichungen:',
			'Bei der Analyse eines algebraischen Ausdrucks:',
			'In einer Klausur zur Algebra:',
			'Beim Bearbeiten einer Grundlagenaufgabe zur Algebra:'
		],
		outros: [
			'Notiere die entscheidenden Rechenschritte.',
			'Begründe dein Ergebnis kurz.',
			'Gib die Lösung eindeutig an.',
			'Zeige dein Vorgehen nachvollziehbar.',
			'Fasse das Ergebnis in einem Satz zusammen.',
			'Prüfe deine Lösung durch Einsetzen.'
		]
	},
	funktionen: {
		intros: [
			'In einer Aufgabe zu Funktionen und Funktionsklassen:',
			'Bei der Untersuchung einer Funktion:',
			'In einer Prüfungsvorbereitung zu Funktionsklassen:',
			'Beim Analysieren eines Funktionsgraphen:',
			'In einem Lernset zu Definitionsbereichen und Funktionen:',
			'Bei einer Anwendung von Funktionen:',
			'In einer Übung zu Funktionsklassen:',
			'Bei der Beschreibung einer Funktion:',
			'In einer Klausur zu Funktionen:',
			'Beim Bearbeiten einer Aufgabe zu Funktionsklassen:'
		],
		outros: [
			'Notiere den Rechenweg und begründe deine Wahl.',
			'Bestimme die Lösung und erkläre sie kurz.',
			'Gib das Ergebnis eindeutig an.',
			'Zeige deine Überlegungen nachvollziehbar.',
			'Fasse das Ergebnis in einem Satz zusammen.',
			'Prüfe dein Ergebnis anhand der Funktionsgleichung.'
		]
	},
	ableitung: {
		intros: [
			'Bei der Analyse einer Änderungsrate:',
			'In einer Aufgabe zur Differentialrechnung:',
			'Bei der Untersuchung einer Funktion mit Ableitungen:',
			'In einer Prüfungsvorbereitung zur Ableitung:',
			'Bei der Bestimmung einer momentanen Steigung:',
			'In einer Anwendung der Differentialrechnung:',
			'Bei der Modellierung einer zeitlichen Änderung:',
			'In einer Übung zu Ableitungsregeln:',
			'In einer Klausur zur Differentialrechnung:',
			'Beim Berechnen einer Ableitung:'
		],
		outros: [
			'Notiere die Ableitungsregel und den Rechenweg.',
			'Begründe den entscheidenden Rechenschritt.',
			'Gib den Wert eindeutig an.',
			'Zeige dein Vorgehen nachvollziehbar.',
			'Fasse das Ergebnis in einem Satz zusammen.',
			'Prüfe das Ergebnis auf Plausibilität.'
		]
	},
	kurve: {
		intros: [
			'In einer Aufgabe zur Kurvendiskussion:',
			'Bei der Untersuchung eines Funktionsgraphen:',
			'In einer Prüfungsvorbereitung zu Extremstellen und Tangenten:',
			'Beim Analysieren einer Parabel oder eines Graphen:',
			'In einer Übung zur Kurvendiskussion:',
			'Bei der Bestimmung von Tangenten und Extrempunkten:',
			'In einer Anwendung der Kurvendiskussion:',
			'Bei der Beschreibung des Verlaufs eines Graphen:',
			'In einer Klausur zur Kurvendiskussion:',
			'Beim Bearbeiten einer Aufgabe zu Graphen und Tangenten:'
		],
		outros: [
			'Notiere die Ableitung und den Rechenweg.',
			'Begründe den entscheidenden Schritt.',
			'Gib die gesuchte Grösse eindeutig an.',
			'Zeige dein Vorgehen nachvollziehbar.',
			'Fasse das Ergebnis in einem Satz zusammen.',
			'Prüfe das Ergebnis am Graphen auf Plausibilität.'
		]
	},
	integral: {
		intros: [
			'In einer Aufgabe zur Integralrechnung:',
			'Bei der Berechnung eines Flächeninhalts:',
			'In einer Prüfungsvorbereitung zu bestimmten Integralen:',
			'Bei der Auswertung eines Integrals:',
			'In einer Übung zu Stammfunktionen:',
			'Bei einer Anwendung der Integralrechnung:',
			'In einer Aufgabe zu Flächen unter Graphen:',
			'Bei der Bestimmung eines Mittelwerts oder einer Fläche:',
			'In einer Klausur zur Integralrechnung:',
			'Beim Berechnen eines bestimmten Integrals:'
		],
		outros: [
			'Notiere die Stammfunktion und den Rechenweg.',
			'Begründe die gewählte Stammfunktion kurz.',
			'Gib das Ergebnis eindeutig an.',
			'Zeige die Rechenschritte nachvollziehbar.',
			'Fasse das Ergebnis in einem Satz zusammen.',
			'Prüfe das Ergebnis auf Plausibilität.'
		]
	},
	vektor: {
		intros: [
			'In einer Aufgabe zur Vektorgeometrie:',
			'Bei der Berechnung mit Vektoren im Raum:',
			'In einer Prüfungsvorbereitung zu Vektoren:',
			'Beim Analysieren einer geometrischen Anordnung im Raum:',
			'In einer Übung zum Skalarprodukt und zu Vektoren:',
			'Bei einer Anwendung der Vektorgeometrie:',
			'In einer Aufgabe zu Geraden und Ebenen im Raum:',
			'Bei der Bestimmung einer Vektorgrösse:',
			'In einer Klausur zur Vektorgeometrie:',
			'Beim Rechnen mit räumlichen Vektoren:'
		],
		outros: [
			'Notiere die Vektorschreibweise und den Rechenweg.',
			'Begründe den entscheidenden Rechenschritt.',
			'Gib das Ergebnis eindeutig an.',
			'Zeige dein Vorgehen nachvollziehbar.',
			'Fasse das Ergebnis in einem Satz zusammen.',
			'Prüfe das Ergebnis auf Plausibilität.'
		]
	},
	trigonometrie: {
		intros: [
			'In einer Aufgabe zur Trigonometrie:',
			'Bei der Berechnung in einem Dreieck:',
			'In einer Prüfungsvorbereitung zu Sinus, Kosinus und Tangens:',
			'Bei der Arbeit mit Winkeln und Seiten:',
			'In einer Übung zum Einheitskreis:',
			'Bei einer Anwendung der Trigonometrie:',
			'In einer Aufgabe zu Sinus- und Kosinussatz:',
			'Bei der Untersuchung trigonometrischer Beziehungen:',
			'In einer Klausur zur Trigonometrie:',
			'Beim Berechnen eines Winkels oder einer Seite:'
		],
		outros: [
			'Notiere die verwendete trigonometrische Beziehung.',
			'Begründe den entscheidenden Schritt.',
			'Gib das Ergebnis mit Einheit eindeutig an.',
			'Zeige dein Vorgehen nachvollziehbar.',
			'Fasse das Ergebnis in einem Satz zusammen.',
			'Prüfe das Ergebnis auf Plausibilität.'
		]
	},
	folgen: {
		intros: [
			'In einer Aufgabe zu Folgen und Reihen:',
			'Bei der Untersuchung einer Zahlenfolge:',
			'In einer Prüfungsvorbereitung zu Wachstum und Folgen:',
			'Beim Berechnen eines Glieds oder einer Summe:',
			'In einer Übung zu arithmetischen und geometrischen Folgen:',
			'Bei einer Anwendung von Wachstumsprozessen:',
			'In einer Aufgabe zu Reihen und Grenzwerten:',
			'Bei der Modellierung eines Wachstums oder einer Abnahme:',
			'In einer Klausur zu Folgen und Reihen:',
			'Beim Bearbeiten einer Aufgabe zu Folgen:'
		],
		outros: [
			'Notiere die verwendete Formel und den Rechenweg.',
			'Begründe den Ansatz kurz.',
			'Gib das Ergebnis eindeutig an.',
			'Zeige die Rechenschritte nachvollziehbar.',
			'Fasse das Ergebnis in einem Satz zusammen.',
			'Prüfe das Ergebnis auf Plausibilität.'
		]
	},
	stochastik: {
		intros: [
			'In einer Aufgabe zur Stochastik:',
			'Bei der Berechnung einer Wahrscheinlichkeit:',
			'In einer Prüfungsvorbereitung zu Zufallsexperimenten:',
			'Bei der Auswertung einer Zufallsgrösse:',
			'In einer Übung zur Wahrscheinlichkeitsrechnung:',
			'Bei einer Anwendung der Stochastik:',
			'In einer Aufgabe zu Binomialverteilung und Ereignissen:',
			'Bei der Modellierung eines Zufallsexperiments:',
			'In einer Klausur zur Stochastik:',
			'Beim Bearbeiten einer stochastischen Aufgabe:'
		],
		outros: [
			'Notiere den Ansatz und den Rechenweg.',
			'Begründe die verwendete Wahrscheinlichkeitsformel.',
			'Gib das Ergebnis eindeutig an.',
			'Zeige dein Vorgehen nachvollziehbar.',
			'Fasse das Ergebnis in einem Satz zusammen.',
			'Prüfe das Ergebnis auf Plausibilität.'
		]
	},
	stereometrie: {
		intros: [
			'In einer Aufgabe zur Stereometrie:',
			'Bei der Berechnung eines geometrischen Körpers:',
			'In einer Prüfungsvorbereitung zur Raumgeometrie:',
			'Beim Analysieren einer ebenen oder räumlichen Figur:',
			'In einer Übung zu Volumen und Oberfläche:',
			'Bei einer Anwendung der Planimetrie und Stereometrie:',
			'In einer Aufgabe zu Körpern und Beweisen:',
			'Bei der Untersuchung einer geometrischen Konfiguration:',
			'In einer Klausur zur Stereometrie:',
			'Beim Bearbeiten einer Aufgabe zur Geometrie:'
		],
		outros: [
			'Notiere die Formel und den Rechenweg.',
			'Begründe den geometrischen Zusammenhang kurz.',
			'Gib das Ergebnis mit Einheit eindeutig an.',
			'Zeige dein Vorgehen nachvollziehbar.',
			'Fasse das Ergebnis in einem Satz zusammen.',
			'Prüfe das Ergebnis auf Plausibilität.'
		]
	},
	'physik-mech': {
		intros: [
			'In einer Aufgabe zur Mechanik:',
			'Bei der Analyse einer Bewegung:',
			'In einer Prüfungsvorbereitung zu Kraft und Energie:',
			'Beim Berechnen einer mechanischen Grösse:',
			'In einer Übung zu Mechanik und Gravitation:',
			'Bei einer Anwendung der klassischen Mechanik:',
			'In einer Aufgabe zu Bewegung, Arbeit und Energie:',
			'Bei der Untersuchung eines physikalischen Vorgangs:',
			'In einer Klausur zur Mechanik:',
			'Beim Bearbeiten einer Mechanik-Aufgabe:'
		],
		outros: [
			'Notiere die physikalische Formel und den Rechenweg.',
			'Begründe den gewählten Ansatz kurz.',
			'Gib das Ergebnis mit Einheit eindeutig an.',
			'Zeige die Rechenschritte nachvollziehbar.',
			'Fasse das Ergebnis in einem Satz zusammen.',
			'Prüfe das Ergebnis auf Plausibilität.'
		]
	},
	'physik-wellen': {
		intros: [
			'In einer Aufgabe zu Wellen und Optik:',
			'Bei einer physikalischen Untersuchung von Wellen:',
			'In einer Prüfungsvorbereitung zu Optik, Induktion und Zerfall:',
			'Beim Berechnen einer Wellengrösse:',
			'In einer Übung zu Schwingungen und Wellen:',
			'Bei einer Anwendung der Physik der Wellen:',
			'In einer Aufgabe zu Licht, Induktion oder Radioaktivität:',
			'Bei der Auswertung eines physikalischen Experiments:',
			'In einer Klausur zu Wellen und Optik:',
			'Beim Bearbeiten einer Aufgabe zur Wellenphysik:'
		],
		outros: [
			'Notiere die physikalische Beziehung und den Rechenweg.',
			'Begründe den gewählten Ansatz kurz.',
			'Gib das Ergebnis mit Einheit eindeutig an.',
			'Zeige die Rechenschritte nachvollziehbar.',
			'Fasse das Ergebnis in einem Satz zusammen.',
			'Prüfe das Ergebnis auf Plausibilität.'
		]
	},
	'chemie-atom': {
		intros: [
			'In einer Aufgabe zum Atombau:',
			'Bei der Analyse eines Atoms oder Moleküls:',
			'In einer Prüfungsvorbereitung zu Atombau und Bindungen:',
			'Beim Bestimmen einer chemischen Struktur:',
			'In einer Übung zum Periodensystem und zur Molekülgeometrie:',
			'Bei einer Anwendung der Atom- und Bindungslehre:',
			'In einer Aufgabe zu Orbitalen und chemischen Bindungen:',
			'Bei der Untersuchung von Molekülen und Ionen:',
			'In einer Klausur zu Atombau und Bindungen:',
			'Beim Bearbeiten einer Aufgabe zum Atombau:'
		],
		outros: [
			'Begründe deine Antwort mit dem chemischen Modell.',
			'Notiere die entscheidenden Teilchen und Bindungen.',
			'Gib die Antwort eindeutig an.',
			'Zeige deine Überlegungen nachvollziehbar.',
			'Fasse das Ergebnis in einem Satz zusammen.',
			'Prüfe die Aussage auf chemische Plausibilität.'
		]
	},
	'chemie-stoech': {
		intros: [
			'In einer Aufgabe zur Stöchiometrie:',
			'Bei der Berechnung einer Stoffportion:',
			'In einer Prüfungsvorbereitung zu Mol und Gasgesetzen:',
			'Beim Rechnen mit Stoffmengen und Konzentrationen:',
			'In einer Übung zur Stöchiometrie:',
			'Bei einer Anwendung chemischer Berechnungen:',
			'In einer Aufgabe zu Reaktionsgleichungen und Ausbeute:',
			'Bei der Analyse einer chemischen Reaktion:',
			'In einer Klausur zur Stöchiometrie:',
			'Beim Bearbeiten einer stöchiometrischen Aufgabe:'
		],
		outros: [
			'Notiere die Stoffmengenbeziehung und den Rechenweg.',
			'Begründe den gewählten Rechenansatz kurz.',
			'Gib das Ergebnis mit Einheit eindeutig an.',
			'Zeige die Rechenschritte nachvollziehbar.',
			'Fasse das Ergebnis in einem Satz zusammen.',
			'Prüfe das Ergebnis auf Plausibilität.'
		]
	},
	'chemie-gleichgewicht': {
		intros: [
			'In einer Aufgabe zu Kinetik und Gleichgewicht:',
			'Bei der Analyse einer chemischen Reaktion:',
			'In einer Prüfungsvorbereitung zu Energetik und Gleichgewicht:',
			'Beim Bestimmen einer Gleichgewichtslage:',
			'In einer Übung zu Reaktionsgeschwindigkeit und Katalyse:',
			'Bei einer Anwendung des Massenwirkungsgesetzes:',
			'In einer Aufgabe zu endothermen und exothermen Reaktionen:',
			'Bei der Untersuchung eines Gleichgewichts:',
			'In einer Klausur zu Kinetik und Gleichgewicht:',
			'Beim Bearbeiten einer Aufgabe zum chemischen Gleichgewicht:'
		],
		outros: [
			'Begründe deine Antwort mit dem chemischen Prinzip.',
			'Notiere die entscheidende Beziehung und den Rechenweg.',
			'Gib das Ergebnis eindeutig an.',
			'Zeige dein Vorgehen nachvollziehbar.',
			'Fasse das Ergebnis in einem Satz zusammen.',
			'Prüfe die Aussage auf chemische Plausibilität.'
		]
	},
	'chemie-ph': {
		intros: [
			'In einer Aufgabe zu Säuren, Basen und Elektrochemie:',
			'Bei der Berechnung eines pH-Werts oder Potenzials:',
			'In einer Prüfungsvorbereitung zu pH, Puffer und Redox:',
			'Beim Arbeiten mit Konzentrationen und Elektroden:',
			'In einer Übung zu Säure-Base-Reaktionen:',
			'Bei einer Anwendung der Elektrochemie:',
			'In einer Aufgabe zu Puffern, Löslichkeit oder Nernst:',
			'Bei der Analyse einer wässrigen Lösung:',
			'In einer Klausur zu Säuren, Basen und Redox:',
			'Beim Bearbeiten einer Aufgabe zur Elektrochemie:'
		],
		outros: [
			'Notiere die verwendete Beziehung und den Rechenweg.',
			'Begründe deinen Ansatz mit einem chemischen Prinzip.',
			'Gib das Ergebnis mit Einheit eindeutig an.',
			'Zeige die Rechenschritte nachvollziehbar.',
			'Fasse das Ergebnis in einem Satz zusammen.',
			'Prüfe das Ergebnis auf Plausibilität.'
		]
	},
	'chemie-organik': {
		intros: [
			'In einer Aufgabe zur organischen Chemie:',
			'Bei der Analyse einer organischen Verbindung:',
			'In einer Prüfungsvorbereitung zu Stoffklassen und Reaktionen:',
			'Beim Bestimmen einer funktionellen Gruppe oder eines Produkts:',
			'In einer Übung zu Isomerie und Reaktionstypen:',
			'Bei einer Anwendung der Organik und Biochemie:',
			'In einer Aufgabe zu Kunststoffen und Biomolekülen:',
			'Bei der Untersuchung einer organischen Reaktion:',
			'In einer Klausur zur organischen Chemie:',
			'Beim Bearbeiten einer Aufgabe zur Organik:'
		],
		outros: [
			'Begründe deine Antwort mit der Struktur der Verbindung.',
			'Notiere die entscheidende Reaktionsbeziehung.',
			'Gib die Antwort eindeutig an.',
			'Zeige deine Überlegungen nachvollziehbar.',
			'Fasse das Ergebnis in einem Satz zusammen.',
			'Prüfe die Zuordnung auf chemische Plausibilität.'
		]
	},
	'chemie-iupac': {
		intros: [
			'In einer Aufgabe zur IUPAC-Nomenklatur:',
			'Bei der Benennung einer organischen Verbindung:',
			'In einer Prüfungsvorbereitung zur Nomenklatur:',
			'Beim Bestimmen eines systematischen Namens oder einer Formel:',
			'In einer Übung zur IUPAC-Nomenklatur:',
			'Bei einer Anwendung der organischen Nomenklatur:',
			'In einer Aufgabe zu Alkanen, Alkenen und funktionellen Gruppen:',
			'Bei der Analyse einer Strukturformel:',
			'In einer Klausur zur IUPAC-Nomenklatur:',
			'Beim Bearbeiten einer Nomenklatur-Aufgabe:'
		],
		outros: [
			'Begründe die Benennung mit den IUPAC-Regeln.',
			'Notiere die längste Kette und die Priorität der Gruppe.',
			'Gib den Namen oder die Formel eindeutig an.',
			'Zeige dein Vorgehen nachvollziehbar.',
			'Fasse das Ergebnis in einem Satz zusammen.',
			'Prüfe die Zuordnung auf chemische Plausibilität.'
		]
	},
	'bio-zelle': {
		intros: [
			'In einer Aufgabe zur Zellbiologie:',
			'Bei der Untersuchung einer Zelle:',
			'In einer Prüfungsvorbereitung zu Zellorganellen und Biomembranen:',
			'Beim Analysieren eines zellbiologischen Vorgangs:',
			'In einer Übung zu Zellbiologie und Membrantransport:',
			'Bei einer Anwendung der Zellbiologie:',
			'In einer Aufgabe zu Organellen und Osmose:',
			'Bei der Auswertung eines zellbiologischen Beispiels:',
			'In einer Klausur zur Zellbiologie:',
			'Beim Bearbeiten einer Aufgabe zu Zellen:'
		],
		outros: [
			'Begründe dein Ergebnis mit zellbiologischen Fachbegriffen.',
			'Notiere die entscheidende zellbiologische Beziehung.',
			'Gib das Ergebnis mit Einheit eindeutig an.',
			'Zeige deine Überlegungen nachvollziehbar.',
			'Fasse das Ergebnis in einem Satz zusammen.',
			'Prüfe die Aussage auf biologische Plausibilität.'
		]
	},
	'bio-stoffwechsel': {
		intros: [
			'In einer Aufgabe zu Enzymen und Stoffwechsel:',
			'Bei der Analyse eines Stoffwechselvorgangs:',
			'In einer Prüfungsvorbereitung zu Enzymen, Atmung und Photosynthese:',
			'Beim Untersuchen einer enzymatischen Reaktion:',
			'In einer Übung zu Zellatmung und Photosynthese:',
			'Bei einer Anwendung der Stoffwechselbiologie:',
			'In einer Aufgabe zu ATP, Enzymkinetik und Energiefluss:',
			'Bei der Auswertung eines Stoffwechsel-Beispiels:',
			'In einer Klausur zu Enzymen und Stoffwechsel:',
			'Beim Bearbeiten einer Stoffwechsel-Aufgabe:'
		],
		outros: [
			'Begründe deine Antwort mit dem passenden Stoffwechselkonzept.',
			'Notiere die entscheidende Bilanz oder Reaktion.',
			'Gib das Ergebnis eindeutig an.',
			'Zeige deine Überlegungen nachvollziehbar.',
			'Fasse das Ergebnis in einem Satz zusammen.',
			'Prüfe die Aussage auf biologische Plausibilität.'
		]
	},
	'bio-stammbaum': {
		intros: [
			'In einer Aufgabe zur Stammbaumanalyse:',
			'Bei der genetischen Beratung einer Familie:',
			'In einer Prüfungsvorbereitung zur Genetik:',
			'Beim Analysieren eines Familienstammbaums:',
			'In einer Übung zu Erbgang und Vererbung:',
			'Bei einer Anwendung der humangenetischen Analyse:',
			'In einer Aufgabe zu Pedigree und Erbgang:',
			'Bei der Untersuchung eines Erbmerkmals:',
			'In einer Klausur zur Stammbaumanalyse:',
			'Beim Bearbeiten einer genetischen Aufgabe:'
		],
		outros: [
			'Begründe deine Antwort mit dem Stammbaum.',
			'Notiere die entscheidende Schlussfolgerung.',
			'Gib die Antwort eindeutig an.',
			'Zeige deine Deduktion nachvollziehbar.',
			'Fasse das Ergebnis in einem Satz zusammen.',
			'Prüfe, ob der Erbgang alle Personen erklärt.'
		]
	},
	'bio-mensch': {
		intros: [
			'In einer Aufgabe zur Humanbiologie:',
			'Bei der Analyse eines menschlichen Organsystems:',
			'In einer Prüfungsvorbereitung zu Kreislauf, Nerven und Immunsystem:',
			'Beim Untersuchen einer physiologischen Funktion:',
			'In einer Übung zu Humanbiologie und Sinnesorganen:',
			'Bei einer Anwendung der Humanbiologie:',
			'In einer Aufgabe zu Organen, Hormonen und Abwehr:',
			'Bei der Auswertung eines physiologischen Beispiels:',
			'In einer Klausur zur Humanbiologie:',
			'Beim Bearbeiten einer humanbiologischen Aufgabe:'
		],
		outros: [
			'Begründe deine Antwort mit physiologischen Fachbegriffen.',
			'Notiere die entscheidende Beziehung im Organsystem.',
			'Gib das Ergebnis mit Einheit eindeutig an.',
			'Zeige deine Überlegungen nachvollziehbar.',
			'Fasse das Ergebnis in einem Satz zusammen.',
			'Prüfe die Aussage auf biologische Plausibilität.'
		]
	},
	'bio-oeko-evo': {
		intros: [
			'In einer Aufgabe zu Evolution und Ökologie:',
			'Bei der Analyse eines Ökosystems:',
			'In einer Prüfungsvorbereitung zu Evolution und Stoffkreisläufen:',
			'Beim Untersuchen eines evolutionären Prozesses:',
			'In einer Übung zu Artbildung und Populationsdynamik:',
			'Bei einer Anwendung der Ökologie:',
			'In einer Aufgabe zu Selektion, Energiefluss und Sukzession:',
			'Bei der Auswertung eines ökologischen Beispiels:',
			'In einer Klausur zu Evolution und Ökologie:',
			'Beim Bearbeiten einer Aufgabe zu Ökosystemen:'
		],
		outros: [
			'Begründe deine Antwort mit ökologischen oder evolutionsbiologischen Fachbegriffen.',
			'Notiere die entscheidende Beziehung im Ökosystem.',
			'Gib das Ergebnis mit Einheit eindeutig an.',
			'Zeige deine Überlegungen nachvollziehbar.',
			'Fasse das Ergebnis in einem Satz zusammen.',
			'Prüfe die Aussage auf biologische Plausibilität.'
		]
	}
};

/**
 * Wrap a generated STEM question with a topic-specific scenario intro and
 * formulation closer. The underlying question/answer/steps are unchanged, while
 * the normalized prompt text becomes unique across the family's scenario pool.
 */
export function applyPromptVariety(q: DrillQuestion, rng: Rng): DrillQuestion {
	const pool = STEM_PROMPT_VARIETY[q.family];
	if (!pool) return q;
	const intro = pick(rng, pool.intros);
	const outro = pick(rng, pool.outros);
	return {
		...q,
		promptMd: `${intro} ${q.promptMd} ${outro}`
	};
}
