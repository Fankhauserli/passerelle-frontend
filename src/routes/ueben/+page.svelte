<script lang="ts">
	import { AlertTriangle, ArrowRight, Check, Flame, PenTool, RefreshCw, X } from '@lucide/svelte';
	import { page } from '$app/state';
	import { api } from '$lib/api/endpoints';
	import {
		checkDrillAnswer,
		DRILL_DIFFICULTIES,
		DRILL_FAMILIES,
		generateDrill,
		type DrillDifficulty,
		type DrillFamilyId,
		type DrillQuestion
	} from '$lib/drills';
	import MarkdownView from '$lib/components/MarkdownView.svelte';
	import SubjectMark from '$lib/components/SubjectMark.svelte';
	import PedigreeSvg from '$lib/components/PedigreeSvg.svelte';
	import IupacSvg from '$lib/components/IupacSvg.svelte';
	import PencilCanvas from '$lib/components/PencilCanvas.svelte';
	import FundamentumDrawer from '$lib/components/FundamentumDrawer.svelte';
	import { gamificationStore } from '$lib/stores/gamification.svelte';
	import { uiStore } from '$lib/stores/ui.svelte';

	let selectedFamily = $state<DrillFamilyId>('ableitung');
	let difficulty = $state<DrillDifficulty>('pruefung');
	let question = $state<DrillQuestion>(generateDrill('ableitung', 'pruefung'));
	let userAnswer = $state('');
	let status = $state<'idle' | 'correct' | 'wrong'>('idle');
	let revealedSteps = $state(0);
	let scratchOpen = $state(false);
	let streak = $state(0);
	let solved = $state(0);
	let savingFehler = $state(false);

	$effect(() => {
		const f = page.url.searchParams.get('family') as DrillFamilyId | null;
		const d = page.url.searchParams.get('level') as DrillDifficulty | null;
		if (f && DRILL_FAMILIES.some((x) => x.id === f) && f !== selectedFamily) {
			selectedFamily = f;
			question = generateDrill(f, d && DRILL_DIFFICULTIES.some((x) => x.id === d) ? d : difficulty);
			resetAttemptState();
		}
	});

	function resetAttemptState() {
		userAnswer = '';
		status = 'idle';
		revealedSteps = 0;
	}

	function newQuestion(fam = selectedFamily, diff = difficulty) {
		selectedFamily = fam;
		difficulty = diff;
		question = generateDrill(fam, diff);
		resetAttemptState();
	}

	function submitAnswer(raw?: string) {
		const answer = raw ?? userAnswer;
		if (!answer.trim()) return;
		if (raw !== undefined) userAnswer = raw;
		const ok = checkDrillAnswer(question, answer);
		if (ok) {
			status = 'correct';
			streak += 1;
			solved += 1;
			revealedSteps = question.stepsMd.length;
			void gamificationStore.recordEvent('exercise', question.id, 'Drill gelöst');
		} else {
			status = 'wrong';
			streak = 0;
		}
	}

	async function logToFehlerprotokoll() {
		savingFehler = true;
		try {
			await api.createFehler({
				occurred_on: new Date().toISOString().slice(0, 10),
				subject_slug: question.subjectSlug,
				document_slug: null,
				task_ref: `Drill: ${question.title} (${difficulty})`,
				error_category: 'wissensluecke',
				what_went_wrong: `Falsch beantwortet: "${userAnswer || 'leer'}" bei ${question.promptMd.slice(0, 120)}`,
				correct_principle: question.solutionSummaryMd.replace(/\$/g, '')
			});
			uiStore.toast('Ins Fehlerprotokoll übernommen.', 'success');
		} catch {
			uiStore.toast('Fehlerprotokoll konnte nicht gespeichert werden.', 'error');
		} finally {
			savingFehler = false;
		}
	}

	const currentMeta = $derived(
		DRILL_FAMILIES.find((f) => f.id === selectedFamily) ?? DRILL_FAMILIES[0]
	);
</script>

