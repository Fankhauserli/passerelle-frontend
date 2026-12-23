<script lang="ts">
	import './layout.css';
	import '$lib/styles/legal.css';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import {
		Box,
		Calendar,
		ChevronDown,
		Headphones,
		Moon,
		Search,
		Sun,
		Wrench,
		X
	} from '@lucide/svelte';
	import { Haptics, ImpactStyle } from '@capacitor/haptics';
	import { themeStore } from '$lib/stores/theme.svelte';
	import { sessionStore } from '$lib/auth/session.svelte';
	import { playerStore } from '$lib/stores/player.svelte';
	import { uiStore } from '$lib/stores/ui.svelte';
	import { gamificationStore } from '$lib/stores/gamification.svelte';
	import { isNativePlatform } from '$lib/config';
	import { registerServiceWorker } from '$lib/api/offline';
	import AudioPlayerBar from '$lib/components/AudioPlayerBar.svelte';
	import CommandPalette from '$lib/components/CommandPalette.svelte';
	import LightboxModal from '$lib/components/LightboxModal.svelte';
	import FocusTimer from '$lib/components/FocusTimer.svelte';
	import LegalConsentGate from '$lib/components/LegalConsentGate.svelte';
	import { LEGAL_DOCS } from '$lib/legal/config';

	let { children } = $props();

	const primaryLinks = [
		{ href: '/', label: 'Faden' },
		{ href: '/faecher', label: 'Katalog' },
		{ href: '/ueben', label: 'Üben' },
		{ href: '/probetests', label: 'Prüfen' }
	];

	const workshopItems = [
		{
			href: '/labore',
			label: '3D-Labore',
			note: 'Modelle & Simulationen',
			icon: Box
		},
		{
			href: '/podcasts',
			label: 'Podcasts',
			note: 'Lernfolgen zum Hören',
			icon: Headphones
		},
		{
			href: '/zeitplan',
			label: 'Zeitplan',
			note: 'Wochen bis zur Prüfung',
			icon: Calendar
		},
		{
			href: '/werkzeuge',
			label: 'Werkzeuge',
			note: 'Karten, Fehler, Skizzen',
			icon: Wrench
		}
	];

	const werkzeugTabs = [
		{ href: '/werkzeuge?tab=karten', label: 'Karteikarten' },
		{ href: '/werkzeuge?tab=fehler', label: 'Fehlerprotokoll' },
		{ href: '/werkzeuge?tab=grafiken', label: 'Grafiken-Atlas' },
		{ href: '/werkzeuge?tab=skizzen', label: 'Skizzenblock' }
	];

	let werkstattOpen = $state(false);
	let werkstattTrigger = $state<HTMLButtonElement | null>(null);

	const LEGAL_ROUTES: string[] = LEGAL_DOCS.map((doc) => doc.href);
	const isLoginRoute = $derived(page.url.pathname === '/login');
	const isLegalRoute = $derived(LEGAL_ROUTES.includes(page.url.pathname));
	const isChapterRoute = $derived(page.url.pathname.startsWith('/kapitel/'));
	const currentPath = $derived(page.url.pathname);
	const hideChrome = $derived(uiStore.focusMode && isChapterRoute);
	const gamification = $derived(gamificationStore.guided?.gamification ?? null);
	const showHud = $derived(!isLoginRoute && Boolean(sessionStore.user) && gamification !== null);

	const xpPct = $derived(
		gamification && gamification.next_level_xp > 0
			? Math.min(100, Math.max(0, (gamification.total_xp / gamification.next_level_xp) * 100))
			: 0
	);
	const desktopStreakLabel = $derived(
		gamification
			? gamification.current_streak > 0
				? `+ ${gamification.current_streak} ${gamification.current_streak === 1 ? 'Tag' : 'Tage'} Serie`
				: 'Serie startet heute'
			: ''
	);
	const compactStreakLabel = $derived(
		gamification
			? `${gamification.current_streak} ${gamification.current_streak === 1 ? 'Tag' : 'Tage'} Serie`
			: ''
	);

	const initials = $derived.by(() => {
		const raw = (sessionStore.user?.display_name || sessionStore.user?.email || '').trim();
		if (!raw) return 'P';
		const parts = raw.split(/[\s._-]+/).filter(Boolean);
		if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
		return raw.slice(0, 2).toUpperCase();
	});

	const userLabel = $derived(
		sessionStore.user?.display_name || sessionStore.user?.email || 'Profil & Einstellungen'
	);

	$effect(() => {
		if (!isChapterRoute && uiStore.focusMode) {
			uiStore.focusMode = false;
		}
	});

	$effect(() => {
		// Close the Werkstatt strip whenever the route changes.
		if (currentPath) werkstattOpen = false;
	});

	$effect(() => {
		themeStore.init();
		uiStore.initPreferences();
		void registerServiceWorker();
		if (!isLoginRoute && !isLegalRoute) {
			void sessionStore.init();
		}
	});

	$effect(() => {
		// The dashboard loads guided data together with the dashboard payload;
		// every other screen fills the quiet top-bar HUD on its own.
		if (isLoginRoute || isLegalRoute || !sessionStore.user) return;
		if (currentPath !== '/' && !gamificationStore.guided && !gamificationStore.loading) {
			void gamificationStore.load();
		}
	});

	$effect(() => {
		if (
			!isLoginRoute &&
			!isLegalRoute &&
			!sessionStore.loading &&
			!sessionStore.user &&
			!sessionStore.error
		) {
			void goto(`/login?return_to=${encodeURIComponent(currentPath)}`, { replaceState: true });
		}
	});

	function isActive(href: string): boolean {
		if (href === '/') return currentPath === '/';
		if (href === '/faecher') {
			return (
				currentPath === '/faecher' ||
				currentPath.startsWith('/faecher/') ||
				currentPath.startsWith('/kapitel/')
			);
		}
		return currentPath === href || currentPath.startsWith(`${href}/`);
	}

	const inWorkshop = $derived(workshopItems.some((w) => isActive(w.href)));

	async function tapHaptic() {
		if (isNativePlatform()) {
			try {
				await Haptics.impact({ style: ImpactStyle.Light });
			} catch {
				// Optional
			}
		}
	}

	function toggleWerkstatt() {
		werkstattOpen = !werkstattOpen;
		void tapHaptic();
	}

	function closeWerkstatt(returnFocus = false) {
		werkstattOpen = false;
		if (returnFocus) werkstattTrigger?.focus();
	}

	function handleWindowKey(e: KeyboardEvent) {
		if (e.key === 'Escape' && werkstattOpen) {
			closeWerkstatt(true);
		}
	}
