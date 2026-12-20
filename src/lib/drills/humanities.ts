import {
	pick,
	randInt,
	roundTo,
	shuffle,
	type DrillDifficulty,
	type DrillFamilyId,
	type DrillQuestion,
	type Rng
} from './types';

let idSeq = 0;

function makeId(prefix: string, rng: Rng): string {
	idSeq += 1;
	return `${prefix}-${Math.floor(rng() * 1e6).toString(36)}-${idSeq.toString(36)}`;
}

const FAM_GESCHICHTE = 'geschichte' as DrillFamilyId;
const FAM_GEOGRAFIE = 'geografie' as DrillFamilyId;
const FAM_DEUTSCH = 'deutsch' as DrillFamilyId;
const FAM_ENGLISCH = 'englisch' as DrillFamilyId;

interface ChoiceMeta {
	id: string;
	family: DrillFamilyId;
	subjectSlug: string;
	diff: DrillDifficulty;
	title: string;
	promptMd: string;
}

interface ChoiceCase {
	title: string;
	promptMd: string;
	correct: string;
	wrong: readonly string[];
	stepsMd: readonly string[];
}

function choiceSet(
	rng: Rng,
	correct: string,
	wrong: readonly string[],
	total = 4
): { choices: string[]; choiceAnswer: string } {
	const uniqueWrong = [...new Set(wrong.filter((value) => value !== correct))];
	const picked = shuffle(rng, uniqueWrong).slice(0, Math.max(1, total - 1));
	return {
		choices: shuffle(rng, [correct, ...picked]),
		choiceAnswer: correct
	};
}

function choiceQ(
	rng: Rng,
	meta: ChoiceMeta,
	correct: string,
	wrong: readonly string[],
	stepsMd: readonly string[],
	solutionSummaryMd?: string,
	total = 4
): DrillQuestion {
	const { choices, choiceAnswer } = choiceSet(rng, correct, wrong, total);
	return {
		id: meta.id,
		family: meta.family,
		subjectSlug: meta.subjectSlug,
		difficulty: meta.diff,
		title: meta.title,
		promptMd: meta.promptMd,
		answerKind: 'choice',
		choices,
		choiceAnswer,
		stepsMd: [...stepsMd],
		solutionSummaryMd: solutionSummaryMd ?? `Richtige Antwort: **${correct}**`
	};
}

function numericQ(
	meta: ChoiceMeta,
	answer: number,
	tolerance: number,
	unit: string | undefined,
	stepsMd: readonly string[],
	solutionSummaryMd: string
): DrillQuestion {
	const q: DrillQuestion = {
		id: meta.id,
		family: meta.family,
		subjectSlug: meta.subjectSlug,
		difficulty: meta.diff,
		title: meta.title,
		promptMd: meta.promptMd,
		answerKind: 'numeric',
		numericAnswer: answer,
		tolerance,
		stepsMd: [...stepsMd],
		solutionSummaryMd
	};
	if (unit) q.unit = unit;
	return q;
}

function caseQ(
	rng: Rng,
	meta: Omit<ChoiceMeta, 'title' | 'promptMd'>,
	item: ChoiceCase,
	total = 4
): DrillQuestion {
	return choiceQ(
		rng,
		{ ...meta, title: item.title, promptMd: item.promptMd },
		item.correct,
		item.wrong,
		item.stepsMd,
		undefined,
		total
	);
}

function wrongChoices(all: readonly string[], correct: string): string[] {
	return all.filter((value) => value !== correct);
}

// ---------------------------------------------------------------------------
// Geschichte
// ---------------------------------------------------------------------------

const GESCHICHTE_QUELLEN_KATEGORIEN = [
	'Überrest (unbeabsichtigtes Zeugnis)',
	'Tradition (beabsichtigtes Zeugnis)',
	'Forschungsliteratur (Darstellung)',
	'Fiktionaler Text'
] as const;

interface QuellenCase {
	source: string;
	kind: 'ueberrest' | 'tradition';
	reason: string;
}

const GESCHICHTE_QUELLEN: readonly QuellenCase[] = [
	{
		source: 'ein bronzezeitliches Kupferbeil aus einem Grab',
		kind: 'ueberrest',
		reason:
			'Der Grabfund ist ein unbeabsichtigt erhaltenes Sachzeugnis; niemand hat ihn für die Nachwelt verfasst.'
	},
	{
		source: 'die Rechenschaftsinschrift «Res Gestae» des Kaisers Augustus',
		kind: 'tradition',
		reason:
			'Augustus liess seine Taten bewusst für die Öffentlichkeit und die Nachwelt aufzeichnen – ein intendiertes politisches Zeugnis.'
	},
	{
		source: 'die Chronik des Schweizer Geschichtsschreibers Aegidius Tschudi',
		kind: 'tradition',
		reason: 'Eine Chronik wird bewusst verfasst, um Geschichte zu überliefern und zu deuten.'
	},
	{
		source: 'gotische Kirchenfenster aus dem 13. Jahrhundert',
		kind: 'ueberrest',
		reason:
			'Erhaltene Bausubstanz und Ausstattung sind unbeabsichtigte Sachzeugnisse vergangener Nutzung und Handwerkstechnik.'
	},
	{
		source: 'der Bundesbrief der Eidgenossen von 1291',
		kind: 'tradition',
		reason:
			'Der Bundesbrief ist eine bewusst formulierte Rechtsurkunde, welche die Bündnisgemeinschaft überliefern sollte.'
	},
	{
		source: 'Tonkrüge und Werkzeugreste aus einer römischen Siedlung',
		kind: 'ueberrest',
		reason:
			'Alltagsgegenstände und Siedlungsreste sind unbeabsichtigt im Boden erhalten geblieben und wurden nicht als Bericht verfasst.'
	},
	{
		source: 'die Memoiren eines bernischen Offiziers über den Sonderbundskrieg',
		kind: 'tradition',
		reason:
			'Memoiren sind bewusst verfasste Selbstzeugnisse; sie deuten und rechtfertigen die Erinnerung des Verfassers.'
	},
	{
		source: 'ein mittelalterlicher Pflug, der bei Ausgrabungen gefunden wurde',
		kind: 'ueberrest',
		reason:
			'Der Pflug ist ein unbeabsichtigt erhaltenes Arbeitsobjekt und kein absichtlich überliefertes Zeugnis.'
	},
	{
		source: 'eine mittelalterliche Klosterurkunde über eine Landschenkung',
		kind: 'tradition',
		reason:
			'Die Urkunde wurde bewusst ausgestellt, um den Rechtsanspruch des Klosters festzuhalten und zu überliefern.'
	}
];

interface ChronoEntry {
	name: string;
	year: string;
}

interface ChronoSet {
	items: readonly ChronoEntry[];
}

const GESCHICHTE_CHRONOLOGIE: readonly ChronoSet[] = [
	{
		items: [
			{ name: 'Unabhängigkeitserklärung der USA', year: '1776' },
			{ name: 'Beginn der Französischen Revolution', year: '1789' },
			{ name: 'Wiener Kongress', year: '1815' },
			{ name: 'Ausbruch des Ersten Weltkriegs', year: '1914' }
		]
	},
	{
		items: [
			{ name: 'Beginn der Reformation', year: '1517' },
			{ name: 'Westfälischer Frieden', year: '1648' },
			{ name: 'Französische Revolution', year: '1789' },
			{ name: 'Gründung des Schweizer Bundesstaates', year: '1848' }
		]
	},
	{
		items: [
			{ name: 'Sonderbundskrieg', year: '1847' },
			{ name: 'Gründung des Deutschen Reiches', year: '1871' },
			{ name: 'Ausbruch des Ersten Weltkriegs', year: '1914' },
			{ name: 'Ausbruch des Zweiten Weltkriegs', year: '1939' }
		]
	},
	{
		items: [
			{ name: 'Helvetische Republik', year: '1798' },
			{ name: 'Wiener Kongress', year: '1815' },
			{ name: 'Bundesverfassung der Schweiz', year: '1848' },
			{ name: 'Frauenstimmrecht auf eidgenössischer Ebene', year: '1971' }
		]
	},
	{
		items: [
			{ name: 'Oktoberrevolution in Russland', year: '1917' },
			{ name: 'Versailler Vertrag', year: '1919' },
			{ name: 'Beginn des Zweiten Weltkriegs', year: '1939' },
			{ name: 'Gründung der UNO', year: '1945' }
		]
	},
	{
		items: [
			{ name: 'Truman-Doktrin als Auftakt des Kalten Krieges', year: '1947' },
			{ name: 'Mauerbau in Berlin', year: '1961' },
			{ name: 'Fall der Berliner Mauer', year: '1989' },
			{ name: 'Auflösung der Sowjetunion', year: '1991' }
		]
	},
	{
		items: [
			{ name: 'Beginn der Industrialisierung in England', year: 'um 1760' },
			{ name: 'Eröffnung der Eisenbahn Liverpool–Manchester', year: '1830' },
			{ name: 'Sonderbundskrieg', year: '1847' },
			{ name: 'Gründung des Schweizer Bundesstaates', year: '1848' }
		]
	},
	{
		items: [
			{ name: 'Beginn der Französischen Revolution', year: '1789' },
			{ name: 'Beginn der Industrialisierung in England', year: 'um 1760' },
			{ name: 'Sonderbundskrieg', year: '1847' },
			{ name: 'Gründung des Deutschen Reiches', year: '1871' }
		]
	}
];

interface BegriffCase {
	term: string;
	definition: string;
}

const GESCHICHTE_BEGRIFFE: readonly BegriffCase[] = [
	{
		term: 'Gewaltenteilung',
		definition:
			'Aufteilung der Staatsgewalt in Legislative, Exekutive und Judikative, um Machtmissbrauch zu verhindern (Montesquieu).'
	},
	{
		term: 'Volkssouveränität',
		definition:
			'Prinzip, dass alle Staatsgewalt vom Volk ausgeht und die Herrschaft auf dessen Zustimmung beruht (Rousseau).'
	},
	{
		term: 'Aufklärung',
		definition:
			'Ausgang des Menschen aus seiner selbstverschuldeten Unmündigkeit; Leitspruch «Sapere aude – habe Mut, dich deines eigenen Verstandes zu bedienen» (Kant).'
	},
	{
		term: 'Konstitutionelle Monarchie',
		definition:
			'Staatsform, in der ein Monarch regiert, dessen Macht durch eine Verfassung und ein Parlament begrenzt wird.'
	},
	{
		term: 'Code civil',
		definition:
			'1804 unter Napoleon eingeführte zivile Gesetzessammlung, die rechtliche Gleichheit und das Eigentumsrecht sichert.'
	},
	{
		term: 'Jakobiner',
		definition:
			'Radikale revolutionäre Gruppe um Robespierre, die 1793/94 die Terrorherrschaft in Frankreich prägte.'
	},
	{
		term: 'Restauration',
		definition:
			'Wiederherstellung der vorrevolutionären monarchischen Ordnung nach dem Wiener Kongress von 1815.'
	},
	{
		term: 'Heilige Allianz',
		definition:
			'Bündnis der konservativen Monarchien Russlands, Preussens und Österreichs zur Sicherung der alten Ordnung (1815).'
	},
	{
		term: 'Gleichgewicht der Mächte',
		definition:
			'Leitidee des Wiener Kongresses, durch ein Machtgleichgewicht zwischen den Grossmächten dauerhaften Frieden zu sichern.'
	}
];

interface JahrCase {
	question: string;
	year: number;
	explanation: string;
}

const GESCHICHTE_SCHWEIZ_JAHR: readonly JahrCase[] = [
	{
		question: 'In welchem Jahr wurde die Helvetische Republik ausgerufen?',
		year: 1798,
		explanation:
			'Napoleon ersetzte die alte Eidgenossenschaft 1798 durch die zentralistisch organisierte Helvetische Republik.'
	},
	{
		question: 'In welchem Jahr trat die Mediationsakte in Kraft?',
		year: 1803,
		explanation:
			'Die Mediationsakte Napoleons von 1803 schuf die Schweiz als föderalen Staatenbund mit 19 Kantonen.'
	},
	{
		question: 'In welchem Jahr fand der Sonderbundskrieg statt?',
		year: 1847,
		explanation:
			'Der kurze Sonderbundskrieg endete 1847 mit der Niederlage der konservativen Sonderbundskantone und ebnete den Weg zum Bundesstaat.'
	},
	{
		question: 'In welchem Jahr wurde die erste eidgenössische Bundesverfassung angenommen?',
		year: 1848,
		explanation:
			'Am 12. September 1848 nahm die Tagsatzung die Bundesverfassung an; sie begründete den Schweizer Bundesstaat.'
	},
	{
		question: 'In welchem Jahr stimmte die Schweiz über den EWR-Beitritt ab?',
		year: 1992,
		explanation:
			'Am 6. Dezember 1992 lehnte die Stimmbevölkerung den Beitritt zum Europäischen Wirtschaftsraum knapp ab.'
	},
	{
		question: 'In welchem Jahr wurde das Frauenstimmrecht auf eidgenössischer Ebene eingeführt?',
		year: 1971,
		explanation:
			'In der Volksabstimmung vom 7. Februar 1971 stimmten die damals stimmberechtigten Männer der Einführung des Frauenstimmrechts zu.'
	},
	{
		question: 'In welchem Jahr wurde der Kanton Jura neu gegründet?',
		year: 1979,
		explanation:
			'Nach den Juraplebisziten entstand 1979 der Kanton Jura als 23. Kanton der Schweiz.'
	},
	{
		question: 'In welchem Jahr trat die Schweiz der UNO bei?',
		year: 2002,
		explanation:
			'Nach der Volksabstimmung vom 3. März 2002 wurde die Schweiz am 10. September 2002 Mitglied der Vereinten Nationen.'
	},
	{
		question:
			'In welchem Jahr regelte der Bundesvertrag die Schweizer Eidgenossenschaft nach dem Wiener Kongress neu?',
		year: 1815,
		explanation:
			'Der Bundesvertrag von 1815 organisierte den Staatenbund mit 22 Kantonen; Wallis, Neuenburg und Genf kamen neu hinzu.'
	}
];

interface UrsacheFolgeCase {
	cause: string;
	effect: string;
	steps: readonly string[];
}

const GESCHICHTE_URSACHE_FOLGE: readonly UrsacheFolgeCase[] = [
	{
		cause:
			'die Erfindung leistungsfähiger Dampfmaschinen und der Ausbau des Eisenbahnnetzes im 19. Jahrhundert',
		effect:
			'Die industrielle Produktion verbreitete sich rascher, und überregionale Märkte für Güter und Menschen wuchsen zusammen.',
		steps: [
			'Dampfmaschine und Eisenbahn senkten Transport- und Produktionskosten und machten Fabrikproduktion in grossem Massstab möglich.',
			'Die Folge ist die Beschleunigung der Industrialisierung und die Entstehung integrierter Märkte.'
		]
	},
	{
		cause: 'die Mechanisierung der Baumwollspinnerei und die Verdrängung der Heimweberei',
		effect:
			'Viele Handwerker verarmten, wanderten in die Städte ab und bildeten ein städtisches Proletariat – den Kern der Sozialen Frage.',
		steps: [
			'Maschinelle Massenproduktion war billiger als Handarbeit und zerstörte die Existenzgrundlage der Heimweber.',
			'Daraus folgten Landflucht, Verstädterung und soziale Not, die als Soziale Frage debattiert wurde.'
		]
	},
	{
		cause: 'das starke Bevölkerungswachstum und die Landflucht im 19. Jahrhundert',
		effect:
			'Städte wuchsen rasch, es entstanden überfüllte Wohnquartiere und wachsende soziale Not – ein Kernproblem der Sozialen Frage.',
		steps: [
			'Landwirtschaftliche Krisen und fehlende Erwerbsmöglichkeiten auf dem Land trieben Menschen in die Städte.',
			'Die Städte konnten den Zustrom nicht geordnet bewältigen; Elendsquartiere und soziale Spannungen nahmen zu.'
		]
	},
	{
		cause: 'der Imperialismus und das Wettrüsten der Grossmächte vor 1914',
		effect:
			'Wachsende Bündnisverpflichtungen und Krisenstimmung mündeten im Sommer 1914 in den Ersten Weltkrieg.',
		steps: [
			'Kolonialrivalitäten, Nationalismus und Wettrüsten verschärften die Spannungen zwischen den europäischen Grossmächten.',
			'Das Bündnissystem (Triple Entente gegen Triple Allianz) zog nach der Julikrise fast alle Grossmächte in den Krieg.'
		]
	},
	{
		cause: 'die Weltwirtschaftskrise ab 1929',
		effect:
			'Massenarbeitslosigkeit und radikale Wahlerfolge antidemokratischer Parteien, darunter der NSDAP, destabilisierten die Weimarer Republik.',
		steps: [
			'Der Börsenkrach von 1929 löste Bankenkrisen, Produktionsrückgang und Massenarbeitslosigkeit aus.',
			'Die Not radikalisierte die Wähler und verschaffte der NSDAP ab 1930 massiven Zulauf.'
		]
	},
	{
		cause:
			'die Bestimmungen des Versailler Vertrags (Kriegsschuld, Reparationen, Gebietsabtretungen)',
		effect:
			'Revanchistische Stimmung und Legitimationsprobleme belasteten die Weimarer Republik in Deutschland.',
		steps: [
			'Der Vertrag von 1919 belastete die junge Republik mit Reparationen und dem Vorwurf der Alleinschuld.',
			'Nationalistische Kreise nutzten dies zur Agitation gegen die Demokratie.'
		]
	},
	{
		cause: 'die nationalsozialistische Rassenideologie und die Bürokratie des NS-Staates',
		effect:
			'Die systematische Verfolgung und industriell organisierte Ermordung der europäischen Juden im Holocaust.',
		steps: [
			'Antisemitismus war zentraler Bestandteil der NS-Ideologie und wurde staatlich in Gesetze, Verwaltung und Armee eingebunden.',
			'Die Vernichtung wurde bürokratisch geplant und in Vernichtungslagern durchgeführt; rund sechs Millionen Juden wurden ermordet.'
		]
	},
	{
		cause: 'die Berliner Blockade der Sowjetunion 1948/49',
		effect:
			'Die Luftbrücke der Westalliierten nach West-Berlin wurde zur ersten grossen Kraftprobe des Kalten Krieges.',
		steps: [
			'Die Sowjetunion sperrte alle Land- und Wasserwege nach West-Berlin.',
			'Die USA und ihre Verbündeten versorgten die Stadt ein Jahr lang aus der Luft.'
		]
	},
	{
		cause: 'der gewaltfreie Widerstand von Mahatma Gandhi und des Indischen Nationalkongresses',
		effect:
			'Indien erlangte 1947 die Unabhängigkeit, begleitet von der Teilung in Indien und Pakistan.',
		steps: [
			'Gandhis Kampagnen des zivilen Ungehorsams (u.a. Salzmaras 1930) erhöhten den Druck auf die britische Kolonialmacht.',
			'1947 zogen sich die Briten zurück; die Teilung des Subkontinents ging mit Gewalt und Flucht einher.'
		]
	},
	{
		cause: 'die Ölkrisen von 1973 und 1979',
		effect:
			'Wirtschaftliche Stagnation mit hoher Inflation (Stagflation) und verschärfte Debatten über Energieversorgung.',
		steps: [
			'Die drastische Erhöhung der Ölpreise durch die OPEC verteuerte Energie und Produktion.',
			'Viele Industrieländer erlebten gleichzeitig geringes Wachstum und hohe Inflation; alternative Energien wurden diskutiert.'
		]
	},
	{
		cause: 'die Römischen Verträge von 1957',
		effect:
			'Gründung der Europäischen Wirtschaftsgemeinschaft (EWG) und Ausbau der westeuropäischen Integration.',
		steps: [
			'Belgien, Deutschland, Frankreich, Italien, Luxemburg und die Niederlande gründeten 1957 EWG und Euratom.',
			'Die EWG schuf einen gemeinsamen Markt und war ein Meilenstein auf dem Weg zur Europäischen Union.'
		]
	},
	{
		cause: 'die friedliche Revolution und der Fall der Berliner Mauer 1989',
		effect: 'Das Ende der SED-Herrschaft und der Weg zur deutschen Wiedervereinigung 1990.',
		steps: [
			'Massenproteste und Ausreisewellen in der DDR führten im Herbst 1989 zum Rücktritt der SED-Führung und zur Öffnung der Grenzen.',
			'Am 3. Oktober 1990 wurde die Wiedervereinigung vollzogen.'
		]
	}
];

const GESCHICHTE_SCHWEIZ_EREIGNISSE: readonly { year: number; event: string }[] = [
	{ year: 1798, event: 'Ausrufung der Helvetischen Republik' },
	{ year: 1803, event: 'Inkrafttreten der Mediationsakte' },
	{ year: 1815, event: 'Bundesvertrag als Staatenbund mit 22 Kantonen' },
	{ year: 1847, event: 'Sonderbundskrieg' },
	{ year: 1848, event: 'Gründung des Schweizer Bundesstaates mit Bundesverfassung' },
	{ year: 1874, event: 'Totalrevision der Bundesverfassung mit fakultativem Referendum' },
	{ year: 1971, event: 'Einführung des Frauenstimmrechts auf eidgenössischer Ebene' },
	{ year: 1979, event: 'Gründung des Kantons Jura' },
	{ year: 1992, event: 'Ablehnung des EWR-Beitritts in der Volksabstimmung' },
	{ year: 2002, event: 'Beitritt der Schweiz zur UNO' }
];

interface QuellenkritikCase {
	scenario: string;
	correct: string;
	wrong: readonly string[];
	steps: readonly string[];
}

const GESCHICHTE_QUELLENKRITIK: readonly QuellenkritikCase[] = [
	{
		scenario: 'Ein Feldherr beschreibt in seinen Memoiren seine eigenen militärischen Erfolge.',
		correct:
			'Die Quelle ist ein bewusst verfasstes Selbstzeugnis (Tradition); sie ist subjektiv und neigt dazu, das eigene Handeln zu rechtfertigen.',
		wrong: [
			'Die Quelle ist ein unbeabsichtigter Überrest und daher völlig objektiv.',
			'Die Quelle ist Forschungsliteratur und fasst den Forschungsstand zusammen.',
			'Die Quelle ist eine amtliche Statistik mit repräsentativen Daten.'
		],
		steps: [
			'Memoiren sind beabsichtigte Selbstzeugnisse (Tradition), die Erinnerung auswählen und deuten.',
			'Eigene Erfolge werden meist hervorgehoben, Fehler und Zufälle eher ausgeblendet – die Perspektive ist interessegeleitet.'
		]
	},
	{
		scenario:
			'Ein Kaufmann berichtet 1780 in einem privaten Brief an seine Frau über stark gestiegene Getreidepreise.',
		correct:
			'Es handelt sich um ein Selbstzeugnis (Tradition) mit individueller, situativer Perspektive; der Brief belegt Erfahrungen, lässt sich aber nicht ohne Prüfung verallgemeinern.',
		wrong: [
			'Der Brief ist ein amtlicher Überrest und beweist die Preise für das ganze Land.',
			'Der Brief ist Sekundärliteratur und fasst die Forschung zur Versorgungslage zusammen.',
			'Der Brief ist eine fiktionale Quelle ohne historischen Aussagewert.'
		],
		steps: [
			'Private Briefe sind bewusst verfasste Selbstzeugnisse und gehören zur Tradition.',
			'Ein einzelner Brief zeigt eine persönliche Momentaufnahme; für allgemeine Aussagen braucht es weitere Quellen (z.B. Preistabellen).'
		]
	},
	{
		scenario:
			'Ein beamter Statistiker erstellt 1850 eine Erhebung über die Zahl der Fabrikarbeiter in einer Stadt.',
		correct:
			'Die amtliche Erhebung liefert quantitative Daten, ist aber von Erfassungskriterien, Interessen und möglichen Lücken der Verwaltung abhängig.',
		wrong: [
			'Die Erhebung ist ein fiktionaler Text und hat keinen quantitativen Wert.',
			'Die Erhebung ist ein unbeabsichtigter Überrest ohne jeden Aussagewert über die Stadt.',
			'Die Erhebung ist ein Selbstzeugnis eines einzelnen Arbeiters und damit rein subjektiv.'
		],
		steps: [
			'Amtliche Statistiken entstehen für Verwaltungszwecke und sind daher intentionale Dokumente (Tradition).',
			'Ihre Aussagekraft hängt davon ab, wer erfasst wurde, welche Kategorien verwendet wurden und ob Angaben vollständig sind.'
		]
	},
	{
		scenario:
			'Ein europäischer Reisender beschreibt 1900 das Alltagsleben in einer Kolonie als «primitiv und ungeordnet».',
		correct:
			'Die Quelle gibt eine eurozentrische Fremdperspektive (Tradition) wieder; Aussagen über die Kolonialgesellschaft müssen anhand anderer Quellen geprüft werden.',
		wrong: [
			'Die Quelle ist eine neutrale wissenschaftliche Erhebung ohne kulturelle Vorurteile.',
			'Die Quelle ist ein Überrest, weil sie aus der Kolonie stammt.',
			'Die Quelle ist eine einheimische Selbstbeschreibung der kolonisierten Bevölkerung.'
		],
		steps: [
			'Reiseberichte sind bewusst verfasste Texte (Tradition), die aus der Sicht der Verfasser urteilten.',
			'Kolonialistische Wertungen («primitiv») sagen mehr über die Perspektive des Reisenden als über die beschriebene Gesellschaft aus.'
		]
	},
	{
		scenario:
			'Eine mittelalterliche Urkunde verleiht einem Kloster das Recht, Wald zu roden und Abgaben zu erheben.',
		correct:
			'Die Urkunde ist eine Traditionsquelle mit normativem Anspruch: Sie belegt einen Rechtsanspruch, nicht automatisch die tatsächliche Umsetzung.',
		wrong: [
			'Die Urkunde ist ein unbeabsichtigter Überrest und beweist, dass das Recht tatsächlich so ausgeübt wurde.',
			'Die Urkunde ist eine spätere Forschungsdarstellung über das Kloster.',
			'Die Urkunde ist ein literarischer Text ohne rechtliche Bedeutung.'
		],
		steps: [
			'Urkunden sind absichtlich ausgestellte Rechtsdokumente und gehören zur Tradition.',
			'Sie zeigen, was beansprucht oder geregelt werden sollte; zur realen Praxis braucht es ergänzende Quellen (z.B. Rechnungen, Chroniken).'
		]
	},
	{
		scenario: 'Ein Arbeiter schildert in einem Gedicht von 1890 die Not in einer Fabrikstadt.',
		correct:
			'Die literarische Quelle ist eine subjektive Deutung sozialer Wirklichkeit; sie vermittelt Wahrnehmungen und Wertungen, die mit Sachquellen abgeglichen werden müssen.',
		wrong: [
			'Das Gedicht ist eine amtliche Statistik über die Lebensverhältnisse der Arbeiterschaft.',
			'Das Gedicht ist ein unbeabsichtigter Überrest und daher frei von Wertungen.',
			'Das Gedicht beweist, dass alle Arbeiter der Stadt dieselbe Erfahrung machten.'
		],
		steps: [
			'Literarische Texte sind beabsichtigte Deutungen (Tradition) und geben Stimmungen und Perspektiven wieder.',
			'Sie sind aussagekräftig für Wahrnehmungen, ersetzen aber keine repräsentativen Daten; ein Quellenabgleich ist nötig.'
		]
	}
];

interface ZitatCase {
	quote: string;
	question: string;
	correct: string;
	wrong: readonly string[];
	steps: readonly string[];
}

