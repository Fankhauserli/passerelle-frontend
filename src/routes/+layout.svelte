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
	import { SUBJECTS } from '$lib/domain/subjects';
	import SubjectMark from '$lib/components/SubjectMark.svelte';
	import AudioPlayerBar from '$lib/components/AudioPlayerBar.svelte';
	import CommandPalette from '$lib/components/CommandPalette.svelte';
	import LightboxModal from '$lib/components/LightboxModal.svelte';
	import FocusTimer from '$lib/components/FocusTimer.svelte';
	import GamificationStrip from '$lib/components/GamificationStrip.svelte';
	import { gamificationStore } from '$lib/stores/gamification.svelte';

	let { children } = $props();

	const navItems = [
		{ href: '/', label: 'Dashboard', short: 'Start', icon: Home },
		{ href: '/faecher', label: 'Fächer', short: 'Fächer', icon: BookOpen },
		{ href: '/ueben', label: 'Drill-Generator', short: 'Üben', icon: Target },
		{ href: '/labore', label: '3D-Labore', short: 'Labore', icon: Box },
		{ href: '/probetests', label: 'Probetests', short: 'Tests', icon: FileCheck },
		{ href: '/podcasts', label: 'Podcasts', short: 'Audio', icon: Headphones },
		{ href: '/zeitplan', label: 'Zeitplan', short: 'Plan', icon: Calendar },
		{ href: '/werkzeuge', label: 'Werkzeuge', short: 'Mehr', icon: Wrench }
	];

	const mobileTabs = [
		{ href: '/', label: 'Start', icon: Home },
		{ href: '/faecher', label: 'Fächer', icon: BookOpen },
		{ href: '/podcasts', label: 'Audio', icon: Headphones },
		{ href: '/probetests', label: 'Prüfungen', icon: FileCheck },
		{ href: '/werkzeuge', label: 'Mehr', icon: Wrench }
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
		return currentPath === href || currentPath.startsWith(`${href}/`);
	}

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
	<title>Passerelle 2027 — Lernatelier</title>
</svelte:head>

