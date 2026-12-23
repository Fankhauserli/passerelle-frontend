<script lang="ts">
	import '$lib/styles/faden-workshop.css';
	import {
		Download,
		FileText,
		LogOut,
		Moon,
		Monitor,
		Scale,
		ShieldCheck,
		Sun,
		Trash2
	} from '@lucide/svelte';
	import { themeStore } from '$lib/stores/theme.svelte';
	import { sessionStore } from '$lib/auth/session.svelte';
	import { clearOfflineCache, getOfflineCacheStats } from '$lib/api/offline';
	import { api } from '$lib/api/endpoints';
	import { uiStore } from '$lib/stores/ui.svelte';
	import { gamificationStore } from '$lib/stores/gamification.svelte';
	import { isNativePlatform } from '$lib/config';
	import { LEGAL_DOCS, LEGAL_VERSION } from '$lib/legal/config';
	import GuidedOnboardingModal from '$lib/components/GuidedOnboardingModal.svelte';
	import type { ThemePreference } from '$lib/types';

	let cachedChapters = $state(0);
	let exporting = $state(false);
	let deleteOpen = $state(false);
	let deleteConfirmText = $state('');
	let deleting = $state(false);
	let deleteError = $state<string | null>(null);
	const deleteMatches = $derived(deleteConfirmText.trim().toUpperCase() === 'LÖSCHEN');
	const consentDateLabel = $derived.by(() => {
		const raw = sessionStore.user?.legal_consent?.accepted_at;
		if (!raw) return null;
		const date = new Date(raw);
		return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString('de-CH');
	});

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

	async function exportData() {
		if (exporting) return;
		exporting = true;
		try {
			const data = await api.exportMe();
			const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
			const url = URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = url;
			a.download = `passerelle-datenexport-${new Date().toISOString().slice(0, 10)}.json`;
			document.body.appendChild(a);
			a.click();
			a.remove();
			URL.revokeObjectURL(url);
			uiStore.toast('Datenexport heruntergeladen.', 'success');
		} catch {
			uiStore.toast('Datenexport fehlgeschlagen. Bitte erneut versuchen.', 'error');
		} finally {
			exporting = false;
		}
	}

	async function deleteAccount() {
		if (!deleteMatches || deleting) return;
		deleting = true;
		deleteError = null;
		try {
			await sessionStore.deleteAccount();
		} catch (err) {
			deleteError =
				err instanceof Error
					? err.message
					: 'Konto konnte nicht gelöscht werden. Bitte erneut versuchen.';
			deleting = false;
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

			<!-- Legal & data rights -->
			<section class="fw-setting" aria-labelledby="setting-legal">
				<div class="fw-setting-head">
					<p class="fw-kicker">06 · Recht &amp; Daten</p>
					<h2 class="fw-h2" id="setting-legal">Rechtliches &amp; deine Daten</h2>
					<p class="fw-setting-desc">
						Transparenz, Datenexport und Löschung — deine Rechte nach revDSG und DSGVO.
					</p>
				</div>
				<div class="fw-setting-body">
					<div class="fw-legal-grid">
						{#each LEGAL_DOCS as doc (doc.href)}
							<a href={doc.href} class="fw-legal-link">
								<FileText size={16} strokeWidth={1.7} aria-hidden="true" />
								<span>{doc.label}</span>
							</a>
						{/each}
					</div>

					<div class="fw-data-grid">
						<div class="fw-data-card">
							<div class="fw-data-head">
								<ShieldCheck size={18} strokeWidth={1.7} aria-hidden="true" />
								<h3 class="fw-h3">Datenexport</h3>
							</div>
							<p class="fw-data-text">
								Erhalte eine vollständige JSON-Kopie deines Profils, Lernstands, deiner
								Karteikarten, Notizen, Skizzen, Fehler und Probetestversuche.
							</p>
							<button
								type="button"
								class="btn btn-secondary"
								disabled={exporting}
								onclick={() => void exportData()}
							>
								<Download size={15} strokeWidth={1.7} aria-hidden="true" />
								{exporting ? 'Export wird erstellt…' : 'Datenexport herunterladen'}
							</button>
						</div>

						<div class="fw-data-card fw-data-card--danger">
							<div class="fw-data-head">
								<Scale size={18} strokeWidth={1.7} aria-hidden="true" />
								<h3 class="fw-h3">Konto &amp; Daten löschen</h3>
							</div>
							<p class="fw-data-text">
								Entfernt dein Lernkonto und alle zugehörigen Daten sofort und unwiderruflich. Dein
								Zitadel-Login-Konto wird dabei abgemeldet; für dessen Löschung genügt eine Nachricht
								an die Kontaktadresse im Impressum.
							</p>
							{#if !deleteOpen}
								<button
									type="button"
									class="btn btn-danger"
									onclick={() => {
										deleteOpen = true;
										deleteConfirmText = '';
										deleteError = null;
									}}
								>
									<Trash2 size={15} strokeWidth={1.7} aria-hidden="true" />
									Konto löschen…
								</button>
							{:else}
								<div class="fw-delete-confirm">
									<label for="delete-confirm" class="field-label">
										Zur Bestätigung <strong>LÖSCHEN</strong> eingeben
									</label>
									<input
										id="delete-confirm"
										bind:value={deleteConfirmText}
										class="field-input fw-mono"
										autocomplete="off"
										placeholder="LÖSCHEN"
									/>
									{#if deleteError}
										<p class="fw-delete-error" role="alert">{deleteError}</p>
									{/if}
									<div class="fw-delete-actions">
										<button
											type="button"
											class="btn btn-danger"
											disabled={!deleteMatches || deleting}
											onclick={() => void deleteAccount()}
										>
											{deleting ? 'Wird gelöscht…' : 'Endgültig löschen'}
										</button>
										<button
											type="button"
											class="btn btn-ghost"
											disabled={deleting}
											onclick={() => {
												deleteOpen = false;
												deleteConfirmText = '';
												deleteError = null;
											}}
										>
											Abbrechen
										</button>
									</div>
								</div>
							{/if}
						</div>
					</div>

					<p class="fw-meta fw-legal-status">
						{#if sessionStore.user?.legal_consent?.accepted}
							Datenschutz, Nutzung und Alter bestätigt
							{#if consentDateLabel}am {consentDateLabel}{/if}
							(Version {sessionStore.user.legal_consent.required_version || LEGAL_VERSION}).
						{:else}
							Rechtsdokumente Version {LEGAL_VERSION}. Es werden nur essenzielle Cookies und keine
							Tracker verwendet.
						{/if}
					</p>
				</div>
			</section>
		</main>
	</div>
</div>

<GuidedOnboardingModal />

<style>
	.fw-legal-grid {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 8px;
		margin-bottom: 18px;
	}

	.fw-legal-link {
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 48px;
		padding: 10px 12px;
		background: var(--surface-elevated);
		color: var(--fg);
		font-size: 12.5px;
		font-weight: 600;
		text-decoration: none;
	}

	.fw-legal-link:hover {
		background: var(--surface-sunken);
	}

	.fw-data-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
	}

	.fw-data-card {
		padding: 18px;
		background: var(--surface-elevated);
		min-width: 0;
	}

	.fw-data-head {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-bottom: 8px;
		color: var(--accent-2);
	}

	.fw-data-head .fw-h3 {
		margin: 0;
		color: var(--fg);
	}

	.fw-data-text {
		margin: 0 0 14px;
		font-size: 12.5px;
		line-height: 1.6;
		color: var(--fg-secondary);
	}

	.fw-data-card--danger {
		background: var(--surface-sunken);
	}

	.fw-delete-confirm {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.fw-delete-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}

	.fw-delete-error {
		margin: 0;
		padding: 8px 10px;
		background: var(--danger-soft);
		color: var(--fg);
		font-size: 12px;
	}

	.fw-legal-status {
		margin-top: 14px;
	}

	@media (max-width: 760px) {
		.fw-legal-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.fw-data-grid {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
