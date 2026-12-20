import { describe, expect, it } from 'vitest';
import { resolveQuoteFields, resolveQuotePresentation } from './quote';
import { normalizeMalformedEmphasis, renderAcademicMarkdown } from '$lib/markdown/renderer';

function renderedText(html: string): string {
	return html
		.replace(/<annotation[\s\S]*?<\/annotation>/g, '')
		.replace(/<[^>]+>/g, '')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&amp;/g, '&');
}

function renderInline(markdown: string): { html: string; text: string } {
	const res = renderAcademicMarkdown(markdown, { inline: true });
	return { html: res.html, text: renderedText(res.html) };
}

// Exact quote payloads harvested from the live pre.15 structured chapters
// (04_Reaktionskinetik, 10_Originalquellen) before backend re-sync.
const LIVE_QUOTES: Array<{ text: string; attribution?: string | null }> = [
	{
		text: '*«Übt man auf ein im Gleichgewicht befindliches System einen äusseren Zwang aus (Änderung von Konzentration, Druck oder Temperatur), so verschiebt sich das Gleichgewicht so, dass es dem Zwang ausweicht.»*',
		attribution: null
	},
	{
		text: '**Art. 1:** Die Menschen werden frei und gleich an Rechten geboren und bleiben es. Soziale Unterschiede dürfen nur auf dem allgemeinen Nutzen beruhen. **Art. 2:** Das Ziel jeder politischen Vereinigung ist die Erhaltung der natürlichen und unverjährbaren Rechte des Menschen. Diese Rechte sind die Freiheit, das Eigentum, die Sicherheit und der Widerstand gegen Unterdrückung. **Art. 3:** Der Ursprung jeder Souveränität ruht wesentlich in der Nation. Keine Körperschaft, kein Einzelner kann eine Gewalt ausüben, die nicht ausdrücklich von ihr ausgeht. **Art. 6:** Das Gesetz ist der Ausdruck des allgemeinen Willens. Alle Bürger haben das Recht, persönlich oder durch ihre Vertreter an seiner Gestaltung mitzuwirken. Es muss für alle gleich sein, ob es beschützt oder bestraft. **Art. 11:** Die freie Mitteilung der Gedanken und Meinungen ist eines der kostbarsten Rechte des Menschen; jeder Bürger kann frei schreiben, reden und drucken, unter Vorbehalt der Verantwortlichkeit für den Missbrauch dieser Freiheit in den durch das Gesetz bestimmten Fällen.',
		attribution: null
	},
	{
		text: '**Art. 3 (Bundesstaat):** Die Kantone sind souverän, soweit ihre Souveränität nicht durch die Bundesverfassung beschränkt ist, und üben alle Rechte aus, welche nicht der Bundesgewalt übertragen sind. **Art. 4 (Rechtsgleichheit):** Alle Schweizer sind vor dem Gesetze gleich. Es gibt keine Unterthanenverhältnisse, keine Vorrechte des Orts, der Geburt, der Familien oder Personen. **Art. 29/31 (Wirtschaft – Paraphrase):** Freier Kauf, Verkauf und Durchfuhr von Waren im ganzen Land; Binnenzölle fallen weg, ein gemeinsamer Aussenzoll entsteht. **Art. 41 (Niederlassung, Auszug):** Der Bund gewährleistet allen Schweizern, welche einer der **christlichen Konfessionen** angehören, freie Niederlassung. **Art. 44 (Glaube, Auszug):** Die freie Ausübung des Gottesdienstes ist den anerkannten christlichen Konfessionen gewährleistet. **Art. 58 (Auszug):** Der Orden der **Jesuiten** und die ihm affiliirten Gesellschaften dürfen in keinem Theile der Schweiz Aufnahme finden.',
		attribution: null
	},
	{
		text: '1. Neuwahl des Nationalrates nach **Proporz**. 2. Aktives und passives **Frauenstimmrecht**. 3. Allgemeine Arbeitspflicht. 4. **48-Stunden-Woche** in allen Betrieben. 5. Reorganisation der Armee zum **Volksheer**. 6. Sicherung der Lebensmittelversorgung mit den Bauern. 7. **Alters- und Invalidenversicherung (AHV)**. 8. Staatsmonopole für Import und Export. 9. **Tilgung aller Staatsschulden** durch die Besitzenden.',
		attribution: null
	},
	{
		text: 'Der Bundesrat verurteilt den Versuch einer **Minderheit**, die verfassungsmässige Ordnung durch einen Generalstreik auszuhebeln. Reformen werden im Rechtsstaat durch Gesetz und Abstimmung entschieden, nicht durch Lähmung des öffentlichen Lebens. Der Bundesrat sichert Ruhe, Ordnung und Versorgung mit allen verfassungsmässigen Mitteln',
		attribution: 'nötigenfalls durch **Truppenaufgebot**.'
	},
	{
		text: '«Wer ein schon stark besetztes kleines Rettungsboot mit beschränktem Fassungsvermögen und ebenso beschränkten Vorräten zu kommandieren hat, indessen Tausende von Opfern einer Schiffskatastrophe nach Rettung schreien, muss hart scheinen, wenn er nicht alle aufnehmen kann. Und doch ist er noch menschlich, wenn er beizeiten vor falschen Hoffnungen warnt und wenigstens die schon Aufgenommenen zu retten sucht.»'
	},
	{
		text: "Die Unabhängige Expertenkommission Schweiz – Zweiter Weltkrieg (UEK) hält fest, dass die restriktive Flüchtlingspolitik nicht allein mit Bedrohung oder Überfüllung erklärbar ist. Bereits 1938 war der **J-Stempel** in deutschen Pässen unter Schweizer Mitwirkung eingeführt worden, um jüdische Geflüchtete abweisen zu können. Ab August 1942 galten Flüchtlinge «nur aus Rassengründen» nicht als politische Flüchtlinge; rund **20'000 Menschen** wurden zurückgewiesen, ca. **51'000 zivile Flüchtlinge** (davon rund 21'000 Jüdinnen und Juden) aufgenommen. Zudem dokumentiert die UEK enge **wirtschaftliche Verflechtungen** mit den Achsenmächten (Rüstungsexporte, Alpentransit, **Raubgold**-Käufe der Nationalbank)."
	},
	{
		text: '«Im gegenwärtigen Augenblick der Weltgeschichte muss fast jede Nation zwischen alternativen Lebensformen wählen. […] Die eine Lebensform beruht auf dem Willen der Mehrheit und ist gekennzeichnet durch freie Institutionen, repräsentative Regierung, freie Wahlen […]. Die zweite Lebensform beruht auf dem Willen einer Minderheit, der der Mehrheit aufgezwungen wird. Sie stützt sich auf Terror und Unterdrückung […]. Es muss die Politik der Vereinigten Staaten sein, **freie Völker zu unterstützen**, die sich der Unterwerfung durch bewaffnete Minderheiten oder durch Druck von aussen widersetzen.»'
	},
	{
		text: 'Die Welt sei in zwei unversöhnliche Lager gespalten: das **imperialistische, antidemokratische Lager** unter Führung der USA (Marshallplan, Militärhilfe) und das **antiimperialistische, demokratische Lager** unter Führung der Sowjetunion, das Frieden und Souveränität verteidige.'
	}
];

