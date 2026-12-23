<script lang="ts">
	import '$lib/styles/legal.css';
	import { ShieldCheck } from '@lucide/svelte';
	import { sessionStore } from '$lib/auth/session.svelte';
	import { LEGAL_DOCS, LEGAL_EMAIL, LEGAL_VERSION } from '$lib/legal/config';
	import { uiStore } from '$lib/stores/ui.svelte';

	let ageConfirmed = $state(false);
	let submitting = $state(false);
	let errorMsg = $state<string | null>(null);
	let overlayEl = $state<HTMLDivElement | null>(null);

	const needsConsent = $derived(
		Boolean(sessionStore.user && !sessionStore.user.legal_consent?.accepted)
	);

	$effect(() => {
		if (!needsConsent || !overlayEl) return;
		const overlay = overlayEl;
		const previousOverflow = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		overlay.focus();

		function onKeydown(e: KeyboardEvent) {
			if (e.key === 'Tab') {
				const focusables = Array.from(
					overlay.querySelectorAll<HTMLElement>(
						'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
					)
				).filter((el) => el.offsetParent !== null);
				if (focusables.length === 0) return;
				const first = focusables[0];
				const last = focusables[focusables.length - 1];
				const active = document.activeElement;
				if (!overlay.contains(active)) {
					e.preventDefault();
					(e.shiftKey ? last : first).focus();
				} else if (e.shiftKey && (active === first || active === overlay)) {
					e.preventDefault();
					last.focus();
				} else if (!e.shiftKey && active === last) {
					e.preventDefault();
					first.focus();
				} else if (active === overlay && !e.shiftKey) {
					e.preventDefault();
					first.focus();
				}
			}
		}

		window.addEventListener('keydown', onKeydown);
		return () => {
			window.removeEventListener('keydown', onKeydown);
			document.body.style.overflow = previousOverflow;
		};
	});

	async function accept() {
		if (!ageConfirmed || submitting) return;
		submitting = true;
		errorMsg = null;
		try {
			await sessionStore.acceptLegalConsent();
			uiStore.toast('Bestätigt. Guten Start auf deinem Faden.', 'success');
			// Reload so any page data requested before consent is fetched cleanly.
			window.location.reload();
		} catch (err) {
			errorMsg =
				err instanceof Error
					? err.message
					: 'Bestätigung konnte nicht gespeichert werden. Bitte erneut versuchen.';
		} finally {
			submitting = false;
		}
	}
</script>

