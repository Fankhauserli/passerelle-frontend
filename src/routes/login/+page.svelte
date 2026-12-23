<script lang="ts">
	import { page } from '$app/state';
	import { Moon, ShieldCheck, Sun } from '@lucide/svelte';
	import { sessionStore } from '$lib/auth/session.svelte';
	import { themeStore } from '$lib/stores/theme.svelte';
	import { isNativePlatform } from '$lib/config';
	import { LEGAL_DOCS } from '$lib/legal/config';

	let loading = $state(false);
	const returnTo = $derived(page.url.searchParams.get('return_to') || '/');

	async function signIn() {
		loading = true;
		await sessionStore.login(returnTo);
	}

	const route = [
		{
			label: 'Faden',
			note: 'Orientieren — ein Weg durch acht Etappen bis zur Prüfung.'
		},
		{
			label: 'Katalog',
			note: 'Verstehen — 69 Kapitel mit Lernzielen, Grafiken und Übungen.'
		},
		{
			label: 'Üben',
			note: 'Anwenden — Drill-Generator mit Skizzenblock und Lösungswegen.'
		},
		{
			label: 'Prüfen',
			note: 'Nachweisen — fünf Probetests, mündlicher Simulator, Bestehensnorm.'
		}
	];
</script>

<svelte:head>
	<title>Anmelden — Passerelle 2027</title>
</svelte:head>