// Exact prose list from 06_Sprachreflexion that previously leaked `**,**` / `*` literals.
const LIVE_06_PROSE = [
	'1. **Nebensätze immer abtrennen:** Jeder Nebensatz (eingeleitet durch *weil, dass, obwohl, wenn, während, als, ob* oder Relativpronomen *der/die/das, welcher*) wird durch Komma(s) vom Hauptsatz getrennt. *Eingeschobener Nebensatz = **zwei** Kommas!*',
	'   - *Beispiel:* Der Text**,** den wir gestern lasen**,** überzeugt durch klare Logik.',
	'2. **Infinitivgruppen mit `zu`:** Ein Komma steht **zwingend**, wenn die Infinitivgruppe:',
	'   - mit ***um, ohne, statt, anstatt, ausser, als*** eingeleitet wird (*Er lernt**,** **um** die Prüfung zu bestehen.*),',
	'   - von einem **Nomen** abhängt (*Die Angst**,** zu scheitern**,** hemmt ihn.*),',
	'   - durch ein **Verweiswort** (*es, daran, darauf, dazu*) angekündigt wird (*Er hofft **darauf****,** bald zu studieren.*).',
	'3. **Aufzählungen:** Gleichrangige Satzglieder trennt man durch Komma — ausser vor *und, oder, sowie, bzw.*',
	'4. **Hauptsatz + Hauptsatz:** Zwei selbstständige Hauptsätze mit *und/oder* dürfen getrennt werden (besonders bei Subjektwechsel empfohlen); bei *aber, sondern, doch, denn* steht **immer** ein Komma!',
	'5. **Einschübe / Appositionen (Beisätze):** Werden mit paarigem Komma eingeschlossen: *Max Frisch**,** ein bedeutender Schweizer Autor**,** schrieb «Homo faber».*'
].join('\n');

