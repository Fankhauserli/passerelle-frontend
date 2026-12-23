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
		{ id: 'angaben', label: 'Anbieterangaben' },
		{ id: 'kontakt', label: 'Kontakt' },
		{ id: 'hinweis', label: 'Unabhängigkeit & Haftung' },
		{ id: 'recht', label: 'Anwendbares Recht' }
	];
</script>

<LegalPage
	kicker="Rechtliches · Impressum"
	title="Impressum"
	lede="Anbieterkennzeichnung für Passerelle 2027 nach Art. 3 Abs. 1 lit. s UWG (Schweiz) und, soweit anwendbar, Art. 5 der EU-E-Commerce-Richtlinie."
	{toc}
>
	<section id="angaben">
		<h2>Anbieterangaben</h2>
		<p>
			<strong>{LEGAL_OPERATOR}</strong><br />
			{LEGAL_ADDRESS}
		</p>
		<p>
			Webangebot: <strong>https://{LEGAL_SITE}</strong><br />
			Mobile Apps: „Passerelle 2027“ (Android/iOS, Paketkennung
			<code>ch.voyagera.passerelle</code>)
		</p>
	</section>

	<section id="kontakt">
		<h2>Kontakt</h2>
		<p>
			E-Mail: <a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a>
		</p>
		<p>
			Für Datenschutzanliegen, Auskunfts-, Export- oder Löschungsanfragen nutze bitte dieselbe
			Adresse. Anfragen werden in der Regel innerhalb von 30 Tagen beantwortet.
		</p>
		{#if LEGAL_EU_REPRESENTATIVE}
			<p>EU-/EWR-Vertretung (Art. 27 DSGVO): {LEGAL_EU_REPRESENTATIVE}</p>
		{/if}
	</section>

	<section id="hinweis">
		<h2>Unabhängigkeit und Haftung für Inhalte</h2>
		<p>
			Passerelle 2027 ist ein privates, unabhängiges Lernangebot zur Vorbereitung auf die
			Ergänzungsprüfung Passerelle. Es besteht <strong>keine Verbindung</strong> zum Staatssekretariat
			für Bildung, Forschung und Innovation (SBFI), zur Schweizerischen Maturitätskommission (SMK) oder
			zu einer Prüfungs- oder Schulbehörde. Hinweise auf Prüfungstermine, Bestehensnormen oder Stoffgebiete
			erfolgen ohne Gewähr.
		</p>
		<p>
			Die Inhalte werden mit grosser Sorgfalt erstellt, jedoch ohne Gewähr für Richtigkeit,
			Vollständigkeit, Aktualität oder Prüfungserfolg. Verbindlich sind ausschliesslich die
			offiziellen Vorgaben und Verfügungen der zuständigen Behörden. Für Schäden aus der Nutzung
			gelten die Haftungsbestimmungen in den
			<a href="/nutzungsbedingungen">Nutzungsbedingungen</a>.
		</p>
		<p>
			Alle Inhalte, Marken, Grafiken und Programme sind urheberrechtlich geschützt. Die Nutzung
			erfolgt für den persönlichen Lerngebrauch im Rahmen der Nutzungsbedingungen.
		</p>
	</section>

	<section id="recht">
		<h2>Anwendbares Recht und Streitbeilegung</h2>
		<p>
			Es gilt Schweizer Recht unter Vorbehalt zwingender Schutzbestimmungen, insbesondere für
			Konsumentinnen und Konsumenten in der Schweiz und in der EU/EWR. Wir sind nicht verpflichtet
			und nicht bereit, an einem Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle
			teilzunehmen.
		</p>
		<p>
			Hinweise zu Cookies und Datenbearbeitung findest du in der
			<a href="/datenschutz">Datenschutzerklärung</a>.
		</p>
	</section>
</LegalPage>
