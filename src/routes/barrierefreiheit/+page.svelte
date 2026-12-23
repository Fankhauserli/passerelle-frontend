<script lang="ts">
	import LegalPage from '$lib/components/LegalPage.svelte';
	import { LEGAL_EMAIL, LEGAL_SITE } from '$lib/legal/config';

	const toc = [
		{ id: 'ziel', label: 'Ziel & Rechtsrahmen' },
		{ id: 'massnahmen', label: 'Umgesetzte Massnahmen' },
		{ id: 'grenzen', label: 'Bekannte Grenzen' },
		{ id: 'feedback', label: 'Barriere melden' }
	];
</script>

<LegalPage
	kicker="Rechtliches · Zugang"
	title="Barrierefreiheit"
	lede="Unser Anspruch: Passerelle 2027 soll auf Desktop, Tablet und Smartphone für möglichst alle Lernenden bedienbar sein."
	{toc}
>
	<section id="ziel">
		<h2>Ziel und Rechtsrahmen</h2>
		<p>
			Wir orientieren uns an den Web Content Accessibility Guidelines (WCAG) 2.2 Level AA und deren
			europäischer Umsetzung EN 301 549. Diese Erklärung ist eine freiwillige Transparenzangabe; sie
			behauptet keine Zertifizierung und keine abschliessende rechtliche Prüfung. Der European
			Accessibility Act (Richtlinie (EU) 2019/882) gilt für bestimmte Verbraucherdienste seit 28.
			Juni 2025; die Schweiz prüft mit der BehiG-Revision vergleichbare Pflichten für private
			Anbieter.
		</p>
	</section>

	<section id="massnahmen">
		<h2>Umgesetzte Massnahmen</h2>
		<ul>
			<li>
				Semantische Überschriften, Landmarks, Sprunglink zum Inhalt und beschriftete Formulare.
			</li>
			<li>
				Hohe Farbkontraste in hellem und dunklem Modus sowie eine eigene, kontrastgeprüfte Palette
				ohne Rot-/Gelb-Akzente.
			</li>
			<li>
				Bedienung per Tastatur, sichtbare Fokusindikatoren, Fokusfallen in Dialogen, Schliessen mit
				Escape und Rückgabe des Fokus.
			</li>
			<li>
				Touch-Ziele von mindestens 44 × 44 px auf Mobilgeräten und gut sichtbare Schaltflächen auf
				Desktop.
			</li>
			<li>
				Skalierbare Schrift (S/M/L), Responsive Layouts ohne horizontales Scrollen bei 390 px,
				reduzierte Bewegung respektiert Systemeinstellungen.
			</li>
			<li>
				Selbstgehostete Schriftarten, keine Werbe- oder Tracking-Elemente, sichere
				Markdown-/KaTeX-Darstellung.
			</li>
			<li>
				Alternativtexte für Grafiken, beschriftete Diagramme und eine schriftliche Zusammenfassung
				in den Lernansichten.
			</li>
		</ul>
	</section>

	<section id="grenzen">
		<h2>Bekannte Grenzen</h2>
		<ul>
			<li>
				Interaktive 3D-Laboransichten sind visuell und grafikbasiert; Inhalte und Aufgaben sind
				zusätzlich als Text verfügbar.
			</li>
			<li>
				Der Skizzenblock ist primär für Stift-/Zeigereingabe gedacht; die übrigen Lernfunktionen
				sind auch ohne Zeichnen nutzbar.
			</li>
			<li>
				Die Anmeldung erfolgt über die separat betriebene Zitadel-Oberfläche; deren Barrierefreiheit
				können wir nur eingeschränkt beeinflussen.
			</li>
			<li>
				Mathematische Formeln werden mit KaTeX gerendert; bei Problemen mit Screenreadern helfen die
				zusätzlichen Textbeschreibungen.
			</li>
		</ul>
	</section>

	<section id="feedback">
		<h2>Barriere melden</h2>
		<p>
			Wenn dir eine Barriere auffällt oder du Inhalte in einer anderen Form benötigst, schreibe an <a
				href={`mailto:${LEGAL_EMAIL}`}
			>
				{LEGAL_EMAIL}
			</a>
			mit Seiten-URL, Beschreibung und gerne einem Screenshot. Wir prüfen Meldungen und antworten in der
			Regel innerhalb von 30 Tagen. Die Angaben auf dieser Seite gelten für
			<strong>https://{LEGAL_SITE}</strong> und die zugehörigen Apps.
		</p>
	</section>
</LegalPage>