const GESCHICHTE_ZITATE: readonly ZitatCase[] = [
	{
		quote:
			'«Aufklärung ist der Ausgang des Menschen aus seiner selbst verschuldeten Unmündigkeit. ... Sapere aude! Habe Mut, dich deines eigenen Verstandes zu bedienen!» (Immanuel Kant, 1784)',
		question: 'Welche Kernforderung der Aufklärung formuliert Kant?',
		correct: 'Selbstständiges Denken und den Mut, sich des eigenen Verstandes zu bedienen.',
		wrong: [
			'Die Unterordnung unter die Autorität von Kirche und Fürsten.',
			'Die Rückkehr zur ständischen Ordnung des Mittelalters.',
			'Die Ablehnung jeder vernünftigen Kritik an Traditionen.'
		],
		steps: [
			'Kant bestimmt Unmündigkeit als selbst verschuldet und fordert «Sapere aude» – wage es, dich deines Verstandes zu bedienen.',
			'Daraus folgt die aufklärerische Forderung nach selbstständigem Denken und Kritik an überkommenen Autoritäten.'
		]
	},
	{
		quote:
			'«Les hommes naissent et demeurent libres et égaux en droits.» (Déclaration des droits de l’homme et du citoyen, Artikel 1, 1789)',
		question: 'Welches Prinzip der Französischen Revolution bringt der Artikel zum Ausdruck?',
		correct:
			'Die natürlichen Rechte von Freiheit und Rechtsgleichheit jedes Menschen von Geburt an.',
		wrong: [
			'Die erblichen Vorrechte des Adels und des Klerus.',
			'Das Gottesgnadentum des Königs als einzige Rechtsquelle.',
			'Ein Zensuswahlrecht, das nur Grundbesitzern politische Rechte gibt.'
		],
		steps: [
			'Der Artikel erklärt, dass Menschen frei und an Rechten gleich geboren werden und bleiben.',
			'Das entspricht den natürlichen Rechten der Aufklärung und richtet sich gegen die Ständegesellschaft des Ancien Régime.'
		]
	},
	{
		quote:
			'«Nicht durch Reden und Majoritätsbeschlüsse wird die grosse Frage der Zeit gelöst ... sondern durch Eisen und Blut.» (Otto von Bismarck, 1862)',
		question: 'Welche politische Haltung drückt der Auszug aus?',
		correct:
			'Die Reichseinigung soll notfalls mit militärischer Macht gegen parlamentarische Mehrheiten durchgesetzt werden.',
		wrong: [
			'Bismarck fordert die Auflösung Preussens zugunsten eines gesamtdeutschen Parlaments.',
			'Bismarck setzt ausschliesslich auf friedliche Verhandlungen mit Österreich.',
			'Bismarck lehnt die Monarchie ab und strebt eine Republik an.'
		],
		steps: [
			'«Eisen und Blut» steht für militärische Macht und realpolitisches Handeln.',
			'Bismarck wendet sich gegen die Erwartung, die Einigung allein durch Reden und Parlamentsbeschlüsse zu erreichen.'
		]
	},
	{
		quote:
			'«From Stettin in the Baltic to Trieste in the Adriatic, an iron curtain has descended across the Continent.» (Winston Churchill, Fulton, 1946)',
		question:
			'Welche historische Entwicklung deutet Churchill mit dem Bild des «Eisernen Vorhangs» an?',
		correct:
			'Die sich abzeichnende Teilung Europas in einen westlichen und einen sowjetisch kontrollierten Einflussbereich im beginnenden Kalten Krieg.',
		wrong: [
			'Die Dekolonisierung Afrikas nach dem Zweiten Weltkrieg.',
			'Die Gründung des Völkerbundes nach dem Ersten Weltkrieg.',
			'Die Schaffung der Europäischen Wirtschaftsgemeinschaft durch die Römischen Verträge.'
		],
		steps: [
			'Die Rede von 1946 beschreibt eine Grenze von der Ostsee bis zur Adria durch Europa.',
			'Gemeint ist die Abschottung des sowjetischen Einflussbereichs im beginnenden Kalten Krieg.'
		]
	},
	{
		quote:
			'«Die Geschichte aller bisherigen Gesellschaft ist die Geschichte von Klassenkämpfen.» (Karl Marx und Friedrich Engels, Kommunistisches Manifest, 1848)',
		question: 'Welche Kernthese des Marxismus formuliert der Auszug?',
		correct:
			'Gesellschaftliche Entwicklung wird als Ergebnis von Auseinandersetzungen zwischen sozialen Klassen gedeutet.',
		wrong: [
			'Gesellschaftliche Entwicklung folgt allein dem göttlichen Willen.',
			'Klassenunterschiede sind naturgegeben und unveränderlich.',
			'Die Geschichte wird ausschliesslich von grossen Einzelpersönlichkeiten bestimmt.'
		],
		steps: [
			'Der Auszug macht den Klassenkampf zum zentralen Motor der Geschichte.',
			'Marx und Engels deuten den Wandel von Gesellschaftsformen als Folge von Konflikten zwischen herrschenden und ausgebeuteten Klassen.'
		]
	},
	{
		quote:
			'«La femme naît libre et demeure égale à l’homme en droits.» (Olympe de Gouges, Erklärung der Rechte der Frau und Bürgerin, 1791)',
		question: 'Welche Forderung erhebt Olympe de Gouges mit diesem Satz?',
		correct: 'Die gleichen natürlichen Rechte von Frauen und Männern von Geburt an.',
		wrong: [
			'Die Beschränkung politischer Rechte auf männliche Grundbesitzer.',
			'Die Rückkehr zur rechtlichen Vormundschaft des Ehemanns.',
			'Die Abschaffung der allgemeinen Menschenrechte von 1789.'
		],
		steps: [
			'De Gouges überträgt die Formel der Menschenrechte von 1789 ausdrücklich auf die Frau.',
			'Sie fordert damit Freiheit und Rechtsgleichheit der Geschlechter und kritisiert die männliche Beschränkung der Revolution.'
		]
	}
];

const GESCHICHTE_ZWK_NS: readonly ChoiceCase[] = [
	{
		title: 'Scheitern der Weimarer Republik',
		promptMd:
			'Zwischenkriegszeit und Totalitarismus: Welche Erklärung für das Scheitern der Weimarer Republik ist historisch am tragfähigsten?',
		correct:
			'Das Zusammenwirken von Weltwirtschaftskrise, schwacher demokratischer Tradition, antidemokratischen Eliten und der Mobilisierung durch radikale Parteien (besonders NSDAP und KPD).',
		wrong: [
			'Allein der Versailler Vertrag, unabhängig von Wirtschaft und Innenpolitik.',
			'Ausschliesslich die hohe Wahlbeteiligung der 1920er-Jahre.',
			'Nur der frühe Tod Friedrich Eberts im Jahr 1925.'
		],
		stepsMd: [
			'Die Weimarer Republik litt von Beginn an unter Belastungen: Versailler Vertrag, Dolchstosslegende, Inflation und schwache demokratische Verwurzelung.',
			'Ab 1929 verstärkte die Weltwirtschaftskrise die Not; Regierungskrisen und die Radikalisierung durch NSDAP und KPD führten 1933 zum Ende der Demokratie.'
		]
	},
	{
		title: 'Holocaust analysieren',
		promptMd:
			'Zweiter Weltkrieg und Holocaust: Welche Aussage über den Völkermord an den europäischen Juden ist korrekt?',
		correct:
			'Der Holocaust wurde von staatlichen Stellen des NS-Regimes geplant und bürokratisch-industriell organisiert; ihm fielen rund sechs Millionen europäische Juden zum Opfer.',
		wrong: [
			'Er fand erst nach der bedingungslosen Kapitulation Deutschlands im Mai 1945 statt.',
			'Er beschränkte sich auf jüdische Gemeinden im Deutschen Reich des Jahres 1933.',
			'Er war eine ungeplante lokale Gewaltwelle ohne Beteiligung staatlicher Behörden.'
		],
		stepsMd: [
			'Die nationalsozialistische Judenverfolgung radikalisierte sich von den Nürnberger Gesetzen (1935) über die Pogrome 1938 bis zum systematischen Massenmord ab 1941.',
			'Wannseekonferenz (1942) und Vernichtungslager zeigen die staatliche Planung; der Holocaust kostete rund sechs Millionen Juden das Leben.'
		]
	},
	{
		title: 'Wendepunkt Stalingrad',
		promptMd:
			'Zweiter Weltkrieg: Welche Aussage zur Bedeutung der Schlacht von Stalingrad (1942/43) ist korrekt?',
		correct:
			'Sie gilt als Wendepunkt an der Ostfront: Die deutsche 6. Armee kapitulierte, und die Initiative ging auf die Sowjetunion über.',
		wrong: [
			'Sie markierte den Kriegseintritt der USA im Dezember 1941.',
			'Sie war der erste Sieg der Wehrmacht über Frankreich im Jahr 1940.',
			'Sie beendete den Krieg in Europa bereits im Jahr 1943.'
		],
		stepsMd: [
			'Die Schlacht um Stalingrad dauerte von August 1942 bis Februar 1943 und endete mit der Kapitulation der deutschen 6. Armee.',
			'Danach gingen die deutschen Kräfte an der Ostfront zur Verteidigung über; Stalingrad wurde zum Symbol der Niederlage.'
		]
	},
	{
		title: 'Schweiz im Zweiten Weltkrieg',
		promptMd: 'Zweiter Weltkrieg: Welche Aussage beschreibt die Rolle der Schweiz am treffendsten?',
		correct:
			'Die Schweiz wahrte ihre bewaffnete Neutralität und leistete humanitäre Hilfe, war aber wirtschaftlich mit den Achsenmächten verflochten und verfolgte gegenüber Flüchtlingen eine restriktive Politik (u.a. Grenzschliessung 1942).',
		wrong: [
			'Die Schweiz trat 1940 dem Dreimächtepakt bei und kämpfte an der Seite Deutschlands.',
			'Die Schweiz gewährte allen Flüchtlingen ohne Einschränkung Asyl und handelte kaum mit Deutschland.',
			'Die Schweiz wurde 1940 von deutschen Truppen besetzt und verlor ihre Unabhängigkeit.'
		],
		stepsMd: [
			'Die Schweiz blieb kriegsverschont und militärisch neutral, mobilisierte aber die Armee (Réduit).',
			'Die Bergier-Kommission (2002) belegte wirtschaftliche Verflechtungen mit den Achsenmächten und die restriktive Flüchtlingspolitik, darunter die Grenzschliessung 1942.'
		]
	},
	{
		title: 'Widerstand im NS-Staat',
		promptMd:
			'Totalitarismus und Widerstand: Welche Aussage zum Widerstand im NS-Staat ist korrekt?',
		correct:
			'Der Widerstand war vielfältig und zersplittert: Er reichte von individuellem und religiösem Widerstand über Flugblattaktionen (z.B. Weisse Rose) bis zum militärischen Umsturzversuch vom 20. Juli 1944.',
		wrong: [
			'Der Widerstand bestand ausschliesslich aus einem einheitlichen Massenaufstand der Arbeiterschaft 1933.',
			'Im NS-Staat gab es keinen nennenswerten Widerstand.',
			'Der Widerstand wurde von der NSDAP selbst organisiert und geduldet.'
		],
		stepsMd: [
			'Der Widerstand hatte sehr unterschiedliche Träger: Einzelpersonen, Kirchen, Jugendgruppen, Parteien und Offiziere.',
			'Die Weisse Rose um die Geschwister Scholl und das Attentat auf Hitler vom 20. Juli 1944 sind bekannte Beispiele; eine Massenbewegung kam nicht zustande.'
		]
	},
	{
		title: 'Appeasement-Politik',
		promptMd:
			'Zwischenkriegszeit: Welche Politik bezeichnet der Begriff «Appeasement» im Vorfeld des Zweiten Weltkriegs?',
		correct:
			'Die Beschwichtigungspolitik gegenüber Hitlerdeutschland, die u.a. im Münchner Abkommen von 1938 zur Abtretung des Sudetenlands führte.',
		wrong: [
			'Die militärische Einkreisung Deutschlands durch Frankreich und die Sowjetunion 1935.',
			'Die wirtschaftliche Unterstützung der Weimarer Republik durch den Völkerbund.',
			'Die Neutralitätspolitik der USA bis zum Angriff auf Pearl Harbor 1941.'
		],
		stepsMd: [
			'Grossbritannien und Frankreich versuchten, Hitler durch Zugeständnisse zu beschwichtigen.',
			'Höhepunkt war das Münchner Abkommen vom September 1938; die Politik scheiterte 1939 mit dem deutschen Einmarsch in Polen.'
		]
	}
];

const GESCHICHTE_KALTER_KRIEG: readonly ChoiceCase[] = [
	{
		title: 'Marshallplan',
		promptMd: 'Kalter Krieg: Welche Aussage zum Marshallplan (1947/48) ist korrekt?',
		correct:
			'Er war ein US-Wirtschaftsprogramm zum Wiederaufbau Westeuropas und diente zugleich der Eindämmung des sowjetischen Einflusses.',
		wrong: [
			'Er war ein sowjetisches Hilfsprogramm für Osteuropa.',
			'Er führte zur Gründung des Warschauer Pakts im Jahr 1955.',
			'Er beendete die Berliner Blockade durch militärische Gewalt.'
		],
		stepsMd: [
			'Die USA stellten ab 1948 umfangreiche Wirtschaftshilfe für den Wiederaufbau Westeuropas bereit.',
			'Der Marshallplan war Teil der Containment-Politik: Wirtschaftliche Stabilität sollte den Kommunismus zurückdrängen.'
		]
	},
	{
		title: 'Berliner Luftbrücke',
		promptMd: 'Kalter Krieg: Was war die Berliner Luftbrücke 1948/49?',
		correct:
			'Die Versorgung West-Berlins aus der Luft durch die Westalliierten während der sowjetischen Blockade.',
		wrong: [
			'Der erste grosse Panzereinsatz der NATO gegen die DDR.',
			'Ein Abkommen zur Teilung Berlins in vier Sektoren.',
			'Der Volksaufstand in der DDR am 17. Juni 1953.'
		],
		stepsMd: [
			'Die Sowjetunion blockierte 1948/49 alle Land- und Wasserwege nach West-Berlin.',
			'Die USA und Grossbritannien organisierten fast ein Jahr lang eine Luftbrücke, die die Stadt mit Nahrung und Kohle versorgte.'
		]
	},
	{
		title: 'Kubakrise',
		promptMd: 'Kalter Krieg: Welche Aussage zur Kubakrise von 1962 ist korrekt?',
		correct:
			'Die Stationierung sowjetischer Atomraketen auf Kuba führte zur bis dahin gefährlichsten Konfrontation des Kalten Krieges; sie wurde durch Verhandlungen entschärft.',
		wrong: [
			'Die USA besetzten Kuba und errichteten dort dauerhaft Militärbasen.',
			'Die Krise führte zum Austritt der Sowjetunion aus der UNO.',
			'Sie beendete den Kalten Krieg bereits im Jahr 1962.'
		],
		stepsMd: [
			'Die UdSSR stationierte 1962 Nuklearraketen auf Kuba, worauf die USA eine Seeblockade verhängten.',
			'Nach dramatischen Verhandlungen wurden die Raketen abgezogen; beide Supermächte richteten eine heisse Linie ein.'
		]
	},
	{
		title: 'Europäische Integration',
		promptMd: 'Europäische Integration: Welche Zuordnung ist korrekt?',
		correct:
			'Die Römischen Verträge von 1957 gründeten die Europäische Wirtschaftsgemeinschaft (EWG) und Euratom; die EGKS (Montanunion) entstand bereits 1951.',
		wrong: [
			'Die EGKS wurde 1957 zusammen mit der EWG gegründet.',
			'Der Maastrichter Vertrag von 1992 gründete die Montanunion.',
			'Die Römischen Verträge führten 1957 die gemeinsame Währung Euro ein.'
		],
		stepsMd: [
			'1951 entstand mit der EGKS die erste supranationale Gemeinschaft für Kohle und Stahl.',
			'1957 folgten die Römischen Verträge mit EWG und Euratom; der Euro wurde erst ab 1999/2002 eingeführt.'
		]
	},
	{
		title: 'Dekolonisation',
		promptMd: 'Dekolonisation: Welche Aussage ist korrekt?',
		correct:
			'Nach 1945 wurden zahlreiche Kolonien unabhängig; Indien erlangte 1947 die Unabhängigkeit, begleitet von der Teilung in Indien und Pakistan.',
		wrong: [
			'Die Dekolonisation begann bereits 1918 und war 1939 abgeschlossen.',
			'Indien wurde 1947 ohne innere Konflikte und ohne Teilung unabhängig.',
			'Die meisten afrikanischen Staaten wurden erst 1990 unabhängig.'
		],
		stepsMd: [
			'Der Zweite Weltkrieg schwächte die Kolonialmächte; antikoloniale Bewegungen gewannen an Stärke.',
			'1947 wurde Indien unabhängig und geteilt; in Afrika erlangten 1960 («Afrika-Jahr») 17 Staaten die Unabhängigkeit.'
		]
	},
	{
		title: 'Ende des Ost-West-Konflikts',
		promptMd: 'Zeitgeschichte: Welche Ereignisse markieren das Ende des Ost-West-Konflikts?',
		correct:
			'Der Fall der Berliner Mauer am 9. November 1989 und die Auflösung der Sowjetunion im Dezember 1991.',
		wrong: [
			'Der Mauerbau 1961 und der NATO-Beitritt der Bundesrepublik 1955.',
			'Der Ungarische Volksaufstand 1956 und die Kubakrise 1962.',
			'Die Truman-Doktrin 1947 und der Prager Frühling 1968.'
		],
		stepsMd: [
			'1989 öffnete die DDR unter dem Druck der friedlichen Revolution die Grenzen; am 9. November fiel die Mauer.',
			'1991 löste sich die Sowjetunion auf; damit endete der bipolar strukturierte Kalte Krieg.'
		]
	},
	{
		title: 'Globalisierung',
		promptMd:
			'Globalisierung: Welche Aussage beschreibt einen typischen Globalisierungsprozess ab den 1990er-Jahren?',
		correct:
			'Die Ausweitung transnationaler Wertschöpfungsketten, wachsender Welthandel und die Vernetzung von Märkten durch Informations- und Kommunikationstechnik.',
		wrong: [
			'Die vollständige Abschottung nationaler Märkte durch Zölle.',
			'Der Rückgang des internationalen Handels seit 1990.',
			'Die Abschaffung aller internationalen Organisationen wie WTO und UNO.'
		],
		stepsMd: [
			'Sinkende Transport- und Kommunikationskosten sowie Handelsliberalisierung förderten die Verflechtung der Weltwirtschaft.',
			'Typisch sind globale Lieferketten, multinationale Unternehmen und die Ausweitung des Welthandels.'
		]
	},
	{
		title: 'Vereinte Nationen',
		promptMd: 'Zeitgeschichte: Welche Aussage zur UNO ist korrekt?',
		correct:
			'Die Vereinten Nationen wurden 1945 gegründet und haben ihren Hauptsitz in New York; die Schweiz trat ihnen 2002 bei.',
		wrong: [
			'Die UNO wurde 1919 als Nachfolgerin des Völkerbundes gegründet.',
			'Die Schweiz ist seit der Gründung 1945 UNO-Mitglied.',
			'Die UNO hat ihren Hauptsitz in Genf und besitzt eine eigene Armee.'
		],
		stepsMd: [
			'Die UNO wurde am 24. Oktober 1945 nach dem Zweiten Weltkrieg gegründet; Hauptsitz ist New York, mit wichtigen Büros in Genf.',
			'Die Schweiz trat der UNO nach der Volksabstimmung von 2002 bei.'
		]
	}
];

export function genGeschichte(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('ges', rng);
	const meta = { id, family: FAM_GESCHICHTE, subjectSlug: 'geschichte', diff };

	if (diff === 'basis') {
		const variant = pick(rng, ['quellentyp', 'chronologie', 'begriffe', 'jahre'] as const);

		if (variant === 'quellentyp') {
			const item = pick(rng, GESCHICHTE_QUELLEN);
			const correct =
				item.kind === 'ueberrest'
					? 'Überrest (unbeabsichtigtes Zeugnis)'
					: 'Tradition (beabsichtigtes Zeugnis)';
			return choiceQ(
				rng,
				{
					...meta,
					title: 'Quellentyp bestimmen',
					promptMd: `Quellenanalyse – Quellentyp: Welcher Quellenkategorie ist folgendes Zeugnis zuzuordnen? «${item.source}»`
				},
				correct,
				wrongChoices(GESCHICHTE_QUELLEN_KATEGORIEN, correct),
				[
					'Überreste sind unbeabsichtigte Hinterlassenschaften (Werkzeuge, Bauten, Grabfunde); Traditionen sind beabsichtigte Zeugnisse (Chroniken, Urkunden, Memoiren).',
					item.reason,
					`Einordnung: **${correct}**.`
				]
			);
		}

		if (variant === 'chronologie') {
			const set = pick(rng, GESCHICHTE_CHRONOLOGIE);
			const ordered = [...set.items].sort((a, b) => {
				const parse = (value: string) => Number(value.replace(/[^0-9]/g, ''));
				return parse(a.year) - parse(b.year);
			});
			const names = ordered.map((entry) => entry.name);
			const correct = names.join(' → ');
			const swapped = (i: number, j: number): string[] => {
				const copy = [...names];
				[copy[i], copy[j]] = [copy[j], copy[i]];
				return copy;
			};
			const wrongs = [
				swapped(0, 1).join(' → '),
				swapped(2, 3).join(' → '),
				[...names].reverse().join(' → ')
			].filter((value) => value !== correct);
			const display = shuffle(rng, names);
			return choiceQ(
				rng,
				{
					...meta,
					title: 'Ereignisse chronologisch ordnen',
					promptMd: `Chronologie: Ordne die folgenden Ereignisse chronologisch (frühestes Ereignis zuerst): ${display.join(', ')}.`
				},
				correct,
				[...new Set(wrongs)],
				[
					`Zeitliche Einordnung: ${ordered.map((entry) => `${entry.name} (${entry.year})`).join('; ')}.`,
					`Daraus ergibt sich die korrekte Reihenfolge: ${correct}.`
				]
			);
		}

		if (variant === 'begriffe') {
			const item = pick(rng, GESCHICHTE_BEGRIFFE);
			const otherTerms = GESCHICHTE_BEGRIFFE.map((entry) => entry.term).filter(
				(term) => term !== item.term
			);
			return choiceQ(
				rng,
				{
					...meta,
					title: 'Begriffe der Aufklärung und Revolution',
					promptMd: `Begriffe der Aufklärung und Französischen Revolution: Welcher Begriff wird durch folgende Beschreibung definiert? «${item.definition}»`
				},
				item.term,
				otherTerms,
				[
					'Die Beschreibung nennt die zentralen Merkmale des gesuchten Begriffs.',
					`Zutreffender Begriff: **${item.term}**.`
				]
			);
		}

		const item = pick(rng, GESCHICHTE_SCHWEIZ_JAHR);
		return numericQ(
			{
				...meta,
				title: 'Jahreszahlen der Schweizer Geschichte',
				promptMd: `Schweizer Geschichte – Jahreszahlen: ${item.question}`
			},
			item.year,
			0,
			'Jahr',
			[item.explanation, `Gesuchtes Jahr: **${item.year}**.`],
			`**${item.year}**`
		);
	}

	if (diff === 'pruefung') {
		const variant = pick(rng, ['ursache-folge', 'schweiz-ereignis', 'quellenkritik'] as const);

		if (variant === 'ursache-folge') {
			const item = pick(rng, GESCHICHTE_URSACHE_FOLGE);
			const otherEffects = GESCHICHTE_URSACHE_FOLGE.map((entry) => entry.effect).filter(
				(effect) => effect !== item.effect
			);
			return choiceQ(
				rng,
				{
					...meta,
					title: 'Ursache und Folge zuordnen',
					promptMd: `Ursache und Folge: Welche Folge wird historisch mit folgender Ursache verbunden? «${item.cause}»`
				},
				item.effect,
				otherEffects,
				item.steps
			);
		}

		if (variant === 'schweiz-ereignis') {
			const item = pick(rng, GESCHICHTE_SCHWEIZ_EREIGNISSE);
			const otherEvents = GESCHICHTE_SCHWEIZ_EREIGNISSE.map((entry) => entry.event).filter(
				(event) => event !== item.event
			);
			return choiceQ(
				rng,
				{
					...meta,
					title: 'Schweizer Geschichte: Ereignis und Jahr',
					promptMd: `Schweizer Geschichte – Ereignisse: Welches Ereignis wird mit dem Jahr ${item.year} verbunden?`
				},
				item.event,
				otherEvents,
				[
					`Das Jahr ${item.year} steht für einen zentralen Einschnitt der Schweizer Geschichte.`,
					`Zutreffendes Ereignis: **${item.event}**.`
				]
			);
		}

		const item = pick(rng, GESCHICHTE_QUELLENKRITIK);
		return caseQ(
			rng,
			meta,
			{
				title: 'Quellenkritik und Perspektivität',
				promptMd: `Quellenkritik und Perspektivität: ${item.scenario} Welche methodische Einschätzung ist am treffendsten?`,
				correct: item.correct,
				wrong: item.wrong,
				stepsMd: item.steps
			},
			4
		);
	}

	const variant = pick(rng, ['zitat', 'zwk-ns', 'kalter-krieg'] as const);

	if (variant === 'zitat') {
		const item = pick(rng, GESCHICHTE_ZITATE);
		return caseQ(
			rng,
			meta,
			{
				title: 'Quellenzitat analysieren',
				promptMd: `Quellenanalyse – Zitat: ${item.quote} ${item.question}`,
				correct: item.correct,
				wrong: item.wrong,
				stepsMd: item.steps
			},
			4
		);
	}

	if (variant === 'zwk-ns') {
		const item = pick(rng, GESCHICHTE_ZWK_NS);
		return caseQ(rng, meta, item, 4);
	}

	const item = pick(rng, GESCHICHTE_KALTER_KRIEG);
	return caseQ(rng, meta, item, 4);
}

// ---------------------------------------------------------------------------
// Geografie
// ---------------------------------------------------------------------------

const GEO_PLATTENGRENZEN = [
	'Divergente Plattengrenze (Auseinanderdriften)',
	'Konvergente Plattengrenze: Subduktion',
	'Kollision zweier kontinentaler Platten',
	'Transforme Plattengrenze (Blattverschiebung)',
	'Hotspot über einem Mantelplume'
] as const;

interface GeoPlattenCase {
	feature: string;
	cause: (typeof GEO_PLATTENGRENZEN)[number];
	explanation: string;
}

const GEO_PLATTEN: readonly GeoPlattenCase[] = [
	{
		feature: 'der Mittelatlantische Rücken',
		cause: 'Divergente Plattengrenze (Auseinanderdriften)',
		explanation:
			'Am Mittelatlantischen Rücken driften die nordamerikanische und die eurasische Platte im Norden sowie die südamerikanische und die afrikanische Platte im Süden auseinander; aufsteigendes Magma bildet neue ozeanische Kruste.'
	},
	{
		feature: 'der Himalaya',
		cause: 'Kollision zweier kontinentaler Platten',
		explanation:
			'Die indische Platte kollidiert seit etwa 50 Millionen Jahren mit der eurasischen Platte; Gestein wird aufgefaltet und gehoben.'
	},
	{
		feature: 'der Marianengraben mit seinen Inselbögen',
		cause: 'Konvergente Plattengrenze: Subduktion',
		explanation:
			'Schwerere ozeanische Kruste taucht unter eine andere ozeanische Platte ab; dabei entstehen ein Tiefseegraben und Vulkaninseln.'
	},
	{
		feature: 'die Anden',
		cause: 'Konvergente Plattengrenze: Subduktion',
		explanation:
			'Die ozeanische Nazca-Platte subduziert unter die kontinentale südamerikanische Platte; dadurch entstehen Vulkanismus und Gebirgshebung.'
	},
	{
		feature: 'die San-Andreas-Verwerfung in Kalifornien',
		cause: 'Transforme Plattengrenze (Blattverschiebung)',
		explanation:
			'Die pazifische und die nordamerikanische Platte gleiten seitlich aneinander vorbei; Erdbeben entstehen durch ruckartigen Spannungsabbau.'
	},
	{
		feature: 'die Hawaii-Inseln',
		cause: 'Hotspot über einem Mantelplume',
		explanation:
			'Ein relativ ortsfester Mantelplume durchbricht die pazifische Platte; die Plattenbewegung erzeugt eine Kette von Vulkaninseln.'
	},
	{
		feature: 'der Ostafrikanische Graben',
		cause: 'Divergente Plattengrenze (Auseinanderdriften)',
		explanation:
			'Die afrikanische Platte bricht auseinander (Rifting); Gräben, Vulkanismus und langfristig ein neues Ozeanbecken entstehen.'
	},
	{
		feature: 'die Japanischen Inseln',
		cause: 'Konvergente Plattengrenze: Subduktion',
		explanation:
			'Die pazifische Platte subduziert unter die eurasische bzw. philippinische Platte; es entstehen ein Inselbogen und zahlreiche Vulkane.'
	},
	{
		feature: 'der Rheingraben',
		cause: 'Divergente Plattengrenze (Auseinanderdriften)',
		explanation:
			'Im Bereich des Oberrheingrabens dehnt sich die kontinentale Kruste; Absenkung und Rifting schufen den Graben.'
	},
	{
		feature: 'das Rote Meer',
		cause: 'Divergente Plattengrenze (Auseinanderdriften)',
		explanation:
			'Die arabische und die afrikanische Platte driften auseinander; das Rote Meer ist ein junges Riftozeanbecken.'
	},
	{
		feature: 'die Aleuten',
		cause: 'Konvergente Plattengrenze: Subduktion',
		explanation:
			'Die pazifische Platte subduziert unter die nordamerikanische Platte; es entsteht ein Inselbogen mit Vulkanen.'
	},
	{
		feature: 'der Peru-Chile-Graben',
		cause: 'Konvergente Plattengrenze: Subduktion',
		explanation:
			'Die ozeanische Nazca-Platte taucht unter die südamerikanische Platte ab; vor der Küste liegt ein Tiefseegraben, im Andenraum entsteht Vulkanismus.'
	},
	{
		feature: 'die Nordanatolische Verwerfung',
		cause: 'Transforme Plattengrenze (Blattverschiebung)',
		explanation:
			'Die anatolische und die eurasische Platte gleiten aneinander vorbei; die Verwerfung verursacht schwere Erdbeben.'
	},
	{
		feature: 'die Galápagos-Inseln',
		cause: 'Hotspot über einem Mantelplume',
		explanation:
			'Ein Mantelplume unter der Nazca-Platte speist die Vulkane; die Plattenbewegung hinterlässt eine Inselkette.'
	},
	{
		feature: 'das Afar-Dreieck',
		cause: 'Divergente Plattengrenze (Auseinanderdriften)',
		explanation:
			'Afrikanische, arabische und somalische Platte driften auseinander; es ist ein klassisches Riftdreieck mit Vulkanismus.'
	},
	{
		feature: 'die Zagros-Berge',
		cause: 'Kollision zweier kontinentaler Platten',
		explanation:
			'Die arabische Platte kollidiert mit der eurasischen Platte; Gestein wird aufgefaltet und es entstehen Erdbeben.'
	},
	{
		feature: 'die Kaskadenkette in Nordamerika',
		cause: 'Konvergente Plattengrenze: Subduktion',
		explanation:
			'Die Juan-de-Fuca-Platte subduziert unter die nordamerikanische Platte; im Gebirge liegen aktive Vulkane.'
	}
];

const GEO_KLIMAZONEN = [
	'Tropisches Regenwaldklima',
	'Wüstenklima (arid)',
	'Mediterranes Klima',
	'Ozeanisches Klima (Seeklima)',
	'Kontinentales Klima',
	'Polares/subpolares Klima'
] as const;

interface GeoKlimaCase {
	values: string;
	zone: (typeof GEO_KLIMAZONEN)[number];
	stepsMd: readonly string[];
}