describe('Literary quote rendering', () => {
	it('renders all live quoted excerpts through inline Markdown without raw asterisks/backticks', () => {
		for (const raw of LIVE_QUOTES) {
			const quote = resolveQuotePresentation(raw.text, raw.attribution);
			expect(quote.text.length, raw.text.slice(0, 40)).toBeGreaterThan(10);
			const text = renderInline(quote.text);
			expect(text.text, `raw * leak in ${raw.text.slice(0, 40)}`).not.toMatch(/\*|`/);
			expect(text.html).not.toContain('**');
			if (quote.attribution) {
				const attr = renderInline(quote.attribution);
				expect(attr.text).not.toMatch(/\*|`/);
				expect(attr.html).not.toContain('**');
			}
		}
	});

	it('renders emphasis in the live Reaktionskinetik quote as HTML instead of literal asterisks', () => {
		const quote = resolveQuotePresentation(LIVE_QUOTES[0].text, null);
		const { html, text } = renderInline(quote.text);
		expect(html).toContain('<em>');
		expect(text).toContain('«Übt man auf ein im Gleichgewicht befindliches System');
		expect(text).not.toContain('*');
	});

	it('renders bold article labels and merges the bogus old attribution back into the sentence', () => {
		const bogus = LIVE_QUOTES[4];
		const quote = resolveQuotePresentation(bogus.text, bogus.attribution);
		expect(quote.attribution).toBeUndefined();
		expect(quote.text).toContain('– nötigenfalls durch **Truppenaufgebot**.');
		const { html, text } = renderInline(quote.text);
		expect(html).toContain('<strong>Minderheit</strong>');
		expect(html).toContain('<strong>Truppenaufgebot</strong>');
		expect(text).not.toContain('**');
		expect(text).toContain('nötigenfalls durch Truppenaufgebot.');
	});

	it('keeps genuine short attributions and renders markdown inside them safely', () => {
		const plain = resolveQuotePresentation(
			'«Habe Mut, dich deines eigenen Verstandes zu bedienen!»',
			'Immanuel Kant'
		);
		expect(plain.attribution).toBe('Immanuel Kant');

		const marked = resolveQuotePresentation(
			'«Wer reitet so spät durch Nacht und Wind?»',
			'*Goethe, Faust I*'
		);
		expect(marked.attribution).toBe('*Goethe, Faust I*');
		const attr = renderInline(marked.attribution!);
		expect(attr.html).toContain('<em>Goethe, Faust I</em>');
		expect(attr.text).not.toContain('*');
	});

	it('accepts newer/aliased structured quote shapes and strips leading dashes', () => {
		expect(resolveQuoteFields({ text: '«Zitat»', source: '— Bundesrat, 1918' })).toEqual({
			text: '«Zitat»',
			attribution: 'Bundesrat, 1918'
		});
		expect(resolveQuoteFields({ quote: '«Zitat zwei»', author: 'Max Frisch' })).toEqual({
			text: '«Zitat zwei»',
			attribution: 'Max Frisch'
		});
		// Missing or empty attribution stays absent.
		expect(resolveQuoteFields({ text: '«Zitat drei»', attribution: '   ' })).toEqual({
			text: '«Zitat drei»'
		});
	});

	it('keeps genuine long/lower-case bibliographic citations', () => {
		const book = resolveQuotePresentation(
			'«Zitat»',
			'Immanuel Kant, Kritik der reinen Vernunft, 1781.'
		);
		expect(book.attribution).toBe('Immanuel Kant, Kritik der reinen Vernunft, 1781.');
		const ref = resolveQuotePresentation('«Zitat»', 'vgl. Art. 1.');
		expect(ref.attribution).toBe('vgl. Art. 1.');
	});

	it('merges prose-like or overlong attributions instead of displaying them as a citation', () => {
		const long = resolveQuotePresentation(
			'Der Text endet hier',
			'und läuft ohne Punkt einfach weiter über mehrere Wörter hinweg'
		);
		expect(long.attribution).toBeUndefined();
		expect(long.text).toContain('endet hier – und läuft');
	});
});

