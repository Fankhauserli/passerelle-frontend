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

<div class="mx-auto max-w-2xl px-4 py-6 md:px-8 md:py-9">
	<header class="border-b border-[var(--border-strong)] pb-4">
		<h1 class="font-editorial text-3xl font-medium text-[var(--fg)]">Einstellungen</h1>
		<p class="mt-1 text-sm text-[var(--fg-secondary)]">Darstellung, Offline-Speicher und Konto.</p>
	</header>

	<!-- Theme -->
	<section class="border-b border-[var(--border)] py-6">
		<h2 class="font-editorial text-lg font-semibold text-[var(--fg)]">Darstellung</h2>
		<p class="mt-1 text-sm text-[var(--fg-secondary)]">
			Wähle zwischen warmem Archivpapier, tiefem Graphit oder der Systemeinstellung.
		</p>

		<div class="mt-4 grid grid-cols-3 gap-2">
			<button
				type="button"
				class={`btn justify-center ${themeStore.preference === 'light' ? 'btn-primary' : 'btn-secondary'}`}
				onclick={() => void setTheme('light')}
			>
				<Sun size={15} strokeWidth={1.7} /> Papier
			</button>
			<button
				type="button"
				class={`btn justify-center ${themeStore.preference === 'dark' ? 'btn-primary' : 'btn-secondary'}`}
				onclick={() => void setTheme('dark')}
			>
				<Moon size={15} strokeWidth={1.7} /> Graphit
			</button>
			<button
				type="button"
				class={`btn justify-center ${themeStore.preference === 'system' ? 'btn-primary' : 'btn-secondary'}`}
				onclick={() => void setTheme('system')}
			>
				<Monitor size={15} strokeWidth={1.7} /> System
			</button>
		</div>
	</section>

	<!-- Lernrhythmus / Guided Coach Setup -->
	<section class="border-b border-[var(--border)] py-6">
		<h2 class="font-editorial text-lg font-semibold text-[var(--fg)]">Lernrhythmus & Ziel</h2>
		<p class="mt-1 text-sm text-[var(--fg-secondary)]">
			Passe Wochenstunden und Fokus für deinen täglichen geführten Lernplan an.
		</p>
		<button
			type="button"
			class="btn btn-secondary mt-4"
			onclick={() => (gamificationStore.onboardingOpen = true)}
		>
			Lernrhythmus anpassen
		</button>
	</section>

	<!-- Offline Cache -->
	<section class="border-b border-[var(--border)] py-6">
		<h2 class="font-editorial text-lg font-semibold text-[var(--fg)]">Offline-Speicher</h2>
		<p class="mt-1 text-sm text-[var(--fg-secondary)]">
			Gelesene Kapitel und Grafiken werden lokal im Browser/Gerät zwischengespeichert.
		</p>
		<div class="mt-4 flex flex-wrap items-center justify-between gap-3">
			<span class="font-data text-sm text-[var(--fg)]">
				{cachedChapters} Kapitel lokal gespeichert
			</span>
			<button type="button" class="btn btn-secondary" onclick={() => void purgeCache()}>
				<Trash2 size={15} strokeWidth={1.7} /> Cache leeren
			</button>
		</div>
	</section>

	<!-- Account -->
	<section class="py-6">
		<h2 class="font-editorial text-lg font-semibold text-[var(--fg)]">Konto</h2>
		{#if sessionStore.user}
			<dl class="mt-3 space-y-2 text-sm">
				<div class="flex justify-between gap-4 border-b border-[var(--border)] pb-2">
					<dt class="text-[var(--fg-muted)]">Name</dt>
					<dd class="font-medium text-[var(--fg)]">
						{sessionStore.user.display_name || '–'}
					</dd>
				</div>
				<div class="flex justify-between gap-4 border-b border-[var(--border)] pb-2">
					<dt class="text-[var(--fg-muted)]">E-Mail</dt>
					<dd class="font-data text-xs text-[var(--fg)]">
						{sessionStore.user.email || '–'}
					</dd>
				</div>
				<div class="flex justify-between gap-4 pb-2">
					<dt class="text-[var(--fg-muted)]">Rollen</dt>
					<dd class="font-data text-xs text-[var(--fg-secondary)]">
						{sessionStore.user.roles.join(', ') || '–'}
					</dd>
				</div>
			</dl>
		{/if}
		<button type="button" class="btn btn-danger mt-4" onclick={() => void sessionStore.logout()}>
			<LogOut size={15} strokeWidth={1.7} /> Abmelden
		</button>
	</section>
</div>

<GuidedOnboardingModal />