const GEO_KLIMA: readonly GeoKlimaCase[] = [
	{
		values:
			'Januar 27 °C / 250 mm, April 28 °C / 220 mm, Juli 26 °C / 180 mm, Oktober 27 °C / 240 mm',
		zone: 'Tropisches Regenwaldklima',
		stepsMd: [
			'Die Temperaturen bleiben ganzjährig hoch (über 25 °C) und schwanken kaum.',
			'Die Niederschläge sind in allen Monaten sehr hoch (über 150 mm) und es gibt keine Trockenzeit.',
			'Daraus folgt ein tropisches Regenwaldklima.'
		]
	},
	{
		values: 'Januar 18 °C / 5 mm, April 25 °C / 2 mm, Juli 34 °C / 0 mm, Oktober 26 °C / 3 mm',
		zone: 'Wüstenklima (arid)',
		stepsMd: [
			'Die Temperaturen sind hoch, im Sommer sehr heiss (34 °C).',
			'Die Niederschläge sind extrem gering (unter 10 mm pro Monat) – es herrscht Trockenheit.',
			'Daraus folgt ein arides Wüstenklima.'
		]
	},
	{
		values: 'Januar 11 °C / 80 mm, April 16 °C / 45 mm, Juli 27 °C / 8 mm, Oktober 19 °C / 70 mm',
		zone: 'Mediterranes Klima',
		stepsMd: [
			'Der Sommer ist heiss und sehr trocken (Juli 27 °C, nur 8 mm Niederschlag).',
			'Der Winter ist mild und feucht (Januar 11 °C, 80 mm).',
			'Trockener Sommer und feuchter Winter kennzeichnen das mediterrane Klima.'
		]
	},
	{
		values: 'Januar 4 °C / 70 mm, April 9 °C / 55 mm, Juli 17 °C / 65 mm, Oktober 11 °C / 75 mm',
		zone: 'Ozeanisches Klima (Seeklima)',
		stepsMd: [
			'Die Temperaturunterschiede zwischen Winter und Sommer sind gering (milde Winter, kühle Sommer).',
			'Die Niederschläge sind das ganze Jahr über gleichmässig verteilt.',
			'Das spricht für ozeanisches Klima (Seeklima).'
		]
	},
	{
		values: 'Januar -12 °C / 20 mm, April 6 °C / 35 mm, Juli 20 °C / 70 mm, Oktober 7 °C / 40 mm',
		zone: 'Kontinentales Klima',
		stepsMd: [
			'Die jährliche Temperaturschwankung ist sehr gross: kalter Winter (-12 °C), warmer Sommer (20 °C).',
			'Die Niederschläge nehmen im Sommer zu (Juli 70 mm).',
			'Das ist typisch für kontinentales Klima mit grosser Landmasse im Hintergrund.'
		]
	},
	{
		values: 'Januar -25 °C / 10 mm, April -10 °C / 12 mm, Juli 5 °C / 25 mm, Oktober -8 °C / 18 mm',
		zone: 'Polares/subpolares Klima',
		stepsMd: [
			'Die Temperaturen bleiben selbst im Juli kühl (5 °C); der Winter ist extrem kalt (-25 °C).',
			'Die Niederschläge sind das ganze Jahr sehr gering.',
			'Das entspricht polarem bzw. subpolarem Klima.'
		]
	}
];

const GEO_UEBERGANG_PHASEN = [
	'Phase 1: vorindustriell (hohe Geburten- und Sterberate)',
	'Phase 2: frühe Transformation (Sterberate sinkt, Geburtenrate hoch)',
	'Phase 3: späte Transformation (Geburtenrate sinkt, Sterberate niedrig)',
	'Phase 4: postindustriell (niedrige Geburten- und Sterberate)',
	'Phase 5: Schrumpfung und Alterung (Sterberate über Geburtenrate)'
] as const;

interface GeoUebergangCase {
	description: string;
	phase: (typeof GEO_UEBERGANG_PHASEN)[number];
	explanation: string;
}

const GEO_UEBERGANG: readonly GeoUebergangCase[] = [
	{
		description:
			'hohe Geburten- und Sterberate, hohe Kindersterblichkeit, nur langsames Bevölkerungswachstum',
		phase: 'Phase 1: vorindustriell (hohe Geburten- und Sterberate)',
		explanation:
			'Beide Raten liegen hoch und gleichen sich ungefähr aus; die Bevölkerung wächst kaum.'
	},
	{
		description:
			'Die Sterberate sinkt durch bessere Ernährung und Hygiene stark, die Geburtenrate bleibt hoch; die Bevölkerung wächst rasch.',
		phase: 'Phase 2: frühe Transformation (Sterberate sinkt, Geburtenrate hoch)',
		explanation:
			'Der Abstand zwischen hoher Geburtenrate und gesunkener Sterberate erzeugt das stärkste Bevölkerungswachstum.'
	},
	{
		description:
			'Die Geburtenrate beginnt deutlich zu sinken, die Sterberate bleibt niedrig; das Wachstum verlangsamt sich.',
		phase: 'Phase 3: späte Transformation (Geburtenrate sinkt, Sterberate niedrig)',
		explanation:
			'Familienplanung und veränderte Lebensmodelle senken die Geburtenrate; das Wachstum flacht ab.'
	},
	{
		description:
			'Geburten- und Sterberate liegen auf niedrigem Niveau; die Bevölkerung ist stark gealtert und wächst kaum noch.',
		phase: 'Phase 4: postindustriell (niedrige Geburten- und Sterberate)',
		explanation:
			'Tiefe Geburten- und Sterberaten führen zu einer stabilen oder leicht alternden Bevölkerung.'
	},
	{
		description:
			'Die Sterberate übersteigt die Geburtenrate; die Bevölkerung schrumpft und altert.',
		phase: 'Phase 5: Schrumpfung und Alterung (Sterberate über Geburtenrate)',
		explanation:
			'Wenn die Sterberate über der Geburtenrate liegt, nimmt die Bevölkerung langfristig ab.'
	}
];

const GEO_PUSH_FAKTOREN = [
	'Dürre und Ernteausfälle im Herkunftsgebiet',
	'Bürgerkrieg und politische Verfolgung',
	'hohe Arbeitslosigkeit und fehlende Perspektiven zu Hause',
	'steigende Mieten und Wohnungsnot in der Heimatstadt',
	'Umweltzerstörung und Wassermangel in der Herkunftsregion'
] as const;

const GEO_PULL_FAKTOREN = [
	'bessere Verdienstmöglichkeiten im Zielgebiet',
	'Familienzusammenhalt im Zielland',
	'gute Ausbildungs- und Universitätsangebote',
	'politische Freiheit und Rechtssicherheit',
	'gute Gesundheitsversorgung im Zielort'
] as const;

const GEO_HYDROLOGIE: readonly ChoiceCase[] = [
	{
		title: 'Gletscherschwund',
		promptMd:
			'Hydrologie und Naturgefahren: Warum schreiten die Alpengletscher seit dem späten 19. Jahrhundert stark zurück?',
		correct:
			'Die Lufttemperatur steigt; die jährliche Schmelze übersteigt die Neubildung durch Schnee, sodass die Gletschermasse abnimmt.',
		wrong: [
			'Die Alpen erhalten seit 1900 deutlich mehr Schnee als früher.',
			'Die Gletscher werden durch Erdwärme von unten vollständig aufgeschmolzen.',
			'Die Gletscher wandern talwärts und verlassen die Alpen.'
		],
		stepsMd: [
			'Gletscher entstehen aus Schnee, der zu Firn und Eis verdichtet wird.',
			'Sinkt die Schneemenge bzw. steigt die Temperatur, schmilzt mehr Eis als neu gebildet wird – die Gletscherzunge zieht sich zurück.'
		]
	},
	{
		title: 'Gletscherentstehung',
		promptMd: 'Hydrologie: Wie entsteht ein Gletscher?',
		correct:
			'Schnee wird über Jahre verdichtet, durch wiederholtes Gefrieren und Umkristallisieren zu Firn und schliesslich zu Gletschereis, das langsam talwärts fliesst.',
		wrong: [
			'Schmelzwasser gefriert in einer Nacht zu einer mächtigen Eisschicht.',
			'Gletscher entstehen durch vulkanische Hitze und aufsteigendes Magma.',
			'Regenwasser wird im Boden gespeichert und steigt später als Eis an die Oberfläche.'
		],
		stepsMd: [
			'In der Akkumulationszone fällt Schnee, der über Jahre verdichtet und zu Firn umgeformt wird.',
			'Durch weiteren Druck entsteht Gletschereis; unter dem eigenen Gewicht fliesst der Gletscher langsam talwärts (Ablationszone).'
		]
	},
	{
		title: 'Murgang',
		promptMd: 'Naturgefahren: Was ist ein Murgang?',
		correct:
			'Ein schneller, wassergesättigter Strom aus Schlamm, Geröll und Gestein, der in steilen Wildbächen talwärts stürzt.',
		wrong: [
			'Ein langsam fliessender Gletscher mit einem hohen Anteil an Moränenmaterial.',
			'Eine Lawine aus trockenem Pulverschnee an einem steilen Hang.',
			'Ein unterirdischer Fluss, der durch Karsthöhlen verläuft.'
		],
		stepsMd: [
			'Murgänge entstehen, wenn Starkniederschlag oder Schneeschmelze lockeres Hangmaterial aufweichen.',
			'Das Gemisch aus Wasser, Schlamm und Gestein bewegt sich rasch im Wildbachbett talwärts und richtet grosse Schäden an.'
		]
	},
	{
		title: 'Hochwasser in der Schweiz',
		promptMd:
			'Hydrologie und Naturgefahren: Welche Faktoren begünstigen Hochwasser in der Schweiz?',
		correct:
			'Starkniederschläge, rasche Schneeschmelze, versiegelte Böden und begradigte, zu enge Flussläufe.',
		wrong: [
			'Länger werdende Trockenperioden und das Absinken der Flusspiegel.',
			'Die Abkühlung der Alpen seit 1900 und das Vorrücken der Gletscher.',
			'Die starke Zunahme von Waldflächen und natürlichen Überschwemmungszonen.'
		],
		stepsMd: [
			'Extreme Niederschläge und Schneeschmelze liefern mehr Wasser, als die Flüsse rasch ableiten können.',
			'Versiegelte Böden beschleunigen den Oberflächenabfluss, und enge, begradigte Flüsse haben wenig Rückhaltevolumen.'
		]
	},
	{
		title: 'Lawinengefahr',
		promptMd: 'Naturgefahren: Welche Aussage zur Lawinengefahr ist korrekt?',
		correct:
			'Lawinen entstehen besonders bei steilen Hängen, instabiler Schneedecke und rascher Zusatzbelastung (z.B. Neuschnee, Wind, Erschütterung).',
		wrong: [
			'Lawinen entstehen nur in ebenen, schneefreien Landschaften.',
			'Lawinen treten ausschliesslich im Hochsommer bei grosser Hitze auf.',
			'Eine dicke Schneedecke kann niemals instabil werden, wenn Wind geht.'
		],
		stepsMd: [
			'Lawinen sind rasch abgleitende Schneemassen an steilen Hängen (meist über 30°).',
			'Schwache Schneeschichten (z.B. Triebschnee, Oberflächenreif) und Zusatzbelastung durch Neuschnee, Wind oder Menschen können die Lawine auslösen.'
		]
	},
	{
		title: 'Gletscher als Wasserspeicher',
		promptMd: 'Hydrologie: Welche Funktion haben Gletscher als Wasserspeicher in den Alpen?',
		correct:
			'Sie speichern Wasser in Form von Eis und geben es in sommerlichen Schmelzphasen verzögert an Bäche und Flüsse ab.',
		wrong: [
			'Sie nehmen im Sommer Wasser auf und geben es nur im Winter ab.',
			'Sie speichern Salzwasser und versalzen dadurch die Alpenflüsse.',
			'Sie verhindern jeden oberirdischen Abfluss und leiten alles Wasser direkt ins Meer.'
		],
		stepsMd: [
			'Im Winter wird Schnee im Gletscher gespeichert; im Sommer schmilzt das Eis.',
			'Die verzögerte Schmelze liefert gerade in trockenen Sommermonaten Wasser für Flüsse, Kraftwerke und Landwirtschaft.'
		]
	},
	{
		title: 'Alpiner Wasserhaushalt',
		promptMd: 'Hydrologie: Welche Aussage zum Wasserhaushalt der Alpen ist korrekt?',
		correct:
			'Die Alpen sind ein wichtiges Wasserreservoir («Wasserschloss Europas»); viele grosse Flüsse Europas entspringen dort oder werden von alpinen Zuflüssen gespeist.',
		wrong: [
			'Die Alpen sind eine Trockenzone und liefern kaum Wasser an die Umgebung.',
			'Alles Alpenwasser versickert dauerhaft im Gestein und erreicht keine Flüsse.',
			'Die Alpen speisen ausschliesslich Flüsse, die nach Nordafrika fliessen.'
		],
		stepsMd: [
			'Relativ hohe Niederschläge, Schneespeicherung und Gletscher sammeln Wasser in grosser Höhe.',
			'Flüsse wie Rhein, Rhone, Po und Donau werden aus den Alpen gespeist; daher die Bezeichnung «Wasserschloss Europas».'
		]
	}
];

const GEO_WIRTSCHAFT: readonly BegriffCase[] = [
	{
		term: 'Globalisierung',
		definition:
			'Zunehmende weltweite Verflechtung von Märkten, Produktion, Kapital, Information und Kultur durch sinkende Transport- und Kommunikationskosten.'
	},
	{
		term: 'Transnationale Konzerne',
		definition:
			'Unternehmen mit Niederlassungen und Produktionsstandorten in mehreren Ländern, die ihre Wertschöpfung international koordinieren.'
	},
	{
		term: 'Ökologischer Fussabdruck',
		definition:
			'Fläche an produktivem Land und Wasser, die ein Mensch oder eine Gesellschaft zur Deckung ihres Ressourcenverbrauchs und zur Aufnahme ihrer Abfälle benötigt.'
	},
	{
		term: 'Nachhaltige Entwicklung',
		definition:
			'Entwicklung, die die Bedürfnisse der Gegenwart befriedigt, ohne die Möglichkeiten künftiger Generationen einzuschränken (Brundtland-Bericht 1987).'
	},
	{
		term: 'Ressourcenfluch',
		definition:
			'Paradoxe Situation, in der rohstoffreiche Länder trotz Reichtums an Bodenschätzen unter Korruption, Konflikten und einseitiger Wirtschaftsstruktur leiden.'
	},
	{
		term: 'Wertschöpfungskette',
		definition:
			'Abfolge von Produktionsschritten von der Rohstoffgewinnung über Verarbeitung und Handel bis zum Endprodukt; oft über mehrere Länder verteilt.'
	},
	{
		term: 'Standortfaktoren',
		definition:
			'Bedingungen eines Ortes, die für Unternehmen bei der Wahl ihres Standorts ausschlaggebend sind (z.B. Verkehrslage, Arbeitskräfte, Steuern, Nähe zu Absatzmärkten).'
	},
	{
		term: 'Welthandelsorganisation (WTO)',
		definition:
			'Internationale Organisation zur Regelung und Förderung des Welthandels und zum Abbau von Handelshemmnissen (gegründet 1995).'
	},
	{
		term: 'Fairtrade',
		definition:
			'Handelssystem, das Kleinproduzenten faire Preise, Mindeststandards und langfristige Handelsbeziehungen sichern soll.'
	}
];

const GEO_CHINA: readonly ChoiceCase[] = [
	{
		title: 'Reform- und Öffnungspolitik Chinas',
		promptMd:
			'Regionalgeografie China: Welche Massnahme leitete 1978 die chinesische Reform- und Öffnungspolitik ein?',
		correct:
			'Die Einrichtung von Sonderwirtschaftszonen an der Küste (z.B. Shenzhen) und die schrittweise Zulassung marktwirtschaftlicher Elemente unter Deng Xiaoping.',
		wrong: [
			'Die Rückkehr zu einer strikt planwirtschaftlichen Landwirtschaft nach sowjetischem Vorbild.',
			'Die sofortige Einführung freier Wahlen auf allen Verwaltungsebenen.',
			'Die Schliessung aller chinesischen Küstenstädte für ausländische Investoren.'
		],
		stepsMd: [
			'Ab 1978 öffnete China unter Deng Xiaoping die Wirtschaft schrittweise für ausländische Investitionen.',
			'Sonderwirtschaftszonen wie Shenzhen dienten als Experimentierfelder für Marktmechanismen und Exportproduktion.'
		]
	},
	{
		title: 'Hukou-System',
		promptMd: 'Regionalgeografie China: Was beschreibt das chinesische Hukou-System?',
		correct:
			'Eine Haushaltsregistrierung, die den Zugang zu Bildung, Gesundheitsversorgung und Sozialleistungen an den registrierten Wohnort bindet und die Binnenmigration erschwert.',
		wrong: [
			'Ein Steuervergünstigungssystem für ausländische Unternehmen in Sonderwirtschaftszonen.',
			'Ein Programm zur kostenlosen Familienplanung in ländlichen Gebieten.',
			'Ein Eisenbahnnetz, das die Küstenstädte mit dem Binnenland verbindet.'
		],
		stepsMd: [
			'Hukou ordnet jede Person einem ländlichen oder städtischen Haushalt zu.',
			'Der Wechsel des registrierten Wohnorts ist erschwert; Wanderarbeiter in den Städten haben deshalb oft eingeschränkten Zugang zu Schulen und Gesundheitsversorgung.'
		]
	},
	{
		title: 'Regionale Ungleichheit in China',
		promptMd: 'Regionalgeografie China: Welche räumliche Ungleichheit prägt China heute besonders?',
		correct:
			'Ein starkes Wohlstandsgefälle zwischen der boomenden Ostküste und dem ländlichen Binnenland sowie dem Westen.',
		wrong: [
			'Ein Gefälle, bei dem der Westen Chinas deutlich reicher ist als die Ostküste.',
			'Ein vollständiges Verschwinden aller regionalen Unterschiede durch die Ein-Kind-Politik.',
			'Ein Gefälle, das ausschliesslich zwischen Nord- und Südchina besteht und die Küste nicht betrifft.'
		],
		stepsMd: [
			'Sonderwirtschaftszonen, Häfen und ausländische Investitionen konzentrieren sich an der Ostküste.',
			'Das Binnenland und der Westen sind wirtschaftlich schwächer entwickelt; die Regierung versucht mit Infrastrukturprojekten gegenzusteuern.'
		]
	},
	{
		title: 'Demografie Chinas',
		promptMd:
			'Regionalgeografie China: Welche demografische Herausforderung Chinas wird durch die frühere Ein-Kind-Politik verschärft?',
		correct:
			'Die rasche Alterung der Gesellschaft, eine sinkende Geburtenrate und ein unausgewogenes Geschlechterverhältnis.',
		wrong: [
			'Ein extrem hohes Bevölkerungswachstum mit über 2 Milliarden Einwohnern.',
			'Ein Mangel an Kindern in den 1970er-Jahren vor Einführung der Politik.',
			'Die vollständige Abwanderung der Bevölkerung aus den Küstenstädten.'
		],
		stepsMd: [
			'Die 1979 eingeführte Ein-Kind-Politik begrenzte Geburten über Jahrzehnte stark.',
			'Die Folgen sind eine schrumpfende junge Bevölkerung, rasche Alterung und ein Männerüberschuss; seit 2016 wurde die Politik schrittweise gelockert.'
		]
	},
	{
		title: 'Yangtse',
		promptMd: 'Regionalgeografie China: Welche Bedeutung hat der Yangtse (Jangtsekiang) für China?',
		correct:
			'Er ist der längste Fluss Chinas und eine wichtige Wasserstrasse für Transport, Energiegewinnung (Drei-Schluchten-Staudamm) und Wasserversorgung.',
		wrong: [
			'Er ist ein kurzer Gebirgsfluss im Himalaya ohne Bedeutung für die Wirtschaft.',
			'Er fliesst ausschliesslich durch die Wüste Gobi und trocknet im Sommer aus.',
			'Er bildet die Grenze zwischen China und Russland im Norden.'
		],
		stepsMd: [
			'Der Yangtse entspringt im Hochland von Tibet und fliesst rund 6300 km bis zur Ostküste.',
			'Er verbindet das Binnenland mit den Wirtschaftszentren an der Küste; der Drei-Schluchten-Staudamm ist das grösste Wasserkraftwerk der Welt.'
		]
	},
	{
		title: 'Landwirtschaft Chinas',
		promptMd:
			'Regionalgeografie China: Welche Aussage zur chinesischen Landwirtschaft ist korrekt?',
		correct:
			'Im Süden dominiert der Reisanbau, im trockeneren Norden der Weizenanbau; die Betriebe sind häufig klein und arbeitsintensiv.',
		wrong: [
			'In ganz China dominiert grossflächiger Weizenanbau bei minimalem Arbeitsaufwand.',
			'Reisanbau ist in China unmöglich, weil das Klima flächendeckend arid ist.',
			'Die chinesische Landwirtschaft ist vollständig mechanisiert und beschäftigt kaum noch Menschen.'
		],
		stepsMd: [
			'Das feuchte, warme Südklima begünstigt Nassreisanbau; im trockeneren Norden wird vor allem Weizen angebaut.',
			'Die landwirtschaftliche Nutzfläche pro Betrieb ist klein; viel Arbeit wird von Hand geleistet.'
		]
	},
	{
		title: 'Wanderarbeiter in China',
		promptMd:
			'Regionalgeografie China: Welche Rolle spielen Wanderarbeiter (mingong) im wirtschaftlichen Boom Chinas?',
		correct:
			'Millionen Landbewohner pendeln in die Städte und arbeiten dort oft ohne vollen Zugang zu urbanen Sozialleistungen, während ihre Familien im Herkunftsort bleiben.',
		wrong: [
			'Sie sind hochbezahlte Führungskräfte in den Sonderwirtschaftszonen.',
			'Sie dürfen dank des Hukou-Systems problemlos überall in China studieren und wohnen.',
			'Sie arbeiten ausschliesslich in der Landwirtschaft und verlassen ihre Dörfer nie.'
		],
		stepsMd: [
			'Fabriken und Baustellen an der Küste brauchen viele Arbeitskräfte aus dem Binnenland.',
			'Wegen des Hukou-Systems bleiben Wanderarbeiter oft rechtlich an ihren Herkunftsort gebunden und haben eingeschränkten Zugang zu Sozialleistungen.'
		]
	},
	{
		title: 'Belt and Road Initiative',
		promptMd:
			'Regionalgeografie China: Welche Aussage zur Belt-and-Road-Initiative Chinas ist korrekt?',
		correct:
			'Sie umfasst Infrastruktur- und Handelsprojekte in Asien, Afrika und Europa, die Chinas Handelswege und politischen Einfluss erweitern sollen.',
		wrong: [
			'Sie ist ein militärisches Verteidigungsbündnis mit den USA.',
			'Sie beschränkt sich auf den Ausbau des chinesischen Schienennetzes innerhalb der Ostprovinzen.',
			'Sie wurde 1978 als Teil der Ein-Kind-Politik gegründet.'
		],
		stepsMd: [
			'Die 2013 vorgestellte Initiative («Neue Seidenstrasse») umfasst Land- und Seewege zwischen China, Asien, Afrika und Europa.',
			'Sie verbindet Infrastrukturinvestitionen mit Handel und geopolitischer Einbindung.'
		]
	}
];

const GEO_USA: readonly ChoiceCase[] = [
	{
		title: 'Bevölkerungsverteilung USA',
		promptMd:
			'Regionalgeografie USA: Welche Aussage zur Bevölkerungsverteilung der USA ist korrekt?',
		correct:
			'Die Bevölkerung konzentriert sich stark an der Ostküste, an den Grossen Seen und an der Westküste; die trockenen Gebirgs- und Prärieregionen im Landesinneren sind dünn besiedelt.',
		wrong: [
			'Die USA sind gleichmässig über alle Regionen besiedelt.',
			'Die dünnste Besiedlung findet sich an der Ostküste bei New York.',
			'Die Gebirgsregionen im Westen sind die am dichtesten besiedelten Gebiete.'
		],
		stepsMd: [
			'Städte, Verkehrswege und Wirtschaft konzentrieren sich an den Küsten und um die Grossen Seen.',
			'Trockenheit, Relief und geringe Infrastruktur machen das Landesinnere im Westen dünn besiedelt.'
		]
	},
	{
		title: 'Sun Belt',
		promptMd: 'Regionalgeografie USA: Was bezeichnet der «Sun Belt» der USA?',
		correct:
			'Eine Wachstumsregion im Süden und Südwesten (z.B. Texas, Arizona, Kalifornien) mit Bevölkerungswachstum, Dienstleistungen und Hightech-Industrie.',
		wrong: [
			'Den kältesten und dünn besiedelten Nordosten der USA.',
			'Ein Naturschutzgebiet in den Rocky Mountains ohne Städte.',
			'Die traditionelle Schwerindustrie-Region um die Grossen Seen.'
		],
		stepsMd: [
			'Der «Sonnengürtel» reicht von Florida und Texas bis nach Kalifornien und Arizona.',
			'Mildes Klima, günstige Energie und neue Industrien zogen viele Menschen und Unternehmen an.'
		]
	},
	{
		title: 'Rust Belt',
		promptMd: 'Regionalgeografie USA: Was kennzeichnet den «Rust Belt»?',
		correct:
			'Die ehemalige Industrieregion um die Grossen Seen (z.B. Detroit, Pittsburgh), die durch Deindustrialisierung und Bevölkerungsverluste geprägt ist.',
		wrong: [
			'Die landwirtschaftlich geprägten Great Plains mit Weizenanbau.',
			'Die Hightech-Region Silicon Valley in Kalifornien.',
			'Die Erdölfördergebiete in Alaska.'
		],
		stepsMd: [
			'Im 20. Jahrhundert war die Region um die Grossen Seen das Zentrum der US-Auto- und Stahlindustrie.',
			'Strukturwandel, Automatisierung und Konkurrenz führten seit den 1970er-Jahren zu Werksschliessungen und Abwanderung.'
		]
	},
	{
		title: 'Great Plains',
		promptMd:
			'Regionalgeografie USA: Welche physisch-geografischen Merkmale prägen die Great Plains?',
		correct:
			'Weite Ebenen mit kontinentalem Klima, Grasland und intensiver Landwirtschaft; sie sind anfällig für Dürren, Stürme und Bodenerosion.',
		wrong: [
			'Steile, bewaldete Gebirgsketten mit ganzjährig hohen Niederschlägen.',
			'Tropischer Regenwald mit ganzjährig über 25 °C.',
			'Eine von Fjorden zerschnittene Küstenlandschaft mit maritimem Klima.'
		],
		stepsMd: [
			'Die Great Plains liegen im Regenschatten der Rocky Mountains und sind weite Ebenen.',
			'Kontinentales Klima mit Trockenheit und starken Winden begünstigt Grasland und Weizenanbau, macht die Region aber anfällig für Dürren und Erosion (Dust Bowl 1930er).'
		]
	},
	{
		title: 'US-Landwirtschaft',
		promptMd:
			'Regionalgeografie USA: Welche Aussage zur US-amerikanischen Landwirtschaft ist korrekt?',
		correct:
			'Die USA gehören zu den grössten Agrarexporteuren der Welt; im Mittleren Westen liegen der Corn Belt und der Wheat Belt mit stark exportorientierter Produktion.',
		wrong: [
			'Die USA müssen wegen der Wüsten fast alle Nahrungsmittel importieren.',
			'Die Landwirtschaft spielt wirtschaftlich keine Rolle und beschränkt sich auf Subsistenz.',
			'In den USA wird nur in Alaska Landwirtschaft betrieben.'
		],
		stepsMd: [
			'Grosse Betriebe, Mechanisierung und fruchtbare Böden ermöglichen hohe Erträge.',
			'Corn Belt (Mais, Soja) und Wheat Belt (Weizen) produzieren stark für den Weltmarkt; die USA zählen zu den grössten Agrarexporteuren.'
		]
	},
	{
		title: 'Klimawandel im Westen der USA',
		promptMd:
			'Regionalgeografie USA: Welche Herausforderung verschärft der Klimawandel im Westen der USA?',
		correct: 'Zunehmende Dürren, Wasserknappheit und verheerende Waldbrände.',
		wrong: [
			'Ein Absinken der Meeresspiegel an der Westküste um mehrere Meter.',
			'Die vollständige Vereisung Kaliforniens im Sommer.',
			'Ein Ende aller Hurrikane an der Golfküste.'
		],
		stepsMd: [
			'Höhere Temperaturen und veränderte Niederschläge trocknen Böden und Vegetation im Westen aus.',
			'Dürren gefährden die Wasserversorgung (z.B. Colorado River) und begünstigen ausgedehnte Waldbrände.'
		]
	},
	{
		title: 'Wirtschaftsraum BosWash',
		promptMd:
			'Regionalgeografie USA: Warum ist der Nordosten der USA (BosWash) ein wirtschaftlicher Schwerpunkt?',
		correct:
			'Dichte Besiedlung, Finanz- und Dienstleistungszentren (u.a. New York) sowie eine lange Industrie- und Handelsgeschichte.',
		wrong: [
			'Weil dort die meisten Rohstoffe wie Erdöl und Kohle ungenutzt lagern.',
			'Weil die Region klimatisch tropisch ist und Tourismus die einzige Branche bildet.',
			'Weil dort keine Verkehrsverbindungen und keine Universitäten existieren.'
		],
		stepsMd: [
			'Die Megalopolis zwischen Boston und Washington umfasst grosse Städte, Häfen und Finanzzentren.',
			'Historische Industrie, gute Verkehrsverbindungen und hochwertige Dienstleistungen machen sie zu einem Kernraum der US-Wirtschaft.'
		]
	},
	{
		title: 'Landwirtschaft im Vergleich USA und China',
		promptMd:
			'Regionalgeografie – Vergleich: Welche Aussage vergleicht die Landwirtschaft der USA und Chinas treffend?',
		correct:
			'Die USA produzieren auf grossen, hochmechanisierten Betrieben vorwiegend für den Weltmarkt; China hat viele kleine Betriebe mit höherem Arbeitsaufwand und hoher Eigenversorgung.',
		wrong: [
			'Beide Länder bewirtschaften ausschliesslich riesige, vollmechanisierte Farmen für den Export.',
			'China produziert vollständig für den Weltmarkt, die USA nur für den Eigenbedarf.',
			'Weder in den USA noch in China spielt die Landwirtschaft eine Rolle.'
		],
		stepsMd: [
			'In den USA begünstigen weite Ebenen (Great Plains, Corn Belt) grosse Farmen und Mechanisierung.',
			'In China ist die Nutzfläche pro Betrieb klein; Nassreisanbau und viele Arbeitskräfte prägen die Produktion, die zuerst die grosse Bevölkerung versorgt.'
		]
	}
];