{#if needsConsent}
	<div
		bind:this={overlayEl}
		class="lc-overlay"
		role="dialog"
		aria-modal="true"
		aria-labelledby="legal-consent-title"
		tabindex="-1"
	>
		<section class="lc-poster" aria-label="Datenschutz auf einen Blick">
			<div>
				<p class="lc-kicker">Passerelle 2027 · Bevor du startest</p>
				<h2 class="lc-title">Dein Lernen.<br /><em>Deine Daten.</em></h2>
				<p class="lc-lede">
					Wir speichern nur, was für deinen Lernfaden nötig ist: Konto, Fortschritt, Karten, Notizen
					und Skizzen. Keine Werbung, kein Tracking, keine Weitergabe an Dritte.
				</p>
			</div>
			<ul class="lc-facts">
				<li>
					<b>Jederzeit exportieren</b><span>Alle Lerndaten als JSON in den Einstellungen.</span>
				</li>
				<li>
					<b>Jederzeit löschen</b><span>
						Konto und Lerndaten mit einem Klick — sofort und vollständig.
					</span>
				</li>
				<li>
					<b>Nur essenzielle Cookies</b><span>Anmeldung und Login-Schutz, sonst nichts.</span>
				</li>
				<li><b>Verschlüsselt</b><span>TLS 1.3 und verschlüsselte Medienspeicherung.</span></li>
			</ul>
			<p class="lc-contact">
				Fragen? <a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a>
			</p>
		</section>

		<section class="lc-panel">
			<div class="lc-panel-inner">
				<p class="lc-kicker">Rechtliches · Version {LEGAL_VERSION}</p>
				<h1 id="legal-consent-title" class="lc-panel-title">
					Datenschutz, Nutzung und Alter bestätigen
				</h1>
				<p class="lc-panel-text">
					Bevor du Passerelle 2027 nutzt, lies bitte unsere Rechtsdokumente. Sie erklären, welche
					Daten wir wie bearbeiten, was du mit deinen Inhalten tun kannst und welche Regeln für die
					Nutzung gelten.
				</p>

				<nav class="lc-docs" aria-label="Rechtsdokumente">
					{#each LEGAL_DOCS as doc (doc.href)}
						<a href={doc.href}>{doc.label}</a>
					{/each}
				</nav>

				<label class="lc-check">
					<input type="checkbox" bind:checked={ageConfirmed} />
					<span>
						Ich habe die <a href="/datenschutz">Datenschutzerklärung</a> und die
						<a href="/nutzungsbedingungen">Nutzungsbedingungen</a> gelesen und bestätige, dass ich
						<strong>mindestens 16 Jahre alt</strong> bin oder die Einwilligung meiner gesetzlichen Vertretung
						habe.
					</span>
				</label>

				{#if errorMsg}
					<p class="lc-error" role="alert">{errorMsg}</p>
				{/if}

				<button
					type="button"
					class="lc-accept"
					disabled={!ageConfirmed || submitting}
					onclick={() => void accept()}
				>
					<ShieldCheck size={18} strokeWidth={1.9} aria-hidden="true" />
					{submitting ? 'Wird gespeichert…' : 'Bestätigen & weiterlernen'}
				</button>
				<p class="lc-fine">
					Deine Bestätigung wird mit Datum und Version {LEGAL_VERSION} gespeichert. Du kannst deine Daten
					jederzeit in den Einstellungen exportieren oder dein Konto löschen.
				</p>
			</div>
		</section>
	</div>
{/if}

<style>
	.lc-overlay {
		position: fixed;
		inset: 0;
		z-index: 300;
		display: grid;
		grid-template-columns: minmax(0, 1.02fr) minmax(0, 0.98fr);
		overflow-y: auto;
		background: var(--bg);
		color: var(--fg);
	}

	.lc-overlay:focus {
		outline: none;
	}

	.lc-poster {
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		gap: 28px;
		padding: clamp(26px, 4vw, 60px);
		background: var(--bg);
		border-right: 1px solid var(--border);
		min-width: 0;
	}

	.lc-kicker {
		margin: 0;
		font-family: var(--font-mono);
		font-size: 10px;
		letter-spacing: 0.04em;
		color: var(--accent-2);
	}

	.lc-title {
		margin: 18px 0 16px;
		font-family: var(--font-serif);
		font-weight: 520;
		font-size: clamp(2.8rem, 5.4vw, 4.8rem);
		line-height: 0.94;
		letter-spacing: -0.045em;
		color: var(--fg);
	}

	.lc-title em {
		font-weight: 380;
	}

	.lc-lede {
		margin: 0;
		max-width: 38ch;
		font-family: var(--font-serif);
		font-size: clamp(1.05rem, 1.5vw, 1.3rem);
		line-height: 1.45;
		color: var(--fg-secondary);
	}

	.lc-facts {
		list-style: none;
		margin: 0;
		padding: 0;
		border-top: 1px solid var(--border);
	}

	.lc-facts li {
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding: 12px 0;
		border-bottom: 1px solid var(--border);
	}

	.lc-facts b {
		font-family: var(--font-sans);
		font-size: 13px;
		font-weight: 650;
		color: var(--fg);
	}

	.lc-facts span {
		font-size: 12.5px;
		line-height: 1.5;
		color: var(--fg-secondary);
	}

	.lc-contact {
		margin: 0;
		font-family: var(--font-mono);
		font-size: 10px;
		color: var(--fg-muted);
		overflow-wrap: anywhere;
	}

	.lc-contact a {
		color: var(--fg);
	}

	.lc-panel {
		display: flex;
		align-items: center;
		padding: clamp(24px, 4vw, 60px);
		background: var(--surface);
		min-width: 0;
	}

	.lc-panel-inner {
		width: 100%;
		max-width: 560px;
		margin: 0 auto;
	}

	.lc-panel-title {
		margin: 12px 0 14px;
		font-family: var(--font-serif);
		font-weight: 520;
		font-size: clamp(1.9rem, 3vw, 2.75rem);
		line-height: 1.06;
		letter-spacing: -0.03em;
		color: var(--fg);
	}

	.lc-panel-text {
		margin: 0 0 18px;
		font-size: 14px;
		line-height: 1.65;
		color: var(--fg-secondary);
	}

	.lc-docs {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 8px;
		margin-bottom: 20px;
	}

	.lc-docs a {
		display: flex;
		align-items: center;
		min-height: 48px;
		padding: 8px 12px;
		background: var(--surface-elevated);
		border: 1px solid var(--border);
		font-size: 13px;
		font-weight: 600;
		color: var(--fg);
		text-decoration: none;
	}

	.lc-docs a:hover {
		background: var(--surface-sunken);
		border-color: var(--border-strong);
	}

	.lc-check {
		display: flex;
		align-items: flex-start;
		gap: 12px;
		min-height: 44px;
		padding: 14px;
		background: var(--surface-elevated);
		border: 1px solid var(--border);
		font-size: 13px;
		line-height: 1.55;
		color: var(--fg);
		cursor: pointer;
	}

	.lc-check input {
		flex: 0 0 auto;
		width: 22px;
		height: 22px;
		margin-top: 1px;
		accent-color: var(--accent);
	}

	.lc-check a {
		color: var(--accent-2);
		text-decoration: underline;
		text-underline-offset: 2px;
	}

	.lc-error {
		margin: 12px 0 0;
		padding: 10px 12px;
		background: var(--danger-soft);
		color: var(--fg);
		font-size: 12.5px;
	}

	.lc-accept {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 9px;
		width: 100%;
		min-height: 54px;
		margin-top: 16px;
		padding: 12px 18px;
		border: 0;
		border-radius: 0;
		background: var(--accent);
		color: var(--accent-fg);
		font-family: var(--font-sans);
		font-size: 15px;
		font-weight: 650;
		cursor: pointer;
	}

	.lc-accept:hover:not(:disabled) {
		background: var(--accent-hover);
	}

	.lc-accept:disabled {
		opacity: 0.45;
		cursor: not-allowed;
	}

	.lc-fine {
		margin: 12px 0 0;
		font-family: var(--font-mono);
		font-size: 9.5px;
		line-height: 1.6;
		color: var(--fg-muted);
	}

	@media (max-width: 900px) {
		.lc-overlay {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: auto auto;
		}

		.lc-poster {
			border-right: 0;
			border-bottom: 1px solid var(--border);
			padding: 24px 18px 20px;
			gap: 20px;
		}

		.lc-title {
			font-size: clamp(2.4rem, 12vw, 3.4rem);
			margin: 12px 0 10px;
		}

		.lc-lede {
			font-size: 1.02rem;
			max-width: none;
		}

		.lc-facts {
			display: grid;
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			gap: 0 16px;
		}

		.lc-panel {
			align-items: flex-start;
			padding: 22px 18px 36px;
		}

		.lc-docs {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