</script>

<svelte:window onkeydown={handleWindowKey} />

<svelte:head>
	<title>Passerelle 2027 — Dein Faden</title>
</svelte:head>

{#if isLoginRoute}
	<div class="min-h-screen bg-[var(--bg)] text-[var(--fg)]">
		{@render children()}
	</div>
{:else if isLegalRoute}
	<div class="min-h-screen bg-[var(--bg)] text-[var(--fg)]">
		<a class="skip-link" href="#main-content">Zum Inhalt springen</a>
		<header class="legal-bar">
			<a href={sessionStore.user ? '/' : '/login'} class="legal-brand" aria-label="Passerelle 2027">
				<b>Passerelle</b>
				<span>2027</span>
			</a>
			<nav class="legal-nav" aria-label="Rechtliches">
				{#each LEGAL_DOCS as doc (doc.href)}
					<a href={doc.href} aria-current={currentPath === doc.href ? 'page' : undefined}>
						{doc.label}
					</a>
				{/each}
			</nav>
			<div class="legal-bar-tools">
				<button
					type="button"
					class="legal-bar-action"
					aria-label={themeStore.resolved === 'dark'
						? 'Zum hellen Modus wechseln'
						: 'Zum dunklen Modus wechseln'}
					title={themeStore.resolved === 'dark' ? 'Heller Modus' : 'Dunkler Modus'}
					aria-pressed={themeStore.resolved === 'dark'}
					onclick={() => themeStore.toggle()}
				>
					{#if themeStore.resolved === 'dark'}
						<Sun size={17} strokeWidth={1.7} />
					{:else}
						<Moon size={17} strokeWidth={1.7} />
					{/if}
				</button>
				<a class="legal-bar-action" href={sessionStore.user ? '/' : '/login'}>
					{sessionStore.user ? 'Zur App' : 'Anmelden'}
				</a>
			</div>
		</header>
		<main id="main-content">
			{@render children()}
		</main>
		<footer class="legal-foot">
			<span>
				© 2027 Passerelle 2027 · Privates, unabhängiges Lernangebot (kein SBFI-/SMK-Angebot)
			</span>
			<nav aria-label="Rechtliches Footer">
				{#each LEGAL_DOCS as doc (doc.href)}
					<a href={doc.href}>{doc.label}</a>
				{/each}
			</nav>
			<span>Nur essenzielle Cookies · Keine Tracker</span>
		</footer>
	</div>
{:else}
	<div class="app-shell min-h-screen bg-[var(--bg)] text-[var(--fg)]">
		<a class="skip-link" href="#main-content">Zum Inhalt springen</a>

		{#if !hideChrome}
			<header class="topbar">
				<div class="topbar-inner">
					<a
						href="/"
						class="brand"
						aria-label="Passerelle 2027 — Dein Faden"
						onclick={() => void tapHaptic()}
					>
						<span class="brand-name">Passerelle</span>
						<span class="brand-year">2027</span>
					</a>

					<nav class="primary-nav" aria-label="Hauptnavigation">
						{#each primaryLinks as item (item.href)}
							{@const active = isActive(item.href)}
							<a
								href={item.href}
								class:active
								aria-current={active ? 'page' : undefined}
								onclick={() => {
									werkstattOpen = false;
									void tapHaptic();
								}}
							>
								{item.label}
							</a>
						{/each}
						<button
							bind:this={werkstattTrigger}
							type="button"
							class="nav-menu-btn"
							class:active={inWorkshop || werkstattOpen}
							aria-expanded={werkstattOpen}
							aria-controls="werkstatt-panel"
							aria-haspopup="true"
							onclick={toggleWerkstatt}
						>
							Werkstatt
							<ChevronDown
								size={13}
								strokeWidth={1.8}
								class={`transition-transform ${werkstattOpen ? 'rotate-180' : ''}`}
							/>
						</button>
					</nav>

					<div class="hud">
						{#if showHud && gamification}
							<div class="hud-level">
								<small>STUFE {gamification.level}</small>
								<b>
									{gamification.level_title}
									<i>{desktopStreakLabel}</i>
								</b>
							</div>
							<span class="hud-compact">
								<span class="sr-only">
									Stufe {gamification.level} · {gamification.level_title} · {compactStreakLabel}
								</span>
								<small aria-hidden="true">Stufe {gamification.level}</small>
								<b aria-hidden="true">{gamification.level_title}</b>
								<i aria-hidden="true">{compactStreakLabel}</i>
							</span>
							<div
								class="hud-xp"
								role="meter"
								aria-label={`Stufe ${gamification.level} · ${gamification.total_xp} von ${gamification.next_level_xp} XP`}
								aria-valuemin={0}
								aria-valuemax={gamification.next_level_xp}
								aria-valuenow={Math.min(gamification.total_xp, gamification.next_level_xp)}
							>
								<span>
									<i>{gamification.total_xp} XP</i>
									<i>{gamification.next_level_xp} XP</i>
								</span>
								<div class="hud-xp-track" aria-hidden="true">
									<b style={`transform: scaleX(${(xpPct / 100).toFixed(4)})`}></b>
								</div>
							</div>
						{/if}

						<div class="topbar-timer">
							<FocusTimer compact tone="topbar" align="right" />
						</div>

						<button
							type="button"
							class="icon-btn"
							aria-label="Suche öffnen"
							title="Suchen (⌘K)"
							onclick={() => uiStore.openCommand()}
						>
							<Search size={18} strokeWidth={1.7} />
						</button>

						<button
							type="button"
							class="icon-btn"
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

						{#if sessionStore.user}
							<a
								href="/einstellungen"
								class="avatar"
								aria-label={`Einstellungen · ${userLabel}`}
								title={userLabel}
								onclick={() => void tapHaptic()}
							>
								<span aria-hidden="true">{initials}</span>
							</a>
						{/if}
					</div>
					<span class="topbar-break" aria-hidden="true"></span>
				</div>

				{#if werkstattOpen}
					<button
						type="button"
						tabindex="-1"
						class="menu-backdrop"
						aria-label="Werkstatt schliessen"
						onclick={() => closeWerkstatt(false)}
					></button>
					<div id="werkstatt-panel" class="werkstatt-panel">
						<div class="werkstatt-head">
							<div>
								<p class="werkstatt-kicker">Werkstatt</p>
								<p class="werkstatt-lede">
									Labore, Klang, Zeitplan und Werkzeuge — alles neben dem Faden.
								</p>
							</div>
							<button
								type="button"
								class="werkstatt-close"
								aria-label="Werkstatt schliessen"
								onclick={() => closeWerkstatt(true)}
							>
								<X size={18} strokeWidth={1.7} />
							</button>
						</div>

						<div class="werkstatt-grid">
							{#each workshopItems as item (item.href)}
								{@const Icon = item.icon}
								<a
									href={item.href}
									class="werkstatt-item"
									class:active={isActive(item.href)}
									aria-current={isActive(item.href) ? 'page' : undefined}
									onclick={() => {
										werkstattOpen = false;
										void tapHaptic();
									}}
								>
									<span class="werkstatt-item-top">
										<Icon size={16} strokeWidth={1.7} />
										<span>{item.label}</span>
									</span>
									<span class="werkstatt-note">{item.note}</span>
								</a>
							{/each}
						</div>

						<div class="werkstatt-tabs">
							<span class="werkstatt-tabs-label">Werkzeuge direkt</span>
							{#each werkzeugTabs as tab (tab.href)}
								<a href={tab.href} onclick={() => closeWerkstatt(false)}>{tab.label}</a>
							{/each}
						</div>

						<div class="werkstatt-foot">
							<a href="/einstellungen" onclick={() => closeWerkstatt(false)}>
								Einstellungen &amp; Profil
							</a>
							<div class="werkstatt-timer">
								<span>Fokus-Timer</span>
								<FocusTimer tone="default" align="left" />
							</div>
						</div>
					</div>
				{/if}
			</header>
		{/if}

		<main
			id="main-content"
			class="app-main"
			class:has-player={Boolean(playerStore.track)}
			inert={werkstattOpen}
		>
			{@render children()}
		</main>

		<AudioPlayerBar />
		<CommandPalette />
		<LightboxModal />
		<LegalConsentGate />

		<!-- Toast Notifications -->
		{#if uiStore.toasts.length > 0}
			<div
				class="pointer-events-none fixed right-3 bottom-20 left-3 z-50 flex flex-col items-end gap-2 sm:left-auto md:bottom-6"
				aria-live="polite"
			>
				{#each uiStore.toasts as t (t.id)}
					<div
						class={`pointer-events-auto border-l-2 px-3.5 py-2 text-xs font-medium ${
							t.tone === 'error'
								? 'border-[var(--danger)] bg-[var(--danger-soft)] text-[var(--fg)]'
								: t.tone === 'success'
									? 'border-[var(--success)] bg-[var(--success-soft)] text-[var(--fg)]'
									: 'border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--fg)]'
						}`}
					>
						{t.message}
					</div>
				{/each}
			</div>
		{/if}
	</div>
{/if}

<style>
	.topbar {
		position: relative;
		z-index: 40;
		background-color: var(--topbar-bg);
		color: var(--topbar-fg);
	}

	.topbar-inner {
		display: flex;
		align-items: center;
		gap: clamp(20px, 3vw, 42px);
		min-height: 76px;
		padding: 0 clamp(20px, 2.4vw, 34px);
	}

	.brand {
		display: inline-flex;
		align-items: baseline;
		gap: 9px;
		min-width: 192px;
		flex-shrink: 0;
		color: var(--topbar-fg);
		text-decoration: none;
	}

	.brand-name {
		font-family: var(--font-display);
		font-size: 25px;
		font-weight: 560;
		letter-spacing: -0.02em;
		line-height: 1;
	}

	.brand-year {
		font-family: var(--font-mono);
		font-size: 9px;
		letter-spacing: 0.08em;
		color: var(--topbar-soft);
	}

	.primary-nav {
		display: flex;
		align-items: center;
		gap: clamp(14px, 2.2vw, 28px);
		min-width: 0;
	}

	.primary-nav a,
	.nav-menu-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 4px;
		min-height: 44px;
		min-width: 44px;
		padding: 0.6rem 0;
		border: 0;
		background: transparent;
		color: var(--topbar-muted);
		font-family: var(--font-sans);
		font-size: 13.5px;
		font-weight: 400;
		line-height: 1.2;
		text-decoration: none;
		white-space: nowrap;
		cursor: pointer;
		transition: color var(--dur-fast) var(--ease-out);
	}

	.primary-nav a:hover,
	.nav-menu-btn:hover,
	.primary-nav a:focus-visible,
	.nav-menu-btn:focus-visible {
		color: var(--topbar-fg);
	}

	.primary-nav a.active,
	.nav-menu-btn.active {
		color: var(--topbar-fg);
		font-weight: 600;
	}

	.primary-nav a:focus-visible,
	.nav-menu-btn:focus-visible {
		outline: 2px solid var(--topbar-fg);
		outline-offset: 4px;
	}

	.hud {
		margin-left: auto;
		display: flex;
		align-items: center;
		gap: clamp(6px, 1.4vw, 22px);
		min-width: 0;
	}

	.hud-level {
		display: flex;
		flex-direction: column;
		line-height: 1.2;
		white-space: nowrap;
	}

	.hud-level small {
		font-family: var(--font-mono);
		font-size: 8.5px;
		letter-spacing: 0.05em;
		color: var(--topbar-muted);
	}

	.hud-level b {
		font-family: var(--font-display);
		font-weight: 500;
		font-size: 16px;
		letter-spacing: -0.01em;
		color: var(--topbar-fg);
	}

	.hud-level b i {
		font-style: normal;
		font-family: var(--font-sans);
		font-size: 11px;
		font-weight: 500;
		color: var(--topbar-soft);
		margin-left: 5px;
	}

	.hud-compact {
		display: none;
		flex-direction: column;
		justify-content: center;
		flex-shrink: 0;
		line-height: 1.06;
		white-space: nowrap;
	}

	.hud-compact small {
		font-family: var(--font-mono);
		font-size: 8.5px;
		letter-spacing: 0.05em;
		color: var(--topbar-muted);
	}

	.hud-compact b {
		font-family: var(--font-display);
		font-weight: 500;
		font-size: 13.5px;
		letter-spacing: -0.01em;
		color: var(--topbar-fg);
	}

	.hud-compact i {
		font-style: normal;
		font-family: var(--font-sans);
		font-size: 9.5px;
		font-weight: 500;
		color: var(--topbar-soft);
	}

	.topbar-break {
		display: none;
	}

	.hud-xp {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 128px;
	}

	.hud-xp > span {
		display: flex;
		justify-content: space-between;
		font-family: var(--font-mono);
		font-size: 8.5px;
		letter-spacing: 0.02em;
		color: var(--topbar-soft);
	}

	.hud-xp > span i {
		font-style: normal;
	}

	.hud-xp-track {
		height: 3px;
		width: 128px;
		background-color: var(--topbar-track);
		overflow: hidden;
	}

	.hud-xp-track b {
		display: block;
		height: 100%;
		width: 100%;
		background-color: var(--topbar-track-fill);
		transform-origin: left center;
		transition: transform var(--dur-base) var(--ease-out);
	}

	.topbar-timer {
		display: flex;
		align-items: center;
	}

	.icon-btn {
		display: inline-grid;
		place-items: center;
		width: 44px;
		height: 44px;
		flex-shrink: 0;
		border: 0;
		background: transparent;
		color: var(--topbar-soft);
		cursor: pointer;
		transition:
			background-color var(--dur-fast) var(--ease-out),
			color var(--dur-fast) var(--ease-out);
	}

	.icon-btn:hover {
		background-color: rgba(255, 255, 255, 0.07);
		color: var(--topbar-fg);
	}

	.icon-btn:focus-visible {
		outline: 2px solid var(--topbar-fg);
		outline-offset: -2px;
	}

	.avatar {
		display: inline-grid;
		place-items: center;
		width: 44px;
		height: 44px;
		flex-shrink: 0;
		text-decoration: none;
	}

	.avatar span {
		display: grid;
		place-items: center;
		width: 34px;
		height: 34px;
		border-radius: 50%;
		border: 1px solid var(--topbar-avatar-border);
		font-family: var(--font-display);
		font-size: 13px;
		letter-spacing: 0.01em;
		color: var(--topbar-soft);
		transition:
			border-color var(--dur-fast) var(--ease-out),
			color var(--dur-fast) var(--ease-out);
	}

	.avatar:hover span {
		border-color: var(--topbar-fg);
		color: var(--topbar-fg);
	}

	.avatar:focus-visible {
		outline: 2px solid var(--topbar-fg);
		outline-offset: -2px;
	}

	.menu-backdrop {
		position: fixed;
		inset: 0;
		z-index: 30;
		cursor: default;
		background: transparent;
		border: 0;
	}

	.werkstatt-panel {
		position: absolute;
		top: 100%;
		right: 0;
		left: 0;
		z-index: 50;
		background-color: var(--surface);
		color: var(--fg);
		border-bottom: 1px solid var(--border-strong);
		padding: 22px var(--pad-x) 20px;
		box-shadow: var(--shadow-floating);
	}

	.werkstatt-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16px;
		margin-bottom: 14px;
	}

	.werkstatt-kicker {
		font-family: var(--font-mono);
		font-size: 10px;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--accent-2);
		margin: 0;
	}

	.werkstatt-lede {
		font-family: var(--font-display);
		font-style: italic;
		font-size: 16px;
		color: var(--fg-secondary);
		margin: 2px 0 0;
	}

	.werkstatt-close {
		display: inline-grid;
		place-items: center;
		width: 44px;
		height: 44px;
		flex-shrink: 0;
		border: 0;
		background: transparent;
		color: var(--fg-secondary);
		cursor: pointer;
	}

	.werkstatt-close:hover {
		background-color: var(--surface-sunken);
		color: var(--fg);
	}

	.werkstatt-grid {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		border-top: 1px solid var(--border);
	}

	.werkstatt-item {
		display: flex;
		flex-direction: column;
		gap: 5px;
		min-height: 72px;
		padding: 14px 16px 12px 0;
		color: var(--fg);
		text-decoration: none;
		border-bottom: 1px solid var(--border);
		transition: background-color var(--dur-fast) var(--ease-out);
	}

	.werkstatt-item:hover {
		background-color: var(--surface-sunken);
	}

	.werkstatt-item.active .werkstatt-item-top span {
		text-decoration: underline;
		text-decoration-color: var(--accent-2);
		text-underline-offset: 4px;
	}

	.werkstatt-item-top {
		display: flex;
		align-items: center;
		gap: 8px;
		font-family: var(--font-display);
		font-size: 22px;
		font-weight: 540;
		letter-spacing: -0.02em;
		line-height: 1.1;
	}

	.werkstatt-item-top :global(svg) {
		color: var(--accent-2);
		flex-shrink: 0;
	}

	.werkstatt-note {
		font-size: 12px;
		color: var(--fg-secondary);
	}

	.werkstatt-tabs {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px 16px;
		padding: 12px 0 4px;
	}

	.werkstatt-tabs-label {
		font-family: var(--font-mono);
		font-size: 9.5px;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--fg-secondary);
		margin-right: 4px;
	}

	.werkstatt-tabs a {
		font-size: 12px;
		color: var(--fg-secondary);
		text-decoration: none;
		transition: color var(--dur-fast) var(--ease-out);
	}

	.werkstatt-tabs a:hover {
		color: var(--fg);
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.werkstatt-foot {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 10px 18px;
		margin-top: 10px;
		padding-top: 12px;
		border-top: 1px solid var(--border);
		font-size: 12px;
	}

	.werkstatt-foot > a {
		color: var(--fg-secondary);
		text-decoration: none;
	}

	.werkstatt-foot > a:hover {
		color: var(--fg);
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.werkstatt-timer {
		display: none;
		align-items: center;
		gap: 10px;
		font-size: 12px;
		color: var(--fg-secondary);
	}

	.app-main.has-player {
		padding-bottom: calc(var(--player-bar-h) + 1.5rem);
	}

	@media (max-width: 1320px) {
		.brand {
			min-width: 0;
		}

		.topbar-inner {
			gap: 20px;
		}

		.hud-level {
			display: none;
		}

		.hud-compact {
			display: flex;
		}

		.hud {
			gap: 10px;
		}
	}

	@media (max-width: 1024px) {
		.topbar-timer {
			display: none;
		}
	}

	@media (max-width: 900px) {
		.topbar-timer {
			display: none;
		}

		.topbar-inner {
			flex-wrap: wrap;
			gap: 0;
			min-height: 0;
			padding: 6px 14px 0;
			padding-top: calc(6px + env(safe-area-inset-top));
		}

		.brand {
			order: 1;
			min-height: 44px;
			align-items: center;
		}

		.brand-name {
			font-size: 21px;
		}

		.brand-year {
			display: none;
		}

		.hud {
			display: contents;
		}

		.hud-xp {
			order: 2;
			margin-left: auto;
			min-width: 68px;
			width: 68px;
			margin-right: 4px;
		}

		.hud-xp > span {
			font-size: 7.5px;
		}

		.hud-xp-track {
			width: 68px;
		}

		.icon-btn {
			order: 3;
			width: 44px;
			height: 44px;
		}

		.avatar {
			order: 3;
		}

		.topbar-break {
			display: block;
			order: 4;
			flex: 0 0 100%;
			width: 100%;
			height: 0;
		}

		.primary-nav {
			order: 5;
			flex: 1 1 auto;
			width: auto;
			min-width: 0;
			gap: clamp(6px, 2.2vw, 12px);
			padding-bottom: 2px;
		}

		.hud-compact {
			order: 6;
			margin-left: auto;
			padding-left: 8px;
		}

		.hud-compact small {
			font-size: 8px;
		}

		.hud-compact b {
			font-size: 12.5px;
		}

		.hud-compact i {
			font-size: 9px;
		}

		.primary-nav a,
		.nav-menu-btn {
			font-size: 13px;
			padding: 0.35rem 0;
		}

		.werkstatt-panel {
			padding: 16px 14px 14px;
			box-shadow: none;
		}

		.werkstatt-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			column-gap: 14px;
		}

		.werkstatt-item {
			padding: 12px 8px 10px 0;
			min-height: 64px;
		}

		.werkstatt-item-top {
			font-size: 19px;
		}

		.werkstatt-note {
			font-size: 11px;
		}

		.werkstatt-timer {
			display: flex;
		}

		.app-main.has-player {
			padding-bottom: calc(var(--player-bar-h) + 0.75rem + env(safe-area-inset-bottom));
		}
	}

	@media (max-width: 379px) {
		.primary-nav {
			gap: 4px;
		}

		.primary-nav a,
		.nav-menu-btn {
			font-size: 12px;
		}
	}

	@media (max-width: 340px) {
		.primary-nav {
			gap: 0;
		}

		.primary-nav a,
		.nav-menu-btn {
			font-size: 11.5px;
		}

		.brand-name {
			font-size: 19px;
		}

		.hud-compact {
			padding-left: 0;
		}

		.hud-compact b {
			font-size: 11.5px;
		}

		.hud-compact small,
		.hud-compact i {
			font-size: 8px;
		}
	}
</style>