const GEO_SCHWEIZ: readonly ChoiceCase[] = [
	{
		title: 'Grossregionen der Schweiz',
		promptMd: 'Geografie der Schweiz: Welche drei Grossregionen prägen die Schweiz geografisch?',
		correct: 'Jura, Mittelland und Alpen (ergänzt durch die Alpensüdseite).',
		wrong: [
			'Schwarzwald, Schwäbische Alb und Alpen.',
			'Mittelland, Poebene und Apennin.',
			'Jura, Vogesen und Rheintal.'
		],
		stepsMd: [
			'Die Schweiz wird traditionell in drei Grossregionen eingeteilt: Jura, Mittelland und Alpen.',
			'Südlich der Alpen liegt mit dem Tessin die Alpensüdseite, die klimatisch bereits mediterran geprägt ist.'
		]
	},
	{
		title: 'Schweizer Mittelland',
		promptMd: 'Geografie der Schweiz: Was kennzeichnet das Schweizer Mittelland?',
		correct:
			'Eine dicht besiedelte Hochebene zwischen Jura und Alpen; es ist der wichtigste Raum für Wirtschaft, Verkehr, Landwirtschaft und Städte.',
		wrong: [
			'Eine dünn besiedelte Hochgebirgsregion mit Gletschern und Permafrost.',
			'Eine trockene Wüstenlandschaft im Süden der Schweiz.',
			'Ein Kalksteingebirge entlang der französischen Grenze mit Steilküsten.'
		],
		stepsMd: [
			'Das Mittelland liegt zwischen Jura im Nordwesten und Alpen im Süden/Südosten.',
			'Günstiges Relief, Klima und Böden machten es zum Kernraum von Bevölkerung, Städten, Verkehr und Wirtschaft.'
		]
	},
	{
		title: 'Flüsse und Seen der Schweiz',
		promptMd: 'Geografie der Schweiz: Welche Aussage zu Flüssen und Seen der Schweiz ist korrekt?',
		correct:
			'Der Rhein ist der längste Fluss der Schweiz; der Genfersee ist der flächengrösste See der Schweiz.',
		wrong: [
			'Die Aare ist mit Abstand der längste Fluss der Schweiz und der Bodensee der flächengrösste See.',
			'Der Genfersee ist der längste Fluss der Schweiz und der Rhein der grösste See.',
			'Der Vierwaldstättersee ist der grösste See und die Rhone der längste Fluss der Schweiz.'
		],
		stepsMd: [
			'Der Rhein legt auf Schweizer Gebiet rund 375 km zurück und ist damit der längste Fluss der Schweiz (gesamte Länge rund 1233 km).',
			'Der Genfersee ist mit rund 580 km² der flächengrösste See der Schweiz; der Bodensee folgt mit rund 536 km².'
		]
	},
	{
		title: 'Wirtschaftsstandort Schweiz',
		promptMd:
			'Geografie der Schweiz: Warum ist die Schweiz trotz kleiner Fläche und fehlender Rohstoffe eine der wohlhabendsten Volkswirtschaften?',
		correct:
			'Politische Stabilität und Rechtssicherheit, gut ausgebildete Arbeitskräfte, hohe Wertschöpfung (Pharma, Finanzdienstleistungen, Präzisionstechnik, Tourismus) und gute Einbindung in europäische Märkte.',
		wrong: [
			'Weil die Schweiz über grosse Erdöl- und Erdgasvorkommen verfügt.',
			'Weil die Schweiz seit 2002 Mitglied der EU ist und den Euro eingeführt hat.',
			'Weil die Schweiz ihre Grenzen für den internationalen Handel vollständig geschlossen hat.'
		],
		stepsMd: [
			'Die Schweiz hat kaum Rohstoffe und einen kleinen Binnenmarkt; Wachstum stützt sich auf Humankapital und Spezialisierung.',
			'Politische Stabilität, Bildung, Forschung, hochwertige Dienstleistungen und Exportorientierung erklären den Wohlstand.'
		]
	},
	{
		title: 'Gotthard-Korridor',
		promptMd: 'Geografie der Schweiz: Welche Bedeutung hat der Gotthard-Korridor für die Schweiz?',
		correct:
			'Er ist die zentrale Nord-Süd-Verbindung durch die Alpen; der Gotthard-Basistunnel verlagert den alpenquerenden Güterverkehr stärker auf die Schiene.',
		wrong: [
			'Er ist eine reine Freizeitroute für Wanderer ohne Verkehrsbedeutung.',
			'Er verbindet die Schweiz direkt mit Grossbritannien über einen Eisenbahntunnel.',
			'Er dient ausschliesslich dem Strassenverkehr und wurde für Lastwagen ausgebaut.'
		],
		stepsMd: [
			'Der Gotthardpass und seine Tunnel verbinden die Deutschschweiz mit dem Tessin und weiter mit Italien.',
			'Der 2016 eröffnete Gotthard-Basistunnel ist der längste Eisenbahntunnel der Welt und dient der Verlagerung des Güterverkehrs auf die Schiene.'
		]
	},
	{
		title: 'Schweizer Landwirtschaft',
		promptMd: 'Geografie der Schweiz: Was kennzeichnet die Schweizer Landwirtschaft?',
		correct:
			'Viele kleine, familiengeführte Betriebe; ein hoher Anteil an Grünland- und Milchwirtschaft; Direktzahlungen fördern Landschaftspflege und Versorgungssicherheit.',
		wrong: [
			'Grossflächige Plantagen mit tropischen Früchten für den Weltmarkt.',
			'Ausschliesslich industrielle Massentierhaltung ohne Direktzahlungen.',
			'Vollständiger Verzicht auf Tierhaltung und Milchproduktion.'
		],
		stepsMd: [
			'Topografie und Klima begünstigen Grünlandwirtschaft und Milchproduktion; Ackerbau konzentriert sich auf das Mittelland.',
			'Die Betriebe sind meist klein und familiär; Direktzahlungen honorieren u.a. ökologische Leistungen und die Pflege der Kulturlandschaft.'
		]
	},
	{
		title: 'Bevölkerung der Schweiz',
		promptMd:
			'Geografie der Schweiz: Welche Aussage zur Bevölkerungsverteilung der Schweiz ist korrekt?',
		correct:
			'Die Bevölkerung konzentriert sich auf das Mittelland; die Alpen sind dünner besiedelt, und die Schweiz weist einen hohen Urbanisierungsgrad sowie starke Pendlerverflechtungen auf.',
		wrong: [
			'Die Alpen sind die am dichtesten besiedelte Region der Schweiz.',
			'Die Schweiz ist ein agrarisch geprägtes Land mit einer Urbanisierungsquote unter 20 %.',
			'Die Bevölkerung verteilt sich gleichmässig über Jura, Mittelland und Alpen.'
		],
		stepsMd: [
			'Das Mittelland bietet günstiges Relief und gute Verkehrsanbindung und beherbergt die meisten grossen Städte.',
			'Die Alpen sind dünner besiedelt und stark vom Tourismus geprägt; insgesamt lebt ein grosser Teil der Bevölkerung in Agglomerationen.'
		]
	},
	{
		title: 'Föhn',
		promptMd: 'Geografie der Schweiz: Welche Aussage zum Föhn in der Schweiz ist korrekt?',
		correct:
			'Der Föhn ist ein warmer, trockener Fallwind auf der Leeseite der Alpen (z.B. im Reusstal oder Rheintal), nachdem Luft auf der Luvseite aufgestiegen ist und Niederschlag abgegeben hat.',
		wrong: [
			'Der Föhn ist ein kalter Meereswind, der vom Atlantik nach Westen weht.',
			'Der Föhn entsteht ausschliesslich im Winter über den Gletschern und bringt Schneefall.',
			'Der Föhn ist ein täglicher See-Wind am Genfersee ohne Bezug zu den Alpen.'
		],
		stepsMd: [
			'Feuchte Luft steigt auf der Luvseite der Alpen auf, kühlt ab und regnet aus.',
			'Die nun trockene Luft erwärmt sich beim Absteigen auf der Leeseite (Föhn) und weht als warmer, trockener Fallwind in die Täler.'
		]
	}
];

const GEO_BODEN_GEOLOGIE: readonly ChoiceCase[] = [
	{
		title: 'Bodenentstehung',
		promptMd: 'Bodenkunde: Wie entstehen Böden in der Regel?',
		correct:
			'Durch Verwitterung des Ausgangsgesteins, Zufuhr und Abbau organischer Substanz (Humus) sowie biologische Aktivität; es bilden sich Horizonte (u.a. A-, B- und C-Horizont).',
		wrong: [
			'Durch direkte Verdichtung von Gletschereis zu Braunerde.',
			'Ausschliesslich durch menschliche Düngung ohne Ausgangsgestein.',
			'Durch chemische Reaktion von Meerwasser mit Magma in wenigen Tagen.'
		],
		stepsMd: [
			'Böden entstehen durch physikalische, chemische und biologische Verwitterung von Gestein.',
			'Die oberste Schicht (A-Horizont) reichert Humus an; darunter folgen B- und C-Horizonte mit verwittertem Ausgangsmaterial.'
		]
	},
	{
		title: 'Löss',
		promptMd: 'Bodenkunde: Was ist Löss?',
		correct:
			'Vom Wind abgelagertes, nährstoffreiches Feinsediment (Schluff), das vielerorts fruchtbare Ackerböden bildet.',
		wrong: [
			'Durch Gletscher abgelagertes grobes Geröll in Form von Moränen.',
			'Ein vulkanisches Gestein, das bei Ausbrüchen als Lava erstarrt.',
			'Ein salzreicher Wüstenboden ohne Humus.'
		],
		stepsMd: [
			'Löss besteht vorwiegend aus feinem Schluff, das der Wind aus trockenen Gebieten transportiert und abgelagert hat.',
			'Die lockeren, mineralstoffreichen Ablagerungen verwittern zu sehr fruchtbaren Böden (z.B. in Teilen des Schweizer Mittellands).'
		]
	},
	{
		title: 'Flachgründige Alpenböden',
		promptMd: 'Bodenkunde: Warum sind Böden an steilen Alpenhängen oft flachgründig?',
		correct:
			'Hangneigung, Erosion, kurze Vegetationszeit und frisches Ausgangsgestein verhindern die Bildung mächtiger Bodenprofile.',
		wrong: [
			'Weil an Hängen kein Niederschlag fällt und kein Gestein verwittert.',
			'Weil alpine Böden ausschliesslich aus Löss bestehen und vom Wind abgetragen werden.',
			'Weil die Vegetation an Hängen den Boden künstlich verdichtet.'
		],
		stepsMd: [
			'An steilen Hängen wird der Oberboden durch Wasser, Schwerkraft und Frost rasch abgetragen.',
			'Kurze Wachstumsperioden und frisch verwitterndes Gestein lassen nur dünne Bodenprofile entstehen.'
		]
	},
	{
		title: 'Gesteine des Schweizer Jura',
		promptMd: 'Geologie der Schweiz: Welche Gesteine prägen den Schweizer Jura?',
		correct:
			'Vorwiegend Kalksteine und Mergel (sedimentäre Gesteine), die in Falten aufgeschoben wurden und typische Karstformen bilden.',
		wrong: [
			'Vorwiegend Granit und Gneis aus dem Erdinnern.',
			'Ausschliesslich junge Vulkangesteine wie Basalt.',
			'Vorwiegend Lockersande aus der letzten Eiszeit ohne Verfestigung.'
		],
		stepsMd: [
			'Der Jura entstand aus Meeressedimenten, die während der Alpenbildung gefaltet und aufgeschoben wurden.',
			'Kalkstein löst sich in kohlensäurehaltigem Wasser und bildet Karstformen wie Höhlen, Dolinen und Trockentäler.'
		]
	},
	{
		title: 'Kristallines Grundgebirge der Alpen',
		promptMd:
			'Geologie der Schweiz: Welche Gesteine bilden das kristalline Grundgebirge der Alpen, das z.B. im Aarmassiv an die Oberfläche tritt?',
		correct: 'Magmatische und metamorphe Gesteine wie Granit und Gneis.',
		wrong: [
			'Junge Kalksteine und Kreide aus dem Mesozoikum.',
			'Löss und Flugsande aus dem Quartär.',
			'Salzgestein aus ausgetrockneten Meeren.'
		],
		stepsMd: [
			'Das Grundgebirge der Alpen besteht aus alten kristallinen Gesteinen.',
			'Granit ist ein magmatisches Tiefengestein, Gneis ein metamorphes Gestein; im Aarmassiv treten sie in den Zentralalpen zutage.'
		]
	},
	{
		title: 'Karst',
		promptMd: 'Geologie: Was ist Karst?',
		correct:
			'Eine Landschaft aus löslichem Kalkstein mit Höhlen, Dolinen, unterirdischen Flüssen und spärlicher Oberflächenentwässerung.',
		wrong: [
			'Eine Landschaft aus undurchlässigem Granit mit vielen oberirdischen Seen.',
			'Ein vom Gletscher ausgeschliffenes Tal mit U-förmigem Querschnitt.',
			'Eine Dünenlandschaft aus windverfrachtetem Sand an der Küste.'
		],
		stepsMd: [
			'Kalkstein wird durch kohlensäurehaltiges Wasser langsam gelöst.',
			'Typische Karstformen sind Dolinen, Karren, Höhlen und unterirdische Flüsse; die Oberfläche ist oft trocken.'
		]
	},
	{
		title: 'Entstehung der Alpen',
		promptMd: 'Geologie der Schweiz: Welche Aussage zur Entstehung der Alpen ist korrekt?',
		correct:
			'Die Alpen entstanden durch die Kollision der afrikanischen mit der eurasischen Platte (bzw. ihrer Teplatten); das junge Faltengebirge wird noch heute gehoben und zugleich abgetragen.',
		wrong: [
			'Die Alpen sind ein uraltes Schildgebirge, das seit 500 Millionen Jahren nicht mehr verändert wurde.',
			'Die Alpen entstanden durch das Auseinanderdriften von Südamerika und Afrika.',
			'Die Alpen sind das Ergebnis eines einzelnen Vulkanausbruchs im 19. Jahrhundert.'
		],
		stepsMd: [
			'Die afrikanische Platte bewegte sich nordwärts gegen die eurasische Platte; dazwischen liegende Meeresbecken wurden zusammengeschoben.',
			'Gesteinsschichten wurden gefaltet und gehoben; Hebungs- und Erosionsprozesse dauern bis heute an.'
		]
	},
	{
		title: 'Eiszeitliche Landschaftsformen',
		promptMd:
			'Geologie der Schweiz: Welche Landschaftsformen erinnern in der Schweiz an die Eiszeiten?',
		correct:
			'Moränen, Findlinge, Gletscherschliffe, U-förmige Täler und Zungenbecken (z.B. Zürichsee, Genfersee).',
		wrong: [
			'Dolinen, Karren und Tropfsteinhöhlen.',
			'Sanddünen und Lössdecken an der Küste.',
			'Vulkanische Krater und Lavaströme.'
		],
		stepsMd: [
			'Während der Eiszeiten bedeckten Gletscher grosse Teile der Schweiz und transportierten Geröll und Felsblöcke.',
			'Zurück blieben Moränenwälle, Findlinge, geschliffene Felsen sowie U-förmige Täler und von Moränen aufgestaute Seen.'
		]
	}
];

const GEO_ATMOSPHAERE: readonly ChoiceCase[] = [
	{
		title: 'Natürlicher Treibhauseffekt',
		promptMd:
			'Atmosphäre: Welche Gase bestimmen den natürlichen Treibhauseffekt der Erdatmosphäre massgeblich?',
		correct:
			'Wasserdampf, Kohlendioxid und Methan nehmen infrarote Wärmestrahlung auf und halten einen Teil davon in der Atmosphäre zurück.',
		wrong: [
			'Stickstoff und Sauerstoff absorbieren fast die gesamte Wärmestrahlung der Erdoberfläche.',
			'Ozon in der Stratosphäre verhindert jede Abkühlung der Erdoberfläche.',
			'Argon und Helium sind die wichtigsten Treibhausgase.'
		],
		stepsMd: [
			'Treibhausgase sind mehratomige Gase, die Infrarotstrahlung absorbieren und wieder abgeben können.',
			'Wasserdampf, CO₂ und Methan sorgen dafür, dass die mittlere Temperatur der Erde rund 15 °C statt etwa -18 °C beträgt.'
		]
	},
	{
		title: 'Temperaturgradient in der Troposphäre',
		promptMd:
			'Atmosphäre: Warum nimmt die Lufttemperatur mit der Höhe in der Troposphäre im Durchschnitt ab?',
		correct:
			'Die Luft dehnt sich beim Aufsteigen aus und kühlt sich dadurch ab; die Erdoberfläche erwärmt die unteren Luftschichten.',
		wrong: [
			'Weil die Troposphäre näher an der Sonne liegt als die Erdoberfläche.',
			'Weil warme Luft schwerer ist als kalte Luft und deshalb absinkt.',
			'Weil in der Troposphäre kein Wasserdampf vorkommt.'
		],
		stepsMd: [
			'Aufsteigende Luft gerät in geringeren Druck, dehnt sich aus und kühlt sich ab (trockenadiabatische Abkühlung).',
			'Die Energie für die Erwärmung kommt von der Erdoberfläche; deshalb ist es oben in der Troposphäre kälter als am Boden.'
		]
	},
	{
		title: 'Kaltfront',
		promptMd: 'Wetter: Was ist eine Kaltfront?',
		correct:
			'Eine Grenzfläche, an der kältere Luft unter wärmere Luft vordringt, diese zum Aufsteigen zwingt und häufig Schauer und Gewitter auslöst.',
		wrong: [
			'Eine Grenze, an der warme Luft über kalte Luft aufgleitet und langanhaltenden Landregen bringt.',
			'Ein Hochdruckgebiet mit wolkenlosem Himmel und ruhigem Wetter.',
			'Ein Wind, der regelmässig von den Alpen ins Vorland weht.'
		],
		stepsMd: [
			'Kältere, dichtere Luft schiebt sich als Keil unter die wärmere Luft.',
			'Die warme Luft wird rasch gehoben und kühlt ab; es bilden sich Quellwolken mit Schauern und Gewittern.'
		]
	},
	{
		title: 'Hochdruckgebiet im Sommer',
		promptMd: 'Wetter: Welche Aussage zum Hochdruckgebiet im Sommer ist typisch?',
		correct:
			'Absinkende Luft erwärmt sich und trocknet ab; Wolken lösen sich auf, es bleibt meist sonnig und heiss.',
		wrong: [
			'Aufsteigende Luft kühlt ab, Wolken bilden sich und es regnet häufig.',
			'Hochdruckgebiete bringen immer Sturm und Starkniederschläge.',
			'In Hochdruckgebieten herrscht immer dichter Nebel.'
		],
		stepsMd: [
			'Im Hochdruckgebiet sinkt Luft ab; beim Absinken steigt der Druck, die Luft erwärmt sich und die relative Feuchte sinkt.',
			'Wolken können sich kaum bilden; im Sommer führt das zu sonnigem, warmem Wetter.'
		]
	},
	{
		title: 'Passatwinde',
		promptMd: 'Atmosphäre: Was verursacht die globalen Passatwinde?',
		correct:
			'Die ungleiche Erwärmung zwischen Äquator und Polen sowie die Corioliskraft lenken Luftströmungen; am Äquator steigt Luft auf, sinkt in den Subtropen ab und strömt zurück.',
		wrong: [
			'Die Anziehungskraft des Mondes auf die Atmosphäre.',
			'Die Erdrotation erzeugt Winde ausschliesslich von Ost nach West ohne Temperaturunterschiede.',
			'Passate entstehen nur über den Alpen durch Föhn.'
		],
		stepsMd: [
			'Am Äquator erwärmt sich die Luft stark, steigt auf und regnet ab (ITC); in den Subtropen sinkt sie ab.',
			'Die zurückfliessende Luft wird durch die Corioliskraft abgelenkt und weht als Passat von Nordosten bzw. Südosten zum Äquator.'
		]
	},
	{
		title: 'Wetter und Klima',
		promptMd: 'Klima: Welche Aussage beschreibt den Unterschied zwischen Wetter und Klima?',
		correct:
			'Wetter ist der kurzfristige Zustand der Atmosphäre an einem Ort; Klima ist die langfristige statistische Verteilung der Wetterereignisse über mindestens 30 Jahre.',
		wrong: [
			'Wetter bezieht sich nur auf Temperatur, Klima nur auf Niederschlag.',
			'Klima ist der aktuelle Zustand von Tag zu Tag, Wetter die Statistik über Jahrzehnte.',
			'Wetter und Klima bezeichnen dasselbe.'
		],
		stepsMd: [
			'Wetter umfasst wenige Tage bis Wochen (Temperatur, Wind, Niederschlag, Luftdruck).',
			'Klima beschreibt Mittelwerte, Schwankungen und Extreme über lange Zeiträume (Standardperiode 30 Jahre).'
		]
	},
	{
		title: 'Tropen und Wendekreiswüsten',
		promptMd: 'Klima: Warum sind die Tropen feuchter als die Wendekreiswüsten?',
		correct:
			'In der äquatorialen Tiefdruckrinne steigt feuchte Luft auf und regnet ab; in den Subtropen sinkt trockene Luft ab, wodurch Wolken sich auflösen und Wüsten entstehen.',
		wrong: [
			'In den Subtropen steigt feuchte Luft auf, am Äquator sinkt trockene Luft ab.',
			'Die Tropen erhalten keinen Niederschlag, weil dort kein Meer liegt.',
			'Wendekreiswüsten entstehen durch warme Meeresströmungen.'
		],
		stepsMd: [
			'Die Passate treffen am Äquator zusammen, steigen auf und führen zu starken Niederschlägen.',
			'In den Subtropen sinkt die Luft aus der Höhe ab; sie erwärmt sich und trocknet aus, daher liegen dort viele Wüsten.'
		]
	},
	{
		title: 'Meeresströmungen und Klima',
		promptMd: 'Klima: Welche Aussage zum Einfluss der Meeresströmungen auf das Klima ist korrekt?',
		correct:
			'Warme Meeresströmungen wie der Golfstrom erwärmen und befeuchten angrenzende Küstenregionen; kalte Strömungen wirken abkühlend und austrocknend.',
		wrong: [
			'Meeresströmungen beeinflussen das Klima nur im offenen Ozean, nicht an den Küsten.',
			'Kalte Meeresströmungen erwärmen die Küsten stark und bringen viel Regen.',
			'Die Corioliskraft verhindert jede Wirkung von Meeresströmungen auf das Klima.'
		],
		stepsMd: [
			'Warme Strömungen transportieren Wärme aus den Tropen in höhere Breiten und geben sie an die Luft ab.',
			'Kalte Strömungen kühlen die darüberliegende Luft; sie begünstigen Nebel, aber wenig Niederschlag (z.B. an Wüstenküsten).'
		]
	},
	{
		title: 'Tropen und Subtropen',
		promptMd: 'Klimazonen: Welches Merkmal unterscheidet die Tropen von den Subtropen?',
		correct:
			'Die Tropen liegen zwischen den Wendekreisen und sind durch hohe Sonneneinstrahlung und ganzjährig hohe Temperaturen geprägt; die Subtropen schliessen sich polwärts an und umfassen häufig Trockengebiete.',
		wrong: [
			'Die Tropen liegen zwischen den Polarkreisen; die Subtropen am Äquator.',
			'In den Tropen ist es ganzjährig kalt, in den Subtropen tropisch warm.',
			'Die Subtropen haben vier Jahreszeiten wie Mitteleuropa.'
		],
		stepsMd: [
			'Die Tropen liegen etwa zwischen 23,5° N und 23,5° S; die Sonne steht dort hoch, die Temperaturen bleiben ganzjährig hoch.',
			'Die Subtropen liegen polwärts anschliessend (etwa 23,5° bis 40°); dort sinken Luftmassen ab, wodurch viele Trocken- und Wüstengebiete entstehen.'
		]
	}
];

const GEO_ATLAS: readonly ChoiceCase[] = [
	{
		title: 'Höhenschichtenfarben',
		promptMd:
			'Atlas-Praxis: Was bedeutet die Höhenschichtenfarbe Grün auf einer topografischen Karte?',
		correct: 'Tiefland bzw. geringe Höhe über dem Meeresspiegel.',
		wrong: [
			'Gebirge in über 2000 m Höhe.',
			'Gewässer wie Seen und Flüsse.',
			'Städtische Siedlungsflächen.'
		],
		stepsMd: [
			'Physische Karten verwenden Höhenschichtenfarben, um Relief und Höhenlagen übersichtlich darzustellen.',
			'Grün steht für Tiefland, Gelb/Braun für mittlere Lagen und höhere Gebirge; Blau kennzeichnet Gewässer.'
		]
	},
	{
		title: 'Massstab und Generalisierung',
		promptMd:
			'Atlas-Praxis: Welche Aussage zur Generalisierung in einer Karte im Massstab 1:1000000 im Vergleich zu 1:100000 ist korrekt?',
		correct:
			'Bei kleinerem Massstab (1:1000000) wird die Realität stärker vereinfacht und verallgemeinert; Details entfallen.',
		wrong: [
			'Bei 1:1000000 ist die Karte stärker detailliert als bei 1:100000.',
			'Je grösser die Massstabszahl, desto grösser der Massstab und desto detaillierter die Karte.',
			'Der Massstab hat keinen Einfluss auf den Detailgrad.'
		],
		stepsMd: [
			'Der Massstab 1:M gibt an, dass 1 cm auf der Karte M cm in der Natur entspricht; 1:100000 ist ein grösserer Massstab als 1:1000000.',
			'Bei kleinerem Massstab (grössere Zahl M) werden mehr Gebiete auf derselben Kartenfläche dargestellt und stärker generalisiert.'
		]
	},
	{
		title: 'Lage und Entfernung bestimmen',
		promptMd:
			'Atlas-Praxis: Wie bestimmt man mit einer topografischen Karte die gegenseitige Lage zweier Orte?',
		correct:
			'Über Gitternetz/Koordinaten, Höhenlinien, Massstab und Himmelsrichtung (Nordpfeil); man misst die Kartenstrecke und rechnet sie mit dem Massstab in die Natur um.',
		wrong: [
			'Man addiert die Höhenzahlen der beiden Orte.',
			'Man liest nur die Farben der Siedlungsflächen.',
			'Man vergleicht die Einwohnerzahlen aus dem Register, ohne die Karte zu beachten.'
		],
		stepsMd: [
			'Koordinaten und Gitternetz liefern die Lage, der Nordpfeil die Himmelsrichtung.',
			'Die gemessene Kartenstrecke wird mit dem Massstab multipliziert; Höhenlinien geben zusätzlich Informationen zum Relief.'
		]
	},
	{
		title: 'Höhenlinien',
		promptMd: 'Atlas-Praxis: Was zeigt eine Höhenlinie (Isohypse) auf einer topografischen Karte?',
		correct:
			'Alle Punkte gleicher Höhe über dem Meeresspiegel; enge Linien bedeuten steiles Gelände, weite Abstände flaches Gelände.',
		wrong: [
			'Alle Punkte mit gleicher Temperatur.',
			'Die Grenze zwischen zwei Staaten.',
			'Den Verlauf einer Eisenbahnlinie.'
		],
		stepsMd: [
			'Höhenlinien verbinden Punkte gleicher Höhe über dem Meeresspiegel.',
			'Der Abstand der Linien zeigt die Hangneigung: eng = steil, weit = flach.'
		]
	},
	{
		title: 'Gradnetz',
		promptMd:
			'Atlas-Praxis: Welches Koordinatensystem wird für die Angabe der Lage auf der Erde verwendet?',
		correct:
			'Gradnetz aus Breitengraden (Nord/Süd) und Längengraden (Ost/West), bezogen auf Äquator und Nullmeridian.',
		wrong: [
			'Ein metrisches System aus Uhrzeit und Datum.',
			'Eine Einteilung in Klimazonen ohne Zahlenangabe.',
			'Ein Höhenliniennetz ohne Gradangaben.'
		],
		stepsMd: [
			'Breitengrade werden vom Äquator (0°) nach Norden und Süden gemessen, Längengrade vom Nullmeridian (0°) nach Osten und Westen.',
			'Mit Breiten- und Längengrad lässt sich jeder Punkt auf der Erde eindeutig angeben.'
		]
	},
	{
		title: 'Thematische Karte',
		promptMd: 'Atlas-Praxis: Was ist eine thematische Karte?',
		correct:
			'Eine Karte, die ein bestimmtes Merkmal oder Thema darstellt (z.B. Bevölkerungsdichte, Klima, Wirtschaft), oft mit Signaturen oder Farbstufen.',
		wrong: [
			'Eine Karte, die ausschliesslich Relief und Gewässer zeigt.',
			'Eine Karte ohne Massstab und ohne Legende.',
			'Eine reine Satellitenaufnahme ohne Kartenelemente.'
		],
		stepsMd: [
			'Thematische Karten stellen ein ausgewähltes Sachthema flächenhaft oder punktuell dar.',
			'Sie nutzen Legende, Farbstufen und Signaturen, um räumliche Muster sichtbar zu machen.'
		]
	}
];

