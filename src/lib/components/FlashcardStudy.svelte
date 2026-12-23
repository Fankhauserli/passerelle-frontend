<script lang="ts">
	import { Eye, RotateCcw, X } from '@lucide/svelte';
	import { api } from '$lib/api/endpoints';
	import { cleanChapterTitle } from '$lib/domain/format';
	import { getSubjectMeta, SUBJECTS } from '$lib/domain/subjects';
	import { computeNextSm2, formatIntervalLabel, type Sm2Rating } from '$lib/domain/sm2';
	import type { FlashcardItem } from '$lib/types';
	import SubjectMark from '$lib/components/SubjectMark.svelte';
	import MarkdownView from '$lib/components/MarkdownView.svelte';
	import PencilCanvas from '$lib/components/PencilCanvas.svelte';
	import { gamificationStore } from '$lib/stores/gamification.svelte';
	import { uiStore } from '$lib/stores/ui.svelte';

	let {
		open = $bindable(false),
		subject = $bindable(''),
		opener = null,
		onclose,
		onreviewed
	}: {
		open?: boolean;
		subject?: string;
		opener?: HTMLElement | null;
		onclose?: () => void;
		onreviewed?: () => void;
	} = $props();

	const RATE_BUTTONS: Array<{
		rating: Sm2Rating;
		label: string;
		key: string;
		tone: string;
	}> = [
		{ rating: 1, label: 'Nochmal', key: '1', tone: 'again' },
		{ rating: 3, label: 'Schwer', key: '2', tone: 'hard' },
		{ rating: 4, label: 'Gut', key: '3', tone: 'good' },
		{ rating: 5, label: 'Leicht', key: '4', tone: 'easy' }
	];

	let overlayEl = $state<HTMLDivElement | null>(null);
	let closeBtn = $state<HTMLButtonElement | null>(null);
	let cards = $state<FlashcardItem[]>([]);
	let loading = $state(false);
	let errorMsg = $state<string | null>(null);
	let revealed = $state(false);
	let submitting = $state(false);
	let reviewedCount = $state(0);
	let ratingCounts = $state<Record<number, number>>({ 1: 0, 3: 0, 4: 0, 5: 0 });
	let loadSeq = 0;

	const activeCard = $derived(cards[0] ?? null);
	const subjectName = $derived(getSubjectMeta(subject)?.name ?? 'Alle Fächer');
	const deckTotal = $derived(reviewedCount + cards.length);
	const currentNumber = $derived(deckTotal > 0 ? Math.min(reviewedCount + 1, deckTotal) : 0);
	const progressPct = $derived(
		deckTotal > 0 ? Math.min(100, Math.round((reviewedCount / deckTotal) * 100)) : 0
	);
	const finished = $derived(!loading && !errorMsg && !activeCard && reviewedCount > 0);
	const emptyDeck = $derived(!loading && !errorMsg && !activeCard && reviewedCount === 0);
	const chapterTitle = $derived(
		activeCard?.document_slug ? cleanChapterTitle(activeCard.document_slug).title : null
	);

	async function loadDeck(filter: string) {
		const seq = ++loadSeq;
		loading = true;
		errorMsg = null;
		revealed = false;
		submitting = false;
		cards = [];
		reviewedCount = 0;
		ratingCounts = { 1: 0, 3: 0, 4: 0, 5: 0 };
		try {
			const res = await api.flashcardsDue({
				subject: filter || undefined,
				limit: 200
			});
			if (seq !== loadSeq) return;
			cards = res.cards;
		} catch (err) {
			if (seq !== loadSeq) return;
			errorMsg = err instanceof Error ? err.message : 'Karteikarten konnten nicht geladen werden.';
		} finally {
			if (seq === loadSeq) loading = false;
		}
	}

	$effect(() => {
		if (!open) return;
		const filter = subject;
		void loadDeck(filter);
	});

	function close() {
		open = false;
		onclose?.();
	}

	async function rateCard(rating: Sm2Rating) {
		if (!activeCard || submitting) return;
		const current = activeCard;
		submitting = true;
		try {
			await api.reviewFlashcard(current, rating);
			void gamificationStore.recordEvent('flashcard', current.id);
			cards = cards.filter((card) => card.id !== current.id);
			revealed = false;
			reviewedCount += 1;
			ratingCounts = { ...ratingCounts, [rating]: (ratingCounts[rating] ?? 0) + 1 };
			onreviewed?.();
		} catch {
			uiStore.toast('Bewertung konnte nicht gespeichert werden.', 'error');
		} finally {
			submitting = false;
		}
	}

	$effect(() => {
		if (!open || !overlayEl) return;
		const overlay = overlayEl;
		const previousOverflow = document.body.style.overflow;
		const previousFocus =
			document.activeElement instanceof HTMLElement ? document.activeElement : null;
		document.body.style.overflow = 'hidden';
		const focusDialog = () => {
			const target = closeBtn ?? overlay;
			if (!overlay.contains(document.activeElement)) target?.focus();
			else if (document.activeElement === overlay && closeBtn) closeBtn.focus();
		};
		focusDialog();
		const focusRaf = requestAnimationFrame(focusDialog);
		const focusTimer = window.setTimeout(focusDialog, 120);

		function onKeydown(e: KeyboardEvent) {
			const target = e.target as HTMLElement | null;
			const tag = target?.tagName;
			if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
				return;
			}
			if (e.key === 'Escape') {
				e.preventDefault();
				close();
				return;
			}
			if (e.key === 'Tab') {
				const focusables = Array.from(
					overlayEl?.querySelectorAll<HTMLElement>(
						'a[href], button:not([disabled]), select:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
					) ?? []
				).filter((el) => el.offsetParent !== null);
				if (focusables.length === 0) {
					e.preventDefault();
					return;
				}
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
				return;
			}
			if (!activeCard) return;
			if ((e.key === ' ' || e.key === 'Enter') && !revealed) {
				if (target?.closest('button, a')) return;
				e.preventDefault();
				revealed = true;
				return;
			}
			if (revealed && (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4')) {
				e.preventDefault();
				const map: Record<string, Sm2Rating> = { '1': 1, '2': 3, '3': 4, '4': 5 };
				void rateCard(map[e.key]);
			}
		}

		window.addEventListener('keydown', onKeydown);
		return () => {
			window.removeEventListener('keydown', onKeydown);
			cancelAnimationFrame(focusRaf);
			window.clearTimeout(focusTimer);
			document.body.style.overflow = previousOverflow;
			const restore = opener ?? previousFocus;
			if (restore?.isConnected) {
				queueMicrotask(() => restore.focus());
			}
		};
	});