describe('Malformed emphasis normalization (chapter 06 regression)', () => {
	it('repairs punctuation emphasis in the live 06_Sprachreflexion prose block', () => {
		const res = renderAcademicMarkdown(LIVE_06_PROSE);
		const text = renderedText(res.html);
		expect(text).not.toContain('**,**');
		expect(text).not.toContain('*Er lernt');
		expect(text).not.toContain('**darauf**');
		expect(res.html).toContain('<strong>um</strong>');
		expect(res.html).toContain('Der Text, den wir gestern lasen, überzeugt durch klare Logik.');
		expect(res.html).toContain('Die Angst, zu scheitern, hemmt ihn.');
		expect(res.html).toContain('Er hofft <strong>darauf</strong>, bald zu studieren.');
		expect(res.html).toContain(
			'Max Frisch, ein bedeutender Schweizer Autor, schrieb «Homo faber».'
		);
		// Inline code that intentionally shows literal markers is preserved.
		expect(res.html).toContain('<code>zu</code>');
	});

	it('leaves inline/fenced code untouched', () => {
		const source = 'Use `**,**` here and **real** emphasis.\n\n```\n**,**\n```';
		const out = normalizeMalformedEmphasis(source);
		expect(out).toContain('`**,**`');
		expect(out).toContain('**real**');
		expect(out).toContain('```\n**,**\n```');
	});

	it('renders italic spans with bold single-letter emphasis (live 06 concept grid)', () => {
		const md =
			'Verben und Adjektive nach Artikeln, Präpositionen oder Mengenangaben (*etwas, nichts, viel, alles*) schreibt man **gross**: *beim **L**esen, etwas **N**eues, im **A**llgemeinen, das **F**ür und **W**ider*.';
		const res = renderAcademicMarkdown(md);
		const text = renderedText(res.html);
		expect(text).not.toContain('*');
		expect(res.html).toContain('<em>beim <strong>L</strong>esen');
		expect(res.html).toContain('<strong>W</strong>ider</em>');
	});

	it('repairs triple-asterisk hyphenation emphasis (live 04 Lyrik table cells)', () => {
		const res = renderAcademicMarkdown('***Wör**-ter*, ***Som**-mer***');
		const text = renderedText(res.html);
		expect(text).not.toContain('*');
		expect(res.html).toContain('<em><strong>Wör</strong>-ter</em>');
		expect(res.html).toContain('<em><strong>Som</strong>-mer</em>');
	});
});