const GEO_URBAN: readonly ChoiceCase[] = [
	{
		title: 'Urbanisierung',
		promptMd: 'Urbanisierung und Raumplanung: Was bezeichnet der Begriff Urbanisierung?',
		correct:
			'Die Zunahme des Anteils der Bevölkerung, der in Städten lebt, verbunden mit der Ausbreitung städtischer Lebens- und Bauweisen.',
		wrong: [
			'Die Rückkehr der Landbevölkerung in die Dörfer und der Rückbau von Städten.',
			'Die ausschliessliche Ausdehnung von Industriegebieten ohne Wohnbevölkerung.',
			'Die Stilllegung öffentlicher Verkehrsnetze in Grossstädten.'
		],
		stepsMd: [
			'Urbanisierung beschreibt das Wachstum des städtischen Bevölkerungsanteils und die Ausbreitung städtischer Lebensformen.',
			'Sie geht mit Verstädterung, neuen Arbeitsplätzen und veränderten Siedlungs- und Mobilitätsmustern einher.'
		]
	},
	{
		title: 'Agglomeration',
		promptMd: 'Urbanisierung und Raumplanung: Was kennzeichnet eine Agglomeration?',
		correct:
			'Ein eng verflochtenes Siedlungsgebiet aus einer Kernstadt und den umliegenden Gemeinden mit hoher Pendlerverflechtung.',
		wrong: [
			'Eine einzelne Gemeinde ohne Beziehungen zu ihrem Umland.',
			'Ein ländliches Gebiet mit sinkender Bevölkerungszahl und ohne Arbeitsplätze.',
			'Ein abgegrenztes Naturschutzgebiet innerhalb einer Grossstadt.'
		],
		stepsMd: [
			'Agglomerationen entstehen durch das räumliche Zusammenwachsen von Kernstadt und Umland.',
			'Kennzeichen sind dichte Siedlung, wirtschaftliche Verflechtung und intensive Pendlerströme.'
		]
	},
	{
		title: 'Zersiedelung',
		promptMd: 'Urbanisierung und Raumplanung: Was ist Zersiedelung (urban sprawl)?',
		correct:
			'Die Ausbreitung von Bauten und Siedlungsflächen in die offene Landschaft bei geringer Dichte und hohem Flächenverbrauch.',
		wrong: [
			'Die Verdichtung bestehender Siedlungsgebiete durch höhere Gebäude.',
			'Die Umwandlung von Industriebrachen in öffentliche Parks.',
			'Die Konzentration des Wachstums auf wenige Zentren innerhalb der Stadtgrenzen.'
		],
		stepsMd: [
			'Zersiedelung bedeutet ungeordnete Ausdehnung von Siedlungen in die Landschaft.',
			'Folgen sind hoher Bodenverbrauch, mehr Verkehr und teurere Erschliessung mit Infrastruktur.'
		]
	},
	{
		title: 'Schweizer Raumplanung',
		promptMd:
			'Urbanisierung und Raumplanung: Welches Ziel verfolgt die Schweizer Raumplanung (Raumplanungsgesetz)?',
		correct:
			'Die Lenkung der Siedlungs-, Verkehrs- und Landschaftsentwicklung mit kompakten Siedlungen und Schutz von Landwirtschafts- und Naturflächen.',
		wrong: [
			'Die vollständige Überbauung aller Landwirtschaftsflächen bis 2050.',
			'Die Abschaffung von Bauzonen und die freie Bautätigkeit ausserhalb der Städte.',
			'Die ausschliessliche Förderung von Einfamilienhäusern im Grünland.'
		],
		stepsMd: [
			'Das schweizerische Raumplanungsgesetz (1979) will die knappe Fläche haushälterisch nutzen.',
			'Es verbindet kompakte Siedlungsentwicklung mit dem Schutz von Landwirtschafts-, Natur- und Erholungsflächen.'
		]
	},
	{
		title: 'Innenentwicklung',
		promptMd:
			'Urbanisierung und Raumplanung: Was bedeutet «Entwicklung nach innen» in der Schweizer Raumplanung?',
		correct:
			'Siedlungsentwicklung vorrangig durch Verdichtung und Umnutzung im bestehenden Baugebiet statt durch Neueinzonung von Grünland.',
		wrong: [
			'Die Ausweitung der Bauzonen an den Ortsrändern.',
			'Der Rückbau aller mehrstöckigen Gebäude in den Zentren.',
			'Die Verlagerung aller Arbeitsplätze auf das Land.'
		],
		stepsMd: [
			'Innenentwicklung setzt auf Verdichtung, Aufwertung und bessere Nutzung bestehender Bauzonen.',
			'Neueinzonungen von Grünland sollen begrenzt werden, um Zersiedelung zu stoppen.'
		]
	},
	{
		title: 'Suburbanisierung',
		promptMd:
			'Urbanisierung und Raumplanung: Welche Herausforderungen entstehen durch Suburbanisierung?',
		correct:
			'Zunehmender Pendlerverkehr, hoher Flächenverbrauch, teurere Infrastruktur und schwächere Auslastung öffentlicher Angebote in den Kernstädten.',
		wrong: [
			'Ein vollständiger Stillstand des Verkehrs und das Verschwinden der Städte.',
			'Eine Entlastung der Umwelt durch weniger Verkehr und geringeren Flächenverbrauch.',
			'Ein Rückgang der Pendlerzahlen und eine Stärkung der Innenstädte.'
		],
		stepsMd: [
			'Suburbanisierung bezeichnet die Abwanderung von Stadtbewohnern ins Umland.',
			'Daraus folgen lange Pendlerwege, Zersiedelung und Kosten für Strassen, Schulen und Versorgungsnetze.'
		]
	},
	{
		title: 'Grünräume in der Stadt',
		promptMd:
			'Urbanisierung und Raumplanung: Welche Funktionen haben Grünräume und Freiflächen in der Stadt?',
		correct:
			'Erholung, Verbesserung des Stadtklimas (Abkühlung), Förderung der Biodiversität und Raum für soziale Begegnung.',
		wrong: [
			'Ausschliesslich die Abstellung von Automobilen und das Lagern von Abfall.',
			'Die Erhöhung der Bebauungsdichte und die Versiegelung der Böden.',
			'Die Abschottung der Stadt von jedem öffentlichen Leben.'
		],
		stepsMd: [
			'Parkanlagen, Bäume und Gewässer verbessern die Lebensqualität in dicht bebauten Städten.',
			'Sie kühlen das Stadtklima, speichern Wasser, fördern Biodiversität und dienen der Erholung und Begegnung.'
		]
	},
	{
		title: 'Megastadt',
		promptMd: 'Urbanisierung und Raumplanung: Was ist eine Megastadt?',
		correct: 'Eine Stadt bzw. ein Ballungsraum mit mehr als zehn Millionen Einwohnern.',
		wrong: [
			'Eine Stadt mit weniger als 100000 Einwohnern.',
			'Ein historisches Dorf mit geschlossener Dorfflur.',
			'Ein Industriegebiet ohne Wohnbevölkerung.'
		],
		stepsMd: [
			'Als Megastadt (Megacity) gilt ein Ballungsraum mit über zehn Millionen Einwohnern.',
			'Beispiele sind Tokio, Shanghai und Delhi; Megastädte stehen vor Herausforderungen wie Wohnungsnot, Verkehr und Umweltbelastung.'
		]
	}
];

export function genGeografie(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('geo', rng);
	const meta = { id, family: FAM_GEOGRAFIE, subjectSlug: 'geografie', diff };

	if (diff === 'basis') {
		const variant = pick(rng, [
			'platten',
			'dichte',
			'klima',
			'massstab',
			'atmosphaere',
			'atlas'
		] as const);

		if (variant === 'platten') {
			const item = pick(rng, GEO_PLATTEN);
			return choiceQ(
				rng,
				{
					...meta,
					title: 'Plattentektonik zuordnen',
					promptMd: `Plattentektonik: Welche tektonische Ursache erklärt ${item.feature}?`
				},
				item.cause,
				wrongChoices(GEO_PLATTENGRENZEN, item.cause),
				[item.explanation, `Zutreffende Plattengrenze: **${item.cause}**.`],
				undefined,
				5
			);
		}

		if (variant === 'dichte') {
			const density = pick(rng, [20, 30, 40, 50, 60, 80, 100, 120, 150, 200]);
			const area = pick(rng, [100000, 200000, 300000, 400000, 500000]);
			const popMio = (density * area) / 1000000;
			return numericQ(
				{
					...meta,
					title: 'Bevölkerungsdichte berechnen',
					promptMd: `Bevölkerungsgeografie – Berechnung: In einem Land leben ${popMio} Millionen Menschen auf einer Fläche von ${area} km². Berechne die Bevölkerungsdichte in Einwohnerinnen und Einwohnern pro km² (ganzzahliges Ergebnis).`
				},
				density,
				0.01,
				'Einw./km²',
				[
					'Bevölkerungsdichte = Wohnbevölkerung ÷ Fläche.',
					`${popMio} Millionen = ${popMio * 1000000} Einwohner; ${popMio * 1000000} ÷ ${area} = ${density}.`,
					`Ergebnis: **${density} Einwohner/innen pro km²**.`
				],
				`**${density} Einw./km²**`
			);
		}

		if (variant === 'klima') {
			const item = pick(rng, GEO_KLIMA);
			return choiceQ(
				rng,
				{
					...meta,
					title: 'Klimadiagramm interpretieren',
					promptMd: `Klimadiagramm interpretieren: Ein Ort zeigt folgende Monatswerte (Temperatur / Niederschlag): ${item.values}. Welche Klimazone ist am wahrscheinlichsten?`
				},
				item.zone,
				wrongChoices(GEO_KLIMAZONEN, item.zone),
				item.stepsMd,
				undefined,
				6
			);
		}

		if (variant === 'atmosphaere') {
			return caseQ(rng, meta, pick(rng, GEO_ATMOSPHAERE), 4);
		}

		if (variant === 'atlas') {
			return caseQ(rng, meta, pick(rng, GEO_ATLAS), 4);
		}

		const scale = pick(rng, [25000, 50000, 100000, 200000]);
		const cm = randInt(rng, 2, 9);
		const km = roundTo((cm * scale) / 100000, 2);
		return numericQ(
			{
				...meta,
				title: 'Massstab berechnen',
				promptMd: `Atlas-Praxis – Massstab: Auf einer Karte im Massstab 1:${scale} entsprechen ${cm} cm einer Strecke in der Natur. Wie viele Kilometer sind das?`
			},
			km,
			0.01,
			'km',
			[
				'Strecke in der Natur = Kartenstrecke × Massstabszahl.',
				`${cm} cm × ${scale} = ${cm * scale} cm.`,
				`Umrechnung: ${cm * scale} cm ÷ 100000 = ${km} km.`
			],
			`**${km} km**`
		);
	}

	if (diff === 'pruefung') {
		const variant = pick(rng, [
			'uebergang',
			'push-pull',
			'hydrologie',
			'wirtschaft',
			'urban'
		] as const);

		if (variant === 'uebergang') {
			const item = pick(rng, GEO_UEBERGANG);
			return choiceQ(
				rng,
				{
					...meta,
					title: 'Demografischen Übergang zuordnen',
					promptMd: `Demografischer Übergang: Welche Phase des Modells ist durch folgende Merkmale gekennzeichnet? «${item.description}»`
				},
				item.phase,
				wrongChoices(GEO_UEBERGANG_PHASEN, item.phase),
				[item.explanation, `Zutreffende Phase: **${item.phase}**.`],
				undefined,
				5
			);
		}

		if (variant === 'push-pull') {
			const askingPull = rng() < 0.5;
			if (askingPull) {
				const correct = pick(rng, GEO_PULL_FAKTOREN);
				const wrong = shuffle(rng, GEO_PUSH_FAKTOREN).slice(0, 3);
				return choiceQ(
					rng,
					{
						...meta,
						title: 'Push- und Pull-Faktoren',
						promptMd:
							'Migration – Push und Pull: Welcher der folgenden Faktoren ist ein Pull-Faktor (Anziehungsgrund im Zielgebiet)?'
					},
					correct,
					wrong,
					[
						'Pull-Faktoren ziehen Menschen in ein Zielgebiet an (z.B. Arbeit, Bildung, Sicherheit).',
						'Push-Faktoren treiben Menschen aus ihrem Herkunftsgebiet weg (z.B. Dürre, Arbeitslosigkeit, Verfolgung).',
						`Richtige Wahl: **${correct}**.`
					]
				);
			}
			const correct = pick(rng, GEO_PUSH_FAKTOREN);
			const wrong = shuffle(rng, GEO_PULL_FAKTOREN).slice(0, 3);
			return choiceQ(
				rng,
				{
					...meta,
					title: 'Push- und Pull-Faktoren',
					promptMd:
						'Migration – Push und Pull: Welcher der folgenden Faktoren ist ein Push-Faktor (Abwanderungsgrund im Herkunftsgebiet)?'
				},
				correct,
				wrong,
				[
					'Push-Faktoren treiben Menschen aus ihrem Herkunftsgebiet weg (z.B. Dürre, Arbeitslosigkeit, Verfolgung).',
					'Pull-Faktoren ziehen Menschen in ein Zielgebiet an (z.B. Arbeit, Bildung, Sicherheit).',
					`Richtige Wahl: **${correct}**.`
				]
			);
		}

		if (variant === 'hydrologie') {
			const item = pick(rng, GEO_HYDROLOGIE);
			return caseQ(rng, meta, item, 4);
		}

		if (variant === 'urban') {
			return caseQ(rng, meta, pick(rng, GEO_URBAN), 4);
		}

		const item = pick(rng, GEO_WIRTSCHAFT);
		const otherTerms = GEO_WIRTSCHAFT.map((entry) => entry.term).filter(
			(term) => term !== item.term
		);
		return choiceQ(
			rng,
			{
				...meta,
				title: 'Wirtschaftsgeografie: Begriffe',
				promptMd: `Wirtschaftsgeografie und Globalisierung: Welcher Begriff wird durch folgende Definition beschrieben? «${item.definition}»`
			},
			item.term,
			otherTerms,
			[
				'Die Definition nennt die zentralen Merkmale des gesuchten Begriffs.',
				`Zutreffender Begriff: **${item.term}**.`
			]
		);
	}

	const variant = pick(rng, ['china', 'usa', 'schweiz', 'boden'] as const);

	if (variant === 'china') {
		return caseQ(rng, meta, pick(rng, GEO_CHINA), 4);
	}
	if (variant === 'usa') {
		return caseQ(rng, meta, pick(rng, GEO_USA), 4);
	}
	if (variant === 'schweiz') {
		return caseQ(rng, meta, pick(rng, GEO_SCHWEIZ), 4);
	}
	return caseQ(rng, meta, pick(rng, GEO_BODEN_GEOLOGIE), 4);
}

// ---------------------------------------------------------------------------
// Deutsch
// ---------------------------------------------------------------------------

interface DeuEpochenCase {
	era: string;
	features: string;
	work: string;
	author: string;
}

const DEU_EPOCHEN: readonly DeuEpochenCase[] = [
	{
		era: 'Aufklärung',
		features:
			'Vernunft, Mündigkeit, Toleranz und Kritik an überlieferten Autoritäten; Erziehung und moralische Besserung des Menschen',
		work: 'Nathan der Weise',
		author: 'Gotthold Ephraim Lessing'
	},
	{
		era: 'Sturm und Drang',
		features:
			'Geniekult, leidenschaftliches Gefühl, Naturbegeisterung und Protest gegen höfische Konventionen und Ständeklausel',
		work: 'Die Räuber',
		author: 'Friedrich Schiller'
	},
	{
		era: 'Klassik',
		features:
			'Ideal der Humanität und harmonischen Bildung, Orientierung an der griechischen Antike, formstrenges Schreiben in Weimar',
		work: 'Faust I',
		author: 'Johann Wolfgang von Goethe'
	},
	{
		era: 'Romantik',
		features:
			'Sehnsucht, Traum, Ironie, Mittelalterbezug und blaue Blume; Verbindung von Kunst, Natur und Religion',
		work: 'Der Sandmann',
		author: 'E. T. A. Hoffmann'
	},
	{
		era: 'Vormärz / Junges Deutschland',
		features:
			'Politisch-gesellschaftliches Engagement, Kritik an Zensur und Fürstenherrschaft, Aufruf zu Freiheit und Emanzipation',
		work: 'Deutschland. Ein Wintermärchen',
		author: 'Heinrich Heine'
	},
	{
		era: 'Realismus (Poetischer Realismus)',
		features:
			'Wirklichkeitsnahe, distanzierte Darstellung des bürgerlichen Alltags; Verzicht auf pathetische Idealisierung, aber auch auf naturalistische Hässlichkeit',
		work: 'Effi Briest',
		author: 'Theodor Fontane'
	},
	{
		era: 'Naturalismus',
		features:
			'Deterministische Weltsicht, Milieutheorie, Darstellung sozialer Not und Krankheit, Sekundenstil',
		work: 'Die Weber',
		author: 'Gerhart Hauptmann'
	},
	{
		era: 'Expressionismus',
		features:
			'Grossstadterfahrung, Angst, Ich-Zerfall, Aufbruch und Sprachkrise; expressive Bilder und Reihungen',
		work: 'Der Gott der Stadt',
		author: 'Georg Heym'
	}
];

const DEU_STILMITTEL = [
	'Metapher',
	'Metonymie',
	'Personifikation',
	'Alliteration',
	'Vergleich',
	'Hyperbel',
	'Oxymoron',
	'Euphemismus',
	'Ellipse',
	'Ironie'
] as const;

interface DeuStilmittelCase {
	example: string;
	device: (typeof DEU_STILMITTEL)[number];
	explanation: string;
}

const DEU_STILMITTEL_BEISPIELE: readonly DeuStilmittelCase[] = [
	{
		example: 'Das Meer der Tränen',
		device: 'Metapher',
		explanation:
			'Bildlicher Ausdruck ohne Vergleichswort: «Meer» steht für die unermessliche Menge der Tränen; Bild und Sache werden gleichgesetzt.'
	},
	{
		example: 'Der Wind flüstert durch die Bäume',
		device: 'Personifikation',
		explanation:
			'Eine menschliche Eigenschaft (flüstern) wird auf ein Naturding (Wind) übertragen – eine Sonderform der Metapher.'
	},
	{
		example: 'Milch macht müde Männer munter',
		device: 'Alliteration',
		explanation:
			'Mehrere Wörter beginnen mit demselben Laut (m); der Stabreim prägt Klang und Merkbarkeit.'
	},
	{
		example: 'Er ist stark wie ein Bär',
		device: 'Vergleich',
		explanation:
			'Zwei Bereiche werden mit dem Vergleichswort «wie» nebeneinandergestellt; anders als bei der Metapher bleibt die Trennung erhalten.'
	},
	{
		example: 'Ich habe dir tausendmal gesagt, dass du zuhören sollst',
		device: 'Hyperbel',
		explanation:
			'Massive Übertreibung («tausendmal»), die die Aussage eindringlicher machen soll und nicht wörtlich gemeint ist.'
	},
	{
		example: 'Das beredte Schweigen der Menge',
		device: 'Oxymoron',
		explanation:
			'Zwei widersprüchliche Begriffe («beredt» und «Schweigen») werden zu einer spannungsvollen Einheit verbunden.'
	},
	{
		example: 'Er ist von uns gegangen (für: er ist gestorben)',
		device: 'Euphemismus',
		explanation:
			'Beschönigender, mildernder Ausdruck für einen unangenehmen oder tabuisierten Sachverhalt.'
	},
	{
		example: 'Er liest Kafka (für: Werke von Franz Kafka)',
		device: 'Metonymie',
		explanation:
			'Eine rhetorische Ersetzung: Der Autor steht für sein Werk; es besteht eine sachliche Nähebeziehung.'
	},
	{
		example: 'Was nun? (Auslassung des Verbs)',
		device: 'Ellipse',
		explanation:
			'Grammatisch unvollständiger Satz, bei dem ein leicht ergänzbares Wort (hier das Verb) ausgelassen wird.'
	},
	{
		example: 'Das hast du grossartig gemacht! (nachdem jemand eine Vase zerschlagen hat)',
		device: 'Ironie',
		explanation: 'Die Aussage meint das Gegenteil des Gesagten; der Kontext signalisiert Spott.'
	}
];

const DEU_PERSPEKTIVEN = [
	'Ich-Erzähler',
	'Auktorialer Erzähler (allwissend)',
	'Personaler Erzähler (einsichtsbeschränkt)',
	'Neutraler Erzähler (beobachtend/kameraartig)'
] as const;

interface DeuPerspektiveCase {
	snippet: string;
	perspective: (typeof DEU_PERSPEKTIVEN)[number];
	explanation: string;
}

const DEU_PERSPEKTIVE_BEISPIELE: readonly DeuPerspektiveCase[] = [
	{
		snippet: 'Ich stieg die Treppe hinauf und spürte sofort, dass etwas nicht stimmte.',
		perspective: 'Ich-Erzähler',
		explanation: 'Der Erzähler ist selbst Teil der Handlung und berichtet in der Ich-Form.'
	},
	{
		snippet:
			'Während Anna noch ahnte, dass sie betrogen wurde, plante Paul im Nachbarort bereits seine Abreise.',
		perspective: 'Auktorialer Erzähler (allwissend)',
		explanation:
			'Der Erzähler kennt die Gedanken und Pläne verschiedener Figuren und weiss mehr als jede einzelne von ihnen.'
	},
	{
		snippet: 'Paul sah Anna an. Sie wirkte müde. Ob sie ihm zugehört hatte, konnte er nicht sagen.',
		perspective: 'Personaler Erzähler (einsichtsbeschränkt)',
		explanation:
			'Die Handlung wird aus der Wahrnehmung und den Wissensgrenzen einer Figur (Paul) erzählt.'
	},
	{
		snippet: 'Ein Mann betritt den Raum. Er legt den Mantel ab. Zwei Frauen wenden sich um.',
		perspective: 'Neutraler Erzähler (beobachtend/kameraartig)',
		explanation:
			'Nur von aussen beobachtbare Handlungen werden geschildert; es gibt keinen Einblick in Gedanken und keinen Kommentar.'
	},
	{
		snippet:
			'Ich weiss noch genau, wie mein Grossvater damals die Werkstatt öffnete und mir zuzwinkerte.',
		perspective: 'Ich-Erzähler',
		explanation:
			'Der Erzähler erinnert sich als handelnde Figur in der Ich-Form an ein eigenes Erlebnis.'
	},
	{
		snippet:
			'Obwohl Clara glaubte, allein zu sein, beobachtete jemand aus dem Dunkel ihr Treiben; sie ahnte nichts davon.',
		perspective: 'Auktorialer Erzähler (allwissend)',
		explanation:
			'Der Erzähler weiss sowohl von Claras Glauben als auch von der unbemerkten Beobachtung – er überblickt mehr als die Figur.'
	},
	{
		snippet:
			'Er öffnete den Brief. Die Handschrift kam ihm bekannt vor. Wer hatte ihn geschrieben? Er konnte es nicht einordnen.',
		perspective: 'Personaler Erzähler (einsichtsbeschränkt)',
		explanation:
			'Die Darstellung bleibt an das Wissen und die Wahrnehmung dieser einen Figur gebunden.'
	},
	{
		snippet: 'Die Tür öffnet sich. Eine Frau tritt ein. Sie stellt eine Tasche auf den Tisch.',
		perspective: 'Neutraler Erzähler (beobachtend/kameraartig)',
		explanation:
			'Die Figuren werden nur von aussen gezeigt, wie eine Kamera; Gedanken und Wertungen fehlen.'
	}
];

const DEU_REIMSCHEMATA = [
	'Paarreim (aabb)',
	'Kreuzreim (abab)',
	'Umarmender Reim (abba)',
	'Haufenreim (aaaa)'
] as const;

interface DeuReimCase {
	endWords: readonly [string, string, string, string];
	scheme: (typeof DEU_REIMSCHEMATA)[number];
	explanation: string;
}

const DEU_REIME: readonly DeuReimCase[] = [
	{
		endWords: ['Licht', 'Gesicht', 'Traum', 'Baum'],
		scheme: 'Paarreim (aabb)',
		explanation:
			'Zeile 1 und 2 reimen sich (Licht/Gesicht), ebenso Zeile 3 und 4 (Traum/Baum): aabb.'
	},
	{
		endWords: ['Schein', 'fort', 'allein', 'Wort'],
		scheme: 'Kreuzreim (abab)',
		explanation: 'Zeile 1 reimt sich auf 3 (Schein/allein), Zeile 2 auf 4 (fort/Wort): abab.'
	},
	{
		endWords: ['Nacht', 'Traum', 'Baum', 'lacht'],
		scheme: 'Umarmender Reim (abba)',
		explanation:
			'Die äusseren Zeilen reimen sich (Nacht/lacht), die inneren ebenfalls (Traum/Baum): abba.'
	},
	{
		endWords: ['Tage', 'Klage', 'Frage', 'Plage'],
		scheme: 'Haufenreim (aaaa)',
		explanation: 'Alle vier Zeilenenden reimen sich auf denselben Laut (-age): aaaa.'
	},
	{
		endWords: ['Herz', 'Lust', 'Schmerz', 'Brust'],
		scheme: 'Kreuzreim (abab)',
		explanation: 'Zeile 1 und 3 reimen sich (Herz/Schmerz), Zeile 2 und 4 (Lust/Brust): abab.'
	},
	{
		endWords: ['Stern', 'fern', 'Glück', 'zurück'],
		scheme: 'Paarreim (aabb)',
		explanation: 'Zeile 1 und 2 reimen sich (Stern/fern), Zeile 3 und 4 (Glück/zurück): aabb.'
	},
	{
		endWords: ['Blüte', 'Glanz', 'Gemüte', 'Kranz'],
		scheme: 'Kreuzreim (abab)',
		explanation: 'Zeile 1 und 3 reimen sich (Blüte/Gemüte), Zeile 2 und 4 (Glanz/Kranz): abab.'
	},
	{
		endWords: ['Haus', 'Maus', 'Hand', 'Land'],
		scheme: 'Paarreim (aabb)',
		explanation: 'Zeile 1 und 2 reimen sich (Haus/Maus), Zeile 3 und 4 (Hand/Land): aabb.'
	},
	{
		endWords: ['Lust', 'Brust', 'Kunst', 'Gunst'],
		scheme: 'Haufenreim (aaaa)',
		explanation: 'Alle vier Zeilenenden reimen sich auf -ust: aaaa (Haufenreim).'
	},
	{
		endWords: ['Wind', 'Sonne', 'Wonne', 'Kind'],
		scheme: 'Umarmender Reim (abba)',
		explanation: 'Zeile 1 und 4 reimen sich (Wind/Kind), Zeile 2 und 3 (Sonne/Wonne): abba.'
	}
];

interface DeuFormCase {
	question: string;
	answer: number;
	unit?: string;
	explanation: string;
}

const DEU_FORMWISSEN: readonly DeuFormCase[] = [
	{
		question: 'Wie viele Verse umfasst ein klassisches Sonett?',
		answer: 14,
		unit: 'Verse',
		explanation:
			'Ein Sonett besteht aus zwei Quartetten (je 4 Verse) und zwei Terzetten (je 3 Verse): 4 + 4 + 3 + 3 = 14.'
	},
	{
		question: 'Aus wie vielen Akten besteht das geschlossene Drama nach Gustav Freytag?',
		answer: 5,
		unit: 'Akte',
		explanation:
			'Freytags Pyramidenschema gliedert das geschlossene Drama in fünf Akte: Exposition, Steigerung, Höhepunkt, fallende Handlung und Katastrophe.'
	},
	{
		question: 'Wie viele Quartette enthält ein klassisches Sonett?',
		answer: 2,
		unit: 'Quartette',
		explanation: 'Ein Sonett beginnt mit zwei vierzeiligen Strophen, den Quartetten.'
	},
	{
		question: 'Wie viele Terzette enthält ein klassisches Sonett?',
		answer: 2,
		unit: 'Terzette',
		explanation: 'Auf die beiden Quartette folgen zwei dreizeilige Strophen, die Terzette.'
	},
	{
		question: 'Wie viele Hebungen hat ein jambischer Fünftakter?',
		answer: 5,
		unit: 'Hebungen',
		explanation:
			'Ein jambischer Fünftakter (Blankvers) besteht aus fünf Jamben, also fünf betonten Hebungen.'
	},
	{
		question: 'Wie viele Strophen hat ein klassisches Sonett?',
		answer: 4,
		unit: 'Strophen',
		explanation: 'Ein Sonett besteht aus vier Strophen: zwei Quartetten und zwei Terzetten.'
	},
	{
		question: 'Wie viele Verse umfasst eine Terzine?',
		answer: 3,
		unit: 'Verse',
		explanation: 'Eine Terzine ist eine dreizeilige Strophe, in der Regel mit dem Reimschema aba.'
	}
];

const DEU_DRAMENTHEORIE: readonly BegriffCase[] = [
	{
		term: 'Geschlossenes Drama',
		definition:
			'Strenge Bauform mit fünf Akten, Einheit von Ort, Zeit und Handlung sowie geschlossenem Handlungsbogen.'
	},
	{
		term: 'Offenes Drama',
		definition:
			'Lockere Szenenfolge mit häufigen Orts- und Zeitwechseln und Stationenstruktur statt geschlossener Handlung.'
	},
	{
		term: 'Botenbericht',
		definition:
			'Erzählender Bericht einer Figur über ein Ereignis, das nicht auf der Bühne gezeigt wird, den Zuschauer aber informiert.'
	},
	{
		term: 'Mauerschau (Teichoskopie)',
		definition:
			'Bericht einer Figur über ein Geschehen, das ausserhalb der Bühne sichtbar ist (z.B. Blick von der Mauer).'
	},
	{
		term: 'Katharsis',
		definition:
			'Läuterung und Befreiung von Furcht und Mitleid durch das Erleben der Tragödie (Aristoteles).'
	},
	{
		term: 'Ständeklausel',
		definition:
			'Poetikregel, nach der Tragödien vornehmlich von hohen Ständen, Komödien von niedrigen Ständen handeln.'
	},
	{
		term: 'Exposition',
		definition:
			'Einführender Teil zu Beginn des Dramas, der Figuren und Vorgeschichte vorstellt und in den Konflikt einführt.'
	},
	{
		term: 'Retardierendes Moment',
		definition:
			'Verzögerung des drohenden Konflikts oder der Katastrophe durch ein scheinbar günstiges Ereignis.'
	},
	{
		term: 'Tragikomödie',
		definition: 'Dramenform, in der tragische und komische Elemente miteinander verbunden werden.'
	}
];