</script>

{#if open}
	<div
		bind:this={overlayEl}
		class="fs-overlay"
		role="dialog"
		aria-modal="true"
		aria-label="Karteikarten im Vollbild"
		tabindex="-1"
	>
		<header class="fs-bar">
			<div class="fs-bar-left">
				<button
					bind:this={closeBtn}
					type="button"
					class="fs-exit"
					onclick={close}
					aria-label="Vollbild beenden"
				>
					<X size={18} strokeWidth={1.8} aria-hidden="true" />
					<span>Beenden</span>
				</button>
				<div class="fs-title-block">
					<span class="fs-kicker">Karteikarten · Vollbild</span>
					<h1 class="fs-title">Active Recall</h1>
				</div>
			</div>

			<div class="fs-progress" aria-live="polite">
				<span class="fs-progress-label">
					{#if loading}
						Lädt…
					{:else if activeCard}
						Karte {currentNumber} / {deckTotal}
					{:else if finished}
						{reviewedCount} wiederholt
					{:else}
						0 Karten
					{/if}
				</span>
				<div
					class="fs-progress-track"
					role="progressbar"
					aria-label="Fortschritt dieser Runde"
					aria-valuemin="0"
					aria-valuemax="100"
					aria-valuenow={progressPct}
				>
					<span class="fs-progress-fill" style={`width: ${progressPct}%`}></span>
				</div>
			</div>

			<div class="fs-bar-right">
				<label class="fs-subject-wrap">
					<span class="fs-subject-label">Fach</span>
					<select bind:value={subject} class="fs-select" aria-label="Fach wählen">
						<option value="">Alle Fächer</option>
						{#each SUBJECTS as s (s.slug)}
							<option value={s.slug}>{s.name}</option>
						{/each}
					</select>
				</label>
				<span class="fs-shortcuts">Leertaste · 1–4</span>
			</div>
		</header>

		{#if loading}
			<div class="fs-state" role="status" aria-live="polite">
				<p class="fs-state-kicker">Deck wird vorbereitet</p>
				<h2 class="fs-state-title">Karteikarten werden geladen…</h2>
			</div>
		{:else if errorMsg}
			<div class="fs-state" role="alert">
				<p class="fs-state-kicker">Verbindung fehlgeschlagen</p>
				<h2 class="fs-state-title">Deck konnte nicht geladen werden.</h2>
				<p class="fs-state-text">{errorMsg}</p>
				<div class="fs-state-actions">
					<button type="button" class="fs-btn-primary" onclick={() => loadDeck(subject)}>
						<RotateCcw size={15} strokeWidth={1.8} aria-hidden="true" /> Erneut laden
					</button>
					<button type="button" class="fs-btn-secondary" onclick={close}>Zurück</button>
				</div>
			</div>
		{:else if finished}
			<div class="fs-state">
				<p class="fs-state-kicker">Runde abgeschlossen · {subjectName}</p>
				<h2 class="fs-state-title">Für heute geschafft.</h2>
				<p class="fs-state-text">
					{reviewedCount}
					{reviewedCount === 1 ? 'Karte' : 'Karten'} wiederholt — dein SM-2-Plan kennt die nächsten Fälligkeiten
					bereits.
				</p>
				<div class="fs-finish-stats">
					{#each RATE_BUTTONS as btn (btn.rating)}
						<div class="fs-finish-stat">
							<span class="fs-finish-count">{ratingCounts[btn.rating] ?? 0}</span>
							<span class="fs-finish-label">{btn.label}</span>
						</div>
					{/each}
				</div>
				<div class="fs-state-actions">
					<button type="button" class="fs-btn-primary" onclick={close}>
						Zurück zu den Karteikarten
					</button>
					<button type="button" class="fs-btn-secondary" onclick={() => loadDeck(subject)}>
						<RotateCcw size={15} strokeWidth={1.8} aria-hidden="true" /> Deck neu laden
					</button>
				</div>
			</div>
		{:else if emptyDeck}
			<div class="fs-state">
				<p class="fs-state-kicker">Deck leer · {subjectName}</p>
				<h2 class="fs-state-title">Keine fälligen Karten.</h2>
				<p class="fs-state-text">
					Für dieses Fach stehen gerade keine Wiederholungen oder neuen Karten an. Wähle oben ein
					anderes Fach oder komm später wieder.
				</p>
				<div class="fs-state-actions">
					<button type="button" class="fs-btn-primary" onclick={close}>
						Zurück zu den Karteikarten
					</button>
				</div>
			</div>
		{:else if activeCard}
			<div class="fs-body">
				<main class="fs-stage">
					<div class="fs-card-area">
						<div class="fs-card-meta">
							<span class="fs-card-meta-left">
								<SubjectMark slug={activeCard.subject_slug} showCode size="xs" />
								{#if activeCard.document_slug}
									<a
										href={`/kapitel/${encodeURIComponent(activeCard.document_slug)}`}
										class="fs-chapter-link"
									>
										{chapterTitle}
									</a>
								{/if}
							</span>
							<span class="fs-card-badges">
								<span class="fs-badge">
									{activeCard.last_reviewed_at ? 'Wiederholung' : 'Neue Karte'}
								</span>
								<span class="fs-mono">EF {activeCard.ease_factor.toFixed(2)}</span>
							</span>
						</div>

						<article class="fs-card">
							<div class="fs-card-face">
								<p class="fs-face-label">Frage</p>
								<div class="fs-question">
									<MarkdownView markdown={activeCard.front_markdown} variant="faden" />
								</div>
							</div>
							{#if revealed}
								<div class="fs-card-answer">
									<p class="fs-face-label">Antwort</p>
									<div class="fs-answer">
										<MarkdownView markdown={activeCard.back_markdown} variant="faden" />
									</div>
								</div>
							{/if}
						</article>

						<div class="fs-actions">
							{#if !revealed}
								<button
									type="button"
									class="fs-reveal"
									onclick={() => (revealed = true)}
									aria-label="Antwort zeigen"
								>
									<Eye size={18} strokeWidth={1.8} aria-hidden="true" />
									<span>Antwort zeigen</span>
									<span class="fs-key-hint">Leertaste</span>
								</button>
							{:else}
								{@const state = {
									repetitions: activeCard.repetitions,
									interval_days: activeCard.interval_days,
									ease_factor: activeCard.ease_factor,
									lapses: activeCard.lapses
								}}
								<div class="fs-rates" role="group" aria-label="Wie gut wusstest du die Antwort?">
									{#each RATE_BUTTONS as btn (btn.rating)}
										{@const next = computeNextSm2(state, btn.rating)}
										<button
											type="button"
											class={`fs-rate fs-rate--${btn.tone}`}
											disabled={submitting}
											onclick={() => void rateCard(btn.rating)}
											aria-label={`${btn.label} — nächstes Intervall ${formatIntervalLabel(next.interval_days)}`}
										>
											<span class="fs-rate-key" aria-hidden="true">{btn.key}</span>
											<span class="fs-rate-label">{btn.label}</span>
											<span class="fs-rate-interval">
												{formatIntervalLabel(next.interval_days)}
											</span>
										</button>
									{/each}
								</div>
								<p class="fs-answer-note">
									Bewertung speichert SM-2 und leert den Skizzenblock für die nächste Karte.
								</p>
							{/if}
						</div>
					</div>
				</main>

				<aside class="fs-scratch" aria-label="Skizzenblock für diese Karte">
					<div class="fs-scratch-head">
						<div>
							<p class="fs-kicker">Skizzenblock</p>
							<h2 class="fs-scratch-title">Denkraum für diese Karte</h2>
						</div>
						<p class="fs-scratch-note">Apple Pencil · leert sich nach jeder Karte</p>
					</div>
					<div class="fs-scratch-pad">
						{#key activeCard.id}
							<PencilCanvas
								ephemeral
								scope="scratch"
								itemKey={`flashcard-${activeCard.id}`}
								height="fill"
								compact
								emptyTitle="Rechnen, skizzieren, herleiten"
								emptySubtitle="Nur für diese Karte — wird beim Wechsel geleert"
							/>
						{/key}
					</div>
				</aside>
			</div>
		{/if}
	</div>
{/if}

<style>
	.fs-overlay {
		position: fixed;
		inset: 0;
		z-index: 200;
		display: flex;
		flex-direction: column;
		background: var(--bg);
		color: var(--fg);
		overscroll-behavior: contain;
	}

	.fs-overlay:focus {
		outline: none;
	}

	.fs-bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 10px 18px;
		flex: 0 0 auto;
		padding: max(10px, env(safe-area-inset-top)) clamp(14px, 2.2vw, 28px) 10px;
		background: var(--surface);
		border-bottom: 1px solid var(--border);
	}

	.fs-bar-left,
	.fs-bar-right {
		display: flex;
		align-items: center;
		gap: 12px;
		min-width: 0;
	}

	.fs-exit {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		min-height: 44px;
		min-width: 44px;
		padding: 0 12px;
		border: 1px solid var(--border-strong);
		border-radius: 0;
		background: var(--surface-elevated);
		color: var(--fg);
		font-family: var(--font-sans);
		font-size: 12.5px;
		font-weight: 600;
		cursor: pointer;
	}

	.fs-exit:hover {
		background: var(--surface-sunken);
	}

	.fs-title-block {
		min-width: 0;
	}

	.fs-kicker {
		display: block;
		margin: 0;
		font-family: var(--font-mono);
		font-size: 9.5px;
		line-height: 1.4;
		letter-spacing: 0.04em;
		color: var(--accent-2);
	}

	.fs-title {
		margin: 0;
		font-family: var(--font-serif);
		font-weight: 520;
		font-size: 21px;
		line-height: 1.05;
		letter-spacing: -0.025em;
		color: var(--fg);
	}

	.fs-progress {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 150px;
		flex: 1 1 180px;
		max-width: 340px;
	}

	.fs-progress-label {
		font-family: var(--font-mono);
		font-size: 10.5px;
		color: var(--fg-secondary);
		font-variant-numeric: tabular-nums;
	}

	.fs-progress-track {
		height: 4px;
		width: 100%;
		background: var(--surface-sunken);
		overflow: hidden;
	}

	.fs-progress-fill {
		display: block;
		height: 100%;
		background: var(--accent-2);
		transition: width 180ms ease;
	}

	.fs-subject-wrap {
		display: flex;
		align-items: center;
		gap: 6px;
		min-width: 0;
	}

	.fs-subject-label {
		font-family: var(--font-mono);
		font-size: 9.5px;
		letter-spacing: 0.04em;
		color: var(--fg-muted);
	}

	.fs-select {
		min-height: 44px;
		max-width: 100%;
		padding: 0 8px;
		border: 1px solid var(--border-strong);
		border-radius: 0;
		background: var(--surface-elevated);
		color: var(--fg);
		font-family: var(--font-sans);
		font-size: 12.5px;
	}

	.fs-shortcuts {
		font-family: var(--font-mono);
		font-size: 9.5px;
		color: var(--fg-muted);
		white-space: nowrap;
	}

	.fs-body {
		display: grid;
		grid-template-columns: minmax(0, 1.08fr) minmax(360px, 0.92fr);
		flex: 1 1 auto;
		min-height: 0;
	}

	.fs-stage {
		display: flex;
		flex-direction: column;
		min-width: 0;
		min-height: 0;
		overflow-y: auto;
		background: var(--surface);
		padding: clamp(18px, 3vw, 38px) clamp(16px, 3.4vw, 48px);
	}

	.fs-card-area {
		display: flex;
		flex-direction: column;
		justify-content: center;
		width: 100%;
		max-width: 760px;
		min-height: 100%;
		margin: 0 auto;
	}

	.fs-card-meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 6px 14px;
		margin-bottom: 14px;
		font-size: 11px;
		color: var(--fg-muted);
	}

	.fs-card-meta-left,
	.fs-card-badges {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
		min-width: 0;
	}

	.fs-chapter-link {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-size: 12px;
		color: var(--fg-secondary);
		text-decoration: none;
		overflow-wrap: anywhere;
	}

	.fs-chapter-link:hover {
		color: var(--fg);
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.fs-badge {
		font-family: var(--font-mono);
		font-size: 9px;
		letter-spacing: 0.04em;
		padding: 2px 6px;
		background: var(--accent-soft);
		color: var(--accent);
	}

	.fs-mono {
		font-family: var(--font-mono);
		font-size: 10px;
		font-variant-numeric: tabular-nums;
	}

	.fs-card {
		width: 100%;
		background: var(--surface-elevated);
		padding: clamp(20px, 3.2vw, 42px);
	}

	.fs-face-label {
		margin: 0 0 12px;
		font-family: var(--font-mono);
		font-size: 9.5px;
		letter-spacing: 0.05em;
		color: var(--accent-2);
	}

	.fs-question :global(.editorial-prose) {
		font-family: var(--font-serif);
		font-size: clamp(1.45rem, 2.4vw, 2.15rem);
		font-weight: 440;
		line-height: 1.28;
		letter-spacing: -0.015em;
		color: var(--fg);
		max-width: 48ch;
		overflow-wrap: anywhere;
	}

	.fs-question :global(.editorial-prose p) {
		margin: 0.35rem 0;
	}

	.fs-card-answer {
		margin-top: 22px;
		padding-top: 18px;
		border-top: 1px solid var(--border);
	}

	.fs-answer {
		overflow-x: auto;
		max-width: 100%;
	}

	.fs-answer :global(.editorial-prose) {
		font-size: clamp(0.95rem, 1.15vw, 1.06rem);
		line-height: 1.62;
		max-width: 68ch;
		overflow-wrap: anywhere;
	}

	.fs-actions {
		margin-top: 18px;
	}

	.fs-reveal {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 10px;
		width: 100%;
		min-height: 58px;
		padding: 12px 20px;
		border: 0;
		border-radius: 0;
		background: var(--accent);
		color: var(--accent-fg);
		font-family: var(--font-sans);
		font-size: 15px;
		font-weight: 650;
		cursor: pointer;
		transition: background-color 140ms ease;
	}

	.fs-reveal:hover {
		background: var(--accent-hover);
	}

	.fs-key-hint {
		font-family: var(--font-mono);
		font-size: 9.5px;
		font-weight: 400;
		opacity: 0.75;
	}

	.fs-rates {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 8px;
	}

	.fs-rate {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 2px;
		min-height: 62px;
		padding: 8px 6px;
		border: 1px solid var(--border);
		border-radius: 0;
		background: var(--surface-elevated);
		cursor: pointer;
		transition:
			background-color 140ms ease,
			border-color 140ms ease;
	}

	.fs-rate:hover:not(:disabled) {
		background: var(--surface-sunken);
		border-color: var(--border-strong);
	}

	.fs-rate:disabled {
		opacity: 0.55;
		cursor: wait;
	}

	.fs-rate-key {
		position: absolute;
		top: 5px;
		right: 6px;
		font-family: var(--font-mono);
		font-size: 8.5px;
		color: var(--fg-muted);
	}

	.fs-rate-label {
		font-family: var(--font-sans);
		font-size: 13px;
		font-weight: 650;
		line-height: 1.2;
	}

	.fs-rate-interval {
		font-family: var(--font-mono);
		font-size: 10px;
		line-height: 1.3;
		color: var(--fg-muted);
		font-variant-numeric: tabular-nums;
	}

	.fs-rate--again .fs-rate-label {
		color: var(--danger);
	}

	.fs-rate--hard .fs-rate-label {
		color: var(--warning);
	}

	.fs-rate--good .fs-rate-label {
		color: var(--success);
	}

	.fs-rate--easy .fs-rate-label {
		color: var(--info);
	}

	.fs-answer-note {
		margin: 10px 0 0;
		font-family: var(--font-mono);
		font-size: 9px;
		line-height: 1.5;
		color: var(--fg-muted);
	}

	.fs-scratch {
		display: flex;
		flex-direction: column;
		min-width: 0;
		min-height: 0;
		background: var(--bg);
		border-left: 1px solid var(--border);
	}

	.fs-scratch-head {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: 4px 14px;
		flex: 0 0 auto;
		padding: 16px clamp(14px, 2vw, 24px) 12px;
	}

	.fs-scratch-title {
		margin: 4px 0 0;
		font-family: var(--font-serif);
		font-weight: 520;
		font-size: clamp(1.15rem, 1.8vw, 1.45rem);
		line-height: 1.1;
		letter-spacing: -0.02em;
		color: var(--fg);
	}

	.fs-scratch-note {
		margin: 0;
		font-family: var(--font-mono);
		font-size: 9px;
		line-height: 1.5;
		color: var(--fg-muted);
	}

	.fs-scratch-pad {
		display: flex;
		flex: 1 1 auto;
		min-height: 0;
		min-width: 0;
	}

	.fs-state {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		justify-content: center;
		gap: 10px;
		flex: 1 1 auto;
		padding: clamp(28px, 6vw, 80px);
		background: var(--surface);
		min-height: 0;
		overflow-y: auto;
	}

	.fs-state-kicker {
		margin: 0;
		font-family: var(--font-mono);
		font-size: 10px;
		letter-spacing: 0.04em;
		color: var(--accent-2);
	}

	.fs-state-title {
		margin: 0;
		font-family: var(--font-serif);
		font-weight: 520;
		font-size: clamp(2rem, 4.4vw, 3.6rem);
		line-height: 1;
		letter-spacing: -0.035em;
		color: var(--fg);
	}

	.fs-state-text {
		margin: 4px 0 10px;
		max-width: 54ch;
		font-size: 15px;
		line-height: 1.55;
		color: var(--fg-secondary);
	}

	.fs-state-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}

	.fs-btn-primary,
	.fs-btn-secondary {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		min-height: 44px;
		padding: 0 18px;
		border-radius: 0;
		font-family: var(--font-sans);
		font-size: 13px;
		font-weight: 600;
		cursor: pointer;
	}

	.fs-btn-primary {
		border: 0;
		background: var(--accent);
		color: var(--accent-fg);
	}

	.fs-btn-primary:hover {
		background: var(--accent-hover);
	}

	.fs-btn-secondary {
		border: 1px solid var(--border-strong);
		background: var(--surface-elevated);
		color: var(--fg);
	}

	.fs-btn-secondary:hover {
		background: var(--surface-sunken);
	}

	.fs-finish-stats {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		margin: 6px 0 12px;
	}

	.fs-finish-stat {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 88px;
		padding: 12px 14px;
		background: var(--surface-elevated);
	}

	.fs-finish-count {
		font-family: var(--font-serif);
		font-size: 30px;
		line-height: 1;
		color: var(--fg);
		font-variant-numeric: tabular-nums;
	}

	.fs-finish-label {
		font-family: var(--font-mono);
		font-size: 9.5px;
		color: var(--fg-muted);
	}

	@media (max-width: 900px) {
		.fs-bar {
			gap: 8px 12px;
		}

		.fs-title-block {
			display: none;
		}

		.fs-shortcuts {
			display: none;
		}

		.fs-progress {
			order: 3;
			flex: 1 0 100%;
			max-width: none;
		}

		.fs-body {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: minmax(0, auto) minmax(0, 1fr);
		}

		.fs-stage {
			padding: 14px 14px 16px;
			max-height: 42dvh;
		}

		.fs-card-area {
			min-height: 0;
			justify-content: flex-start;
		}

		.fs-card {
			padding: 16px;
		}

		.fs-question :global(.editorial-prose) {
			font-size: clamp(1.25rem, 5vw, 1.65rem);
		}

		.fs-reveal {
			min-height: 52px;
		}

		.fs-scratch {
			border-left: 0;
			border-top: 1px solid var(--border);
		}

		.fs-scratch-head {
			padding: 10px 14px 8px;
		}

		.fs-scratch-title {
			font-size: 1.1rem;
		}

		.fs-scratch-note {
			display: none;
		}

		.fs-scratch :global(.pencil-toolbar) {
			flex-wrap: nowrap;
			justify-content: flex-start;
			overflow-x: auto;
			padding: 6px 8px;
		}

		.fs-scratch :global(.pencil-toolbar-main),
		.fs-scratch :global(.pencil-toolbar-actions) {
			flex-wrap: nowrap;
			flex: 0 0 auto;
		}
	}

	@media (max-width: 520px) {
		.fs-rates {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.fs-rate {
			min-height: 56px;
		}

		.fs-answer-note {
			display: none;
		}

		.fs-state {
			padding: 24px 18px;
		}
	}
</style>
