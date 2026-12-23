<script lang="ts">
	import LegalPage from '$lib/components/LegalPage.svelte';
	import {
		LEGAL_ADDRESS,
		LEGAL_EMAIL,
		LEGAL_EU_REPRESENTATIVE,
		LEGAL_OPERATOR,
		LEGAL_SITE
	} from '$lib/legal/config';

	const toc = [
		{ id: 'verantwortlich', label: 'Verantwortliche Stelle' },
		{ id: 'daten', label: 'Welche Daten wir bearbeiten' },
		{ id: 'zwecke', label: 'Zwecke & Rechtsgrundlagen' },
		{ id: 'cookies', label: 'Cookies & lokale Speicherung' },
		{ id: 'empfaenger', label: 'Empfänger & Auftragsbearbeiter' },
		{ id: 'ausland', label: 'Datenübermittlung ins Ausland' },
		{ id: 'aufbewahrung', label: 'Aufbewahrung & Löschung' },
		{ id: 'sicherheit', label: 'Datensicherheit' },
		{ id: 'minderjaehrige', label: 'Minderjährige' },
		{ id: 'rechte', label: 'Deine Rechte' },
		{ id: 'automatisiert', label: 'Keine Automatisierung / kein Tracking' },
		{ id: 'aenderungen', label: 'Änderungen' }
	];
</script>

<LegalPage
	kicker="Rechtliches · Datenschutz"
	title="Datenschutzerklärung"
	lede="Wie Passerelle 2027 personenbezogene Daten bearbeitet — nach revDSG (Schweiz) und, soweit anwendbar, DSGVO (EU/EWR)."
	{toc}