const DEU_RHETORIK: readonly ChoiceCase[] = [
	{
		title: 'Konjunktiv I in der indirekten Rede',
		promptMd:
			'Rhetorik und Sprachreflexion: Welche Funktion hat der Konjunktiv I in einem Zeitungsbericht meist?',
		correct:
			'Er kennzeichnet die indirekte Rede und distanziert den Bericht von der Behauptung des Sprechers.',
		wrong: [
			'Er bildet die höfliche Bitte in der direkten Anrede.',
			'Er drückt einen unrealen Wunsch in der Vergangenheit aus.',
			'Er ersetzt das Passiv in der gesprochenen Sprache.'
		],
		stepsMd: [
			'Konjunktiv I (z.B. «er sei», «sie habe») wird vor allem in der indirekten Rede verwendet.',
			'Der Bericht gibt fremde Aussagen wieder, ohne sich mit ihnen zu identifizieren – das schafft Distanz.'
		]
	},
	{
		title: 'Nominalstil und Verbalstil',
		promptMd:
			'Rhetorik und Sprachreflexion: Welche Wirkung hat eine stark nominalisierte Ausdrucksweise?',
		correct:
			'Sie verdichtet und versachlicht den Text, wirkt aber oft schwerfällig und weniger anschaulich als der Verbalstil.',
		wrong: [
			'Sie macht den Text lebendiger und handlungsorientierter.',
			'Sie ersetzt alle Satzzeichen und macht den Text unverständlich.',
			'Sie ist typisch für mündliche Erzählungen und Jugendsprache.'
		],
		stepsMd: [
			'Nominalisierungen bündeln Informationen in Substantiven (z.B. «die Durchführung der Massnahme»).',
			'Das wirkt sachlich und kompakt, kann aber den Text schwer lesbar und unbeweglich machen; Verbalstil wirkt lebendiger.'
		]
	},
	{
		title: 'Hypotaxe und Parataxe',
		promptMd: 'Rhetorik und Sprachreflexion: Was unterscheidet Hypotaxe von Parataxe?',
		correct:
			'Hypotaxe ist ein Satzgefüge aus Haupt- und Nebensätzen; Parataxe ist die Reihung gleichrangiger Hauptsätze.',
		wrong: [
			'Hypotaxe besteht nur aus Einzelwörtern; Parataxe nur aus Fragen.',
			'Hypotaxe ist immer ein Vergleich; Parataxe immer eine Metapher.',
			'Hypotaxe verwendet nur Präsens; Parataxe nur Präteritum.'
		],
		stepsMd: [
			'Bei der Hypotaxe wird ein Hauptsatz durch einen oder mehrere Nebensätze untergeordnet (Satzgefüge).',
			'Bei der Parataxe stehen gleichrangige Hauptsätze nebeneinander (Satzreihe).'
		]
	},
	{
		title: 'Rhetorische Frage',
		promptMd: 'Rhetorik und Sprachreflexion: Welche Wirkung hat eine rhetorische Frage?',
		correct:
			'Sie erwartet keine echte Antwort, sondern lenkt Zustimmung, erzeugt Nachdenken oder betont einen Standpunkt.',
		wrong: [
			'Sie bittet um eine sachliche Auskunft, die der Sprecher wirklich nicht kennt.',
			'Sie dient ausschliesslich der Auflistung von Statistiken.',
			'Sie ist eine Höflichkeitsformel zur Begrüssung.'
		],
		stepsMd: [
			'Die Antwort ist bereits in der Frage angelegt oder wird vom Publikum erwartet.',
			'Sie wird eingesetzt, um Aufmerksamkeit zu wecken und eine Position nachdrücklich zu vertreten.'
		]
	},
	{
		title: 'Antithese erkennen',
		promptMd: 'Rhetorik und Sprachreflexion: Welches Beispiel ist eine Antithese?',
		correct: '«Der eine hat alles, der andere nichts.»',
		wrong: ['«Milch macht müde Männer munter.»', '«Er ist stark wie ein Bär.»', '«Was nun?»'],
		stepsMd: [
			'Eine Antithese stellt gegensätzliche Begriffe oder Aussagen scharf gegenüber.',
			'«Der eine hat alles, der andere nichts» steigert den Gegensatz; die anderen Beispiele sind Alliteration, Vergleich und Ellipse.'
		]
	},
	{
		title: 'Klimax',
		promptMd: 'Rhetorik und Sprachreflexion: Was kennzeichnet eine Klimax?',
		correct:
			'Eine Steigerung von Ausdrücken oder Aussagen, die zum Höhepunkt führt (z.B. «Ich kam, ich sah, ich siegte»).',
		wrong: [
			'Eine Wiederholung des gleichen Anfangswortes in mehreren Sätzen.',
			'Eine abschwächende Beschönigung eines unangenehmen Sachverhalts.',
			'Eine Auslassung von Satzgliedern, die leicht ergänzt werden können.'
		],
		stepsMd: [
			'Die Klimax ordnet Wörter oder Sätze in aufsteigender Steigerung an.',
			'«Ich kam, ich sah, ich siegte» steigert Handlung und Erfolg bis zum Höhepunkt.'
		]
	},
	{
		title: 'Soziolekt',
		promptMd: 'Rhetorik und Sprachreflexion: Was ist ein Soziolekt?',
		correct:
			'Eine Sprachvarietät, die an eine soziale Gruppe oder Schicht gebunden ist (z.B. Jugendsprache, Fachjargon).',
		wrong: [
			'Die Gesamtheit aller Dialekte einer Region im Mittelalter.',
			'Eine künstlich erfundene Sprache für Computerspiele.',
			'Die amtliche Rechtschreibung der Standardsprache.'
		],
		stepsMd: [
			'Sprachvarietäten unterscheiden sich nach Region (Dialekt), Situation (Register) oder sozialer Gruppe (Soziolekt).',
			'Ein Soziolekt ist gruppengebunden, etwa Jugendsprache, Berufs- oder Szenesprache.'
		]
	},
	{
		title: 'Sprachwandel und Anglizismen',
		promptMd:
			'Rhetorik und Sprachreflexion: Welche Aussage zum Sprachwandel und zu Anglizismen im Deutschen ist korrekt?',
		correct:
			'Sprachwandel ist ein normaler Prozess; Anglizismen werden häufig übernommen und dabei lautlich und grammatisch angepasst (z.B. «googeln»).',
		wrong: [
			'Sprachwandel findet nur in der Vergangenheit statt; heutige Sprachen verändern sich nicht mehr.',
			'Anglizismen werden im Deutschen grundsätzlich unverändert und ohne Anpassung verwendet.',
			'Sprachwandel bezeichnet ausschliesslich die Änderung der amtlichen Rechtschreibung.'
		],
		stepsMd: [
			'Sprachen verändern sich ständig in Wortschatz, Aussprache und Grammatik durch Kontakt, Technik und Gesellschaft.',
			'Entlehnte Wörter werden in das Deutsche integriert, z.B. «googeln» mit deutscher Endung oder «der Computer».'
		]
	}
];

const DEU_SCHREIBFORMEN: readonly ChoiceCase[] = [
	{
		title: 'Einleitung einer Textanalyse',
		promptMd: 'Schreibformen: Was gehört in die Einleitung einer literarischen Textanalyse?',
		correct:
			'Titel, Autor/in, Textsorte, Erscheinungsjahr (falls bekannt), Thema und eine knappe Deutungshypothese.',
		wrong: [
			'Eine ausführliche Nacherzählung des gesamten Inhalts.',
			'Nur die persönliche Meinung ohne Bezug zum Text.',
			'Eine vollständige Biografie des Autors ohne Textbezug.'
		],
		stepsMd: [
			'Die Einleitung ordnet den Text ein (Titel, Autor/in, Textsorte, Zeit) und nennt das Thema.',
			'Mit der Deutungshypothese wird die Leitfrage der Analyse formuliert; eine Nacherzählung gehört nicht in die Einleitung.'
		]
	},
	{
		title: 'Aufbau der dialektischen Erörterung',
		promptMd:
			'Schreibformen: Welche Reihenfolge entspricht dem klassischen Aufbau einer dialektischen Erörterung?',
		correct:
			'Einleitung mit Themenfrage – Hauptteil mit Pro- und Contra-Argumenten – Schluss mit begründetem Fazit.',
		wrong: [
			'Nacherzählung – Bildbeschreibung – Quellenverzeichnis.',
			'Schluss – Hauptteil – Einleitung ohne Argumente.',
			'Nur Stichpunkte – Zitatensammlung – persönliche Beleidigung.'
		],
		stepsMd: [
			'Die dialektische Erörterung prüft ein Thema von zwei Seiten (Pro und Contra).',
			'Die Einleitung führt zum Thema, der Hauptteil wägt Argumente ab, der Schluss zieht ein begründetes Fazit.'
		]
	},
	{
		title: 'Essay',
		promptMd: 'Schreibformen: Was kennzeichnet einen Essay?',
		correct:
			'Eine subjektiv-persönliche, pointierte und sprachlich gestaltete Auseinandersetzung mit einem Thema in freierer Form als die schulische Erörterung.',
		wrong: [
			'Ein streng schematischer Text mit fünf vorgegebenen Absätzen ohne eigene Position.',
			'Ein sachliches Protokoll mit Uhrzeit und Anwesenheitsliste.',
			'Eine reine Stichpunktliste ohne zusammenhängende Sätze.'
		],
		stepsMd: [
			'Der Essay verbindet gedankliche Klarheit mit persönlicher Perspektive und sprachlicher Gestaltung.',
			'Er ist freier als die Erörterung, bleibt aber argumentativ und auf ein Thema bezogen.'
		]
	},
	{
		title: 'Zitieren und Belegen',
		promptMd: 'Schreibformen: Wie belegt man eine Aussage korrekt mit einer Textstelle?',
		correct:
			'Wörtlich zitieren in Anführungszeichen mit exakter Zeilenangabe und anschliessender Erläuterung im eigenen Text.',
		wrong: [
			'Den Inhalt ohne Stellenangabe als eigenes Zitat ausgeben.',
			'Die ganze Seite ohne Anführungszeichen abschreiben.',
			'Nur die Seitenzahl ohne Textstelle nennen.'
		],
		stepsMd: [
			'Textbelege müssen nachvollziehbar sein: wörtliches Zitat in Anführungszeichen mit Zeilenangabe.',
			'Das Zitat wird in den eigenen Satz eingebettet und im Anschluss interpretiert.'
		]
	},
	{
		title: 'Stellungnahme',
		promptMd: 'Schreibformen: Was ist das Ziel einer begründeten Stellungnahme?',
		correct:
			'Die eigene Position mit nachvollziehbaren Argumenten und Beispielen zu belegen und Gegenargumente abzuwägen.',
		wrong: [
			'Möglichst viele unbegründete Behauptungen aneinanderzureihen.',
			'Den Text des Gegenübers vollständig abzuschreiben.',
			'Nur Gefühle ohne Bezug zum Thema zu beschreiben.'
		],
		stepsMd: [
			'Eine Stellungnahme vertritt eine Position und begründet sie mit Argumenten und Beispielen.',
			'Gegenargumente werden ernst genommen und entkräftet oder abgewogen.'
		]
	},
	{
		title: 'Schluss einer Analyse',
		promptMd: 'Schreibformen: Welche Funktion hat der Schluss einer literarischen Analyse?',
		correct:
			'Er fasst die zentrale Deutungshypothese zusammen, beantwortet die Aufgabenstellung und ordnet die Ergebnisse ein.',
		wrong: [
			'Er führt möglichst viele neue Textstellen ein, die im Hauptteil nicht vorkamen.',
			'Er wiederholt ausschliesslich die Einleitung wörtlich.',
			'Er enthält nur eine Nacherzählung der Handlung.'
		],
		stepsMd: [
			'Der Schluss bündelt die Ergebnisse des Hauptteils und kehrt zur Deutungshypothese zurück.',
			'Neue Argumente oder Textstellen werden dort nicht mehr eingeführt.'
		]
	},
	{
		title: 'Starkes Argument',
		promptMd: 'Schreibformen: Was kennzeichnet ein starkes Argument in einer Erörterung?',
		correct:
			'Es ist logisch begründet, durch ein Beispiel oder eine Tatsache belegt und auf die These bezogen.',
		wrong: [
			'Es besteht aus einer blossen Behauptung ohne Begründung.',
			'Es wiederholt die These mit anderen Worten, ohne sie zu stützen.',
			'Es lenkt vom Thema ab und nennt persönliche Vorlieben.'
		],
		stepsMd: [
			'Ein Argument braucht eine Behauptung, eine Begründung und einen Beleg (Beispiel, Tatsache, Zitat).',
			'Es muss die These stützen und nicht bloss eine Meinung wiederholen.'
		]
	}
];

const DEU_ZEITGESTALTUNG = [
	'Zeitraffung',
	'Zeitdehnung',
	'Rückblende (Analepse)',
	'Vorgriff (Prolepse)'
] as const;

interface DeuZeitCase {
	snippet: string;
	technique: (typeof DEU_ZEITGESTALTUNG)[number];
	explanation: string;
}

const DEU_ZEITGESTALTUNG_BEISPIELE: readonly DeuZeitCase[] = [
	{
		snippet:
			'Die Jahre vergingen wie im Flug; aus dem schüchternen Kind wurde eine selbstbewusste Frau.',
		technique: 'Zeitraffung',
		explanation: 'Ein langer Zeitraum wird stark gerafft und in wenigen Worten zusammengefasst.'
	},
	{
		snippet:
			'In diesem einen Augenblick schien die Zeit stillzustehen; der Tropfen fiel langsam, beinahe schwebend, zu Boden.',
		technique: 'Zeitdehnung',
		explanation: 'Ein kurzer Moment wird ausführlich gedehnt; das Erleben wirkt verlangsamt.'
	},
	{
		snippet:
			'Später erinnerte er sich an jenen Abend, an dem sein Vater die Tür zum letzten Mal geöffnet hatte.',
		technique: 'Rückblende (Analepse)',
		explanation:
			'Die Erzählung springt in die Vergangenheit zurück und holt ein früheres Ereignis nach.'
	},
	{
		snippet: 'Er wusste noch nicht, dass diese Begegnung sein Leben für immer verändern würde.',
		technique: 'Vorgriff (Prolepse)',
		explanation: 'Die Erzählung greift auf ein künftiges Ereignis vor und deutet es an.'
	},
	{
		snippet:
			'Innerhalb weniger Wochen lernte sie die Sprache, fand eine Wohnung und gewöhnte sich an die neue Stadt.',
		technique: 'Zeitraffung',
		explanation:
			'Mehrere Wochen werden in einem einzigen Satz zusammengefasst; die Handlung springt rasch voran.'
	},
	{
		snippet:
			'Er hob den Brief auf. Er las die erste Zeile. Er las sie noch einmal. Dann legte er das Blatt langsam auf den Tisch.',
		technique: 'Zeitdehnung',
		explanation:
			'Kleine Handlungsschritte werden ausführlich geschildert; die Zeit vergeht im Text langsamer.'
	},
	{
		snippet:
			'Jahre später würde sie diesen Satz noch oft hören, doch in diesem Moment nickte sie nur.',
		technique: 'Vorgriff (Prolepse)',
		explanation: 'Die Erzählung weist auf ein künftiges Ereignis («Jahre später») voraus.'
	},
	{
		snippet:
			'Damals, vor zwanzig Jahren, hatte die Familie noch in einem kleinen Dorf am Fuss des Berges gelebt.',
		technique: 'Rückblende (Analepse)',
		explanation:
			'Die Handlung wechselt in eine frühere Zeit («vor zwanzig Jahren») und schildert ein vergangenes Geschehen.'
	}
];

interface DeuWerkCase {
	description: string;
	work: string;
	author: string;
	stepsMd: readonly string[];
}

const DEU_WERKE: readonly DeuWerkCase[] = [
	{
		description:
			'Ein Lehrer und seine frühere Geliebte, die als alte, reiche Dame in die verarmte Kleinstadt Güllen zurückkehrt und für die Tötung ihres früheren Geliebten eine Milliarde bietet.',
		work: 'Der Besuch der alten Dame',
		author: 'Friedrich Dürrenmatt',
		stepsMd: [
			'Die Konstellation «verarmte Kleinstadt – reiche Heimkehrerin – Milliardenangebot für eine Tötung» verweist auf Dürrenmatts tragikomische Parabel.',
			'Zentral sind Rache, Moral und die Korrumpierbarkeit der Güllener durch Geld: **Der Besuch der alten Dame**.'
		]
	},
	{
		description:
			'Ein technikgläubiger Ingenieur reist durch Mittelamerika und Europa; in Griechenland kommt es mit einer jungen Frau zu einer inzestuösen Beziehung, deren tragischen Zusammenhang er erst zu spät erkennt.',
		work: 'Homo Faber',
		author: 'Max Frisch',
		stepsMd: [
			'Der Ich-Erzähler ist ein rationaler Techniker, der sein Leben als Reisebericht protokolliert und Gefühle ausblendet.',
			'Die verdrängte Familiengeschichte mit Hanna und Sabeth führt zur Katastrophe: **Homo Faber**.'
		]
	},
	{
		description:
			'Ein sozial benachteiligter Soldat und Barbier wird für medizinische Experimente (Erbsendiät) missbraucht und tötet aus Eifersucht seine Freundin Marie; das Drama blieb Fragment.',
		work: 'Woyzeck',
		author: 'Georg Büchner',
		stepsMd: [
			'Der Titelheld steht am unteren Rand der Gesellschaft und wird vom Hauptmann und vom Doktor ausgebeutet.',
			'Die Eifersucht auf den Tambourmajor führt zum Mord an Marie; das offene Drama ist ein Fragment: **Woyzeck**.'
		]
	},
	{
		description:
			'Ein junges Mädchen wird mit einem älteren Adligen verheiratet, geht eine Affäre mit einem Offizier ein; nach der Entdeckung folgen Duell und gesellschaftlicher Ausschluss.',
		work: 'Effi Briest',
		author: 'Theodor Fontane',
		stepsMd: [
			'Die Ehe mit dem viel älteren Baron von Innstetten und die Affäre mit Major Crampas führen zur Katastrophe.',
			'Fontanes Gesellschaftsroman des poetischen Realismus zeigt die Macht gesellschaftlicher Konventionen: **Effi Briest**.'
		]
	},
	{
		description:
			'Ein junger Mann verliebt sich unglücklich in die Verlobte eines Freundes und nimmt sich das Leben; der Briefroman machte seinen Autor zum Star des Sturm und Drang.',
		work: 'Die Leiden des jungen Werthers',
		author: 'Johann Wolfgang von Goethe',
		stepsMd: [
			'Der Briefroman schildert Werthers gefühlvolle Liebe zu Lotte, die mit Albert verlobt ist.',
			'Die unglückliche Leidenschaft endet im Suizid – ein Schlüsseltext des Sturm und Drang: **Die Leiden des jungen Werthers**.'
		]
	},
	{
		description:
			'Ein reicher Jude wird vom Sultan nach der wahren Religion gefragt und antwortet mit der Ringparabel; das Drama plädiert für Toleranz und Humanität.',
		work: 'Nathan der Weise',
		author: 'Gotthold Ephraim Lessing',
		stepsMd: [
			'Die Ringparabel zeigt, dass keine Religion für sich allein die Wahrheit beanspruchen kann.',
			'Lessings Ideendrama der Aufklärung ist **Nathan der Weise**.'
		]
	},
	{
		description:
			'Ein Junggeselle nimmt zwei Brandstifter freundlich in sein Haus auf, obwohl er die Gefahr erkennt, und verdrängt sie bis zur Katastrophe; das «Lehrstück ohne Lehre» endet im Feuer.',
		work: 'Biedermann und die Brandstifter',
		author: 'Max Frisch',
		stepsMd: [
			'Biedermann und seine Frau nehmen die Brandstifter auf und reden sich die Gefahr aus – ein Gleichnis für Mitläufertum und Verdrängung.',
			'Das Stück von Max Frisch trägt den Untertitel «Ein Lehrstück ohne Lehre»: **Biedermann und die Brandstifter**.'
		]
	},
	{
		description:
			'Die schottische Königin ist seit Jahren in englischer Gefangenschaft; im Drama begegnet sie Königin Elisabeth, und ihr Schicksal führt zur Hinrichtung.',
		work: 'Maria Stuart',
		author: 'Friedrich Schiller',
		stepsMd: [
			'Das klassische Drama inszeniert den Machtkonflikt zwischen Maria Stuart und Elisabeth I.',
			'Im Zentrum stehen Schuld, Freiheit und politische Verantwortung: **Maria Stuart**.'
		]
	},
	{
		description:
			'Ein Mann verwandelt sich eines Morgens in ein ungeheures Ungeziefer und wird von seiner Familie zunehmend entfremdet; die Erzählung gilt als Klassiker der Moderne.',
		work: 'Die Verwandlung',
		author: 'Franz Kafka',
		stepsMd: [
			'Gregor Samsa erwacht als Ungeziefer und verliert seine Rolle als Ernährer der Familie.',
			'Die Erzählung zeigt Entfremdung und Schuldgefühle in einer absurden Welt: **Die Verwandlung**.'
		]
	},
	{
		description:
			'Der Schweizer Freiheitsheld weigert sich, dem Landvogt Gessler zu huldigen, und tötet ihn nach dem Apfelschuss; das Drama verknüpft Freiheitskampf mit Humanität.',
		work: 'Wilhelm Tell',
		author: 'Friedrich Schiller',
		stepsMd: [
			'Rütlischwur, Apfelschuss und Tyrannenmord sind die bekannten Handlungselemente.',
			'Schillers letztes vollendetes Drama verbindet den Stoff der Schweizer Befreiung mit dem klassischen Humanitätsideal: **Wilhelm Tell**.'
		]
	},
	{
		description:
			'Ein Schneider wird wegen seines prächtigen Mantels für einen Grafen gehalten und in die adlige Gesellschaft aufgenommen; eine Novelle über Schein und Sein.',
		work: 'Kleider machen Leute',
		author: 'Gottfried Keller',
		stepsMd: [
			'Wenzel Strapinski wird seiner Kleidung wegen für einen polnischen Grafen gehalten.',
			'Die Verwechslungskomödie des poetischen Realismus stammt von Gottfried Keller: **Kleider machen Leute**.'
		]
	},
	{
		description:
			'Ein Deichgraf setzt sich gegen Aberglauben und Widerstände für den Bau eines neuen Deichs ein; die Novelle verbindet realistische Gesellschaftsschilderung mit unheimlichen Motiven.',
		work: 'Der Schimmelreiter',
		author: 'Theodor Storm',
		stepsMd: [
			'Hauke Haien kämpft für einen neuen, sichereren Deich und gerät in Konflikt mit der Dorfgemeinschaft.',
			'Die Novelle verbindet Realismus mit der unheimlichen Figur des Schimmelreiters: **Der Schimmelreiter** (Theodor Storm).'
		]
	}
];

const DEU_MUENDLICH: readonly ChoiceCase[] = [
	{
		title: 'Einstieg in die Textpräsentation',
		promptMd:
			'Mündliche Prüfung: Wie beginnt man eine kurze Textpräsentation in der Prüfung sinnvoll?',
		correct:
			'Mit Titel, Autor/in und Textsorte knapp einsteigen, Thema bzw. Deutungshypothese nennen und dann strukturiert ausführen.',
		wrong: [
			'Man liest den ganzen Text laut vor, ohne zu erklären.',
			'Man beginnt mit einer langen privaten Kindheitsgeschichte.',
			'Man nennt zuerst die Meinung anderer Prüflinge.'
		],
		stepsMd: [
			'Ein klarer Einstieg orientiert die Zuhörenden: Werk, Autor/in, Textsorte und Thema.',
			'Die Deutungshypothese gibt der Präsentation eine Leitlinie; danach folgt die strukturierte Analyse.'
		]
	},
	{
		title: 'Interpretation belegen',
		promptMd: 'Mündliche Prüfung: Wie belegt man eine Interpretationsaussage am wirksamsten?',
		correct:
			'Man verknüpft die Behauptung mit einer konkreten Textstelle oder einem kurzen Zitat und erläutert deren Funktion.',
		wrong: [
			'Man nennt nur ein allgemeines Gefühl ohne Textbezug.',
			'Man erzählt die Handlung vollständig nach.',
			'Man weicht auf eine andere Frage aus.'
		],
		stepsMd: [
			'Interpretationen brauchen Textbelege: eine Stelle oder ein kurzes Zitat mit Zeilenangabe.',
			'Wichtig ist die Verknüpfung von Behauptung, Beleg und Erläuterung der Wirkung.'
		]
	},
	{
		title: 'Umgang mit provokativen Thesen',
		promptMd:
			'Mündliche Prüfung: Wie geht man mit einer provokativen These in einer Diskussion um?',
		correct:
			'Man klärt die These, prüft Argumente und Belege und nimmt differenziert und begründet Stellung, statt sofort abzulehnen.',
		wrong: [
			'Man stimmt immer zu, um nicht anzuecken.',
			'Man ignoriert die These vollständig.',
			'Man wiederholt die These nur wörtlich.'
		],
		stepsMd: [
			'Zuerst wird die These in eigenen Worten geklärt und auf ihre Voraussetzungen geprüft.',
			'Danach folgt eine begründete Position mit Argumenten und Beispielen, die auch Gegenpunkte einbezieht.'
		]
	},
	{
		title: 'Vorbereitung auf die Lektüreliste',
		promptMd:
			'Mündliche Prüfung: Was ist bei der Vorbereitung auf die Lektüreliste besonders wichtig?',
		correct:
			'Zu jedem Werk Autor/in, Epoche, Inhalt, Figurenkonstellation, zentrale Motive/Themen und eigene Deutungsansätze parat haben.',
		wrong: [
			'Nur das Erscheinungsjahr und die Seitenzahl lernen.',
			'Die Inhaltsangabe auswendig lernen und alle Textbelege weglassen.',
			'Nur den Klappentext lesen und keine eigene Meinung bilden.'
		],
		stepsMd: [
			'Die Prüfung fragt nach Zusammenhängen zwischen Werk, Epoche, Figuren und Themen.',
			'Eigene Deutungsansätze mit Textbelegen zeigen selbstständige Auseinandersetzung mit der Lektüre.'
		]
	},
	{
		title: 'Nachfragen bei Unklarheit',
		promptMd: 'Mündliche Prüfung: Was tun, wenn man eine Frage nicht verstanden hat?',
		correct:
			'Höflich nachfragen oder die Frage in eigenen Worten wiederholen, um das Verständnis zu sichern.',
		wrong: [
			'Schweigen und abwarten, bis die Zeit verstreicht.',
			'Eine beliebige Antwort erfinden.',
			'Das Thema eigenmächtig wechseln.'
		],
		stepsMd: [
			'Nachfragen ist erlaubt und zeigt aktive Auseinandersetzung mit der Aufgabe.',
			'Eine präzise Rückfrage oder Wiederholung vermeidet Missverständnisse und ermöglicht eine passende Antwort.'
		]
	},
	{
		title: 'Differenzierte Stellungnahme',
		promptMd:
			'Mündliche Prüfung: Welche Formulierung eignet sich für eine differenzierte Stellungnahme?',
		correct:
			'«Einerseits spricht für …, andererseits muss man berücksichtigen, dass …; insgesamt überwiegen daher …»',
		wrong: [
			'«Das ist halt so.»',
			'«Keine Ahnung, stimmt schon irgendwie.»',
			'«Alle anderen denken genauso.»'
		],
		stepsMd: [
			'Eine differenzierte Stellungnahme nennt mehrere Aspekte und wägt sie gegeneinander ab.',
			'Die Formulierung «einerseits … andererseits … insgesamt» macht das Abwägen sprachlich sichtbar.'
		]
	}
];

const DEU_VERSMASSE = ['Jambus', 'Trochäus', 'Daktylus', 'Anapäst'] as const;

interface DeuMetrumCase {
	pattern: string;
	meter: (typeof DEU_VERSMASSE)[number];
	explanation: string;
}

const DEU_METREN: readonly DeuMetrumCase[] = [
	{
		pattern: 'unbetont – betont – unbetont – betont – unbetont – betont',
		meter: 'Jambus',
		explanation:
			'Steigendes Zweisilbenmass: Auf eine unbetonte Silbe folgt jeweils eine betonte; die Zeile beginnt unbetont.'
	},
	{
		pattern: 'betont – unbetont – betont – unbetont – betont – unbetont',
		meter: 'Trochäus',
		explanation:
			'Fallendes Zweisilbenmass: Auf eine betonte Silbe folgt jeweils eine unbetonte; die Zeile beginnt betont.'
	},
	{
		pattern: 'betont – unbetont – unbetont – betont – unbetont – unbetont',
		meter: 'Daktylus',
		explanation: 'Fallendes Dreisilbenmass: Auf eine betonte Silbe folgen zwei unbetonte.'
	},
	{
		pattern: 'unbetont – unbetont – betont – unbetont – unbetont – betont',
		meter: 'Anapäst',
		explanation: 'Steigendes Dreisilbenmass: Auf zwei unbetonte Silben folgt eine betonte.'
	}
];

