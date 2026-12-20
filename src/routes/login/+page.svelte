<script lang="ts">
	import { page } from '$app/state';
	import { ShieldCheck } from '@lucide/svelte';
	import { sessionStore } from '$lib/auth/session.svelte';
	import { isNativePlatform } from '$lib/config';

	let loading = $state(false);
	const returnTo = $derived(page.url.searchParams.get('return_to') || '/');

	async function signIn() {
		loading = true;
		await sessionStore.login(returnTo);
	}

	const route = [
		{ n: 1, label: 'Heute', note: 'Orientieren' },
		{ n: 2, label: 'Lernen', note: 'Verstehen' },
		{ n: 3, label: 'Üben', note: 'Anwenden' },
		{ n: 4, label: 'Prüfen', note: 'Nachweisen' }
	];
</script>

<div class="min-h-screen bg-[var(--bg)]">
	<div
		class="mx-auto grid min-h-screen max-w-[1120px] items-center gap-10 px-5 py-10 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16"
	>
		<!-- Wayfinding poster: the learning journey at a glance -->
		<section>
			<div class="flex items-center gap-2.5">
				<span
					class="font-editorial flex h-8 w-8 items-center justify-center bg-[var(--accent)] text-base font-extrabold text-[var(--accent-fg)]"
					aria-hidden="true"
				>
					P
				</span>
				<span class="text-xs font-semibold text-[var(--fg-secondary)]">
					Sommersession 2027 · SBFI / SMK
				</span>
			</div>

			<h1
				class="font-editorial mt-6 text-[3.5rem] leading-[0.9] font-extrabold text-[var(--fg)] sm:text-[5.25rem]"
			>
				Passerelle <span class="text-[var(--accent)]">2027</span>
			</h1>
			<p class="mt-5 max-w-lg text-base leading-relaxed text-[var(--fg-secondary)]">
				Dein persönlicher Lernweg zur Ergänzungsprüfung Passerelle — 69 Kapitel, 5 Probetests, 25
				Audio-Podcasts und Karteikarten nach <span class="whitespace-nowrap">SM-2.</span>
			</p>

			<!-- The red thread: four stations, in the order you work -->
			<ol class="relative mt-8 max-w-md border-l-2 border-[var(--accent)]">
				{#each route as step (step.n)}
					<li class="relative flex items-baseline gap-3 py-2.5 pl-5">
						<span
							class="font-editorial absolute top-1/2 left-[-13px] flex h-6 w-6 -translate-y-1/2 items-center justify-center border-2 border-[var(--accent)] bg-[var(--bg)] text-[11px] font-bold text-[var(--accent)]"
							aria-hidden="true"
						>
							{step.n}
						</span>
						<span class="font-editorial text-base font-bold text-[var(--fg)]">{step.label}</span>
						<span class="text-xs text-[var(--fg-muted)]">{step.note}</span>
					</li>
				{/each}
			</ol>
		</section>

		<!-- Sign-in sheet -->
		<section
			class="border border-t-[4px] border-[var(--border)] border-t-[var(--accent)] bg-[var(--surface-elevated)] p-6 sm:p-8"
		>
			<h2 class="font-editorial text-2xl font-bold text-[var(--fg)]">Anmelden</h2>
			<p class="mt-1.5 text-sm text-[var(--fg-secondary)]">
				Dein Lernstand bleibt auf diesem Gerät und in deinem Konto erhalten.
			</p>

			<button
				type="button"
				class="btn btn-primary mt-6 w-full py-3 text-sm font-semibold"
				disabled={loading}
				onclick={() => void signIn()}
			>
				<ShieldCheck size={17} strokeWidth={1.9} />
				{loading
					? 'Weiterleitung zu Zitadel…'
					: isNativePlatform()
						? 'Mit Zitadel SSO anmelden (App)'
						: 'Mit Zitadel SSO anmelden'}
			</button>

			<p class="mt-4 text-xs leading-relaxed text-[var(--fg-muted)]">
				Die Anmeldung erfolgt ausschliesslich über OpenID Connect (PKCE S256). Es werden keine
				Passwörter in dieser Anwendung gespeichert.
			</p>

			<dl class="mt-7 grid grid-cols-2 gap-4 border-t border-[var(--border)] pt-5 text-xs">
				<div>
					<dt class="text-[var(--fg-muted)]">Schriftliche Prüfungen</dt>
					<dd class="font-editorial mt-1 text-sm font-bold text-[var(--fg)]">09.–13.08.2027</dd>
				</div>
				<div>
					<dt class="text-[var(--fg-muted)]">Mündliche Prüfungen</dt>
					<dd class="font-editorial mt-1 text-sm font-bold text-[var(--fg)]">28.08.–04.09.2027</dd>
				</div>
			</dl>

			<div class="mt-6 grid grid-cols-3 gap-2 border-t border-[var(--border)] pt-5 text-center">
				<div>
					<p class="font-editorial text-xl font-bold text-[var(--fg)]">69</p>
					<p class="text-[11px] text-[var(--fg-muted)]">Kapitel</p>
				</div>
				<div>
					<p class="font-editorial text-xl font-bold text-[var(--fg)]">25</p>
					<p class="text-[11px] text-[var(--fg-muted)]">Podcasts</p>
				</div>
				<div>
					<p class="font-editorial text-xl font-bold text-[var(--fg)]">5</p>
					<p class="text-[11px] text-[var(--fg-muted)]">Probetests</p>
				</div>
			</div>
		</section>
	</div>
</div>
