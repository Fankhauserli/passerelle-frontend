<script lang="ts">
	import '$lib/components/der-faden-editorial.css';
	import { page } from '$app/state';
	import {
		AlertCircle,
		Pause,
		PenTool,
		Play,
		RefreshCw,
		RotateCcw,
		Save,
		Trash2
	} from '@lucide/svelte';
	import { api } from '$lib/api/endpoints';
	import { formatCleanTitle } from '$lib/domain/format';
	import { combineWrittenAndOral, formatGrade, gradeFromPoints } from '$lib/domain/grades';
	import { formatDateCh, formatDuration } from '$lib/domain/countdown';
	import { PRUEFUNGSBEREICHE } from '$lib/domain/subjects';
	import type { ProbetestDetail } from '$lib/types';
	import MarkdownView from '$lib/components/MarkdownView.svelte';
	import PencilCanvas from '$lib/components/PencilCanvas.svelte';
	import FundamentumDrawer from '$lib/components/FundamentumDrawer.svelte';
	import { gamificationStore } from '$lib/stores/gamification.svelte';
	import { uiStore } from '$lib/stores/ui.svelte';

	let exam = $state<ProbetestDetail | null>(null);
	let loading = $state(true);
	let errorMsg = $state<string | null>(null);
	let scratchOpen = $state(false);

	// Exam Timer state
	let running = $state(false);
	let elapsedSec = $state(0);
	let startedAt = $state<string | null>(null);
	let timerHandle: ReturnType<typeof setInterval> | null = null;

	// Grading inputs
	let sectionScores = $state<Record<string, string>>({});
	let manualWrittenGrade = $state('');
	let oralGradeInput = $state('');
	let attemptNotes = $state('');
	let saving = $state(false);

	// `bind:value` on number inputs coerces values to numbers (or undefined), so
	// normalize before trimming/parsing scores and grades.
	function rawText(value: unknown): string {
		return value === null || value === undefined ? '' : String(value);
	}

	const slug = $derived(page.params.slug || '');
	const examTitle = $derived(exam ? formatCleanTitle(exam.title, exam.slug) : slug);
	const totalSec = $derived((exam?.written_minutes ?? 180) * 60);
	const remainingSec = $derived(Math.max(0, totalSec - elapsedSec));
	const elapsedPct = $derived(totalSec > 0 ? Math.min(100, (elapsedSec / totalSec) * 100) : 0);
	const isTimeLow = $derived(remainingSec <= 600 && elapsedSec > 0);
	const examArea = $derived(
		exam ? PRUEFUNGSBEREICHE.find((item) => item.key === exam?.pruefungsbereich) : undefined
	);

	const hasWrittenPoints = $derived(
		Object.values(sectionScores).some((raw) => rawText(raw).trim() !== '')
	);

	const enteredPoints = $derived(
		Object.values(sectionScores).reduce((sum, raw) => {
			const n = Number(raw);
			return Number.isFinite(n) && n >= 0 ? sum + n : sum;
		}, 0)
	);

	const calculatedWrittenGrade = $derived.by(() => {
		if (exam?.written_max_points && exam.written_max_points > 0) {
			return hasWrittenPoints ? gradeFromPoints(enteredPoints, exam.written_max_points) : null;
		}
		const n = Number(manualWrittenGrade);
		return Number.isFinite(n) && n >= 1 && n <= 6 ? n : null;
	});

	const calculatedFinalGrade = $derived.by(() => {
		const w = calculatedWrittenGrade;
		if (w === null) return null;
		const oralRaw = rawText(oralGradeInput).trim();
		const o = Number(oralRaw);
		if (exam?.has_oral && oralRaw !== '' && Number.isFinite(o) && o >= 1 && o <= 6) {
			return combineWrittenAndOral(w, o);
		}
		return w;
	});

	async function load(s: string) {
		if (!s) return;
		loading = true;
		errorMsg = null;
		try {
			exam = await api.probetest(s);
			const nextScores: Record<string, string> = {};
			for (const sec of exam.sections) nextScores[sec.code] = '';
			sectionScores = nextScores;
		} catch (err) {
			errorMsg = err instanceof Error ? err.message : 'Probetest konnte nicht geladen werden.';
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		void load(slug);
		return () => {
			if (timerHandle) clearInterval(timerHandle);
		};
	});

	function startTimer() {
		if (running) return;
		running = true;
		if (!startedAt) startedAt = new Date().toISOString();
		timerHandle = setInterval(() => {
			elapsedSec += 1;
		}, 1000);
	}

	function pauseTimer() {
		running = false;
		if (timerHandle) {
			clearInterval(timerHandle);
			timerHandle = null;
		}
	}

	function resetTimer() {
		pauseTimer();
		elapsedSec = 0;
		startedAt = null;
	}

	async function recordAttempt() {
		if (!exam) return;
		saving = true;
		const parsedScores: Record<string, number> = {};
		for (const [k, v] of Object.entries(sectionScores)) {
			const raw = rawText(v).trim();
			const n = Number(raw);
			if (raw !== '' && Number.isFinite(n)) parsedScores[k] = n;
		}
		const oralRaw = rawText(oralGradeInput).trim();
		try {
			const created = await api.createAttempt(exam.slug, {
				started_at: startedAt ?? new Date().toISOString(),
				completed_at: new Date().toISOString(),
				elapsed_seconds: elapsedSec,
				section_scores: parsedScores,
				written_points: exam.written_max_points ? enteredPoints : null,
				written_max_points: exam.written_max_points,
				written_grade: exam.written_max_points ? null : calculatedWrittenGrade,
				oral_grade: oralRaw !== '' && Number.isFinite(Number(oralRaw)) ? Number(oralRaw) : null,
				notes: attemptNotes
			});
			exam = { ...exam, attempts: [created, ...exam.attempts] };
			attemptNotes = '';
			pauseTimer();
			uiStore.toast('Prüfungsversuch gespeichert.', 'success');
			void gamificationStore.recordEvent('probetest', exam.slug, 'Probetest abgeschlossen!');
		} catch {
			uiStore.toast('Versuch konnte nicht gespeichert werden.', 'error');
		} finally {
			saving = false;
		}
	}

	async function removeAttempt(attemptId: string) {
		if (!exam) return;
		try {
			await api.deleteAttempt(exam.slug, attemptId);
			exam = { ...exam, attempts: exam.attempts.filter((a) => a.id !== attemptId) };
			uiStore.toast('Versuch gelöscht.', 'info');
		} catch {
			uiStore.toast('Löschen fehlgeschlagen.', 'error');
		}
	}