<div class="mx-auto max-w-[1160px] px-4 py-6 md:px-8 md:py-9">
	<header class="border-b border-[var(--border-strong)] pb-5">
		<div class="flex flex-wrap items-end justify-between gap-4">
			<div>
				<h1 class="font-editorial text-3xl font-medium tracking-tight text-[var(--fg)] sm:text-4xl">
					Unendlicher Drill-Generator
				</h1>
				<p class="mt-1 text-sm text-[var(--fg-secondary)]">
					11 prüfungsrelevante Aufgabenfamilien in 3 Stufen — unbegrenzt üben mit Lösungsweg.
				</p>
			</div>

			<div class="flex flex-wrap items-center gap-2">
				<span
					class="font-data inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-2.5 py-1.5 text-xs font-semibold text-[var(--accent)]"
				>
					<Flame size={13} strokeWidth={2} />
					Serie: {streak}
				</span>
				<span
					class="font-data rounded-[2px] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--fg-secondary)]"
				>
					{solved} gelöst
				</span>
				<FundamentumDrawer />
				<button
					type="button"
					class={`touch-target inline-flex h-11 items-center gap-1.5 rounded-[2px] border px-2.5 text-xs font-medium md:h-8 ${
						scratchOpen
							? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
							: 'border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)]'
					}`}
					onclick={() => (scratchOpen = !scratchOpen)}
				>
					<PenTool size={13} strokeWidth={1.8} />
					<span class="hidden sm:inline">Skizzenblock</span>
				</button>
			</div>
		</div>

		<!-- Family Selector Pills -->
		<div class="mt-4 flex flex-wrap gap-1.5" role="tablist" aria-label="Aufgabenfamilie">
			{#each DRILL_FAMILIES as fam (fam.id)}
				{@const active = fam.id === selectedFamily}
				<button
					type="button"
					role="tab"
					aria-selected={active}
					class={`touch-target inline-flex items-center gap-1.5 rounded-[2px] border px-2.5 py-1.5 text-xs font-medium transition-colors ${
						active
							? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
							: 'border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]'
					}`}
					onclick={() => newQuestion(fam.id, difficulty)}
				>
					<SubjectMark slug={fam.subjectSlug} size="xs" />
					{fam.label}
				</button>
			{/each}
		</div>

		<!-- Difficulty Selector -->
		<div class="mt-3 flex flex-wrap items-center justify-between gap-2">
			<p class="text-xs text-[var(--fg-muted)]">{currentMeta.shortDesc}</p>
			<div class="inline-flex border border-[var(--border-strong)] bg-[var(--surface)] p-0.5">
				{#each DRILL_DIFFICULTIES as d (d.id)}
					<button
						type="button"
						class={`touch-target font-data rounded-[2px] px-3 py-1 text-xs font-medium transition-colors ${
							difficulty === d.id
								? 'bg-[var(--fg)] text-[var(--bg)]'
								: 'text-[var(--fg-secondary)] hover:text-[var(--fg)]'
						}`}
						onclick={() => newQuestion(selectedFamily, d.id)}
					>
						{d.label}
					</button>
				{/each}
			</div>
		</div>
	</header>

	<div class="mt-6 space-y-5">
		<!-- Active Drill Card -->
		<article
			class="border border-t-[3px] border-[var(--border-strong)] border-t-[var(--accent)] bg-[var(--surface-elevated)] p-5 sm:p-7"
		>
			<div class="mb-3 flex flex-wrap items-center justify-between gap-2">
				<div class="flex items-center gap-2">
					<SubjectMark slug={question.subjectSlug} showCode size="xs" />
					<h2 class="font-editorial text-xl font-semibold text-[var(--fg)]">{question.title}</h2>
				</div>
				<button
					type="button"
					class="btn btn-secondary text-xs"
					onclick={() => newQuestion(selectedFamily, difficulty)}
				>
					<RefreshCw size={13} strokeWidth={1.8} />
					Neue Aufgabe
				</button>
			</div>

			<div class="text-base">
				<MarkdownView markdown={question.promptMd} />
			</div>

			{#if question.pedigree}
				<PedigreeSvg spec={question.pedigree} />
			{/if}

			{#if question.iupac}
				<IupacSvg spec={question.iupac} />
			{/if}

			<!-- Answer Input Area -->
			<div class="mt-5 border-t border-[var(--border)] pt-5">
				{#if question.answerKind === 'numeric'}
					<form
						class="flex flex-wrap items-end gap-3"
						onsubmit={(e) => {
							e.preventDefault();
							submitAnswer();
						}}
					>
						<div>
							<label for="drill-input" class="field-label">
								Deine Antwort {question.unit ? `(${question.unit})` : ''}
							</label>
							<input
								id="drill-input"
								type="text"
								inputmode="decimal"
								bind:value={userAnswer}
								placeholder="z. B. 12.5"
								class="field-input font-data w-48 text-base"
								disabled={status === 'correct'}
							/>
						</div>
						{#if status !== 'correct'}
							<button type="submit" class="btn btn-primary">
								Prüfen
								<ArrowRight size={15} strokeWidth={2} />
							</button>
						{:else}
							<button
								type="button"
								class="btn btn-primary"
								onclick={() => newQuestion(selectedFamily, difficulty)}
							>
								Nächste Aufgabe
								<ArrowRight size={15} strokeWidth={2} />
							</button>
						{/if}
					</form>
				{:else if question.choices}
					<div class="grid gap-2.5 sm:grid-cols-2">
						{#each question.choices as choice (choice)}
							{@const selected = userAnswer === choice}
							{@const isRight = status !== 'idle' && choice === question.choiceAnswer}
							{@const isWrongSelected = status === 'wrong' && selected && !isRight}
							<button
								type="button"
								class={`touch-target flex min-h-[48px] items-center justify-between border px-4 py-3 text-left text-sm font-medium transition-colors ${
									isRight
										? 'border-[var(--success)] bg-[var(--success-soft)] text-[var(--success)]'
										: isWrongSelected
											? 'border-[var(--danger)] bg-[var(--danger-soft)] text-[var(--danger)]'
											: selected
												? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
												: 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--fg)] hover:border-[var(--accent)]'
								}`}
								disabled={status === 'correct'}
								onclick={() => submitAnswer(choice)}
							>
								<span>{choice}</span>
								{#if isRight}
									<Check size={16} strokeWidth={2.2} />
								{:else if isWrongSelected}
									<X size={16} strokeWidth={2.2} />
								{/if}
							</button>
						{/each}
					</div>
				{/if}

				<!-- Feedback Banner -->
				{#if status === 'correct'}
					<div
						class="mt-4 flex flex-wrap items-center justify-between gap-3 border-l-[3px] border-[var(--success)] bg-[var(--success-soft)] px-4 py-3 text-sm"
					>
						<span class="font-medium text-[var(--success)]">
							Richtig gelöst! +25 XP · Serie: {streak}
						</span>
						<button
							type="button"
							class="btn btn-secondary text-xs"
							onclick={() => newQuestion(selectedFamily, difficulty)}
						>
							Weiter
							<ArrowRight size={14} strokeWidth={2} />
						</button>
					</div>
				{:else if status === 'wrong'}
					<div
						class="mt-4 flex flex-wrap items-center justify-between gap-3 border-l-[3px] border-[var(--danger)] bg-[var(--danger-soft)] px-4 py-3 text-sm"
					>
						<span class="font-medium text-[var(--danger)]">
							Noch nicht ganz richtig. Schau dir die Lösungsschritte an oder versuche es erneut.
						</span>
						<button
							type="button"
							class="btn btn-secondary text-xs"
							disabled={savingFehler}
							onclick={() => void logToFehlerprotokoll()}
						>
							<AlertTriangle size={13} strokeWidth={1.8} />
							In Fehlerprotokoll übernehmen
						</button>
					</div>
				{/if}
			</div>

			<!-- Step-by-Step Worked Solution -->
			<div class="mt-5 border-t border-[var(--border)] pt-4">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<span class="font-data text-xs font-semibold text-[var(--fg-secondary)]">
						Lösungsweg ({revealedSteps} / {question.stepsMd.length})
					</span>
					<div class="flex gap-2">
						{#if revealedSteps < question.stepsMd.length}
							<button
								type="button"
								class="btn btn-ghost text-xs"
								onclick={() =>
									(revealedSteps = Math.min(question.stepsMd.length, revealedSteps + 1))}
							>
								Nächsten Schritt zeigen
							</button>
							<button
								type="button"
								class="btn btn-ghost text-xs"
								onclick={() => (revealedSteps = question.stepsMd.length)}
							>
								Kompletten Weg zeigen
							</button>
						{/if}
					</div>
				</div>

				{#if revealedSteps > 0}
					<ol class="mt-3 space-y-2 border-l-2 border-[var(--border-strong)] pl-4">
						{#each question.stepsMd.slice(0, revealedSteps) as step, i (`st-${i}`)}
							<li class="text-sm text-[var(--fg)]">
								<MarkdownView markdown={step} compact />
							</li>
						{/each}
					</ol>
					{#if revealedSteps >= question.stepsMd.length}
						<div
							class="mt-3 border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-center"
						>
							<MarkdownView markdown={question.solutionSummaryMd} compact />
						</div>
					{/if}
				{/if}
			</div>
		</article>

		{#if scratchOpen}
			<PencilCanvas
				scope="scratch"
				itemKey={`drill-${selectedFamily}`}
				title={`Skizzenblock · ${currentMeta.label}`}
				height={340}
			/>
		{/if}
	</div>
</div>