const DEU_SZENENANALYSE: readonly ChoiceCase[] = [
	{
		title: 'Zentrale Frage der Szenenanalyse',
		promptMd: 'Dramatik – Szenenanalyse: Welche Frage steht im Zentrum einer Szenenanalyse?',
		correct:
			'Welche Absicht verfolgen die Figuren, wie verläuft der Konflikt und wie wird die Handlung durch Reden und Handeln vorangetrieben?',
		wrong: [
			'Wie viele Regieanweisungen enthält die Szene?',
			'Welche Schauspieler die Rollen in der Uraufführung spielten?',
			'Wie lang die Pausen zwischen den Sätzen sind.'
		],
		stepsMd: [
			'Eine Szenenanalyse untersucht die Funktion der Szene im Drama.',
			'Im Zentrum stehen Figurenabsichten, Konfliktverlauf und die Entwicklung der Handlung durch Figurenrede und Bühnenanweisungen.'
		]
	},
	{
		title: 'Tragischer Konflikt',
		promptMd:
			'Dramatik – Konflikt: Was kennzeichnet einen tragischen Konflikt im klassischen Drama?',
		correct:
			'Eine Figur steht zwischen zwei gleichwertigen, unvereinbaren Pflichten oder Werten und wird dadurch schuldig.',
		wrong: [
			'Ein Streit, der ohne Konsequenzen beigelegt wird.',
			'Ein Missverständnis, das die Figuren sofort aufklären.',
			'Ein Konflikt, der nur durch Zufall und ohne Entscheidung der Figuren entsteht.'
		],
		stepsMd: [
			'Im tragischen Konflikt gerät eine Figur in einen unauflösbaren Widerspruch zwischen zwei Werten oder Pflichten.',
			'Die Entscheidung führt zu Schuld und Leid; die Figur trägt die Folgen selbst.'
		]
	},
	{
		title: 'Einordnung der Szene',
		promptMd: 'Dramatik – Szenenanalyse: Was sollte eine Szenenanalyse zuerst klären?',
		correct:
			'Die Einordnung der Szene in den Handlungszusammenhang: Was ist zuvor geschehen und welche Funktion erfüllt die Szene im Drama?',
		wrong: [
			'Die Nacherzählung der gesamten Handlung von Anfang bis Ende.',
			'Die Bewertung des Bühnenbilds ohne Bezug zum Text.',
			'Die Auflistung aller Figuren ohne Angabe ihrer Funktion.'
		],
		stepsMd: [
			'Vor der Detailanalyse wird die Szene in den Handlungsverlauf eingeordnet.',
			'So lässt sich bestimmen, ob sie exponiert, den Konflikt steigert, retardiert oder der Katastrophe zuführt.'
		]
	},
	{
		title: 'Monolog',
		promptMd: 'Dramatik – Figurenrede: Welche Funktion hat ein Monolog im Drama?',
		correct:
			'Eine Figur spricht ohne Antwortpartner; der Monolog gewährt Einblick in Gedanken und innere Konflikte und hält oft die äussere Handlung an.',
		wrong: [
			'Er zeigt einen raschen Dialog zwischen zwei gleichberechtigten Figuren.',
			'Er dient ausschliesslich der Information über das Bühnenbild.',
			'Er ersetzt jede Handlung und jede Charakterisierung.'
		],
		stepsMd: [
			'Im Monolog spricht eine Figur allein oder ohne direkte Erwiderung.',
			'Er macht innere Vorgänge sichtbar und kann die Handlung verlangsamen oder reflektieren.'
		]
	},
	{
		title: 'Dialog',
		promptMd: 'Dramatik – Dialog: Welche Funktion hat der Dialog zwischen Figuren im Drama?',
		correct:
			'Figuren charakterisieren sich durch ihr Sprechen, Konflikte werden ausgetragen und die Handlung wird vorangetrieben.',
		wrong: [
			'Er dient nur der Unterhaltung und hat keine Bedeutung für die Handlung.',
			'Er verhindert jeden Konflikt und jede Entwicklung.',
			'Er beschreibt ausschliesslich das Wetter und den Ort.'
		],
		stepsMd: [
			'Im Dialog treffen unterschiedliche Interessen und Sprachstile der Figuren aufeinander.',
			'Dadurch werden Charaktere konturiert, Konflikte entfaltet und Handlungsschritte ausgelöst.'
		]
	},
	{
		title: 'Offenes Drama erkennen',
		promptMd:
			'Dramatik – Szenenanalyse: Welches Merkmal spricht für ein offenes Drama wie Büchners «Woyzeck»?',
		correct:
			'Eine lockere Szenenfolge mit häufigen Orts- und Zeitwechseln und eine Stationenstruktur ohne geschlossene Handlung.',
		wrong: [
			'Die strenge Einhaltung der drei Einheiten von Ort, Zeit und Handlung.',
			'Ein klassischer fünfaktiger Aufbau mit geschlossenem Handlungsbogen.',
			'Der Verzicht auf Figurenreden und Bühnenanweisungen.'
		],
		stepsMd: [
			'Das offene Drama verzichtet auf die strengen Einheiten und den geschlossenen fünfaktigen Bau.',
			'Die Szenen reihen sich stationenartig aneinander, mit raschen Orts- und Zeitwechseln.'
		]
	},
	{
		title: 'Szenenanalyse: Deutung belegen',
		promptMd: 'Dramatik – Szenenanalyse: Wie belegt man eine Deutung in der Szenenanalyse?',
		correct:
			'Mit einer konkreten Textstelle bzw. einem Zitat aus der Szene, ihrer Einordnung und der Erläuterung der Wirkung.',
		wrong: [
			'Mit einer allgemeinen Behauptung ohne Textbezug.',
			'Mit der Nacherzählung der gesamten Handlung des Dramas.',
			'Mit der blossen Angabe der Seitenzahl ohne Inhalt.'
		],
		stepsMd: [
			'Jede Deutung braucht einen Textbeleg aus der untersuchten Szene.',
			'Behauptung, Zitat/Stelle, Einordnung und Wirkungserläuterung bilden die Argumentationskette.'
		]
	}
];

export function genDeutsch(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('deu', rng);
	const meta = { id, family: FAM_DEUTSCH, subjectSlug: 'deutsch', diff };

	if (diff === 'basis') {
		const variant = pick(rng, [
			'epochen',
			'stilmittel',
			'perspektive',
			'reimschema',
			'formwissen'
		] as const);

		if (variant === 'epochen') {
			const item = pick(rng, DEU_EPOCHEN);
			const eras = DEU_EPOCHEN.map((entry) => entry.era).filter((era) => era !== item.era);
			const askWork = rng() < 0.5;
			if (askWork) {
				return choiceQ(
					rng,
					{
						...meta,
						title: 'Literaturgeschichtliche Epochen',
						promptMd: `Literaturgeschichte – Epochen: Welcher Epoche wird das Werk «${item.work}» von ${item.author} zugeordnet?`
					},
					item.era,
					eras,
					[
						`Merkmale der Epoche: ${item.features}.`,
						`«${item.work}» von ${item.author} gehört zur Epoche **${item.era}**.`
					]
				);
			}
			return choiceQ(
				rng,
				{
					...meta,
					title: 'Literaturgeschichtliche Epochen',
					promptMd: `Literaturgeschichte – Epochen: Welche Epoche der deutschsprachigen Literatur ist durch folgende Merkmale gekennzeichnet? «${item.features}»`
				},
				item.era,
				eras,
				[
					'Die genannten Merkmale beschreiben Autor-, Form- und Themenverständnis einer Epoche.',
					`Passender Vertreter ist ${item.author} mit «${item.work}»; die Epoche ist **${item.era}**.`
				]
			);
		}

		if (variant === 'stilmittel') {
			const item = pick(rng, DEU_STILMITTEL_BEISPIELE);
			return choiceQ(
				rng,
				{
					...meta,
					title: 'Stilmittel erkennen',
					promptMd: `Lyrik – Stilmittel: Welches Stilmittel liegt in folgendem Beispiel vor? «${item.example}»`
				},
				item.device,
				wrongChoices(DEU_STILMITTEL, item.device),
				[item.explanation, `Stilmittel: **${item.device}**.`]
			);
		}

		if (variant === 'perspektive') {
			const item = pick(rng, DEU_PERSPEKTIVE_BEISPIELE);
			return choiceQ(
				rng,
				{
					...meta,
					title: 'Erzählperspektive bestimmen',
					promptMd: `Epik – Erzählperspektive: Welche Erzählperspektive prägt folgenden Ausschnitt? «${item.snippet}»`
				},
				item.perspective,
				wrongChoices(DEU_PERSPEKTIVEN, item.perspective),
				[item.explanation, `Erzählperspektive: **${item.perspective}**.`]
			);
		}

		if (variant === 'reimschema') {
			const item = pick(rng, DEU_REIME);
			const listed = item.endWords.map((word, index) => `${index + 1} «${word}»`).join(', ');
			return choiceQ(
				rng,
				{
					...meta,
					title: 'Reimschema bestimmen',
					promptMd: `Lyrik – Reimschema: Gegeben sind die Zeilenenden eines Vierzeilers: ${listed}. Welches Reimschema liegt vor?`
				},
				item.scheme,
				wrongChoices(DEU_REIMSCHEMATA, item.scheme),
				[item.explanation, `Reimschema: **${item.scheme}**.`]
			);
		}

		const item = pick(rng, DEU_FORMWISSEN);
		return numericQ(
			{
				...meta,
				title: 'Formwissen Lyrik und Dramatik',
				promptMd: `Formwissen – Lyrik und Dramatik: ${item.question}`
			},
			item.answer,
			0,
			item.unit,
			[item.explanation, `Antwort: **${item.answer}**.`],
			`**${item.answer}**`
		);
	}

	if (diff === 'pruefung') {
		const variant = pick(rng, [
			'dramentheorie',
			'rhetorik',
			'schreibformen',
			'zeitgestaltung',
			'szenenanalyse'
		] as const);

		if (variant === 'dramentheorie') {
			const item = pick(rng, DEU_DRAMENTHEORIE);
			const otherTerms = DEU_DRAMENTHEORIE.map((entry) => entry.term).filter(
				(term) => term !== item.term
			);
			return choiceQ(
				rng,
				{
					...meta,
					title: 'Dramentheorie: Begriffe',
					promptMd: `Dramatik – Begriffe: Welcher dramaturgische Begriff wird durch folgende Beschreibung definiert? «${item.definition}»`
				},
				item.term,
				otherTerms,
				[
					'Die Beschreibung nennt Bauform, Funktion oder Wirkung des gesuchten Begriffs.',
					`Zutreffender Begriff: **${item.term}**.`
				]
			);
		}

		if (variant === 'rhetorik') {
			return caseQ(rng, meta, pick(rng, DEU_RHETORIK), 4);
		}

		if (variant === 'schreibformen') {
			return caseQ(rng, meta, pick(rng, DEU_SCHREIBFORMEN), 4);
		}

		if (variant === 'szenenanalyse') {
			return caseQ(rng, meta, pick(rng, DEU_SZENENANALYSE), 4);
		}

		const item = pick(rng, DEU_ZEITGESTALTUNG_BEISPIELE);
		return choiceQ(
			rng,
			{
				...meta,
				title: 'Zeitgestaltung im Erzähltext',
				promptMd: `Epik – Zeitgestaltung: Welche erzählerische Technik wird in folgendem Ausschnitt deutlich? «${item.snippet}»`
			},
			item.technique,
			wrongChoices(DEU_ZEITGESTALTUNG, item.technique),
			[item.explanation, `Erzähltechnik: **${item.technique}**.`]
		);
	}

	const variant = pick(rng, ['werke', 'muendlich', 'metrum'] as const);

	if (variant === 'werke') {
		const item = pick(rng, DEU_WERKE);
		const otherWorks = DEU_WERKE.map((entry) => entry.work).filter((work) => work !== item.work);
		return choiceQ(
			rng,
			{
				...meta,
				title: 'Lektüreliste: Werke und Motive',
				promptMd: `Lektüreliste – Werke und Motive: Welches Werk entspricht folgender Konstellation? «${item.description}»`
			},
			item.work,
			otherWorks,
			[...item.stepsMd, `Werk und Autor: **${item.work}** (${item.author}).`]
		);
	}

	if (variant === 'muendlich') {
		return caseQ(rng, meta, pick(rng, DEU_MUENDLICH), 4);
	}

	const item = pick(rng, DEU_METREN);
	return choiceQ(
		rng,
		{
			...meta,
			title: 'Metrum bestimmen',
			promptMd: `Lyrik – Metrum: Ein Vers folgt dem metrischen Muster «${item.pattern}». Welches Versmass liegt vor?`
		},
		item.meter,
		wrongChoices(DEU_VERSMASSE, item.meter),
		[item.explanation, `Versmass: **${item.meter}**.`]
	);
}

// ---------------------------------------------------------------------------
// Englisch
// ---------------------------------------------------------------------------

interface EngFillItem {
	sentence: string;
	correct: string;
	wrong: readonly string[];
	explanation: string;
}

interface EngIdiomItem {
	idiom: string;
	correct: string;
	wrong: readonly string[];
	explanation: string;
}

interface EngFormationItem {
	sentence: string;
	base: string;
	correct: string;
	wrong: readonly string[];
	explanation: string;
}

interface EngReportedItem {
	direct: string;
	correct: string;
	wrong: readonly string[];
	explanation: string;
}

const ENG_TENSES: readonly EngFillItem[] = [
	{
		sentence: 'By the time we arrived at the station, the train ___.',
		correct: 'had already left',
		wrong: ['has already left', 'already left', 'was already leaving'],
		explanation:
			'The past perfect describes an action completed before another past action (our arrival).'
	},
	{
		sentence: 'Since 2019, she ___ as a doctor at the local hospital.',
		correct: 'has worked',
		wrong: ['works', 'worked', 'is working'],
		explanation:
			'The present perfect with «since» connects a past starting point with the present; the action continues up to now.'
	},
	{
		sentence: 'Look! The children ___ in the garden.',
		correct: 'are playing',
		wrong: ['play', 'played', 'have played'],
		explanation:
			'The present continuous describes an action happening at the moment of speaking, signalled by «Look!».'
	},
	{
		sentence: 'While I ___ the dishes, the phone rang.',
		correct: 'was washing',
		wrong: ['am washing', 'have washed', 'had washed'],
		explanation:
			'The past continuous describes an ongoing background action interrupted by a shorter past event (rang).'
	},
	{
		sentence: 'It is the first time I ___ such a beautiful sunset.',
		correct: 'have seen',
		wrong: ['saw', 'had seen', 'see'],
		explanation: 'After «It is the first time», English uses the present perfect.'
	},
	{
		sentence: 'At this time tomorrow, we ___ over the Atlantic.',
		correct: 'will be flying',
		wrong: ['will fly', 'are flying', 'fly'],
		explanation:
			'The future continuous describes an action in progress at a specific point in the future («at this time tomorrow»).'
	},
	{
		sentence: 'I ___ my keys, so I cannot get in.',
		correct: 'have lost',
		wrong: ['lost', 'had lost', 'lose'],
		explanation:
			'The present perfect expresses a past action with a present result: I cannot get in now.'
	}
];

const ENG_CONDITIONALS: readonly EngFillItem[] = [
	{
		sentence: 'If I had known about the strike, I ___ earlier.',
		correct: 'would have left',
		wrong: ['would leave', 'had left', 'will leave'],
		explanation:
			'Third conditional: if + past perfect, would have + past participle for an unreal past situation.'
	},
	{
		sentence: 'If I were you, I ___ to the doctor immediately.',
		correct: 'would go',
		wrong: ['will go', 'went', 'would have gone'],
		explanation:
			'Second conditional: if + past subjunctive (were), would + infinitive for an unreal present situation.'
	},
	{
		sentence: 'Provided that you ___ the form, your application will be processed.',
		correct: 'submit',
		wrong: ['will submit', 'submitted', 'would submit'],
		explanation:
			'First conditional: use the present simple in the if-clause (after «provided that»), not «will».'
	},
	{
		sentence: 'Had they ___ the map, they would not have got lost.',
		correct: 'taken',
		wrong: ['took', 'take', 'taking'],
		explanation:
			'Inverted third conditional: «Had + subject + past participle» replaces «If they had taken».'
	},
	{
		sentence: 'Were she ___ the offer, she would accept it immediately.',
		correct: 'to receive',
		wrong: ['receives', 'received', 'receiving'],
		explanation:
			'Inverted second conditional: «Were + subject + to-infinitive» replaces «If she received».'
	},
	{
		sentence: 'I wish I ___ more time yesterday.',
		correct: 'had had',
		wrong: ['had', 'have had', 'would have'],
		explanation: '«I wish» + past perfect expresses regret about a past situation.'
	},
	{
		sentence: 'If only I ___ the answer now!',
		correct: 'knew',
		wrong: ['know', 'had known', 'would know'],
		explanation:
			'«If only» + past simple expresses a wish about the present; «now» signals present time.'
	},
	{
		sentence: 'But for your help, we ___ the deadline.',
		correct: 'would have missed',
		wrong: ['would miss', 'had missed', 'will miss'],
		explanation:
			'«But for» + noun means «if it had not been for»; the main clause takes would have + past participle for a past situation.'
	}
];

const ENG_IDIOMS: readonly EngIdiomItem[] = [
	{
		idiom: 'to break the ice',
		correct: 'to start a conversation in an awkward or tense situation',
		wrong: [
			'to end a friendship abruptly',
			'to make a situation more dangerous',
			'to postpone an important decision'
		],
		explanation:
			'«Break the ice» means to ease initial tension, especially when people meet for the first time.'
	},
	{
		idiom: 'once in a blue moon',
		correct: 'very rarely',
		wrong: ['every week', 'at exactly midnight', 'surprisingly quickly'],
		explanation: 'The idiom describes something that happens extremely seldom.'
	},
	{
		idiom: 'to bite the bullet',
		correct: 'to face a difficult situation with courage and without complaining',
		wrong: ['to speak without thinking', 'to refuse an order', 'to celebrate a success loudly'],
		explanation: 'The image suggests enduring something unpleasant bravely.'
	},
	{
		idiom: 'to sit on the fence',
		correct: 'to avoid taking sides in a dispute',
		wrong: [
			'to take a clear stand in a conflict',
			'to end a disagreement by compromise',
			'to leave a meeting early'
		],
		explanation:
			'The expression means staying neutral and not committing to either side in an argument.'
	},
	{
		idiom: 'to let the cat out of the bag',
		correct: 'to reveal a secret by accident',
		wrong: [
			'to lose control of a situation deliberately',
			'to start a heated argument on purpose',
			'to escape from a difficult place'
		],
		explanation: 'The expression means disclosing information that was meant to stay hidden.'
	},
	{
		idiom: 'to be on the same page',
		correct: 'to agree about the situation or plan',
		wrong: [
			'to read the same book at the same time',
			'to compete for the same promotion',
			'to live in the same building'
		],
		explanation: 'It means sharing the same understanding or agreement.'
	},
	{
		idiom: 'to miss the boat',
		correct: 'to lose an opportunity because one acted too late',
		wrong: [
			'to fail an exam because of illness',
			'to leave a place without saying goodbye',
			'to travel by the wrong means of transport'
		],
		explanation: 'The idiom refers to missing a chance that may not come again.'
	},
	{
		idiom: 'to beat about the bush',
		correct: 'to avoid coming to the main point',
		wrong: [
			'to search for something in a hurry',
			'to work hard outdoors',
			'to repeat an argument several times in favour of it'
		],
		explanation: 'The idiom means speaking indirectly instead of addressing the central issue.'
	},
	{
		idiom: 'to call it a day',
		correct: 'to stop working on something for now',
		wrong: [
			'to announce a public holiday',
			'to postpone a meeting to the next morning',
			'to judge a situation as a failure'
		],
		explanation: 'It means deciding to finish an activity for the time being.'
	}
];

const ENG_WORD_FORMATION: readonly EngFormationItem[] = [
	{
		sentence: 'The results were ___ encouraging.',
		base: 'SURPRISE',
		correct: 'surprisingly',
		wrong: ['surprising', 'surprised', 'surprise'],
		explanation:
			'An adverb is needed to modify the adjective «encouraging»: surprise → surprisingly.'
	},
	{
		sentence: 'His ___ of the accusation surprised everyone.',
		base: 'DENY',
		correct: 'denial',
		wrong: ['denying', 'denied', 'deny'],
		explanation: 'After the possessive «His» a noun is required: deny → denial.'
	},
	{
		sentence: 'The government introduced new ___ measures.',
		base: 'ENVIRONMENT',
		correct: 'environmental',
		wrong: ['environmentally', 'environment', 'environments'],
		explanation: 'An adjective is needed before the noun «measures»: environment → environmental.'
	},
	{
		sentence: 'She spoke with great ___ about her research.',
		base: 'ENTHUSIASTIC',
		correct: 'enthusiasm',
		wrong: ['enthusiastically', 'enthusiast', 'enthusiastic'],
		explanation: 'After «with great» a noun is required: enthusiastic → enthusiasm.'
	},
	{
		sentence: 'The ___ of the bridge took two years.',
		base: 'CONSTRUCT',
		correct: 'construction',
		wrong: ['constructive', 'construct', 'constructor'],
		explanation:
			'The subject of «took» needs a noun denoting the process: construct → construction.'
	},
	{
		sentence: 'It is ___ to park here without a permit.',
		base: 'LEGAL',
		correct: 'illegal',
		wrong: ['illegally', 'legality', 'legalise'],
		explanation:
			'An adjective is needed after «It is»; the context «without a permit» requires the negative form: legal → illegal.'
	},
	{
		sentence: 'The ___ of the new system will take time.',
		base: 'IMPLEMENT',
		correct: 'implementation',
		wrong: ['implement', 'implementing', 'implemented'],
		explanation: 'After «The» and before «of» a noun is required: implement → implementation.'
	},
	{
		sentence: 'He is highly ___ and always arrives on time.',
		base: 'RELY',
		correct: 'reliable',
		wrong: ['reliably', 'reliance', 'rely'],
		explanation: 'An adjective is needed after «is highly»: rely → reliable.'
	},
	{
		sentence: 'The company aims to ___ its production costs.',
		base: 'MINIMUM',
		correct: 'minimise',
		wrong: ['minimal', 'minimum', 'minimally'],
		explanation: 'After «to» an infinitive verb is required: minimum → minimise.'
	},
	{
		sentence: 'There was a heated ___ about the new rules.',
		base: 'ARGUE',
		correct: 'argument',
		wrong: ['arguing', 'arguable', 'argued'],
		explanation: 'After «a heated» a noun is required: argue → argument.'
	}
];

const ENG_PASSIVE: readonly EngFillItem[] = [
	{
		sentence: 'The new library ___ by the mayor next spring.',
		correct: 'will be opened',
		wrong: ['will open', 'will be opening', 'will have opened'],
		explanation:
			'Passive future: will be + past participle; the subject «library» undergoes the action.'
	},
	{
		sentence: 'The report ___ by the committee at the meeting yesterday.',
		correct: 'was discussed',
		wrong: ['discussed', 'has discussed', 'was discussing'],
		explanation: 'Past passive: was/were + past participle; the committee discusses the report.'
	},
	{
		sentence: 'All applications must ___ before 31 May.',
		correct: 'be submitted',
		wrong: ['submit', 'been submitted', 'being submitted'],
		explanation: 'After a modal verb («must») the passive is formed with be + past participle.'
	},
	{
		sentence: 'She had her hair ___ before the interview.',
		correct: 'cut',
		wrong: ['cutting', 'to cut', 'be cut'],
		explanation: 'Causative «have something done»: have + object + past participle.'
	},
	{
		sentence: 'We got the roof ___ last summer.',
		correct: 'repaired',
		wrong: ['repair', 'to repair', 'repairing'],
		explanation: 'Causative «get something done»: get + object + past participle.'
	},
	{
		sentence: 'The building is currently ___.',
		correct: 'being renovated',
		wrong: ['renovating', 'been renovated', 'renovate'],
		explanation: 'Present continuous passive: is/are being + past participle.'
	},
	{
		sentence: 'He was made ___ the damage.',
		correct: 'to pay',
		wrong: ['pay', 'paying', 'paid'],
		explanation:
			'In the passive of «make somebody do something», the infinitive with «to» is restored: was made to pay.'
	},
	{
		sentence: 'The suspect is believed ___ the country.',
		correct: 'to have left',
		wrong: ['to leave', 'leaving', 'having left'],
		explanation:
			'Passive reporting structure «is believed to + perfect infinitive» refers to an action completed before the reporting.'
	},
	{
		sentence: 'The email ___ to the wrong address.',
		correct: 'was sent',
		wrong: ['sent', 'has sent', 'was sending'],
		explanation: 'Past passive: was + past participle; the email receives the action.'
	}
];

const ENG_REPORTED: readonly EngReportedItem[] = [
	{
		direct: 'She said, "I am leaving now."',
		correct: 'She said (that) she was leaving then.',
		wrong: [
			'She said (that) she is leaving now.',
			'She said (that) she was leaving now.',
			'She said (that) she left then.'
		],
		explanation: 'Backshift: present continuous → past continuous; «now» → «then».'
	},
	{
		direct: 'He said, "I will call you tomorrow."',
		correct: 'He said (that) he would call me the following day.',
		wrong: [
			'He said (that) he will call me tomorrow.',
			'He said (that) he would call me tomorrow.',
			'He said (that) he will call me the following day.'
		],
		explanation: '«will» → «would»; «tomorrow» → «the following day»; «you» → «me».'
	},
	{
		direct: 'She asked, "Can you help me?"',
		correct: 'She asked if I could help her.',
		wrong: [
			'She asked if I can help her.',
			'She asked that I could help her.',
			'She asked if could I help her.'
		],
		explanation:
			'Yes/no question → «if/whether» + statement word order; «can» → «could»; «me» → «her».'
	},
	{
		direct: 'He told me, "Do not be late."',
		correct: 'He told me not to be late.',
		wrong: [
			'He told me do not be late.',
			'He told me to do not be late.',
			'He told me not being late.'
		],
		explanation: 'Negative imperative → «told + object + not + to-infinitive».'
	},
	{
		direct: 'They said, "We have finished the project."',
		correct: 'They said (that) they had finished the project.',
		wrong: [
			'They said (that) they have finished the project.',
			'They said (that) they had finish the project.',
			'They said (that) they were finishing the project.'
		],
		explanation: 'Present perfect → past perfect; «we» → «they».'
	},
	{
		direct: 'He asked, "Have you seen the match?"',
		correct: 'He asked whether I had seen the match.',
		wrong: [
			'He asked whether I have seen the match.',
			'He asked if did I see the match.',
			'He asked that I had seen the match.'
		],
		explanation: 'Present perfect question → «whether/if» + past perfect; statement word order.'
	},
	{
		direct: 'She said, "I bought this dress yesterday."',
		correct: 'She said (that) she had bought that dress the day before.',
		wrong: [
			'She said (that) she bought this dress yesterday.',
			'She said (that) she had bought this dress yesterday.',
			'She said (that) she has bought that dress the day before.'
		],
		explanation: 'Past simple → past perfect; «this» → «that»; «yesterday» → «the day before».'
	},
	{
		direct: 'The teacher explained, "Water boils at 100 degrees Celsius."',
		correct: 'The teacher explained that water boils at 100 degrees Celsius.',
		wrong: [
			'The teacher explained that water boiled at 100 degrees Celsius.',
			'The teacher explained that water had boiled at 100 degrees Celsius.',
			'The teacher explained that water was boiling at 100 degrees Celsius.'
		],
		explanation: 'General truths and permanent facts do not normally undergo backshift.'
	},
	{
		direct: 'He said, "I might be late."',
		correct: 'He said (that) he might be late.',
		wrong: [
			'He said (that) he might have been late.',
			'He said (that) he might is late.',
			'He said (that) he would might be late.'
		],
		explanation:
			'The modal «might» does not change in reported speech; the pronoun «I» becomes «he».'
	}
];

const ENG_RELATIVE_PARTICIPLE: readonly EngFillItem[] = [
	{
		sentence: 'The scientist ___ research changed the field received the Nobel Prize.',
		correct: 'whose',
		wrong: ['who', 'which', 'whom'],
		explanation: 'The possessive relative pronoun «whose» links «research» to the scientist.'
	},
	{
		sentence: 'The book ___ you lent me was fascinating.',
		correct: 'which',
		wrong: ['who', 'whose', 'where'],
		explanation:
			'The relative pronoun refers to a thing («the book») and is the object of «lent»: which (or that).'
	},
	{
		sentence: 'This is the town ___ I grew up.',
		correct: 'where',
		wrong: ['which', 'that', 'when'],
		explanation: '«Where» refers to a place and replaces «in which».'
	},
	{
		sentence: 'The film, ___ was released in 2020, won several awards.',
		correct: 'which',
		wrong: ['that', 'who', 'what'],
		explanation:
			'Non-defining relative clauses (between commas) use «which» for things, not «that».'
	},
	{
		sentence: '___ from a distance, the mountain looks like a sleeping giant.',
		correct: 'Seen',
		wrong: ['Seeing', 'To see', 'See'],
		explanation: 'The mountain is seen (passive sense), so a past participle clause is used.'
	},
	{
		sentence: '___ the news, she immediately called her sister.',
		correct: 'Hearing',
		wrong: ['Heard', 'To hear', 'Hear'],
		explanation: 'The subject «she» actively hears the news, so an -ing participle clause is used.'
	},
	{
		sentence: 'The letter ___ yesterday has not arrived yet.',
		correct: 'posted',
		wrong: ['posting', 'to post', 'was posted'],
		explanation: 'A reduced passive relative clause («which was posted») uses the past participle.'
	},
	{
		sentence: 'Students ___ in the library must remain quiet.',
		correct: 'working',
		wrong: ['worked', 'to work', 'work'],
		explanation: 'The active -ing participle («who are working») modifies «students».'
	},
	{
		sentence: 'Do you know the woman ___ is talking to the director?',
		correct: 'who',
		wrong: ['which', 'whose', 'whom'],
		explanation: '«Who» is the subject relative pronoun for people; «whom» cannot be the subject.'
	}
];