>
	<section id="verantwortlich">
		<h2>1. Verantwortliche Stelle</h2>
		<p>
			Verantwortlich für die Datenbearbeitung auf <strong>{LEGAL_SITE}</strong> und in den zugehörigen
			Apps ist:
		</p>
		<p>
			<strong>{LEGAL_OPERATOR}</strong><br />
			{LEGAL_ADDRESS}<br />
			E-Mail: <a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a>
		</p>
		<p>
			Passerelle 2027 ist ein privates, unabhängiges Lernangebot und keine offizielle Plattform des
			SBFI, der SMK oder einer Prüfungsstelle. Die Kontaktstelle für Datenschutz- und
			Betroffenenanfragen ist die oben genannte E-Mail-Adresse.
		</p>
		{#if LEGAL_EU_REPRESENTATIVE}
			<p>
				EU-/EWR-Vertreterin oder -Vertreter im Sinne von Art. 27 DSGVO:
				{LEGAL_EU_REPRESENTATIVE}
			</p>
		{:else}
			<p class="legal-note">
				Das Angebot richtet sich in erster Linie an Lernende in der Schweiz. Personen in der EU oder
				im EWR können sich für die Wahrnehmung ihrer Rechte direkt an die oben genannte
				Kontaktstelle wenden; ein EU-Vertreter nach Art. 27 DSGVO wird bei einer Ausrichtung des
				Angebots auf die EU bzw. den EWR benannt.
			</p>
		{/if}
	</section>

	<section id="daten">
		<h2>2. Welche Daten wir bearbeiten</h2>
		<h3>a) Konto, Anmeldung und Sicherheit</h3>
		<ul>
			<li>
				<strong>Zitadel-Kennung (sub), E-Mail-Adresse, Anzeigename, Rollen</strong> — aus der Anmeldung
				über Zitadel (OpenID Connect).
			</li>
			<li>
				<strong>Konto- und Sitzungsdaten</strong> — Anlagedatum, letzter Login, Rollen, gehashte Sitzungs-Token,
				gehashte Browser-Kennung (User-Agent-Hash), Ablauf- und Widerrufszeiten.
			</li>
			<li>
				<strong>Technische Verbindungsdaten</strong> — IP-Adresse, Zeitstempel und Request-Kennungen werden
				zur Authentifizierung, Ratenbegrenzung, Angriffsabwehr und Fehlerdiagnose verarbeitet. In der
				Anwendung werden keine Klartext-Passwörter gespeichert.
			</li>
		</ul>
		<h3>b) Lern- und Fortschrittsdaten</h3>
		<ul>
			<li>
				Kapitel- und Lernziel-Fortschritt, Lesestatus und Scroll-Position, Notizen, Probetest- und
				Übungsversuche, Bewertungen und Reflexionen.
			</li>
			<li>
				Karteikarten (eigene und aus dem Katalog), Wiederholungsverlauf nach SM-2, Fehlerprotokoll,
				Lektüre- und Podcast-Fortschritt, Wochenreviews, Lernrhythmus-Einstellungen.
			</li>
			<li>
				Gamification-Daten: XP, Stufe, Serie, Tagesaktivität, Abzeichen und Ereignisprotokoll zur
				Missbrauchs- und Replay-Vorbeugung.
			</li>
			<li>
				Skizzen und Herleitungen (Kapitel, Probetests, freier Skizzenblock) sowie die von dir
				hochgeladenen oder erstellten Inhalte.
			</li>
		</ul>
		<h3>c) Lokale Daten auf deinem Gerät</h3>
		<p>
			Einstellungen (Darstellung, Schriftgrösse, Lernrhythmus, externe Hilfsmittel-Checkliste),
			zwischengespeicherte Kapitel und Skizzen werden lokal im Browser bzw. in der App gespeichert
			(Web Storage / IndexedDB), damit die App funktioniert und offline nutzbar bleibt. Der
			Skizzenblock im Karteikarten-Vollbildmodus ist flüchtig und wird nach jedem Kartenwechsel
			geleert.
		</p>
	</section>

	<section id="zwecke">
		<h2>3. Zwecke und Rechtsgrundlagen</h2>
		<ul>
			<li>
				<strong>Bereitstellung des Lernkontos und der Lernfunktionen</strong> — zur Durchführung des Nutzungsverhältnisses
				(Art. 31 Abs. 2 revDSG; Art. 6 Abs. 1 lit. b DSGVO).
			</li>
			<li>
				<strong>Sicherer und stabiler Betrieb</strong> — Authentifizierung, CSRF-Schutz, Ratenbegrenzung,
				Protokollführung, Fehlerbehebung und Missbrauchsabwehr auf Basis eines überwiegenden privaten
				Interesses (Art. 31 revDSG; Art. 6 Abs. 1 lit. f DSGVO).
			</li>
			<li>
				<strong>Einwilligung</strong> — soweit eine Bearbeitung auf deine Einwilligung gestützt wird (z.
				B. Alters-/Nutzungsbestätigung), kannst du diese jederzeit mit Wirkung für die Zukunft widerrufen
				(Art. 6 Abs. 6 revDSG; Art. 7 Abs. 3 DSGVO).
			</li>
			<li>
				<strong>Pflichten und Rechtsansprüche</strong> — soweit gesetzliche Aufbewahrungs- oder Auskunftspflichten
				bestehen (Art. 6 Abs. 1 lit. c DSGVO).
			</li>
		</ul>
		<p>
			Wir nutzen deine Daten nicht für Werbung, Profiling, Bonitätsprüfungen oder den Verkauf an
			Dritte.
		</p>
	</section>

	<section id="cookies">
		<h2>4. Cookies und lokale Speicherung</h2>
		<p>
			Wir setzen <strong>keine Analyse-, Marketing- oder Tracking-Cookies</strong> und keine Third-Party-Werbedienste
			ein. Schriftarten und Skripte werden selbst gehostet.
		</p>
		<div class="legal-table-wrap">
			<table>
				<thead>
					<tr><th>Name / Technologie</th><th>Zweck</th><th>Dauer / Art</th></tr>
				</thead>
				<tbody>
					<tr>
						<td>
							<code>__Host-passerelle_session</code> (Produktion; lokal
							<code>passerelle_session</code>)
						</td>
						<td>Angemeldete Sitzung, CSRF-Schutz, Session-Rotation</td>
						<td>Bis 14 Tage; HttpOnly, Secure, SameSite=Lax — technisch notwendig</td>
					</tr>
					<tr>
						<td>
							<code>__Host-passerelle_oidc_state</code> (Produktion; lokal
							<code>passerelle_oidc_state</code>)
						</td>
						<td>Bindung des OIDC-Login-Vorgangs an den Browser (Login-CSRF-Schutz)</td>
						<td>5 Minuten; HttpOnly, Secure, SameSite=Lax — technisch notwendig</td>
					</tr>
					<tr>
						<td>
							Web Storage &amp; IndexedDB (<code>passerelle-theme</code>,
							<code>passerelle.font_size</code>, <code>passerelle.study_prefs</code>,
							<code>passerelle-offline-owner</code>, Offline-Cache)
						</td>
						<td>Darstellung, Lernrhythmus, Offline-Kapitel und Gerätezuordnung</td>
						<td>Lokal bis zur Löschung durch dich / Cache-Leeren; keine Übermittlung an Dritte</td>
					</tr>
				</tbody>
			</table>
		</div>
		<p>
			Soweit für das Speichern oder Auslesen von Informationen auf deinem Endgerät nach Art. 45c FMG
			(Schweiz) eine Information erforderlich ist, erfolgt sie hier: Die eingesetzten Technologien
			sind für den von dir gewünschten Dienst technisch notwendig. Du kannst Cookies und lokale
			Speicherung in deinen Browser- oder Geräteeinstellungen blockieren oder löschen; die Anmeldung
			und einzelne Funktionen sind dann möglicherweise nicht verfügbar.
		</p>
	</section>

	<section id="empfaenger">
		<h2>5. Empfänger und Auftragsbearbeiter</h2>
		<ul>
			<li>
				<strong>Hetzner Online GmbH, Deutschland/Finnland (EU)</strong> — Hosting des Serverstandorts
				(Finnland), Datenbank, verschlüsselte Backups und Betrieb der selbstgehosteten Dienste.
			</li>
			<li>
				<strong>Cloudflare, Inc. (USA/global)</strong> — CDN, DNS, TLS-Terminierung und Web-Sicherheits-/Bot-Schutz
				an der Netzwerkkante. Cloudflare kann dabei technische Verbindungsdaten wie IP-Adresse, Zeitstempel
				und Request-Metadaten verarbeiten; es gelten das Cloudflare Data Processing Addendum sowie EU-Standardvertragsklauseln
				bzw. das EU-/CH-US Data Privacy Framework.
			</li>
			<li>
				<strong>Selbstgehostete Komponenten</strong> — Zitadel (Anmeldung), OpenBao (Geheimnisverwaltung),
				OpenSearch (Suche), Valkey (Cache/Ratenbegrenzung) und SeaweedFS (Medienspeicher) werden auf demselben
				von uns kontrollierten Server betrieben. Mediene werden im Speicher mit PSL2 v2 (XChaCha20-Poly1305)
				verschlüsselt und nur über authentifizierte Backend-Routen ausgeliefert.
			</li>
			<li>
				<strong>GitHub</strong> — nur Quellcode, CI und Release-Dateien; über GitHub werden keine Lern-
				oder Kontodaten verarbeitet.
			</li>
		</ul>
		<p>
			Es werden keine Daten an Werbenetzwerke, Analyseanbieter, Zahlungsdienstleister oder
			E-Mail-Marketingdienste weitergegeben.
		</p>
	</section>

	<section id="ausland">
		<h2>6. Datenübermittlung ins Ausland</h2>
		<p>
			Unsere Server und Backups befinden sich in der EU (Finnland). Die Schweiz anerkennt die EU/den
			EWR als angemessene Rechtsordnung an; umgekehrt besteht ein EU-Angemessenheitsbeschluss für
			die Schweiz. Für Cloudflare als global tätigen Anbieter stützen wir uns auf die vertraglichen
			Garantien des Cloudflare-DPA (EU-Standardvertragsklauseln mit Schweiz-Ergänzung bzw. EU-/CH-US
			Data Privacy Framework). Technische Verbindungsdaten können durch das globale Edge-Netz von
			Cloudflare in weiteren Ländern verarbeitet werden.
		</p>
	</section>

	<section id="aufbewahrung">
		<h2>7. Aufbewahrung und Löschung</h2>
		<ul>
			<li>
				<strong>Konto- und Lerndaten:</strong> bis du dein Konto löschst oder der Zweck entfällt. Die
				Löschung in den Einstellungen entfernt dein Konto und alle zugehörigen Lerndaten sofort und vollständig
				durch Datenbank-Kaskaden.
			</li>
			<li>
				<strong>Backups:</strong> Tägliche Datenbank-Backups werden 7 Tage aufbewahrt und anschliessend
				automatisch gelöscht.
			</li>
			<li>
				<strong>Sitzungen und Login-Zustände:</strong> Sitzungen laufen nach 14 Tagen ab; abgelaufene
				oder widerrufene Sitzungen werden innert eines Tages bereinigt. OIDC-Zustände laufen nach 5 Minuten
				ab und werden innert einer weiteren Stunde entfernt.
			</li>
			<li>
				<strong>Lokale Daten:</strong> bleiben auf deinem Gerät, bis du sie löschst, den Cache leerst
				oder die App deinstallierst. Der flüchtige Karteikarten-Skizzenblock wird nie gespeichert.
			</li>
			<li>
				<strong>Technische Protokolle:</strong> werden nur so lange aufbewahrt, wie es für Sicherheit
				und Fehlerbehebung erforderlich ist, und regelmässig rotiert.
			</li>
		</ul>
		<p>
			Du kannst deine Daten jederzeit in den <a href="/einstellungen">Einstellungen</a> als JSON-Datei
			exportieren oder dein Konto löschen. Für die Löschung deines separaten Zitadel-Login-Kontos genügt
			eine Nachricht an die oben genannte Kontaktadresse.
		</p>
	</section>

	<section id="sicherheit">
		<h2>8. Datensicherheit</h2>
		<p>
			Wir schützen deine Daten mit technischen und organisatorischen Massnahmen: TLS 1.3 für alle
			Verbindungen, HttpOnly-/Secure-Sitzungscookies mit SameSite-Schutz, CSRF-Schutz, gehashte
			Sitzungs-Token, rollenbasierte Zugriffskontrolle, verschlüsselte Medien (PSL2 v2), private
			Netzwerkisolation und gehärtete Container. Kein System ist absolut sicher; bei einem
			Datenmissbrauch informieren wir betroffene Personen und die zuständige Aufsichtsbehörde, wo
			gesetzlich erforderlich.
		</p>
	</section>

	<section id="minderjaehrige">
		<h2>9. Minderjährige</h2>
		<p>
			Passerelle 2027 richtet sich an Personen ab 16 Jahren oder an Minderjährige, die die
			Einwilligung ihrer gesetzlichen Vertretung haben. Bei der ersten Anmeldung bestätigst du
			entsprechend, dass du mindestens 16 Jahre alt bist oder diese Einwilligung besitzt. Nach
			Schweizer Recht beurteilt sich die Urteilsfähigkeit Minderjähriger nach Art. 16 ZGB; wo diese
			fehlt, ist die Zustimmung der gesetzlichen Vertretung erforderlich. Wir bearbeiten wissentlich
			keine Daten von Kindern unter 13 Jahren; wende dich an die Kontaktadresse, falls du vermutest,
			dass ein solches Konto besteht.
		</p>
	</section>

	<section id="rechte">
		<h2>10. Deine Rechte</h2>
		<ul>
			<li>
				<strong>Auskunft</strong> — welche Daten wir zu dir bearbeiten (Art. 25 revDSG; Art. 15 DSGVO).
			</li>
			<li>
				<strong>Berichtigung</strong> — Korrektur unrichtiger Daten (Art. 32 revDSG; Art. 16 DSGVO).
			</li>
			<li>
				<strong>Löschung</strong> — Löschung deines Kontos und deiner Lerndaten direkt in den Einstellungen
				(Art. 32 revDSG; Art. 17 DSGVO).
			</li>
			<li>
				<strong>Datenübertragbarkeit</strong> — JSON-Export deiner Daten direkt in den Einstellungen (Art.
				20 DSGVO).
			</li>
			<li>
				<strong>Einschränkung und Widerspruch</strong> — gegen die Bearbeitung aus berechtigtem Interesse
				(Art. 21 DSGVO; Art. 30 revDSG).
			</li>
			<li><strong>Widerruf einer Einwilligung</strong> — jederzeit mit Wirkung für die Zukunft.</li>
			<li>
				<strong>Beschwerde</strong> — beim Eidgenössischen Datenschutz- und Öffentlichkeitsbeauftragten
				(EDÖB), Bern, oder bei der zuständigen Aufsichtsbehörde deines Wohnsitzes in der EU/EWR.
			</li>
		</ul>
		<p>
			Wir beantworten Anfragen in der Regel innerhalb von 30 Tagen. Zur Identitätssicherung
			verlangen wir einen Nachweis, dass die Anfrage von der betroffenen Person stammt.
		</p>
	</section>

	<section id="automatisiert">
		<h2>11. Keine automatisierte Entscheidungsfindung, kein Tracking</h2>
		<p>
			Es findet keine automatisierte Entscheidungsfindung mit rechtlicher Wirkung und kein Profiling
			im Sinne von Art. 21 revDSG bzw. Art. 22 DSGVO statt. Die SM-2-Wiederholungsplanung ist eine
			deterministische Lernhilfe ohne rechtliche Wirkung. Wir setzen keine Tracking-Skripte,
			Werbe-Pixel oder produktive KI-Systeme ein, die deine Lerninhalte auswerten.
		</p>
	</section>

	<section id="aenderungen">
		<h2>12. Änderungen dieser Erklärung</h2>
		<p>
			Wir passen diese Datenschutzerklärung an, wenn sich Funktionen, Dienstleister oder Rechtslage
			ändern. Die aktuelle Version und das Datum stehen auf dieser Seite. Bei wesentlichen
			Änderungen informieren wir angemeldete Personen in der Anwendung und holen, wo erforderlich,
			eine erneute Bestätigung ein.
		</p>
	</section>
</LegalPage>
