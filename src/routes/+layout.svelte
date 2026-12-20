<script lang="ts">
	import './layout.css';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import {
		BookOpen,
		Box,
		Calendar,
		FileCheck,
		Headphones,
		Home,
		LayoutGrid,
		Menu,
		Moon,
		Search,
		Settings,
		Sun,
		Target,
		Wrench,
		X
	} from '@lucide/svelte';
	import { Haptics, ImpactStyle } from '@capacitor/haptics';
	import { themeStore } from '$lib/stores/theme.svelte';
	import { sessionStore } from '$lib/auth/session.svelte';
	import { playerStore } from '$lib/stores/player.svelte';
	import { uiStore } from '$lib/stores/ui.svelte';
	import { isNativePlatform } from '$lib/config';
	import { registerServiceWorker } from '$lib/api/offline';
	import AudioPlayerBar from '$lib/components/AudioPlayerBar.svelte';
	import CommandPalette from '$lib/components/CommandPalette.svelte';
	import LightboxModal from '$lib/components/LightboxModal.svelte';
	import FocusTimer from '$lib/components/FocusTimer.svelte';
	import GamificationStrip from '$lib/components/GamificationStrip.svelte';
	import { gamificationStore } from '$lib/stores/gamification.svelte';

	let { children } = $props();

	// The red thread: four stations in the order a BM learner actually works.
	const stations = [
		{ href: '/', label: 'Heute', note: 'Orientieren', icon: Home },
		{ href: '/faecher', label: 'Lernen', note: 'Fächer & Kapitel', icon: BookOpen },
		{ href: '/ueben', label: 'Üben', note: 'Drill-Generator', icon: Target },
		{ href: '/probetests', label: 'Prüfen', note: 'Probetests', icon: FileCheck }
	];

	const workshopItems = [
		{ href: '/labore', label: '3D-Labore', icon: Box },
		{ href: '/podcasts', label: 'Podcasts', icon: Headphones },
		{ href: '/zeitplan', label: 'Zeitplan', icon: Calendar },
		{ href: '/werkzeuge', label: 'Werkzeuge', icon: Wrench }
	];

	const mobileTabs = [
		{ href: '/', label: 'Heute', icon: Home },
		{ href: '/faecher', label: 'Lernen', icon: BookOpen },
		{ href: '/ueben', label: 'Üben', icon: Target },
		{ href: '/probetests', label: 'Prüfen', icon: FileCheck }
	];

	const isLoginRoute = $derived(page.url.pathname === '/login');
	const isChapterRoute = $derived(page.url.pathname.startsWith('/kapitel/'));
	const currentPath = $derived(page.url.pathname);
	const hideDesktopRail = $derived(uiStore.focusMode && isChapterRoute);

	$effect(() => {
		if (!isChapterRoute && uiStore.focusMode) {
			uiStore.focusMode = false;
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

	const stationIndex = $derived(stations.findIndex((s) => isActive(s.href)));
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

	$effect(() => {
		themeStore.init();
		uiStore.initPreferences();
		void registerServiceWorker();
		if (!isLoginRoute) {
			void sessionStore.init();
		}
	});

	$effect(() => {
		if (!isLoginRoute && !sessionStore.loading && !sessionStore.user && !sessionStore.error) {
			void goto(`/login?return_to=${encodeURIComponent(currentPath)}`, { replaceState: true });
		}
	});
</script>

<svelte:head>
	<title>Passerelle 2027 — Lernweg</title>
</svelte:head>

{#if isLoginRoute}
	<div class="min-h-screen bg-[var(--bg)] text-[var(--fg)]">
		{@render children()}
	</div>
{:else}
	<div class="min-h-screen bg-[var(--bg)] text-[var(--fg)]">
		<!-- Desktop Wayfinding Rail -->
		<aside
			class={`fixed top-0 bottom-0 left-0 z-20 hidden w-[var(--rail-left)] flex-col border-r border-[var(--border)] bg-[var(--surface)] transition-transform duration-200 md:flex ${
				hideDesktopRail ? 'md:-translate-x-full' : ''
			}`}
			aria-label="Hauptnavigation"
			aria-hidden={hideDesktopRail ? 'true' : undefined}
		>
			<div class="px-5 pt-5 pb-4">
				<a href="/" class="flex items-center gap-2.5">
					<span
						class="font-editorial flex h-8 w-8 shrink-0 items-center justify-center bg-[var(--accent)] text-base font-extrabold text-[var(--accent-fg)]"
						aria-hidden="true"
					>
						P
					</span>
					<span class="leading-none">
						<span class="font-editorial block text-[1.05rem] font-bold text-[var(--fg)]">
							Passerelle<span class="text-[var(--accent)]">.</span>
						</span>
						<span class="mt-1 block text-[11px] font-medium text-[var(--fg-muted)]">
							BM 2027 · dein Lernweg
						</span>
					</span>
				</a>
			</div>

			<div class="px-4 pb-3">
				<button
					type="button"
					class="flex w-full items-center justify-between gap-2 border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3 py-2 text-xs font-medium text-[var(--fg-muted)] transition-colors hover:border-[var(--fg)] hover:text-[var(--fg)]"
					onclick={() => uiStore.openCommand()}
				>
					<span class="flex items-center gap-2">
						<Search size={14} strokeWidth={1.8} />
						Suchen…
					</span>
					<kbd class="font-data text-[10px]">⌘K</kbd>
				</button>
			</div>

			<nav class="flex-1 overflow-y-auto px-4 pb-4" aria-label="Bereiche">
				<p class="pb-2 text-[11px] font-semibold text-[var(--fg-muted)]">Dein roter Faden</p>
				<ol class="relative ml-[11px] border-l-2 border-[var(--accent)]">
					{#each stations as item, i (item.href)}
						{@const active = isActive(item.href)}
						<li class="relative pb-1 pl-5 last:pb-0">
							<span
								class={`font-editorial absolute top-2.5 left-[-11px] flex h-[22px] w-[22px] items-center justify-center border-2 text-[11px] leading-none font-bold ${
									active
										? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
										: stationIndex >= 0 && i < stationIndex
											? 'border-[var(--accent)] bg-[var(--bg)] text-[var(--accent)]'
											: 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--fg-muted)]'
								}`}
								aria-hidden="true"
							>
								{i + 1}
							</span>
							<a
								href={item.href}
								class={`block py-2 pr-2 transition-colors ${
									active ? 'text-[var(--fg)]' : 'text-[var(--fg-secondary)] hover:text-[var(--fg)]'
								}`}
								aria-current={active ? 'page' : undefined}
							>
								<span
									class={`font-editorial block text-[15px] leading-tight ${
										active ? 'font-bold' : 'font-semibold'
									}`}
								>
									{item.label}
								</span>
								<span class="mt-0.5 block text-[11px] text-[var(--fg-muted)]">{item.note}</span>
							</a>
						</li>
					{/each}
				</ol>

				<div class="mt-5 border-t border-[var(--border)] pt-4">
					<p class="pb-1.5 text-[11px] font-semibold text-[var(--fg-muted)]">Werkstatt</p>
					<ul class="space-y-0.5">
						{#each workshopItems as item (item.href)}
							{@const Icon = item.icon}
							{@const active = isActive(item.href)}
							<li>
								<a
									href={item.href}
									class={`flex items-center gap-2.5 px-2 py-2 text-[13px] font-medium transition-colors ${
										active
											? 'bg-[var(--surface-elevated)] text-[var(--fg)]'
											: 'text-[var(--fg-secondary)] hover:bg-[var(--surface-sunken)] hover:text-[var(--fg)]'
									}`}
									aria-current={active ? 'page' : undefined}
								>
									<Icon size={15} strokeWidth={active ? 2 : 1.7} />
									{item.label}
								</a>
							</li>
						{/each}
					</ul>
				</div>
			</nav>

			<div class="space-y-2 border-t border-[var(--border)] px-4 py-3">
				{#if gamificationStore.guided}
					<div>
						<GamificationStrip state={gamificationStore.guided.gamification} compact />
					</div>
				{/if}
				<div class="flex items-center justify-between gap-2">
					<a
						href="/einstellungen"
						class="flex min-w-0 flex-1 items-center gap-2 px-1 py-1.5 text-xs text-[var(--fg-secondary)] hover:text-[var(--fg)]"
					>
						<Settings size={15} strokeWidth={1.7} />
						<span class="truncate">
							{sessionStore.user?.display_name || sessionStore.user?.email || 'Einstellungen'}
						</span>
					</a>
					<button
						type="button"
						class="inline-flex h-9 w-9 shrink-0 items-center justify-center text-[var(--fg-secondary)] hover:bg-[var(--surface-sunken)] hover:text-[var(--fg)]"
						aria-label={themeStore.resolved === 'dark'
							? 'Zum hellen Modus wechseln'
							: 'Zum dunklen Modus wechseln'}
						onclick={() => themeStore.toggle()}
					>
						{#if themeStore.resolved === 'dark'}
							<Sun size={16} strokeWidth={1.7} />
						{:else}
							<Moon size={16} strokeWidth={1.7} />
						{/if}
					</button>
				</div>
			</div>
		</aside>

		<!-- Mobile Compact Header -->
		<header
			class="sticky top-0 z-20 flex h-[var(--mobile-header-h)] items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-3 md:hidden"
			style="padding-top: env(safe-area-inset-top); height: calc(var(--mobile-header-h) + env(safe-area-inset-top));"
		>
			<a href="/" class="inline-flex min-h-[44px] items-center gap-2 md:min-h-0">
				<span
					class="font-editorial flex h-7 w-7 items-center justify-center bg-[var(--accent)] text-xs font-extrabold text-[var(--accent-fg)]"
					aria-hidden="true"
				>
					P
				</span>
				<span class="font-editorial text-base font-bold text-[var(--fg)]">Passerelle 2027</span>
			</a>
			<div class="flex items-center gap-1">
				<FocusTimer compact align="right" />
				<button
					type="button"
					class="touch-target inline-flex h-11 w-11 items-center justify-center text-[var(--fg-secondary)]"
					aria-label="Suchen"
					onclick={() => uiStore.openCommand()}
				>
					<Search size={18} strokeWidth={1.8} />
				</button>
				<button
					type="button"
					class="touch-target inline-flex h-11 w-11 items-center justify-center text-[var(--fg-secondary)]"
					aria-label="Menü öffnen"
					onclick={() => (uiStore.mobileMenuOpen = !uiStore.mobileMenuOpen)}
				>
					{#if uiStore.mobileMenuOpen}
						<X size={19} strokeWidth={1.8} />
					{:else}
						<Menu size={19} strokeWidth={1.8} />
					{/if}
				</button>
			</div>
		</header>

		<!-- Mobile Werkstatt Sheet -->
		{#if uiStore.mobileMenuOpen}
			<div
				class="fixed inset-x-0 top-[calc(var(--mobile-header-h)+env(safe-area-inset-top))] z-40 max-h-[calc(100dvh-var(--mobile-header-h))] overflow-y-auto border-b-2 border-[var(--fg)] bg-[var(--surface-elevated)] p-4 md:hidden"
				style="box-shadow: var(--shadow-floating);"
			>
				<p class="pb-2 text-[11px] font-semibold text-[var(--fg-muted)]">Werkstatt</p>
				<div class="grid grid-cols-2 gap-1.5">
					{#each workshopItems as item (item.href)}
						{@const Icon = item.icon}
						<a
							href={item.href}
							class="btn btn-secondary justify-start"
							onclick={() => (uiStore.mobileMenuOpen = false)}
						>
							<Icon size={15} strokeWidth={1.8} />
							{item.label}
						</a>
					{/each}
					<a
						href="/suche"
						class="btn btn-secondary justify-start"
						onclick={() => (uiStore.mobileMenuOpen = false)}
					>
						<Search size={15} strokeWidth={1.8} /> Suche
					</a>
					<a
						href="/einstellungen"
						class="btn btn-secondary justify-start"
						onclick={() => (uiStore.mobileMenuOpen = false)}
					>
						<Settings size={15} strokeWidth={1.8} /> Einstellungen
					</a>
				</div>
				<button
					type="button"
					class="btn btn-ghost mt-1.5 w-full justify-start border border-[var(--border)]"
					onclick={() => {
						themeStore.toggle();
						uiStore.mobileMenuOpen = false;
					}}
				>
					{#if themeStore.resolved === 'dark'}
						<Sun size={15} strokeWidth={1.8} /> Heller Modus
					{:else}
						<Moon size={15} strokeWidth={1.8} /> Dunkler Modus
					{/if}
				</button>
			</div>
		{/if}

		<!-- Main Content Area -->
		<main
			class={`min-h-screen ${hideDesktopRail ? 'md:pl-0' : 'md:pl-[var(--rail-left)]'} ${
				playerStore.track
					? 'pb-[calc(var(--mobile-tabs-h)+var(--player-bar-h)+env(safe-area-inset-bottom)+1rem)] md:pb-[calc(var(--player-bar-h)+1.5rem)]'
					: 'pb-[calc(var(--mobile-tabs-h)+env(safe-area-inset-bottom)+1rem)] md:pb-8'
			}`}
		>
			{@render children()}
		</main>

		<!-- Mobile 5-Tab Bottom Navigation Bar -->
		<nav
			class="fixed right-0 bottom-0 left-0 z-30 grid grid-cols-5 border-t border-[var(--border)] bg-[var(--surface)] md:hidden"
			style="padding-bottom: env(safe-area-inset-bottom);"
			aria-label="Mobile Navigation"
		>
			{#each mobileTabs as tab (tab.href)}
				{@const Icon = tab.icon}
				{@const active = isActive(tab.href)}
				<a
					href={tab.href}
					class={`flex min-h-[60px] flex-col items-center justify-center gap-0.5 border-t-[3px] text-[11px] font-semibold ${
						active
							? 'border-[var(--accent)] text-[var(--fg)]'
							: 'border-transparent text-[var(--fg-muted)]'
					}`}
					aria-current={active ? 'page' : undefined}
					onclick={() => void tapHaptic()}
				>
					<Icon size={19} strokeWidth={active ? 2.2 : 1.7} />
					<span>{tab.label}</span>
				</a>
			{/each}
			<button
				type="button"
				class={`flex min-h-[60px] flex-col items-center justify-center gap-0.5 border-t-[3px] text-[11px] font-semibold ${
					inWorkshop || uiStore.mobileMenuOpen
						? 'border-[var(--accent)] text-[var(--fg)]'
						: 'border-transparent text-[var(--fg-muted)]'
				}`}
				aria-label="Mehr"
				aria-expanded={uiStore.mobileMenuOpen}
				onclick={() => {
					uiStore.mobileMenuOpen = !uiStore.mobileMenuOpen;
					void tapHaptic();
				}}
			>
				<LayoutGrid size={19} strokeWidth={inWorkshop || uiStore.mobileMenuOpen ? 2.2 : 1.7} />
				<span>Mehr</span>
			</button>
		</nav>

		<AudioPlayerBar />
		<CommandPalette />
		<LightboxModal />

		<!-- Toast Notifications -->
		{#if uiStore.toasts.length > 0}
			<div class="fixed right-4 bottom-20 z-50 flex flex-col gap-2 md:bottom-6" aria-live="polite">
				{#each uiStore.toasts as t (t.id)}
					<div
						class={`rounded-[2px] border px-3.5 py-2 text-xs font-medium ${
							t.tone === 'error'
								? 'border-[var(--danger)] bg-[var(--danger-soft)] text-[var(--danger)]'
								: t.tone === 'success'
									? 'border-[var(--success)] bg-[var(--success-soft)] text-[var(--success)]'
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