const ENG_MODAL_GERUND: readonly EngFillItem[] = [
	{
		sentence: 'You ___ have told me earlier; I would have helped you.',
		correct: 'should',
		wrong: ['must', 'can', 'may'],
		explanation: '«Should have + past participle» criticises a past action or omission.'
	},
	{
		sentence: 'She ___ be at home; the lights are on.',
		correct: 'must',
		wrong: ['can', 'should', 'need'],
		explanation: '«Must» expresses strong logical deduction; the lights being on is evidence.'
	},
	{
		sentence: 'He denied ___ the money.',
		correct: 'taking',
		wrong: ['to take', 'take', 'took'],
		explanation: '«Deny» is followed by a gerund (-ing form).'
	},
	{
		sentence: 'We are looking forward to ___ from you.',
		correct: 'hearing',
		wrong: ['hear', 'heard', 'be heard'],
		explanation: 'In «look forward to», «to» is a preposition followed by a gerund.'
	},
	{
		sentence: 'She suggested ___ the meeting until Friday.',
		correct: 'postponing',
		wrong: ['to postpone', 'postpone', 'postponed'],
		explanation: '«Suggest» is followed by a gerund.'
	},
	{
		sentence: 'You had better ___ a doctor.',
		correct: 'see',
		wrong: ['to see', 'seeing', 'saw'],
		explanation: '«Had better» is followed by a bare infinitive.'
	},
	{
		sentence: 'I would rather ___ at home tonight.',
		correct: 'stay',
		wrong: ['to stay', 'staying', 'stayed'],
		explanation: '«Would rather» is followed by a bare infinitive.'
	},
	{
		sentence: 'She made him ___ the truth.',
		correct: 'tell',
		wrong: ['to tell', 'telling', 'told'],
		explanation: '«Make + object» takes a bare infinitive in the active voice.'
	},
	{
		sentence: 'There is no point in ___ him now.',
		correct: 'calling',
		wrong: ['call', 'to call', 'called'],
		explanation: '«There is no point in» is followed by a gerund.'
	},
	{
		sentence: 'You ___ not smoke in this area; it is strictly forbidden.',
		correct: 'must',
		wrong: ['might', 'could', 'would'],
		explanation: '«Must not» expresses prohibition.'
	},
	{
		sentence: 'He is said ___ in Paris.',
		correct: 'to live',
		wrong: ['living', 'live', 'lived'],
		explanation: 'Passive reporting «is said to + infinitive» describes a current state.'
	}
];

const ENG_COLLOCATIONS: readonly EngFillItem[] = [
	{
		sentence: 'The success of the project depends ___ careful planning.',
		correct: 'on',
		wrong: ['of', 'from', 'at'],
		explanation: 'The verb «depend» collocates with «on».'
	},
	{
		sentence: 'All applicants must comply ___ the safety regulations.',
		correct: 'with',
		wrong: ['to', 'on', 'for'],
		explanation: '«Comply» is followed by «with».'
	},
	{
		sentence: 'She insisted ___ paying for the meal.',
		correct: 'on',
		wrong: ['to', 'for', 'with'],
		explanation: '«Insist» collocates with «on» + gerund.'
	},
	{
		sentence: 'Elderly people are more prone ___ infections in winter.',
		correct: 'to',
		wrong: ['for', 'of', 'with'],
		explanation: 'The adjective «prone» is followed by «to».'
	},
	{
		sentence: 'We should refrain ___ making personal comments.',
		correct: 'from',
		wrong: ['to', 'of', 'against'],
		explanation: '«Refrain» is followed by «from» + gerund.'
	},
	{
		sentence: 'He found it hard to cope ___ the pressure of the new job.',
		correct: 'with',
		wrong: ['to', 'on', 'for'],
		explanation: '«Cope» collocates with «with».'
	},
	{
		sentence: 'We must take the cost of transport ___ account.',
		correct: 'into',
		wrong: ['in', 'on', 'for'],
		explanation: 'The fixed expression is «take something into account».'
	},
	{
		sentence: 'The company managed to make up ___ the delay by working overtime.',
		correct: 'for',
		wrong: ['to', 'with', 'on'],
		explanation: '«Make up for» means to compensate for something.'
	},
	{
		sentence: 'I cannot put up ___ such rude behaviour any longer.',
		correct: 'with',
		wrong: ['to', 'for', 'on'],
		explanation: '«Put up with» means to tolerate.'
	},
	{
		sentence: 'We look forward ___ meeting you next week.',
		correct: 'to',
		wrong: ['for', 'on', 'with'],
		explanation: '«Look forward to» is followed by a noun or gerund.'
	}
];

const ENG_INVERSION: readonly EngFillItem[] = [
	{
		sentence: 'Hardly ___ the stage when the audience erupted.',
		correct: 'had she stepped onto',
		wrong: ['she had stepped onto', 'did she step onto', 'she stepped onto'],
		explanation:
			'After the negative adverbial «Hardly» at the start, auxiliary and subject are inverted: «Hardly had she stepped onto...».'
	},
	{
		sentence: 'No sooner ___ home than it started to rain.',
		correct: 'had I arrived',
		wrong: ['I had arrived', 'did I arrive', 'I arrived'],
		explanation:
			'«No sooner ... than» triggers inversion with the past perfect: «No sooner had I arrived...».'
	},
	{
		sentence: 'Not only ___ the exam, but she also won a prize.',
		correct: 'did she pass',
		wrong: ['she passed', 'she did pass', 'passed she'],
		explanation:
			'Fronted «Not only» requires inversion with the auxiliary: «Not only did she pass...».'
	},
	{
		sentence: 'Never before ___ such a fascinating lecture.',
		correct: 'have I attended',
		wrong: ['I have attended', 'did I attended', 'I attended'],
		explanation:
			'After a fronted negative adverbial («Never before»), use inverted question order: «have I attended».'
	},
	{
		sentence: 'Under no circumstances ___ the building without permission.',
		correct: 'should visitors enter',
		wrong: ['visitors should enter', 'visitors enter', 'enter visitors'],
		explanation:
			'Fronted «Under no circumstances» triggers modal-subject inversion: «should visitors enter».'
	},
	{
		sentence: 'So ___ that she could not speak.',
		correct: 'shocked was she',
		wrong: ['she was shocked', 'was she shocking', 'did she shocked'],
		explanation:
			'«So + adjective» at the beginning requires inversion: «So shocked was she that...».'
	},
	{
		sentence: 'Only when the lights went out ___ how late it was.',
		correct: 'did we realise',
		wrong: ['we realised', 'we did realise', 'realised we'],
		explanation: '«Only when» fronted requires inversion in the main clause: «did we realise».'
	},
	{
		sentence: 'Seldom ___ such dedication.',
		correct: 'have I seen',
		wrong: ['I have seen', 'did I saw', 'I saw'],
		explanation: '«Seldom» at the front is followed by inversion: «Seldom have I seen».'
	}
];

const ENG_READING: readonly ChoiceCase[] = [
	{
		title: 'Haltung des Autors erkennen',
		promptMd:
			'Reading comprehension and text analysis: Read the sentence «Although the new policy was widely praised in the media, its long-term effects remain unclear.» What is the attitude of the writer towards the policy?',
		correct:
			'Cautious: the writer acknowledges the praise but stresses uncertainty about the long-term effects.',
		wrong: [
			'Uncritically enthusiastic and certain of the success of the policy.',
			'Entirely indifferent to the policy and its consequences.',
			'Hostile to the media rather than cautious about the policy.'
		],
		stepsMd: [
			'Signal words: «Although ... praised» and «remain unclear» mark a restriction.',
			'The text does not praise without reservation; it stresses uncertainty about long-term effects – a cautious, questioning attitude.'
		]
	},
	{
		title: 'Skimming-Strategie',
		promptMd:
			'Reading comprehension and text analysis: In a reading exam, what should you do first when skimming a text for its main idea?',
		correct:
			'Read the title, headings, first and last paragraphs and topic sentences to get an overview.',
		wrong: [
			'Translate every unknown word before reading on.',
			'Memorise the first paragraph word for word.',
			'Read the text backwards from the last word.'
		],
		stepsMd: [
			'Skimming aims at a global overview, not at detailed decoding of every word.',
			'Title, headings, first and last paragraphs and topic sentences carry the main idea most efficiently.'
		]
	},
	{
		title: 'Implikation erkennen',
		promptMd:
			'Reading comprehension and text analysis: «The company claims its product is eco-friendly; however, independent tests tell a different story.» What does the writer imply?',
		correct: 'The writer doubts the claim of the company and relies on independent evidence.',
		wrong: [
			'The writer fully supports the claim of the company.',
			'The writer thinks independent tests are unnecessary.',
			'The writer reports only undisputed facts without evaluation.'
		],
		stepsMd: [
			'The contrast marker «however» and the phrase «a different story» signal scepticism.',
			'«Claims» distances the writer from the company statement; independent tests are set against it.'
		]
	},
	{
		title: 'Funktion eines Schlusssatzes',
		promptMd:
			'Reading comprehension and text analysis: What is the function of the final sentence «In short, the benefits outweigh the risks» in a text?',
		correct: 'It summarises the main conclusion of the text.',
		wrong: [
			'It introduces a completely new argument.',
			'It provides a counterexample to the thesis.',
			'It asks the reader to conduct further research.'
		],
		stepsMd: [
			'«In short» introduces a summary or conclusion.',
			'The evaluation «the benefits outweigh the risks» states the final verdict of the writer.'
		]
	},
	{
		title: 'Tatsache und Meinung unterscheiden',
		promptMd:
			'Reading comprehension and text analysis: Which statement is a fact rather than an opinion?',
		correct: 'The law was passed by parliament in May 2024.',
		wrong: [
			'The law is a complete disaster for the country.',
			'The law is the best decision in years.',
			'People who oppose the law are selfish.'
		],
		stepsMd: [
			'Facts are verifiable claims about events or data.',
			'The date and the passing of the law by parliament can be checked; the other statements are value judgements.'
		]
	},
	{
		title: 'Textreferenz erkennen',
		promptMd:
			'Reading comprehension and text analysis: What does a pronoun such as «this» in «This led to widespread protests» usually refer to?',
		correct: 'An idea or event mentioned in the previous sentence or clause.',
		wrong: [
			'A person mentioned later in the text.',
			'The title of the text.',
			'The personal opinion of the author in the conclusion.'
		],
		stepsMd: [
			'Pronouns create cohesion by linking back to information already given.',
			'«This» usually summarises an idea or event just mentioned (anaphoric reference).'
		]
	},
	{
		title: 'Hauptidee eines Absatzes',
		promptMd:
			'Reading comprehension and text analysis: Read the paragraph: «Many cities are planting trees to cool streets in summer. Green roofs and shaded squares have a similar effect.» What is the main idea of the paragraph?',
		correct: 'Cities are using vegetation and shading to reduce heat.',
		wrong: [
			'Tree planting always causes water shortages.',
			'Green roofs are more expensive than trees.',
			'Cities are banning construction in summer.'
		],
		stepsMd: [
			'The first sentence states the topic; the second supports it with similar examples.',
			'Both sentences share the idea of using green and shaded structures to cool urban spaces.'
		]
	},
	{
		title: 'Implizite Kritik',
		promptMd:
			'Reading comprehension and text analysis: What does the writer imply in «It is hardly surprising that politicians once again failed to agree»?',
		correct: 'The failure was predictable and fits a pattern of earlier disagreements.',
		wrong: [
			'The writer is surprised by the failure.',
			'The writer is full of admiration for the politicians.',
			'The writer confirms that an agreement was reached.'
		],
		stepsMd: [
			'«Hardly surprising» means not surprising at all; «once again» indicates repetition.',
			'The writer implies predictable failure and expresses implicit criticism.'
		]
	},
	{
		title: 'Bias im Text prüfen',
		promptMd:
			'Reading comprehension and text analysis: Which question is best suited to check whether a text is biased?',
		correct: 'Which perspective does the author adopt, and which facts or voices are left out?',
		wrong: [
			'How many pages does the text have?',
			'What is the font size of the headline?',
			'How quickly can the text be read aloud?'
		],
		stepsMd: [
			'Bias concerns selection, perspective and evaluative language.',
			'Asking about the adopted perspective and omitted facts or voices reveals one-sidedness.'
		]
	}
];

const ENG_WRITING: readonly ChoiceCase[] = [
	{
		title: 'Thesis Statement',
		promptMd:
			'Academic writing: What is the best thesis statement for an argumentative essay on social media?',
		correct:
			'Although social media can connect people, it often distracts students, so schools should teach media literacy.',
		wrong: [
			'Social media is a topic that exists.',
			'Some people use social media.',
			'In this essay I will write about social media and other things.'
		],
		stepsMd: [
			'A thesis statement presents a clear, arguable position, often with a concession.',
			'The correct option names a stance (teach media literacy) and a reason, making the argument essay-ready.'
		]
	},
	{
		title: 'Topic Sentence',
		promptMd: 'Academic writing: What is the main function of a topic sentence?',
		correct: 'To state the central idea of a paragraph.',
		wrong: [
			'To list every source used in the essay.',
			'To apologise for the limited knowledge of the writer.',
			'To introduce the bibliography.'
		],
		stepsMd: [
			'A topic sentence guides the reader through the argument of a paragraph.',
			'The following supporting sentences develop and illustrate its central idea.'
		]
	},
	{
		title: 'Linking Words',
		promptMd:
			'Academic writing: Which linking word best completes the sentence: «The new measure is expensive; ___, it may reduce emissions significantly.»?',
		correct: 'nevertheless',
		wrong: ['therefore', 'for instance', 'in addition'],
		stepsMd: [
			'The second clause contrasts a drawback (expensive) with a benefit (reduce emissions).',
			'«Nevertheless» expresses concession/contrast; «therefore» shows consequence, «for instance» gives an example, «in addition» adds information.'
		]
	},
	{
		title: 'Summary Rules',
		promptMd: 'Academic writing: What should a good summary avoid?',
		correct: 'Personal opinions, examples and unnecessary details.',
		wrong: [
			"Key ideas expressed in the writer's own words.",
			'A logical order that follows the original text.',
			'A brief statement of the main conclusion.'
		],
		stepsMd: [
			'A summary is objective, concise and written in one’s own words.',
			'Opinions, detailed examples and minor details do not belong in a summary; key ideas and main conclusion do.'
		]
	},
	{
		title: 'Structure of a Comment',
		promptMd: 'Academic writing: Which structure is typical of a comment (opinion essay)?',
		correct:
			'Introduction with thesis – body paragraphs with arguments and examples – conclusion restating the position.',
		wrong: [
			'A chronological retelling of the text without arguments.',
			'A list of quotations without commentary.',
			'A single paragraph with bullet points and no conclusion.'
		],
		stepsMd: [
			'A comment presents and defends an opinion in a structured argument.',
			'Thesis, body paragraphs with arguments/examples and a concluding restatement form the standard structure.'
		]
	},
	{
		title: 'Academic Register',
		promptMd: 'Academic writing: Which register is appropriate for an academic essay?',
		correct: 'Formal, precise and objective, avoiding slang and contractions.',
		wrong: [
			'Colloquial and chatty, using «gonna» and «stuff».',
			'Poetic and deliberately obscure.',
			'Informal text-message style with emojis.'
		],
		stepsMd: [
			'Academic writing addresses an informed audience in a formal tone.',
			'Precision, objectivity and avoidance of slang or contractions characterise an appropriate register.'
		]
	},
	{
		title: 'Summary und Paraphrase',
		promptMd: 'Academic writing: What is the difference between a summary and a paraphrase?',
		correct:
			"A summary condenses the main ideas in a few sentences; a paraphrase rewrites a specific passage in roughly the same length in the writer's own words.",
		wrong: [
			'A summary copies word for word; a paraphrase adds personal opinions.',
			'A summary is longer than the original; a paraphrase is always shorter.',
			'There is no difference; both copy the original text.'
		],
		stepsMd: [
			'A summary reduces a whole text to its main points.',
			"A paraphrase stays close to the length and detail of a passage while rephrasing it in the writer's own words."
		]
	},
	{
		title: 'Counterargument',
		promptMd:
			'Academic writing: Which sentence introduces a counterargument appropriately in a formal essay?',
		correct:
			'Admittedly, some critics argue that the measure is too costly; however, the long-term savings may outweigh these costs.',
		wrong: [
			'Anyway, some people say it costs too much but whatever.',
			'Costs are bad. Period.',
			'I do not care what critics say.'
		],
		stepsMd: [
			'A counterargument acknowledges an opposing view before responding to it.',
			'The correct option uses a formal concession («Admittedly ...; however») and a reasoned response.'
		]
	},
	{
		title: 'Funktion der Einleitung',
		promptMd: 'Academic writing: What is the purpose of an introduction in an essay?',
		correct: 'To introduce the topic, provide necessary context and present the thesis statement.',
		wrong: [
			'To present all details and examples.',
			'To list random facts about the topic.',
			'To apologise for possible mistakes.'
		],
		stepsMd: [
			'An introduction orients the reader and narrows the topic.',
			'It ends with a clear thesis statement that guides the rest of the essay.'
		]
	}
];

const ENG_LITERARY: readonly ChoiceCase[] = [
	{
		title: 'Personification',
		promptMd:
			'Literary analysis: In the sentence «The wind whispered through the trees», which literary device is used?',
		correct: 'Personification',
		wrong: ['Simile', 'Hyperbole', 'Alliteration'],
		stepsMd: [
			'A human ability («whispered») is transferred to a natural phenomenon (the wind).',
			'This is personification, a special form of metaphor.'
		]
	},
	{
		title: 'First-Person Narrator',
		promptMd: 'Literary analysis: Which statement best describes a first-person narrator?',
		correct: 'The narrator is a character in the story and tells it using «I».',
		wrong: [
			'The narrator knows all thoughts of all characters.',
			'The narrator is outside the story and never uses «I».',
			'The narrator is always the author of the text.'
		],
		stepsMd: [
			'A first-person narrator participates in the action and refers to themselves as «I».',
			'This perspective is limited to what that character knows and perceives.'
		]
	},
	{
		title: 'Theme',
		promptMd: 'Literary analysis: What is a theme in a literary text?',
		correct:
			'A central idea or message explored throughout the text, such as friendship, power or guilt.',
		wrong: [
			'The time and place in which the action happens.',
			'The sequence of events in the plot.',
			'The number of chapters in the book.'
		],
		stepsMd: [
			'A theme is an abstract central idea that recurs and is developed in a text.',
			'Time and place describe the setting; the sequence of events is the plot.'
		]
	},
	{
		title: 'Simile',
		promptMd: 'Literary analysis: In «He fought like a lion», which literary device is used?',
		correct: 'Simile',
		wrong: ['Metaphor', 'Personification', 'Oxymoron'],
		stepsMd: [
			'Two things are compared explicitly with «like».',
			'A comparison with «like» or «as» is a simile, not a metaphor.'
		]
	},
	{
		title: 'Tone',
		promptMd: 'Literary analysis: What does «tone» refer to in literary analysis?',
		correct: 'The attitude of the writer or narrator towards the subject.',
		wrong: [
			'The physical setting of the story.',
			'The number of words in a stanza.',
			'The chronological order of events.'
		],
		stepsMd: [
			'Tone is conveyed through word choice, imagery and style.',
			'It describes the attitude of the speaker or narrator towards the subject (while «mood» often describes the atmosphere).'
		]
	},
	{
		title: 'Dramatic Irony',
		promptMd: 'Literary analysis: Which situation is an example of dramatic irony?',
		correct:
			'The audience knows that the plan of the character will fail, while the character does not.',
		wrong: [
			'A character compares someone to a lion using «like».',
			'The author describes a rose as a symbol of love.',
			'The story is told from the perspective of a child.'
		],
		stepsMd: [
			'Dramatic irony arises from a gap in knowledge between audience and character.',
			'The audience knows more about the situation than the character, creating tension or humour.'
		]
	},
	{
		title: 'Motif',
		promptMd: 'Literary analysis: What is a motif?',
		correct: 'A recurring element, image or idea that supports a theme.',
		wrong: [
			'The final turning point of a tragedy.',
			'A list of characters at the beginning of a play.',
			'A comparison using «like» or «as».'
		],
		stepsMd: [
			'A motif is a repeated element (object, image, phrase) across a text.',
			'Through repetition it helps to develop and reinforce a theme.'
		]
	},
	{
		title: 'Unreliable Narrator',
		promptMd: 'Literary analysis: Which sentence describes an unreliable narrator?',
		correct:
			'A narrator whose account may be biased, mistaken or incomplete, so readers must question it.',
		wrong: [
			'A narrator who knows everything and comments on all characters.',
			'A narrator who only reports observable actions like a camera.',
			'A narrator who is also the author of the essay.'
		],
		stepsMd: [
			'An unreliable narrator gives an account that does not fully match the truth of the story.',
			'Readers have to read critically and look for contradictions or gaps in the narration.'
		]
	},
	{
		title: 'Setting',
		promptMd: 'Literary analysis: What is the setting of a literary text?',
		correct: 'The time and place in which the action occurs.',
		wrong: [
			'The main conflict between characters.',
			'The biography of the writer.',
			'The rhyme scheme of a poem.'
		],
		stepsMd: [
			'Setting includes geographical place, historical period and social environment.',
			'It shapes atmosphere and can influence characters and plot.'
		]
	},
	{
		title: 'Metaphor',
		promptMd: 'Literary analysis: In «The room was a prison», which literary device is used?',
		correct: 'Metaphor',
		wrong: ['Simile', 'Alliteration', 'Onomatopoeia'],
		stepsMd: [
			'Two different things are equated without «like» or «as».',
			'This direct comparison is a metaphor («the room was a prison»).'
		]
	}
];

const ENG_ORAL: readonly ChoiceCase[] = [
	{
		title: 'Book Presentation',
		promptMd:
			'Oral exam and reading list: In the oral exam, how should you structure a short book presentation?',
		correct:
			'Introduction (title, author, genre) – brief plot overview – central themes and characters – personal evaluation.',
		wrong: [
			'A detailed retelling of every chapter in chronological order.',
			'Only the date of birth and birthplace of the author.',
			'Reading a written essay aloud without pausing.'
		],
		stepsMd: [
			'A presentation needs orientation, a concise overview and analysis.',
			'The structure introduction – plot – themes/characters – evaluation covers all expected aspects.'
		]
	},
	{
		title: 'Preparation for Novel Questions',
		promptMd:
			'Oral exam and reading list: How can you prepare effectively for questions about a novel?',
		correct:
			'Prepare key scenes, character development, main themes and a few short quotations that you can explain.',
		wrong: [
			'Memorise every sentence of the book.',
			'Learn only the cover text and ignore the content.',
			'Avoid forming any opinion about the text.'
		],
		stepsMd: [
			'Exam questions focus on understanding, analysis and evaluation rather than memorisation.',
			'Key scenes, character development, themes and short quotations give you flexible material to argue with.'
		]
	},
	{
		title: 'Clarifying Questions',
		promptMd:
			'Oral exam and reading list: What should you do if you do not understand a question in the oral exam?',
		correct: 'Ask politely for clarification or repeat the question in your own words.',
		wrong: [
			'Remain silent until the examiner moves on.',
			'Invent an answer that has nothing to do with the question.',
			'Change the topic immediately.'
		],
		stepsMd: [
			'Asking for clarification is a normal communication strategy and avoids misunderstandings.',
			'Rephrasing the question shows active listening and gives you time to organise your answer.'
		]
	},
	{
		title: 'Giving an Opinion',
		promptMd:
			'Oral exam and reading list: Which expression is suitable for giving a personal opinion politely in the oral exam?',
		correct: 'In my view, ... because ...',
		wrong: ['I do not know.', 'Whatever.', 'You know, like, stuff.'],
		stepsMd: [
			'A polite opinion combines a clear stance with a reason.',
			'«In my view, ... because ...» is formal enough for the exam and invites justification.'
		]
	},
	{
		title: 'Supporting an Interpretation',
		promptMd:
			'Oral exam and reading list: How can you best support an interpretation in the oral exam?',
		correct:
			'Combine a clear claim with a concrete example or short quotation from the text and explain its effect.',
		wrong: [
			'State only general feelings without referring to the text.',
			'Retell the entire plot instead of analysing it.',
			'Focus exclusively on the biography of the author.'
		],
		stepsMd: [
			'Interpretations need evidence from the text.',
			'Claim + example/quotation + explanation of effect is the strongest argumentative pattern.'
		]
	},
	{
		title: 'Using Preparation Time',
		promptMd:
			'Oral exam and reading list: What is the best way to use the preparation time before the oral exam?',
		correct:
			'Practise speaking about each work for a few minutes and prepare transitions between topics.',
		wrong: [
			'Memorise a word-for-word speech for every possible question.',
			'Read only the first page of each work.',
			'Learn the page numbers of the reading list.'
		],
		stepsMd: [
			'The oral exam tests spontaneous, structured speaking rather than recitation.',
			'Short practice talks and prepared transitions build fluency and flexibility.'
		]
	},
	{
		title: 'Analysing a Character',
		promptMd:
			'Oral exam and reading list: Which question is most useful for analysing a character in the oral exam?',
		correct: 'What does the character want, what prevents them, and how do they change?',
		wrong: [
			'How many letters are in the name of the character?',
			'What is the page number of the first appearance of the character?',
			'Which actor could play the role most cheaply?'
		],
		stepsMd: [
			'Character analysis examines motivation, conflict and development.',
			'Desire, obstacle and change provide a clear analytical framework.'
		]
	}
];

function engGrammarQ(
	rng: Rng,
	meta: Omit<ChoiceMeta, 'title' | 'promptMd'>,
	title: string,
	prefix: string,
	item: EngFillItem,
	suffix = ''
): DrillQuestion {
	return choiceQ(
		rng,
		{
			...meta,
			title,
			promptMd: `${prefix}: «${item.sentence}»${suffix}`
		},
		item.correct,
		item.wrong,
		[item.explanation, `Check in context: «${item.sentence.replace('___', item.correct)}».`]
	);
}

function engCaseQ(
	rng: Rng,
	meta: Omit<ChoiceMeta, 'title' | 'promptMd'>,
	title: string,
	item: ChoiceCase
): DrillQuestion {
	return choiceQ(
		rng,
		{ ...meta, title, promptMd: item.promptMd },
		item.correct,
		item.wrong,
		item.stepsMd
	);
}

export function genEnglisch(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('eng', rng);
	const meta = { id, family: FAM_ENGLISCH, subjectSlug: 'englisch', diff };

	if (diff === 'basis') {
		const variant = pick(rng, ['tenses', 'conditionals', 'idioms', 'word-formation'] as const);

		if (variant === 'tenses') {
			return engGrammarQ(
				rng,
				meta,
				'Tenses und Aspekt (C1)',
				'Grammar (C1) – Tenses and aspect: Choose the correct option to complete the sentence',
				pick(rng, ENG_TENSES)
			);
		}

		if (variant === 'conditionals') {
			return engGrammarQ(
				rng,
				meta,
				'Conditionals und Wishes (C1)',
				'Grammar (C1) – Conditionals and wishes: Choose the correct option to complete the sentence',
				pick(rng, ENG_CONDITIONALS)
			);
		}

		if (variant === 'idioms') {
			const item = pick(rng, ENG_IDIOMS);
			return choiceQ(
				rng,
				{
					...meta,
					title: 'Idiome und Redewendungen (C1)',
					promptMd: `Vocabulary (C1) – Idioms: What does the expression «${item.idiom}» mean?`
				},
				item.correct,
				item.wrong,
				[item.explanation, `The meaning is: ${item.correct}.`]
			);
		}

		const item = pick(rng, ENG_WORD_FORMATION);
		return engGrammarQ(
			rng,
			meta,
			'Wortbildung (C1)',
			'Grammar (C1) – Word formation: Choose the correct form of the word in capitals to complete the sentence',
			item,
			` (${item.base})`
		);
	}

	if (diff === 'pruefung') {
		const variant = pick(rng, [
			'passive',
			'reported',
			'relative',
			'modal-gerund',
			'collocations'
		] as const);

		if (variant === 'passive') {
			return engGrammarQ(
				rng,
				meta,
				'Passiv und Kausativ (C1)',
				'Grammar (C1) – Passive voice and causative: Choose the correct option to complete the sentence',
				pick(rng, ENG_PASSIVE)
			);
		}

		if (variant === 'reported') {
			const item = pick(rng, ENG_REPORTED);
			return choiceQ(
				rng,
				{
					...meta,
					title: 'Indirekte Rede (C1)',
					promptMd: `Grammar (C1) – Reported speech: Which is the correct reported version of the direct speech? «${item.direct}»`
				},
				item.correct,
				item.wrong,
				[item.explanation, `Correct reported version: ${item.correct}`]
			);
		}

		if (variant === 'relative') {
			return engGrammarQ(
				rng,
				meta,
				'Relativsätze und Partizipien (C1)',
				'Grammar (C1) – Relative clauses and participles: Choose the correct option to complete the sentence',
				pick(rng, ENG_RELATIVE_PARTICIPLE)
			);
		}

		if (variant === 'modal-gerund') {
			return engGrammarQ(
				rng,
				meta,
				'Modalverben, Gerundium und Infinitiv (C1)',
				'Grammar (C1) – Modal verbs, gerund and infinitive: Choose the correct option to complete the sentence',
				pick(rng, ENG_MODAL_GERUND)
			);
		}

		return engGrammarQ(
			rng,
			meta,
			'Kollokationen und Präpositionen (C1)',
			'Vocabulary (C1) – Collocations and prepositions: Choose the correct preposition or particle to complete the sentence',
			pick(rng, ENG_COLLOCATIONS)
		);
	}

	const variant = pick(rng, ['inversion', 'reading', 'writing', 'literary', 'oral'] as const);

	if (variant === 'inversion') {
		return engGrammarQ(
			rng,
			meta,
			'Inversion und Betonung (C1)',
			'Grammar (C1) – Inversion and emphasis: Choose the correct option to complete the sentence',
			pick(rng, ENG_INVERSION)
		);
	}

	if (variant === 'reading') {
		return engCaseQ(rng, meta, 'Leseverstehen und Textanalyse', pick(rng, ENG_READING));
	}

	if (variant === 'writing') {
		return engCaseQ(rng, meta, 'Akademisches Schreiben', pick(rng, ENG_WRITING));
	}

	if (variant === 'literary') {
		return engCaseQ(rng, meta, 'Literarische Analyse', pick(rng, ENG_LITERARY));
	}

	return engCaseQ(rng, meta, 'Mündliche Prüfung und Lektüreliste', pick(rng, ENG_ORAL));
}
