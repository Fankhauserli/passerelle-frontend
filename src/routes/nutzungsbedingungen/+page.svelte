<script lang="ts">
	import LegalPage from '$lib/components/LegalPage.svelte';
	import { LEGAL_ADDRESS, LEGAL_EMAIL, LEGAL_OPERATOR, LEGAL_SITE } from '$lib/legal/config';

	const toc = [
		{ id: 'geltung', label: 'Geltung & Vertragsschluss' },
		{ id: 'leistung', label: 'Leistungsumfang' },
		{ id: 'konto', label: 'Konto & Sicherheit' },
		{ id: 'nutzung', label: 'Zulässige Nutzung' },
		{ id: 'inhalte', label: 'Eigene Inhalte' },
		{ id: 'verfuegbarkeit', label: 'Verfügbarkeit & Änderungen' },
		{ id: 'haftung', label: 'Haftung' },
		{ id: 'beendigung', label: 'Beendigung & Löschung' },
		{ id: 'recht', label: 'Recht & Gerichtsstand' },
		{ id: 'aenderungen', label: 'Änderungen' }
	];
</script>

<LegalPage
	kicker="Rechtliches · Nutzung"
	title="Nutzungsbedingungen"
	lede="Die Regeln für die Nutzung von Passerelle 2027 — klar, knapp und ohne Kleingedrucktes."
	{toc}
