<script lang="ts">
	import { page } from '$app/state';
	import { Pause, PenTool, Play, RotateCcw, Save, Trash2 } from '@lucide/svelte';
	import { api } from '$lib/api/endpoints';
	import { formatCleanTitle } from '$lib/domain/format';
	import { combineWrittenAndOral, formatGrade, gradeFromPoints } from '$lib/domain/grades';
	import { formatDateCh, formatDuration } from '$lib/domain/countdown';
	import type { ProbetestDetail } from '$lib/types';
	import MarkdownView from '$lib/components/MarkdownView.svelte';
	import ProgressBar from '$lib/components/ProgressBar.svelte';
	import ErrorState from '$lib/components/ErrorState.svelte';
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

	const slug = $derived(page.params.slug || '');
	const totalSec = $derived((exam?.written_minutes ?? 180) * 60);
	const remainingSec = $derived(Math.max(0, totalSec - elapsedSec));

	const enteredPoints = $derived(
		Object.values(sectionScores).reduce((sum, raw) => {
			const n = Number(raw);
			return Number.isFinite(n) && n >= 0 ? sum + n : sum;
		}, 0)
	);

	const calculatedWrittenGrade = $derived.by(() => {
		if (exam?.written_max_points && exam.written_max_points > 0) {
			return gradeFromPoints(enteredPoints, exam.written_max_points);
		}
		const n = Number(manualWrittenGrade);
		return Number.isFinite(n) && n >= 1 && n <= 6 ? n : null;
	});

	const calculatedFinalGrade = $derived.by(() => {
		const w = calculatedWrittenGrade;
		if (w === null) return null;
		const o = Number(oralGradeInput);
		if (exam?.has_oral && oralGradeInput.trim() !== '' && Number.isFinite(o) && o >= 1 && o <= 6) {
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
			const n = Number(v);
			if (v.trim() !== '' && Number.isFinite(n)) parsedScores[k] = n;
		}
		try {
			const created = await api.createAttempt(exam.slug, {
				started_at: startedAt ?? new Date().toISOString(),
				completed_at: new Date().toISOString(),
				elapsed_seconds: elapsedSec,
				section_scores: parsedScores,
				written_points: exam.written_max_points ? enteredPoints : null,
				written_max_points: exam.written_max_points,
				written_grade: exam.written_max_points ? null : calculatedWrittenGrade,
				oral_grade:
					oralGradeInput.trim() !== '' && Number.isFinite(Number(oralGradeInput))
						? Number(oralGradeInput)
						: null,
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

<div class="mx-auto max-w-[1160px] px-4 py-6 md:px-8 md:py-9">
	<nav class="mb-3 text-xs text-[var(--fg-muted)]" aria-label="Breadcrumb">
		<a href="/probetests" class="hover:text-[var(--accent)]">Probetests</a>
		<span class="mx-1.5">/</span>
		<span class="text-[var(--fg)]">{exam ? formatCleanTitle(exam.title, exam.slug) : slug}</span>
	</nav>

	{#if loading}
		<div class="h-96 animate-pulse rounded-[2px] bg-[var(--surface)]"></div>
	{:else if errorMsg}
		<ErrorState message={errorMsg} onRetry={() => load(slug)} />
	{:else if exam}
		<!-- Sticky Timer Bar with Visual Time Progress -->
		<div
			class="sticky top-0 z-10 mb-6 border-t border-b border-[var(--border-strong)] bg-[var(--surface)]"
		>
			<div class="flex flex-wrap items-center justify-between gap-4 px-4 py-3">
				<div>
					<h1 class="font-editorial text-xl font-semibold text-[var(--fg)]">
						{formatCleanTitle(exam.title, exam.slug)}
					</h1>
					<p class="font-data text-xs text-[var(--fg-muted)]">
						Vorgabe: {exam.written_minutes} min
						{#if exam.written_max_points}· {exam.written_max_points} Punkte{/if}
					</p>
				</div>

				<div class="flex items-center gap-3">
					<span
						class={`font-data text-2xl font-semibold ${
							remainingSec <= 600 && elapsedSec > 0 ? 'text-[var(--danger)]' : 'text-[var(--fg)]'
						}`}
					>
						{formatDuration(remainingSec)}
					</span>
					{#if running}
						<button type="button" class="btn btn-secondary" onclick={pauseTimer}>
							<Pause size={15} strokeWidth={1.8} /> Pause
						</button>
					{:else}
						<button type="button" class="btn btn-primary" onclick={startTimer}>
							<Play size={15} strokeWidth={1.8} />
							{elapsedSec > 0 ? 'Weiter' : 'Start'}
						</button>
					{/if}
					<button
						type="button"
						class="btn btn-ghost"
						aria-label="Timer zurücksetzen"
						onclick={resetTimer}
					>
						<RotateCcw size={15} strokeWidth={1.7} />
					</button>
					<FundamentumDrawer />
					<button
						type="button"
						class={`btn text-xs ${scratchOpen ? 'btn-primary' : 'btn-secondary'}`}
						onclick={() => (scratchOpen = !scratchOpen)}
					>
						<PenTool size={14} strokeWidth={1.8} />
						<span class="hidden sm:inline">Schmierpapier</span>
					</button>
				</div>
			</div>
			<ProgressBar
				value={elapsedSec}
				max={totalSec}
				height={3}
				color={remainingSec <= 600 && elapsedSec > 0 ? 'var(--danger)' : 'var(--accent)'}
				label="Prüfungszeit"
			/>
		</div>

		{#if scratchOpen}
			<div class="mb-6">
				<PencilCanvas
					scope="probetest"
					itemKey={exam.slug}
					title={`Schmierpapier · ${formatCleanTitle(exam.title, exam.slug)}`}
					height={360}
				/>
			</div>
		{/if}

		<div class="grid gap-10 xl:grid-cols-[1fr_340px]">
			<!-- Exam Content (Musterlösungen forced collapsed!) -->
			<div class="min-w-0">
				<MarkdownView markdown={exam.body_markdown} collapseSolutions isProbetest />
			</div>

			<!-- Scoring & Attempts Panel -->
			<aside class="space-y-8">
				<section class="border-t-2 border-[var(--accent)] bg-[var(--surface)] p-4">
					<h2 class="font-editorial text-lg font-semibold text-[var(--fg)]">Auswertung & Note</h2>
					<div class="mt-4 space-y-3">
						{#if exam.written_max_points}
							{#each exam.sections as sec (sec.code)}
								<div class="flex items-center justify-between gap-2 text-sm">
									<label
										for={`sec-${sec.code}`}
										class="min-w-0 truncate text-[var(--fg-secondary)]"
									>
										{sec.code}: {sec.label}
										{#if sec.max_points}
											<span class="font-data text-[11px] text-[var(--fg-muted)]">
												(/{sec.max_points})
											</span>
										{/if}
									</label>
									<input
										id={`sec-${sec.code}`}
										type="number"
										step="0.5"
										min="0"
										max={sec.max_points ?? undefined}
										bind:value={sectionScores[sec.code]}
										class="font-data w-20 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-2 py-1 text-right text-sm"
									/>
								</div>
							{/each}
							<div
								class="flex justify-between border-t border-[var(--border)] pt-2 text-sm font-medium"
							>
								<span>Punkte total</span>
								<span class="font-data">{enteredPoints} / {exam.written_max_points}</span>
							</div>
						{:else}
							<div>
								<label for="manual-written" class="field-label">Note schriftlich (1.0–6.0)</label>
								<input
									id="manual-written"
									type="number"
									step="0.5"
									min="1"
									max="6"
									bind:value={manualWrittenGrade}
									class="field-input font-data"
								/>
							</div>
						{/if}

						{#if exam.has_oral}
							<div>
								<label for="oral-grade" class="field-label">Note mündlich (optional)</label>
								<input
									id="oral-grade"
									type="number"
									step="0.5"
									min="1"
									max="6"
									bind:value={oralGradeInput}
									placeholder="z. B. 5.0"
									class="field-input font-data"
								/>
							</div>
						{/if}

						<div class="grid grid-cols-2 gap-3 border-t border-[var(--border)] pt-3 text-center">
							<div>
								<div class="font-data text-xl font-semibold text-[var(--fg)]">
									{formatGrade(calculatedWrittenGrade)}
								</div>
								<div class="text-[11px] text-[var(--fg-muted)]">Schriftlich</div>
							</div>
							<div>
								<div class="font-data text-xl font-semibold text-[var(--accent)]">
									{formatGrade(calculatedFinalGrade)}
								</div>
								<div class="text-[11px] text-[var(--fg-muted)]">Endnote</div>
							</div>
						</div>

						<div>
							<label for="attempt-notes" class="field-label">Reflexion</label>
							<textarea
								id="attempt-notes"
								rows={2}
								bind:value={attemptNotes}
								placeholder="Zeitmanagement, schwierige Aufgaben…"
								class="field-textarea text-xs"></textarea>
						</div>

						<button
							type="button"
							class="btn btn-primary w-full"
							disabled={saving}
							onclick={() => void recordAttempt()}
						>
							<Save size={15} strokeWidth={1.8} />
							{saving ? 'Speichern…' : 'Versuch speichern'}
						</button>
					</div>
				</section>

				<!-- Attempts History -->
				<section class="border-t border-[var(--border-strong)] pt-4">
					<h2 class="font-editorial pb-3 text-lg font-semibold text-[var(--fg)]">
						Bisherige Versuche
					</h2>
					{#if exam.attempts.length === 0}
						<p class="text-xs text-[var(--fg-muted)]">Noch keine Versuche erfasst.</p>
					{:else}
						<ul class="divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
							{#each exam.attempts as a (a.id)}
								<li class="flex items-start justify-between gap-2 py-2.5 text-xs">
									<div>
										<div class="font-data font-medium text-[var(--fg)]">
											{formatDateCh(a.started_at)} · {formatDuration(a.elapsed_seconds)}
										</div>
										<div class="mt-0.5 text-[var(--fg-secondary)]">
											Schriftl.: {formatGrade(a.written_grade)}
											{#if a.oral_grade !== null}
												· Mündl.: {formatGrade(a.oral_grade)}
											{/if}
											· Endnote: <strong>{formatGrade(a.final_grade)}</strong>
										</div>
										{#if a.notes}
											<p class="mt-1 text-[var(--fg-muted)]">{a.notes}</p>
										{/if}
									</div>
									<button
										type="button"
										class="text-[var(--fg-muted)] hover:text-[var(--danger)]"
										aria-label="Versuch löschen"
										onclick={() => void removeAttempt(a.id)}
									>
										<Trash2 size={14} strokeWidth={1.6} />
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
