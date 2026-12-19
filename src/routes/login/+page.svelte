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
</script>

<div class="flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] px-6 py-12">
	<div class="w-full max-w-md border-t-2 border-[var(--accent)] pt-8">
		<div class="flex items-center gap-2.5">
			<span class="inline-block h-6 w-1.5 bg-[var(--accent)]" aria-hidden="true"></span>
			<span class="font-data text-xs font-medium text-[var(--fg-muted)]">
				Sommersession 2027 · SBFI / SMK
			</span>
		</div>

		<h1 class="font-editorial mt-4 text-3xl font-medium tracking-tight text-[var(--fg)]">
			Passerelle 2027
		</h1>
		<p class="mt-2.5 text-sm leading-relaxed text-[var(--fg-secondary)]">
			Persönliches Lernatelier für die Ergänzungsprüfung Passerelle — 63 Kapitel, 5 Probetests, 25
			Audio-Podcasts und Karteikarten nach SM-2.
		</p>

		<div class="mt-8 border-t border-[var(--border)] pt-6">
			<button
				type="button"
				class="btn btn-primary w-full py-3 text-sm font-semibold"
				disabled={loading}
				onclick={() => void signIn()}
			>
				<ShieldCheck size={17} strokeWidth={1.8} />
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
		</div>

		<dl class="mt-8 grid grid-cols-2 gap-4 border-t border-[var(--border)] pt-5 text-xs">
			<div>
				<dt class="text-[var(--fg-muted)]">Schriftliche Prüfungen</dt>
				<dd class="font-data mt-0.5 font-medium text-[var(--fg)]">09.–13.08.2027</dd>
			</div>
			<div>
				<dt class="text-[var(--fg-muted)]">Mündliche Prüfungen</dt>
				<dd class="font-data mt-0.5 font-medium text-[var(--fg)]">28.08.–04.09.2027</dd>
			</div>
		</dl>
	</div>
</div>
