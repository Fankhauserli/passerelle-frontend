<script lang="ts">
	import '$lib/styles/faden-workshop.css';
	import { LogOut, Moon, Monitor, Sun, Trash2 } from '@lucide/svelte';
	import { themeStore } from '$lib/stores/theme.svelte';
	import { sessionStore } from '$lib/auth/session.svelte';
	import { clearOfflineCache, getOfflineCacheStats } from '$lib/api/offline';
	import { api } from '$lib/api/endpoints';
	import { uiStore } from '$lib/stores/ui.svelte';
	import { gamificationStore } from '$lib/stores/gamification.svelte';
	import { isNativePlatform } from '$lib/config';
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

	const themeLabel = $derived(
		themeOptions.find((opt) => opt.value === themeStore.preference)?.label ?? 'System'
	);
	const accountLabel = $derived(
		sessionStore.user?.display_name || sessionStore.user?.email || 'Nicht angemeldet'
	);
	const guidedLabel = $derived(
		gamificationStore.guided
			? `${gamificationStore.guided.prefs.weekly_hours_goal} Std. / Woche`
			: 'Individuell'
	);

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
		try {
			await clearOfflineCache();
			cachedChapters = 0;
			uiStore.toast('Offline-Speicher geleert.', 'success');
		} catch {
			uiStore.toast('Offline-Speicher konnte nicht geleert werden.', 'error');
		}
	}
</script>

