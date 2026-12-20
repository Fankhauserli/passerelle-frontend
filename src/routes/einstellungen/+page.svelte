<script lang="ts">
	import { LogOut, Moon, Monitor, Sun, Trash2 } from '@lucide/svelte';
	import { themeStore } from '$lib/stores/theme.svelte';
	import { sessionStore } from '$lib/auth/session.svelte';
	import { clearOfflineCache, getOfflineCacheStats } from '$lib/api/offline';
	import { api } from '$lib/api/endpoints';
	import { uiStore } from '$lib/stores/ui.svelte';
	import { gamificationStore } from '$lib/stores/gamification.svelte';
	import GuidedOnboardingModal from '$lib/components/GuidedOnboardingModal.svelte';
	import type { ThemePreference } from '$lib/types';

	let cachedChapters = $state(0);

	const themeOptions: Array<{
		value: ThemePreference;
		label: string;
		hint: string;
		icon: typeof Sun;
	}> = [
		{ value: 'light', label: 'Heller Modus', hint: 'Hell & klar', icon: Sun },
		{ value: 'dark', label: 'Dunkler Modus', hint: 'Dunkel & ruhig', icon: Moon },
		{ value: 'system', label: 'System', hint: 'Wie das Gerät', icon: Monitor }
	];

	$effect(() => {
		void getOfflineCacheStats().then((s) => (cachedChapters = s.chapters));
	});

	async function setTheme(pref: ThemePreference) {
		themeStore.set(pref);
		try {
			await api.updateMe({ theme: pref });
		} catch {
			// Local theme still applied
		}
	}

	async function purgeCache() {
		await clearOfflineCache();
		cachedChapters = 0;
		uiStore.toast('Offline-Speicher geleert.', 'success');
	}
</script>

<div class="mx-auto max-w-4xl px-4 py-6 md:px-8 md:py-9">
	<header class="border-b-2 border-[var(--fg)] pb-4">
		<p class="text-[11px] font-semibold text-[var(--accent)]">Werkstatt · Konto & Darstellung</p>
		<h1 class="font-editorial mt-1 text-4xl leading-none font-extrabold text-[var(--fg)]">
			Einstellungen
		</h1>
		<p class="mt-1 text-sm text-[var(--fg-secondary)]">Darstellung, Offline-Speicher und Konto.</p>
	</header>

	<div class="divide-y divide-[var(--border)] border-b border-[var(--border)]">
		<!-- Theme -->
		<section class="grid gap-4 py-6 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-8">
			<div>
				<h2 class="font-editorial text-lg font-bold text-[var(--fg)]">Darstellung</h2>
				<p class="mt-1 text-xs leading-relaxed text-[var(--fg-muted)]">
					Heller Modus, dunkler Modus oder die Einstellung des Geräts.
				</p>
			</div>

			<div class="grid gap-2 sm:grid-cols-3">
				{#each themeOptions as opt (opt.value)}
					{@const Icon = opt.icon}
					{@const active = themeStore.preference === opt.value}
					<button
						type="button"
						aria-pressed={active}
						class={`flex items-center gap-2.5 border p-2.5 text-left transition-colors ${
							active
								? 'border-[var(--accent)] bg-[var(--accent-soft)]'
								: 'border-[var(--border-strong)] bg-[var(--surface-elevated)] hover:border-[var(--fg)]'
						}`}
						onclick={() => void setTheme(opt.value)}
					>
						<span
							class={`flex h-8 w-8 shrink-0 items-center justify-center border ${
								active
									? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
									: 'border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)]'
							}`}
						>
							<Icon size={15} strokeWidth={1.8} />
						</span>
						<span class="min-w-0">
							<span
								class={`font-editorial block text-sm leading-tight font-bold ${
									active ? 'text-[var(--accent)]' : 'text-[var(--fg)]'
								}`}
							>
								{opt.label}
							</span>
							<span class="mt-0.5 block text-[11px] text-[var(--fg-muted)]">{opt.hint}</span>
						</span>
					</button>
				{/each}
			</div>
		</section>

		<!-- Lernrhythmus / Guided Coach Setup -->
		<section class="grid gap-4 py-6 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-8">
			<div>
				<h2 class="font-editorial text-lg font-bold text-[var(--fg)]">Lernrhythmus & Ziel</h2>
				<p class="mt-1 text-xs leading-relaxed text-[var(--fg-muted)]">
					Passe Wochenstunden und Fokus für deinen täglichen geführten Lernplan an.
				</p>
			</div>
			<div class="self-center">
				<button
					type="button"
					class="btn btn-secondary"
					onclick={() => (gamificationStore.onboardingOpen = true)}
				>
					Lernrhythmus anpassen
				</button>
			</div>
		</section>

		<!-- Offline Cache -->
		<section class="grid gap-4 py-6 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-8">
			<div>
				<h2 class="font-editorial text-lg font-bold text-[var(--fg)]">Offline-Speicher</h2>
				<p class="mt-1 text-xs leading-relaxed text-[var(--fg-muted)]">
					Gelesene Kapitel und Grafiken werden lokal im Browser/Gerät zwischengespeichert.
				</p>
			</div>
			<div
				class="flex flex-wrap items-center justify-between gap-3 border border-[var(--border)] bg-[var(--surface-elevated)] p-4"
			>
				<div>
					<div class="font-editorial text-3xl leading-none font-bold text-[var(--fg)] tabular-nums">
						{cachedChapters}
					</div>
					<p class="mt-1 text-xs text-[var(--fg-secondary)]">Kapitel lokal gespeichert</p>
				</div>
				<button type="button" class="btn btn-secondary" onclick={() => void purgeCache()}>
					<Trash2 size={15} strokeWidth={1.7} /> Cache leeren
				</button>
			</div>
		</section>

		<!-- Account -->
		<section class="grid gap-4 py-6 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-8">
			<div>
				<h2 class="font-editorial text-lg font-bold text-[var(--fg)]">Konto</h2>
				<p class="mt-1 text-xs leading-relaxed text-[var(--fg-muted)]">
					Angemeldete Person und Sitzung auf diesem Gerät.
				</p>
			</div>
			<div class="min-w-0">
				{#if sessionStore.user}
					<dl class="text-sm">
						<div class="flex justify-between gap-4 border-b border-[var(--border)] pb-2.5">
							<dt class="shrink-0 text-[var(--fg-muted)]">Name</dt>
							<dd class="text-right font-medium text-[var(--fg)]">
								{sessionStore.user.display_name || '–'}
							</dd>
						</div>
						<div class="flex justify-between gap-4 border-b border-[var(--border)] py-2.5">
							<dt class="shrink-0 text-[var(--fg-muted)]">E-Mail</dt>
							<dd class="min-w-0 text-right text-xs break-all text-[var(--fg)]">
								{sessionStore.user.email || '–'}
							</dd>
						</div>
						<div class="flex justify-between gap-4 py-2.5">
							<dt class="shrink-0 text-[var(--fg-muted)]">Rollen</dt>
							<dd class="text-right text-xs break-words text-[var(--fg-secondary)]">
								{sessionStore.user.roles.join(', ') || '–'}
							</dd>
						</div>
					</dl>
				{/if}
				<button
					type="button"
					class="btn btn-danger mt-4"
					onclick={() => void sessionStore.logout()}
				>
					<LogOut size={15} strokeWidth={1.7} /> Abmelden
				</button>
			</div>
		</section>
	</div>
</div>

<GuidedOnboardingModal />