</script>

<div class="df-page pt-exam-page">
	{#if loading}
		<div class="pt-exam-single">
			<nav class="pt-crumb" aria-label="Breadcrumb">
				<a href="/probetests">Probetests</a>
				<span aria-hidden="true">/</span>
				<span>{slug}</span>
			</nav>
			<div class="pt-skel-bar" aria-hidden="true"></div>
			<div class="pt-skel-sheet" aria-hidden="true"></div>
		</div>
	{:else if errorMsg}
		<div class="pt-exam-single">
			<nav class="pt-crumb" aria-label="Breadcrumb">
				<a href="/probetests">Probetests</a>
				<span aria-hidden="true">/</span>
				<span>{slug}</span>
			</nav>
			<div class="df-error" role="alert">
				<AlertCircle size={18} strokeWidth={1.7} class="df-error-icon" aria-hidden="true" />
				<div>
					<p class="df-error-title">Probetest konnte nicht geladen werden</p>
					<p class="df-error-text">{errorMsg}</p>
					<button type="button" class="df-btn df-btn-secondary" onclick={() => load(slug)}>
						<RefreshCw size={14} strokeWidth={1.7} aria-hidden="true" />
						Erneut versuchen
					</button>
				</div>
			</div>
		</div>
	{:else if exam}
		<div class="pt-exam-layout">
			<div class="pt-exam-main">
				<nav class="pt-crumb" aria-label="Breadcrumb">
					<a href="/probetests">Probetests</a>
					<span aria-hidden="true">/</span>
					<span>{examTitle}</span>
				</nav>

				<header class="pt-exam-head">
					<p class="df-kicker pt-exam-kicker">
						Probetest · {examArea?.label ?? exam.pruefungsbereich}
						{#if exam.has_oral}
							· mit mündlicher Prüfung
						{/if}
					</p>
					<h1 class="pt-exam-title">{examTitle}</h1>
					<p class="pt-exam-meta">
						Vorgabe {exam.written_minutes} min
						{#if exam.written_max_points}
							· {exam.written_max_points} Punkte
						{/if}
						{#if exam.has_oral}
							· Mündlich {exam.oral_prep_minutes ?? 15}+{exam.oral_exam_minutes ?? 15} min
						{/if}
					</p>
				</header>

				<!-- Sticky timer band: stays within reach while scrolling the exam -->
				<section class="pt-timer" aria-label="Prüfungszeit und Steuerung">
					<div class="pt-timer-inner">
						<div class="pt-timer-main">
							<p class="pt-timer-lab">
								{running
									? 'Prüfungszeit läuft'
									: elapsedSec > 0
										? 'Prüfungszeit pausiert'
										: 'Prüfungszeit bereit'}
							</p>
							<div class="pt-timer-clock" class:is-low={isTimeLow}>
								{formatDuration(remainingSec)}
							</div>
							<p class="pt-timer-sub">Restzeit · Vorgabe {exam.written_minutes} min</p>
						</div>
						<div class="pt-timer-controls">
							{#if running}
								<button type="button" class="df-btn df-btn-secondary" onclick={pauseTimer}>
									<Pause size={15} strokeWidth={1.8} aria-hidden="true" /> Pause
								</button>
							{:else}
								<button type="button" class="df-btn df-btn-primary" onclick={startTimer}>
									<Play size={15} strokeWidth={1.8} aria-hidden="true" />
									{elapsedSec > 0 ? 'Weiter' : 'Start'}
								</button>
							{/if}
							<button
								type="button"
								class="df-btn df-btn-ghost df-btn-icon"
								aria-label="Timer zurücksetzen"
								onclick={resetTimer}
							>
								<RotateCcw size={15} strokeWidth={1.7} aria-hidden="true" />
							</button>
							<FundamentumDrawer />
							<button
								type="button"
								class={`df-btn ${scratchOpen ? 'df-btn-primary' : 'df-btn-secondary'} pt-scratch-btn`}
								aria-label="Schmierpapier"
								aria-pressed={scratchOpen}
								onclick={() => (scratchOpen = !scratchOpen)}
							>
								<PenTool size={14} strokeWidth={1.8} aria-hidden="true" />
								<span class="pt-scratch-label">Schmierpapier</span>
							</button>
						</div>
					</div>
					<div
						class="df-progress pt-timer-progress"
						role="progressbar"
						aria-label="Prüfungszeit"
						aria-valuemin={0}
						aria-valuemax={100}
						aria-valuenow={Math.round(elapsedPct)}
					>
						<span
							style={`transform: scaleX(${(elapsedPct / 100).toFixed(4)}); background-color: ${
								isTimeLow ? 'var(--df-danger)' : 'var(--df-accent-2)'
							};`}
						></span>
					</div>
				</section>

				{#if scratchOpen}
					<div class="pt-scratch">
						<PencilCanvas
							scope="probetest"
							itemKey={exam.slug}
							title={`Schmierpapier · ${examTitle}`}
							height={360}
						/>
					</div>
				{/if}

				<!-- Exam content (Musterlösungen stay collapsed until revealed) -->
				<article class="pt-exam-sheet">
					<MarkdownView markdown={exam.body_markdown} collapseSolutions isProbetest />
				</article>
			</div>

			<aside class="pt-exam-rail" aria-label="Auswertung und Versuche">
				<section class="pt-score" aria-labelledby="pt-score-title">
					<div class="pt-rail-head">
						<h2 id="pt-score-title" class="pt-rail-title">Auswertung &amp; Note</h2>
						<span class="pt-rail-meta">Notenrechner 1.0–6.0</span>
					</div>

					<div class="pt-score-body">
						{#if exam.written_max_points}
							<div class="pt-section-scores">
								{#each exam.sections as sec (sec.code)}
									<div class="pt-score-row">
										<label for={`sec-${sec.code}`} class="pt-score-label">
											<span class="pt-score-code">{sec.code}</span>
											<span class="pt-score-name">{sec.label}</span>
											{#if sec.max_points}
												<span class="pt-score-max">/{sec.max_points}</span>
											{/if}
										</label>
										<input
											id={`sec-${sec.code}`}
											type="number"
											step="0.5"
											min="0"
											max={sec.max_points ?? undefined}
											bind:value={sectionScores[sec.code]}
											class="df-input pt-score-input"
										/>
									</div>
								{/each}
								<div class="pt-score-total">
									<span>Punkte total</span>
									<span class="df-mono">{enteredPoints} / {exam.written_max_points}</span>
								</div>
							</div>
						{:else}
							<div class="pt-field">
								<label for="manual-written" class="df-label">Note schriftlich (1.0–6.0)</label>
								<input
									id="manual-written"
									type="number"
									step="0.5"
									min="1"
									max="6"
									bind:value={manualWrittenGrade}
									class="df-input"
								/>
							</div>
						{/if}

						{#if exam.has_oral}
							<div class="pt-field">
								<label for="oral-grade" class="df-label">Note mündlich (optional)</label>
								<input
									id="oral-grade"
									type="number"
									step="0.5"
									min="1"
									max="6"
									bind:value={oralGradeInput}
									placeholder="z. B. 5.0"
									class="df-input"
								/>
							</div>
						{/if}

						<div class="pt-grades">
							<div class="pt-grade-cell">
								<span class="pt-grade-lab">Schriftlich</span>
								<span class="pt-grade-val">{formatGrade(calculatedWrittenGrade)}</span>
							</div>
							<div class="pt-grade-cell pt-grade-final">
								<span class="pt-grade-lab">Endnote</span>
								<span class="pt-grade-val">{formatGrade(calculatedFinalGrade)}</span>
							</div>
						</div>

						{#if calculatedWrittenGrade === null}
							<p class="pt-empty-small">
								Noch keine Punkte eingetragen — die Note erscheint nach der Eingabe.
							</p>
						{/if}

						{#if calculatedFinalGrade !== null}
							<p class={`pt-verdict ${calculatedFinalGrade >= 4 ? 'is-pass' : 'is-fail'}`}>
								{calculatedFinalGrade >= 4
									? 'Bestanden (Note 4.0 oder besser)'
									: 'Nicht bestanden (Note unter 4.0)'}
							</p>
						{/if}

						<div class="pt-field">
							<label for="attempt-notes" class="df-label">Reflexion</label>
							<textarea
								id="attempt-notes"
								rows={2}
								bind:value={attemptNotes}
								placeholder="Zeitmanagement, schwierige Aufgaben…"
								class="df-textarea pt-notes"></textarea>
						</div>

						<button
							type="button"
							class="df-btn df-btn-primary pt-save"
							disabled={saving}
							onclick={() => void recordAttempt()}
						>
							<Save size={15} strokeWidth={1.8} aria-hidden="true" />
							{saving ? 'Speichern…' : 'Versuch speichern'}
						</button>
					</div>
				</section>

				<!-- Attempts history -->
				<section class="pt-attempts" aria-labelledby="pt-attempts-title">
					<h2 id="pt-attempts-title" class="pt-rail-title">Bisherige Versuche</h2>
					{#if exam.attempts.length === 0}
						<p class="pt-empty-small">Noch keine Versuche erfasst.</p>
					{:else}
						<ul class="pt-attempt-list">
							{#each exam.attempts as a (a.id)}
								<li class="pt-attempt">
									<div class="pt-attempt-main">
										<div class="pt-attempt-head">
											<span class="pt-attempt-grade">{formatGrade(a.final_grade)}</span>
											<span class="pt-attempt-date">
												{formatDateCh(a.started_at)} · {formatDuration(a.elapsed_seconds)}
											</span>
										</div>
										<div class="pt-attempt-meta">
											Schriftl.: {formatGrade(a.written_grade)}
											{#if a.oral_grade !== null}
												· Mündl.: {formatGrade(a.oral_grade)}
											{/if}
											· Endnote: <strong>{formatGrade(a.final_grade)}</strong>
										</div>
										{#if a.notes}
											<p class="pt-attempt-notes">{a.notes}</p>
										{/if}
									</div>
									<button
										type="button"
										class="pt-attempt-del"
										aria-label="Versuch löschen"
										onclick={() => void removeAttempt(a.id)}
									>
										<Trash2 size={15} strokeWidth={1.6} aria-hidden="true" />
									</button>
								</li>
							{/each}
						</ul>
					{/if}
				</section>
			</aside>
		</div>
	{/if}
</div>

<style>
	.pt-exam-page {
		min-height: calc(100vh - var(--topbar-h, 76px));
		background: var(--df-paper);
	}

	.pt-exam-single {
		min-height: calc(100vh - var(--topbar-h, 76px));
		padding: 26px clamp(20px, 3.6vw, 64px) 48px;
		background: var(--df-paper);
	}

	.pt-crumb {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
		margin-bottom: 22px;
		color: var(--df-muted);
		font-family: var(--df-mono);
		font-size: 9.5px;
		letter-spacing: 0.02em;
		line-height: 1.6;
	}

	.pt-crumb a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		margin: -12px 0;
		color: var(--df-fg2);
		text-decoration: none;
	}

	.pt-crumb a:hover {
		color: var(--df-fg);
	}

	.pt-crumb span[aria-hidden='true'] {
		color: var(--df-border-strong);
	}

	.pt-skel-bar {
		height: 66px;
		margin-bottom: 18px;
		background: var(--df-sunken);
		animation: pt-exam-pulse 1.6s ease-in-out infinite;
	}

	.pt-skel-sheet {
		height: 420px;
		background: var(--df-sunken);
		animation: pt-exam-pulse 1.6s ease-in-out infinite;
	}

	@keyframes pt-exam-pulse {
		50% {
			opacity: 0.45;
		}
	}

	.pt-exam-layout {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(330px, 31vw);
		min-height: calc(100vh - var(--topbar-h, 76px));
	}

	.pt-exam-main {
		--pt-pad: clamp(24px, 3.6vw, 64px);
		min-width: 0;
		padding: 26px var(--pt-pad) 56px;
		background: var(--df-paper);
	}

	.pt-exam-head {
		margin-bottom: 22px;
	}

	.pt-exam-kicker {
		margin-bottom: 8px;
	}

	.pt-exam-title {
		margin: 0 0 12px;
		color: var(--df-fg);
		font-family: var(--df-serif);
		font-size: clamp(36px, 4.2vw, 64px);
		font-weight: 540;
		line-height: 0.98;
		letter-spacing: -0.04em;
		overflow-wrap: anywhere;
	}

	.pt-exam-meta {
		margin: 0;
		color: var(--df-muted);
		font-family: var(--df-mono);
		font-size: 10px;
		letter-spacing: 0.02em;
		line-height: 1.7;
	}

	.pt-timer {
		position: sticky;
		top: 0;
		z-index: 12;
		margin: 0 calc(-1 * var(--pt-pad)) 24px;
		padding: 14px var(--pt-pad) 12px;
		background: var(--df-sunken);
	}

	.pt-timer-inner {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 10px 20px;
	}

	.pt-timer-main {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 4px 12px;
		min-width: 0;
	}

	.pt-timer-lab {
		margin: 0;
		color: var(--df-fg2);
		font-family: var(--df-mono);
		font-size: 9.5px;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}

	.pt-timer-clock {
		color: var(--df-fg);
		font-family: var(--df-serif);
		font-size: 34px;
		font-weight: 560;
		line-height: 1;
		letter-spacing: -0.02em;
		font-variant-numeric: tabular-nums;
	}

	.pt-timer-clock.is-low {
		color: var(--df-danger);
	}

	.pt-timer-sub {
		margin: 0;
		color: var(--df-fg2);
		font-size: 11px;
	}

	.pt-timer-controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
	}

	.pt-scratch-label {
		display: none;
	}

	.pt-timer-progress {
		height: 3px;
		margin-top: 10px;
		background: var(--df-border);
	}

	.pt-scratch {
		margin-bottom: 24px;
	}

	.pt-exam-sheet {
		margin-top: 4px;
		min-width: 0;
	}

	.pt-exam-sheet :global(.editorial-prose) {
		max-width: 76ch;
	}

	.pt-exam-sheet :global(.editorial-prose h1),
	.pt-exam-sheet :global(.editorial-prose h2),
	.pt-exam-sheet :global(.editorial-prose h3) {
		color: var(--df-fg);
		font-family: var(--df-serif);
		font-stretch: normal;
		font-weight: 540;
		letter-spacing: -0.025em;
	}

	.pt-exam-sheet :global(.editorial-prose h2) {
		margin-top: 2rem;
		padding-bottom: 0;
		border-bottom: none;
		font-size: clamp(1.65rem, 2.3vw, 2rem);
	}

	.pt-exam-rail {
		min-width: 0;
		padding: 36px clamp(20px, 2.8vw, 48px) 48px;
		background: var(--df-bg);
	}

	.pt-rail-head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 6px 12px;
		margin-bottom: 16px;
	}

	.pt-rail-title {
		margin: 0;
		color: var(--df-fg);
		font-family: var(--df-serif);
		font-size: 24px;
		font-weight: 540;
		line-height: 1.1;
		letter-spacing: -0.02em;
	}

	.pt-rail-meta {
		color: var(--df-muted);
		font-family: var(--df-mono);
		font-size: 9px;
		letter-spacing: 0.02em;
	}

	.pt-score-body {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}

	.pt-section-scores {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.pt-score-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		font-size: 13px;
	}

	.pt-score-label {
		display: flex;
		flex: 1;
		align-items: baseline;
		gap: 6px;
		min-width: 0;
		color: var(--df-fg2);
	}

	.pt-score-code {
		color: var(--df-fg);
		font-family: var(--df-mono);
		font-weight: 600;
	}

	.pt-score-name {
		min-width: 0;
		overflow-wrap: anywhere;
	}

	.pt-score-max {
		color: var(--df-muted);
		font-family: var(--df-mono);
		font-size: 10px;
		white-space: nowrap;
	}

	.pt-score-input {
		flex-shrink: 0;
		width: 84px;
		padding: 0.45rem 0.55rem;
		background: var(--df-paper);
		text-align: right;
		font-family: var(--df-mono);
		font-variant-numeric: tabular-nums;
	}

	.pt-score-total {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 10px;
		padding-top: 4px;
		color: var(--df-fg);
		font-size: 13px;
		font-weight: 600;
	}

	.pt-field {
		display: flex;
		flex-direction: column;
	}

	.pt-field .df-input,
	.pt-field .df-textarea {
		background: var(--df-paper);
	}

	.pt-grades {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 10px;
	}

	.pt-grade-cell {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding: 12px 14px;
		border-radius: 2px;
		background: var(--df-paper);
	}

	.pt-grade-final {
		background: var(--df-accent-soft);
	}

	.pt-grade-lab {
		color: var(--df-muted);
		font-family: var(--df-mono);
		font-size: 9px;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}

	.pt-grade-val {
		color: var(--df-fg);
		font-family: var(--df-serif);
		font-size: 30px;
		font-weight: 560;
		line-height: 1;
		letter-spacing: -0.02em;
		font-variant-numeric: tabular-nums;
	}

	.pt-grade-final .pt-grade-val {
		color: var(--df-accent-2);
	}

	.pt-verdict {
		margin: 0;
		font-family: var(--df-mono);
		font-size: 10px;
		font-weight: 600;
		letter-spacing: 0.02em;
	}

	.pt-verdict.is-pass {
		color: var(--df-success);
	}

	.pt-verdict.is-fail {
		color: var(--df-danger);
	}

	.pt-notes {
		min-height: 68px;
	}

	.pt-save {
		width: 100%;
	}

	.pt-attempts {
		margin-top: 30px;
	}

	.pt-attempts .pt-rail-title {
		margin-bottom: 12px;
	}

	.pt-empty-small {
		margin: 0;
		color: var(--df-fg2);
		font-family: var(--df-serif);
		font-size: 14px;
		font-style: italic;
	}

	.pt-attempt-list {
		display: flex;
		flex-direction: column;
		gap: 10px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.pt-attempt {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 10px;
		padding: 12px 10px 12px 14px;
		border-radius: 2px;
		background: var(--df-paper);
	}

	.pt-attempt-main {
		min-width: 0;
	}

	.pt-attempt-head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 4px 8px;
	}

	.pt-attempt-grade {
		color: var(--df-fg);
		font-family: var(--df-serif);
		font-size: 22px;
		font-weight: 600;
		line-height: 1;
		font-variant-numeric: tabular-nums;
	}

	.pt-attempt-date {
		color: var(--df-fg2);
		font-family: var(--df-mono);
		font-size: 9.5px;
	}

	.pt-attempt-meta {
		margin-top: 4px;
		color: var(--df-fg2);
		font-size: 11.5px;
		line-height: 1.5;
	}

	.pt-attempt-meta strong {
		color: var(--df-fg);
		font-weight: 600;
	}

	.pt-attempt-notes {
		margin: 4px 0 0;
		color: var(--df-muted);
		font-size: 12px;
		font-style: italic;
	}

	.pt-attempt-del {
		display: inline-flex;
		flex-shrink: 0;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 0;
		border-radius: 2px;
		background: transparent;
		color: var(--df-muted);
		cursor: pointer;
	}

	.pt-attempt-del:hover {
		background: var(--df-danger-soft);
		color: var(--df-danger);
	}

	@media (min-width: 640px) {
		.pt-scratch-label {
			display: inline;
		}
	}

	@media (max-width: 980px) {
		.pt-exam-layout {
			grid-template-columns: minmax(0, 1fr);
		}

		.pt-exam-main {
			--pt-pad: 20px;
			padding: 20px var(--pt-pad) 34px;
		}

		.pt-exam-rail {
			padding: 26px 20px 36px;
		}

		.pt-crumb {
			margin-bottom: 16px;
		}

		.pt-exam-title {
			font-size: clamp(34px, 10vw, 46px);
		}

		.pt-timer {
			top: calc(var(--mobile-header-h, 52px) + env(safe-area-inset-top));
			padding: 12px var(--pt-pad) 10px;
		}

		.pt-timer-clock {
			font-size: 28px;
		}

		.pt-timer-inner {
			align-items: flex-start;
		}

		.pt-timer-controls {
			width: 100%;
		}

		.pt-timer-controls :global(.df-btn),
		.pt-timer-controls :global(button) {
			flex: 1 1 auto;
		}

		.pt-timer-controls :global(.df-btn-icon) {
			flex: 0 0 44px;
			min-width: 44px;
		}

		.pt-score-row {
			flex-wrap: wrap;
		}

		.pt-attempts {
			margin-top: 24px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.pt-skel-bar,
		.pt-skel-sheet {
			animation: none;
		}
	}
</style>