<div class="login-page">
	<a class="skip-link" href="#login-main">Zum Inhalt springen</a>
	<main id="login-main" class="login-grid">
		<section class="poster" aria-labelledby="login-title">
			<header class="poster-head">
				<a href="/" class="brand" aria-label="Passerelle 2027">
					<span class="brand-name">Passerelle</span>
					<span class="brand-year">2027</span>
				</a>
				<button
					type="button"
					class="theme-btn"
					aria-label={themeStore.resolved === 'dark'
						? 'Zum hellen Modus wechseln'
						: 'Zum dunklen Modus wechseln'}
					title={themeStore.resolved === 'dark' ? 'Heller Modus' : 'Dunkler Modus'}
					aria-pressed={themeStore.resolved === 'dark'}
					onclick={() => themeStore.toggle()}
				>
					{#if themeStore.resolved === 'dark'}
						<Sun size={18} strokeWidth={1.7} />
					{:else}
						<Moon size={18} strokeWidth={1.7} />
					{/if}
				</button>
			</header>

			<div class="poster-body">
				<p class="kicker">SOMMERSESSION 2027 · SBFI / SMK</p>
				<h1 id="login-title" class="poster-title">
					Dein <em>Faden<span class="title-dot">.</span></em>
				</h1>
				<p class="poster-lede">
					69 Kapitel, 25 Audio-Podcasts, fünf Probetests und Karteikarten nach SM-2 — dein
					persönlicher Lernweg zur Ergänzungsprüfung Passerelle, ruhig und in klarer Reihenfolge.
				</p>

				<div class="route" aria-label="Dein Lernweg">
					{#each route as step (step.label)}
						<div class="route-row">
							<span class="route-name">{step.label}</span>
							<span class="route-note">{step.note}</span>
						</div>
					{/each}
				</div>
			</div>

			<footer class="poster-foot">
				<div class="stats">
					<div class="stat">
						<span class="stat-value">69</span>
						<span class="stat-label">Kapitel</span>
					</div>
					<div class="stat">
						<span class="stat-value">25</span>
						<span class="stat-label">Podcasts</span>
					</div>
					<div class="stat">
						<span class="stat-value">5</span>
						<span class="stat-label">Probetests</span>
					</div>
				</div>
				<p class="dates">
					<span>SCHRIFTLICH 09.–13. AUG 2027</span>
					<span>MÜNDLICH AB 28. AUG 2027</span>
				</p>
			</footer>
		</section>

		<section class="signin" aria-labelledby="signin-title">
			<div class="signin-inner">
				<p class="signin-kicker">ANMELDUNG · ZITADEL SSO</p>
				<h2 id="signin-title" class="signin-title">Willkommen zurück.</h2>
				<p class="signin-lede">
					Melde dich an, um deinen Faden, Kapitel-Fortschritt und Podcast-Position auf jedem Gerät
					weiterzuführen.
				</p>

				<button
					type="button"
					class="btn btn-primary signin-btn"
					disabled={loading}
					onclick={() => void signIn()}
				>
					<ShieldCheck size={17} strokeWidth={1.9} />
					<span>
						{loading
							? 'Weiterleitung zu Zitadel…'
							: isNativePlatform()
								? 'Mit Zitadel SSO anmelden (App)'
								: 'Mit Zitadel SSO anmelden'}
					</span>
					{#if !loading}
						<span class="signin-arrow" aria-hidden="true">→</span>
					{/if}
				</button>

				<p class="signin-note">
					Die Anmeldung erfolgt ausschliesslich über OpenID Connect (PKCE S256). Es werden keine
					Passwörter in dieser Anwendung gespeichert. Dein Lernstand bleibt auf diesem Gerät und in
					deinem Konto erhalten.
				</p>

				<dl class="signin-dates">
					<div>
						<dt>Schriftliche Prüfungen</dt>
						<dd>09.–13.08.2027</dd>
					</div>
					<div>
						<dt>Mündliche Prüfungen</dt>
						<dd>28.08.–04.09.2027</dd>
					</div>
				</dl>
			</div>
			<footer class="signin-foot-wrap">
				<p class="signin-foot">Passerelle 2027 · Vorbereitung auf die Ergänzungsprüfung</p>
				<nav class="login-legal" aria-label="Rechtliches">
					{#each LEGAL_DOCS as doc (doc.href)}
						<a href={doc.href}>{doc.label}</a>
					{/each}
				</nav>
				<p class="signin-foot">Nur essenzielle Cookies · Keine Tracker</p>
			</footer>
		</section>
	</main>
</div>

<style>
	.login-page {
		min-height: 100vh;
		background-color: var(--bg);
		color: var(--fg);
	}

	.login-grid {
		display: grid;
		grid-template-columns: minmax(0, 1.08fr) minmax(0, 0.92fr);
		min-height: 100vh;
	}

	.poster {
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		gap: 28px;
		min-width: 0;
		background-color: var(--bg);
		padding: 26px clamp(28px, 4.4vw, 76px) 34px;
	}

	.poster-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
	}

	.brand {
		display: inline-flex;
		align-items: baseline;
		gap: 9px;
		color: var(--fg);
		text-decoration: none;
		min-height: 44px;
	}

	.brand-name {
		font-family: var(--font-display);
		font-size: 25px;
		font-weight: 560;
		letter-spacing: -0.02em;
	}

	.brand-year {
		font-family: var(--font-mono);
		font-size: 9px;
		letter-spacing: 0.08em;
		color: var(--fg-secondary);
	}

	.theme-btn {
		display: inline-grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border: 1px solid var(--border-strong);
		background: transparent;
		color: var(--fg-secondary);
		cursor: pointer;
		transition:
			background-color var(--dur-fast) var(--ease-out),
			color var(--dur-fast) var(--ease-out);
	}

	.theme-btn:hover {
		background-color: var(--surface-sunken);
		color: var(--fg);
	}

	.poster-body {
		margin: auto 0;
	}

	.kicker {
		font-family: var(--font-mono);
		font-size: 10px;
		letter-spacing: 0.05em;
		color: var(--fg-secondary);
		margin: 0 0 20px;
	}

	.poster-title {
		font-family: var(--font-display);
		font-weight: 520;
		font-size: clamp(4rem, 7vw, 6.25rem);
		line-height: 0.86;
		letter-spacing: -0.045em;
		color: var(--fg);
		margin: 0 0 20px;
	}

	.poster-title em {
		display: block;
		font-style: italic;
		font-weight: 400;
	}

	.title-dot {
		color: var(--accent-2);
		font-style: normal;
	}

	.poster-lede {
		font-family: var(--font-display);
		font-size: 20px;
		line-height: 1.38;
		color: var(--fg-secondary);
		max-width: 38ch;
		margin: 0 0 28px;
	}

	.route {
		max-width: 460px;
	}

	.route-row {
		display: flex;
		align-items: baseline;
		gap: 18px;
		padding: 8px 0;
	}

	.route-name {
		font-family: var(--font-display);
		font-weight: 560;
		font-size: 19px;
		letter-spacing: -0.018em;
		color: var(--fg);
		flex-shrink: 0;
		width: 74px;
	}

	.route-note {
		font-size: 12.5px;
		line-height: 1.5;
		color: var(--fg-secondary);
	}

	.poster-foot {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: 18px 28px;
	}

	.stats {
		display: flex;
		gap: clamp(20px, 3vw, 40px);
	}

	.stat {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.stat-value {
		font-family: var(--font-display);
		font-weight: 520;
		font-size: 34px;
		line-height: 1;
		letter-spacing: -0.03em;
		color: var(--fg);
		font-variant-numeric: tabular-nums;
	}

	.stat-label {
		font-family: var(--font-mono);
		font-size: 9px;
		letter-spacing: 0.04em;
		color: var(--fg-secondary);
	}

	.dates {
		display: flex;
		flex-direction: column;
		gap: 2px;
		font-family: var(--font-mono);
		font-size: 8.5px;
		line-height: 1.7;
		color: var(--fg-secondary);
		margin: 0;
		text-align: right;
	}

	.signin {
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		gap: 24px;
		min-width: 0;
		background-color: var(--surface);
		padding: clamp(28px, 5vw, 72px);
	}

	.signin-inner {
		width: 100%;
		max-width: 460px;
		margin: auto 0;
	}

	.signin-kicker {
		font-family: var(--font-mono);
		font-size: 10px;
		letter-spacing: 0.05em;
		color: var(--accent-2);
		margin: 0 0 10px;
	}

	.signin-title {
		font-family: var(--font-display);
		font-weight: 520;
		font-size: clamp(2.4rem, 4vw, 3.25rem);
		letter-spacing: -0.035em;
		line-height: 1.02;
		color: var(--fg);
		margin: 0 0 12px;
	}

	.signin-lede {
		font-size: 14.5px;
		line-height: 1.6;
		color: var(--fg-secondary);
		max-width: 40ch;
		margin: 0 0 28px;
	}

	.signin-btn {
		width: 100%;
		justify-content: flex-start;
		padding: 1rem 1.15rem;
		font-size: 0.9rem;
	}

	.signin-btn span:first-of-type {
		flex: 1;
		text-align: left;
	}

	.signin-arrow {
		font-family: var(--font-mono);
		font-weight: 400;
		opacity: 0.8;
	}

	.signin-note {
		margin: 18px 0 0;
		font-size: 11.5px;
		line-height: 1.65;
		color: var(--fg-secondary);
	}

	.signin-dates {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 16px;
		margin: 28px 0 0;
		padding-top: 18px;
		border-top: 1px solid var(--border);
	}

	.signin-dates dt {
		font-family: var(--font-mono);
		font-size: 9px;
		letter-spacing: 0.03em;
		color: var(--fg-secondary);
	}

	.signin-dates dd {
		font-family: var(--font-display);
		font-size: 17px;
		font-weight: 540;
		letter-spacing: -0.015em;
		color: var(--fg);
		margin: 4px 0 0;
	}

	.signin-foot-wrap {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 4px 16px;
		margin-top: 18px;
	}

	.signin-foot {
		font-family: var(--font-mono);
		font-size: 8.5px;
		letter-spacing: 0.03em;
		color: var(--fg-secondary);
		margin: 0;
	}

	.login-legal {
		display: flex;
		flex-wrap: wrap;
		gap: 0 12px;
	}

	.login-legal a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-family: var(--font-mono);
		font-size: 9px;
		color: var(--fg-secondary);
		text-decoration: none;
	}

	.login-legal a:hover {
		color: var(--fg);
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	@media (max-width: 900px) {
		.login-grid {
			grid-template-columns: minmax(0, 1fr);
			min-height: 0;
		}

		.poster {
			padding: 16px 20px 30px;
			gap: 20px;
		}

		.poster-body {
			margin: 14px 0 0;
		}

		.poster-title {
			font-size: 68px;
			margin-bottom: 16px;
		}

		.poster-lede {
			font-size: 18px;
			margin-bottom: 20px;
		}

		.route-row {
			gap: 12px;
			padding: 6px 0;
		}

		.route-name {
			font-size: 17px;
			width: 66px;
		}

		.poster-foot {
			flex-direction: column;
			align-items: flex-start;
			gap: 14px;
		}

		.dates {
			text-align: left;
		}

		.signin {
			padding: 30px 20px 36px;
			min-height: 0;
		}

		.signin-inner {
			margin: 0;
		}
	}
</style>