>
	<section id="geltung">
		<h2>1. Geltung und Vertragsschluss</h2>
		<p>
			Diese Nutzungsbedingungen regeln die Nutzung von <strong>{LEGAL_SITE}</strong> und der
			dazugehörigen mobilen Apps (zusammen «Passerelle 2027»), betrieben von {LEGAL_OPERATOR},
			{LEGAL_ADDRESS}. Mit der Anmeldung und Bestätigung dieser Bedingungen kommt ein
			unentgeltliches Nutzungsverhältnis zustande. Ein Anspruch auf Einrichtung oder Fortführung
			eines Kontos besteht nicht.
		</p>
	</section>

	<section id="leistung">
		<h2>2. Leistungsumfang</h2>
		<p>
			Passerelle 2027 stellt Lerninhalte, Karteikarten, Drill-Aufgaben, Probetests, Podcasts,
			interaktive Labore, Zeitplan- und Werkzeugfunktionen zur persönlichen Prüfungsvorbereitung
			bereit. Das Angebot ist eine Lernhilfe und ersetzt weder den Unterricht noch offizielle
			Prüfungsunterlagen. Es besteht keine Verbindung zum SBFI, zur SMK oder zu Prüfungsstellen;
			Prüfungstermine und Bestehensnormen sind ohne Gewähr.
		</p>
	</section>

	<section id="konto">
		<h2>3. Konto und Sicherheit</h2>
		<ul>
			<li>
				Die Anmeldung erfolgt über Zitadel (OpenID Connect, PKCE). Du bist für die Sicherheit deines
				Login-Kontos und deiner Geräte verantwortlich.
			</li>
			<li>Du gibst bei der Registrierung richtige Angaben an und hältst sie aktuell.</li>
			<li>
				Dein Konto ist persönlich. Die Weitergabe von Zugangsdaten oder die gewerbsmässige Nutzung
				ist nicht gestattet.
			</li>
			<li>
				Du musst mindestens 16 Jahre alt sein oder die Einwilligung deiner gesetzlichen Vertretung
				haben.
			</li>
		</ul>
	</section>

	<section id="nutzung">
		<h2>4. Zulässige Nutzung</h2>
		<p>Bei der Nutzung von Passerelle 2027 ist es insbesondere untersagt:</p>
		<ul>
			<li>
				automatisiertes Massenabfragen, Scraping, Lasttests oder Umgehung von Ratenbegrenzungen;
			</li>
			<li>Angriffe, Schadcode, missbräuchliche Zugriffsversuche oder Störung des Betriebs;</li>
			<li>
				Eingabe oder Verbreitung rechtswidriger, beleidigender oder die Rechte Dritter verletzender
				Inhalte;
			</li>
			<li>
				Weitergabe, Verkauf oder öffentliche Zugänglichmachung von Inhalten entgegen den
				Urheberrechten oder diesen Bedingungen.
			</li>
		</ul>
		<p>
			Wir können Konten bei Missbrauch vorübergehend sperren oder beenden und gesetzlich zulässige
			Massnahmen ergreifen.
		</p>
	</section>

	<section id="inhalte">
		<h2>5. Eigene Inhalte</h2>
		<p>
			Deine Notizen, Skizzen, eigenen Karteikarten, Fehlerprotokoll-Einträge und sonstigen selbst
			erstellten Inhalte bleiben dein Eigentum. Du räumst uns ein einfaches, nicht ausschliessliches
			und widerrufliches Recht ein, diese Inhalte ausschliesslich zum Betrieb, zur Speicherung und
			zur Anzeige des Dienstes für dich zu verarbeiten. Eine öffentliche Veröffentlichung oder
			Weitergabe an Dritte erfolgt nicht. Mit der Kontolöschung werden diese Inhalte gelöscht.
		</p>
		<p>
			Die von uns bereitgestellten Lerninhalte, Grafiken, Audioinhalte und Programme sind
			urheberrechtlich geschützt. Du darfst sie im Rahmen dieser Bedingungen für den persönlichen,
			nicht gewerbsmässigen Lerngebrauch nutzen, einschliesslich der Offline-Zwischenspeicherung in
			der App.
		</p>
	</section>

	<section id="verfuegbarkeit">
		<h2>6. Verfügbarkeit und Änderungen</h2>
		<p>
			Wir bemühen uns um einen zuverlässigen Betrieb, schulden jedoch keine bestimmte Verfügbarkeit
			oder unterbrechungsfreie Nutzung. Wartungsarbeiten, Weiterentwicklungen oder technische
			Störungen können zu vorübergehenden Einschränkungen führen. Wir können Inhalte und Funktionen
			des unentgeltlichen Angebots ändern, ergänzen oder einstellen; bereits erworbene Rechte
			Dritter bleiben unberührt.
		</p>
	</section>

	<section id="haftung">
		<h2>7. Haftung</h2>
		<p>
			Wir haften unbeschränkt für Absicht und grobe Fahrlässigkeit sowie im Rahmen des zwingenden
			Rechts, insbesondere des Produktehaftpflichtrechts und der zwingenden
			Konsumentenschutzbestimmungen. Für leichte Fahrlässigkeit haften wir nur, soweit gesetzlich
			zwingend vorgesehen. Für indirekte Schäden, Folgeschäden, Datenverlust oder entgangenen
			Prüfungserfolg haften wir, soweit gesetzlich zulässig, nicht.
		</p>
		<p>
			Die Inhalte werden ohne Gewähr für Richtigkeit, Vollständigkeit oder Aktualität
			bereitgestellt. Verbindlich sind die offiziellen Vorgaben der zuständigen Behörden. Sichere
			wichtige eigene Inhalte bei Bedarf über den Datenexport in den Einstellungen.
		</p>
	</section>

	<section id="beendigung">
		<h2>8. Beendigung und Löschung</h2>
		<p>
			Du kannst dein Konto jederzeit in den <a href="/einstellungen">Einstellungen</a> löschen;
			deine Lerndaten werden dabei sofort entfernt. Für die Löschung deines separat geführten
			Zitadel-Login-Kontos genügt eine Nachricht an
			<a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a>. Bereits gelöschte Daten können nicht
			wiederhergestellt werden; Backups werden spätestens nach 7 Tagen überschrieben.
		</p>
	</section>

	<section id="recht">
		<h2>9. Anwendbares Recht und Gerichtsstand</h2>
		<p>
			Es gilt Schweizer Recht unter Ausschluss des UN-Kaufrechts. Zwingende
			Konsumentenschutzbestimmungen — insbesondere für Konsumentinnen und Konsumenten in der Schweiz
			sowie in der EU/EWR — bleiben vorbehalten. Gerichtsstand ist, soweit gesetzlich zulässig, die
			Schweiz; zwingende Gerichtsstände am Wohnsitz der Konsumentin oder des Konsumenten bleiben
			unberührt.
		</p>
	</section>

	<section id="aenderungen">
		<h2>10. Änderungen dieser Bedingungen</h2>
		<p>
			Wir können diese Bedingungen anpassen, wenn sich Funktionen, Rechtslage oder Betrieb ändern.
			Die aktuelle Version ist auf dieser Seite abrufbar. Wesentliche Änderungen kündigen wir in der
			Anwendung an; wo erforderlich, holen wir eine erneute Bestätigung ein. Die
			Datenschutzerklärung ist unter <a href="/datenschutz">/datenschutz</a> abrufbar.
		</p>
		<p>
			Sollten einzelne Bestimmungen unwirksam sein, bleibt die Wirksamkeit der übrigen Bestimmungen
			unberührt.
		</p>
	</section>
</LegalPage>