<div class="fw-page fw-einstellungen">
	<div class="fw-split">
		<aside class="fw-rail fw-settings-rail" aria-label="Einstellungen-Übersicht">
			<div>
				<p class="fw-kicker">Werkstatt · Konto & Darstellung</p>
				<h1 class="fw-h1 fw-settings-h1">Einstellungen</h1>
				<p class="fw-lede">
					Darstellung, Lernrhythmus, Offline-Speicher und dein Konto auf diesem Gerät.
				</p>
			</div>

			<dl class="fw-settings-summary">
				<div>
					<dt>Darstellung</dt>
					<dd>{themeLabel}</dd>
				</div>
				<div>
					<dt>Lernrhythmus</dt>
					<dd>{guidedLabel}</dd>
				</div>
				<div>
					<dt>Offline</dt>
					<dd>{cachedChapters} Kapitel</dd>
				</div>
				<div>
					<dt>Konto</dt>
					<dd>{accountLabel}</dd>
				</div>
			</dl>
		</aside>

		<main class="fw-main fw-settings-main" aria-label="Einstellungen">
			<!-- Theme -->
			<section class="fw-setting" aria-labelledby="setting-theme">
				<div class="fw-setting-head">
					<p class="fw-kicker">01 · Erscheinungsbild</p>
					<h2 class="fw-h2" id="setting-theme">Darstellung</h2>
					<p class="fw-setting-desc">
						Heller Modus, dunkler Modus oder die Einstellung des Geräts.
					</p>
				</div>
				<div class="fw-setting-body">
					<div class="fw-theme-grid">
						{#each themeOptions as opt (opt.value)}
							{@const Icon = opt.icon}
							{@const active = themeStore.preference === opt.value}
							<button
								type="button"
								aria-pressed={active}
								class="fw-theme-option"
								class:is-active={active}
								onclick={() => void setTheme(opt.value)}
							>
								<span class="fw-theme-icon">
									<Icon size={17} strokeWidth={1.7} />
								</span>
								<span class="fw-theme-text">
									<span class="fw-theme-label">{opt.label}</span>
									<span class="fw-theme-hint">{opt.hint}</span>
								</span>
							</button>
						{/each}
					</div>
				</div>
			</section>

			<!-- Lernrhythmus / Guided Coach Setup -->
			<section class="fw-setting" aria-labelledby="setting-rhythm">
				<div class="fw-setting-head">
					<p class="fw-kicker">02 · Geführter Plan</p>
					<h2 class="fw-h2" id="setting-rhythm">Lernrhythmus & Ziel</h2>
					<p class="fw-setting-desc">
						Passe Wochenstunden und Fokus für deinen täglichen geführten Lernplan an.
					</p>
				</div>
				<div class="fw-setting-body">
					<div class="fw-rhythm-note">
						<p class="fw-meta">
							{#if gamificationStore.guided}
								Aktuell: {gamificationStore.guided.prefs.weekly_hours_goal} Std. / Woche · Tagesziel {gamificationStore
									.guided.prefs.daily_xp_goal} XP
							{:else}
								Wochenstunden, Fokus und Tagesziel für deinen geführten Lernplan.
							{/if}
						</p>
						<button
							type="button"
							class="btn btn-primary"
							onclick={() => (gamificationStore.onboardingOpen = true)}
						>
							Lernrhythmus anpassen
						</button>
					</div>
				</div>
			</section>

			<!-- Offline Cache -->
			<section class="fw-setting" aria-labelledby="setting-offline">
				<div class="fw-setting-head">
					<p class="fw-kicker">03 · Lokal</p>
					<h2 class="fw-h2" id="setting-offline">Offline-Speicher</h2>
					<p class="fw-setting-desc">
						Gelesene Kapitel und Grafiken werden lokal im Browser/Gerät zwischengespeichert.
					</p>
				</div>
				<div class="fw-setting-body">
					<div class="fw-offline-panel">
						<div class="fw-offline-stat">
							<span class="fw-offline-num">{cachedChapters}</span>
							<span class="fw-meta">Kapitel lokal gespeichert</span>
						</div>
						<button type="button" class="btn btn-secondary" onclick={() => void purgeCache()}>
							<Trash2 size={15} strokeWidth={1.7} /> Cache leeren
						</button>
					</div>
				</div>
			</section>

			<!-- Account -->
			<section class="fw-setting" aria-labelledby="setting-account">
				<div class="fw-setting-head">
					<p class="fw-kicker">04 · Zugang</p>
					<h2 class="fw-h2" id="setting-account">Konto</h2>
					<p class="fw-setting-desc">Angemeldete Person und Sitzung auf diesem Gerät.</p>
				</div>
				<div class="fw-setting-body">
					<div class="fw-account">
						{#if sessionStore.user}
							<dl class="fw-account-list">
								<div>
									<dt>Name</dt>
									<dd>{sessionStore.user.display_name || '–'}</dd>
								</div>
								<div>
									<dt>E-Mail</dt>
									<dd>{sessionStore.user.email || '–'}</dd>
								</div>
								<div>
									<dt>Rollen</dt>
									<dd class="fw-account-muted">
										{sessionStore.user.roles.join(', ') || '–'}
									</dd>
								</div>
							</dl>
						{:else}
							<p class="fw-meta">Keine Sitzung geladen.</p>
						{/if}
						<button type="button" class="btn btn-danger" onclick={() => void sessionStore.logout()}>
							<LogOut size={15} strokeWidth={1.7} /> Abmelden
						</button>
					</div>
				</div>
			</section>

			<!-- Session, auth & device -->
			<section class="fw-setting" aria-labelledby="setting-device">
				<div class="fw-setting-head">
					<p class="fw-kicker">05 · Anmeldung & Geräte</p>
					<h2 class="fw-h2" id="setting-device">Sitzung & Gerät</h2>
					<p class="fw-setting-desc">
						Wie du dich anmeldest, wo dein Lernstand liegt und wie du Skizzen exportierst.
					</p>
				</div>
				<div class="fw-setting-body">
					<dl class="fw-account-list">
						<div>
							<dt>Anmeldung</dt>
							<dd class="fw-account-muted">Zitadel SSO · OpenID Connect (PKCE S256)</dd>
						</div>
						<div>
							<dt>Plattform</dt>
							<dd class="fw-account-muted">
								{isNativePlatform() ? 'App (Capacitor) · iOS / Android' : 'Web-Browser'}
							</dd>
						</div>
						<div>
							<dt>Datenhaltung</dt>
							<dd class="fw-account-muted">
								Lernstand im Konto, Kapitel und Skizzen zusätzlich lokal auf diesem Gerät.
							</dd>
						</div>
						<div>
							<dt>Export</dt>
							<dd class="fw-account-muted">
								Skizzen lassen sich im
								<a href="/werkzeuge?tab=skizzen" class="fw-link">Skizzenblock</a> als PNG exportieren.
							</dd>
						</div>
					</dl>
				</div>
			</section>
		</main>
	</div>
</div>

<GuidedOnboardingModal />