{#if isLoginRoute}
	<div class="min-h-screen bg-[var(--bg)] text-[var(--fg)]">
		{@render children()}
	</div>
{:else}
	<div class="min-h-screen bg-[var(--bg)] text-[var(--fg)]">
		<!-- Desktop Left Editorial Rail -->
		<aside
			class={`fixed top-0 bottom-0 left-0 z-20 hidden w-[var(--rail-left)] flex-col border-r border-[var(--border)] bg-[var(--surface)] transition-transform duration-200 md:flex ${
				hideDesktopRail ? 'md:-translate-x-full' : ''
			}`}
			aria-label="Hauptnavigation"
			aria-hidden={hideDesktopRail ? 'true' : undefined}
		>
			<div class="border-b border-[var(--border)] px-5 py-4">
				<a href="/" class="block">
					<div class="flex items-center gap-2.5">
						<span class="inline-block h-5 w-1.5 bg-[var(--accent)]" aria-hidden="true"></span>
						<span class="font-editorial text-lg font-semibold tracking-tight text-[var(--fg)]">
							Passerelle 2027
						</span>
					</div>
					<p class="mt-0.5 pl-4 text-xs text-[var(--fg-muted)]">Sommersession SBFI / SMK</p>
				</a>
			</div>

			<div class="px-3 pt-3">
				<button
					type="button"
					class="flex w-full items-center justify-between gap-2 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs text-[var(--fg-muted)] hover:border-[var(--accent)] hover:text-[var(--fg)]"
					onclick={() => uiStore.openCommand()}
				>
					<span class="flex items-center gap-2">
						<Search size={14} strokeWidth={1.7} />
						Suchen…
					</span>
					<kbd class="font-data text-[10px]">⌘K</kbd>
				</button>
			</div>

			<nav class="flex-1 overflow-y-auto px-3 py-3" aria-label="Bereiche">
				<ul class="space-y-0.5">
					{#each navItems as item (item.href)}
						{@const Icon = item.icon}
						{@const active = isActive(item.href)}
						<li>
							<a
								href={item.href}
								class={`flex items-center gap-2.5 rounded-[2px] px-2.5 py-2 text-sm transition-colors ${
									active
										? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent)]'
										: 'text-[var(--fg-secondary)] hover:bg-[var(--surface-sunken)] hover:text-[var(--fg)]'
								}`}
								aria-current={active ? 'page' : undefined}
							>
								<Icon size={16} strokeWidth={active ? 2 : 1.6} />
								{item.label}
							</a>
						</li>
					{/each}
				</ul>

				<div class="mt-5 border-t border-[var(--border)] pt-3">
					<p class="px-2.5 pb-1.5 text-xs font-medium text-[var(--fg-muted)]">Fächer</p>
					<ul class="space-y-0.5">
						{#each SUBJECTS as subj (subj.slug)}
							{@const active = currentPath === `/faecher/${subj.slug}`}
							<li>
								<a
									href={`/faecher/${subj.slug}`}
									class={`flex items-center gap-2.5 rounded-[2px] px-2.5 py-1.5 text-[13px] transition-colors ${
										active
											? 'bg-[var(--surface-sunken)] font-semibold text-[var(--fg)]'
											: 'text-[var(--fg-secondary)] hover:bg-[var(--surface-sunken)] hover:text-[var(--fg)]'
									}`}
								>
									<SubjectMark slug={subj.slug} size="xs" />
									<span class="truncate">{subj.name}</span>
								</a>
							</li>
						{/each}
					</ul>
				</div>
			</nav>

			<div class="space-y-2 border-t border-[var(--border)] px-3 py-3">
				{#if gamificationStore.guided}
					<div class="px-1">
						<GamificationStrip state={gamificationStore.guided.gamification} compact />
					</div>
				{/if}
				<div class="flex items-center justify-between gap-2">
					<a
						href="/einstellungen"
						class="flex min-w-0 flex-1 items-center gap-2 rounded-[2px] px-2 py-1.5 text-xs text-[var(--fg-secondary)] hover:bg-[var(--surface-sunken)] hover:text-[var(--fg)]"
					>
						<Settings size={15} strokeWidth={1.6} />
						<span class="truncate">
							{sessionStore.user?.display_name || sessionStore.user?.email || 'Einstellungen'}
						</span>
					</a>
					<button
						type="button"
						class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] text-[var(--fg-secondary)] hover:bg-[var(--surface-sunken)] hover:text-[var(--fg)]"
						aria-label={themeStore.resolved === 'dark'
							? 'Zum hellen Papiermodus'
							: 'Zum dunklen Graphitmodus'}
						onclick={() => themeStore.toggle()}
					>
						{#if themeStore.resolved === 'dark'}
							<Sun size={16} strokeWidth={1.6} />
						{:else}
							<Moon size={16} strokeWidth={1.6} />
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
				<span class="inline-block h-4 w-1 bg-[var(--accent)]" aria-hidden="true"></span>
				<span class="font-editorial text-base font-semibold text-[var(--fg)]">Passerelle 2027</span>
			</a>
			<div class="flex items-center gap-1">
				<FocusTimer compact align="right" />
				<button
					type="button"
					class="touch-target inline-flex h-11 w-11 items-center justify-center rounded-[2px] text-[var(--fg-secondary)]"
					aria-label="Suchen"
					onclick={() => uiStore.openCommand()}
				>
					<Search size={18} strokeWidth={1.7} />
				</button>
				<button
					type="button"
					class="touch-target inline-flex h-11 w-11 items-center justify-center rounded-[2px] text-[var(--fg-secondary)]"
					aria-label="Menü öffnen"
					onclick={() => (uiStore.mobileMenuOpen = !uiStore.mobileMenuOpen)}
				>
					{#if uiStore.mobileMenuOpen}
						<X size={19} strokeWidth={1.7} />
					{:else}
						<Menu size={19} strokeWidth={1.7} />
					{/if}
				</button>
			</div>
		</header>

		<!-- Mobile Slide-Down Menu -->
		{#if uiStore.mobileMenuOpen}
			<div
				class="fixed inset-x-0 top-[calc(var(--mobile-header-h)+env(safe-area-inset-top))] z-40 border-b border-[var(--border-strong)] bg-[var(--surface-elevated)] p-4 md:hidden"
				style="box-shadow: var(--shadow-floating);"
			>
				<div class="grid grid-cols-2 gap-2">
					<a
						href="/labore"
						class="btn btn-secondary justify-start"
						onclick={() => (uiStore.mobileMenuOpen = false)}
					>
						<Box size={15} strokeWidth={1.6} /> 3D-Labore
					</a>
					<a
						href="/zeitplan"
						class="btn btn-secondary justify-start"
						onclick={() => (uiStore.mobileMenuOpen = false)}
					>
						<Calendar size={15} strokeWidth={1.6} /> Zeitplan
					</a>
					<a
						href="/suche"
						class="btn btn-secondary justify-start"
						onclick={() => (uiStore.mobileMenuOpen = false)}
					>
						<Search size={15} strokeWidth={1.6} /> Suche
					</a>
					<a
						href="/einstellungen"
						class="btn btn-secondary justify-start"
						onclick={() => (uiStore.mobileMenuOpen = false)}
					>
						<Settings size={15} strokeWidth={1.6} /> Einstellungen
					</a>
					<button
						type="button"
						class="btn btn-secondary justify-start"
						onclick={() => {
							themeStore.toggle();
							uiStore.mobileMenuOpen = false;
						}}
					>
						{#if themeStore.resolved === 'dark'}
							<Sun size={15} strokeWidth={1.6} /> Papiermodus
						{:else}
							<Moon size={15} strokeWidth={1.6} /> Graphitmodus
						{/if}
					</button>
				</div>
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
					class={`flex min-h-[60px] flex-col items-center justify-center gap-0.5 border-t-2 text-[11px] font-medium ${
						active
							? 'border-[var(--accent)] text-[var(--accent)]'
							: 'border-transparent text-[var(--fg-muted)]'
					}`}
					aria-current={active ? 'page' : undefined}
					onclick={() => void tapHaptic()}
				>
					<Icon size={19} strokeWidth={active ? 2 : 1.6} />
					<span>{tab.label}</span>
				</a>
			{/each}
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
