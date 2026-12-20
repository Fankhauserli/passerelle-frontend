<script lang="ts">
	import { tick, untrack } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { page } from '$app/state';
	import {
		AlertTriangle,
		ArrowRight,
		Check,
		ChevronDown,
		Flame,
		PenTool,
		RefreshCw,
		RotateCcw,
		X
	} from '@lucide/svelte';
	import { api } from '$lib/api/endpoints';
	import FundamentumDrawer from '$lib/components/FundamentumDrawer.svelte';
	import IupacSvg from '$lib/components/IupacSvg.svelte';
	import MarkdownView from '$lib/components/MarkdownView.svelte';
	import PedigreeSvg from '$lib/components/PedigreeSvg.svelte';
	import PencilCanvas from '$lib/components/PencilCanvas.svelte';
	import SubjectMark from '$lib/components/SubjectMark.svelte';
	import ThemePicker from '$lib/components/drill/ThemePicker.svelte';
	import {
		checkDrillAnswer,
		DRILL_DIFFICULTIES,
		DRILL_FAMILIES,
		generateDrill,
		type DrillDifficulty,
		type DrillFamilyId,
		type DrillQuestion
	} from '$lib/drills';
	import { DRILL_FAMILY_BY_ID, familyShortLabel } from '$lib/drills/groups';
	import { gamificationStore } from '$lib/stores/gamification.svelte';
	import { uiStore } from '$lib/stores/ui.svelte';

	let {
		mode = 'station',
		initialFamily = null,
		initialDifficulty = null
	}: {
		mode?: 'station' | 'embedded';
		initialFamily?: DrillFamilyId | null;
		initialDifficulty?: DrillDifficulty | null;
	} = $props();

	const ROUND_SIZE = 5;
	const XP_PER_SOLVE = 25;
	const ROUND_STEPS = Array.from({ length: ROUND_SIZE }, (_, i) => i + 1);

	function validFamily(id: DrillFamilyId | null | undefined): DrillFamilyId {
		return id && DRILL_FAMILIES.some((f) => f.id === id) ? id : 'ableitung';
	}
	function validDifficulty(id: DrillDifficulty | null | undefined): DrillDifficulty {
		return id && DRILL_DIFFICULTIES.some((d) => d.id === id) ? id : 'pruefung';
	}

	const startFamily = validFamily(untrack(() => initialFamily));
	const startDifficulty = validDifficulty(untrack(() => initialDifficulty));

	let selectedFamily = $state<DrillFamilyId>(startFamily);
	let difficulty = $state<DrillDifficulty>(startDifficulty);
	let question = $state<DrillQuestion>(generateDrill(startFamily, startDifficulty));
	let userAnswer = $state('');
	let status = $state<'idle' | 'correct' | 'wrong'>('idle');
	let revealedSteps = $state(0);
	let streak = $state(0);
	let sessionSolved = $state(0);
	let round = $state(1);
	let roundPosition = $state(1);
	let roundSolved = $state(0);
	let roundXp = $state(0);
	let roundComplete = $state(false);
	let scratchOpen = $state(true);
	let savingFehler = $state(false);
	let fehlerSaved = $state(false);
	let wrongAnswer = $state('');

	let questionHeadingEl = $state<HTMLHeadingElement | null>(null);
	let summaryHeadingEl = $state<HTMLHeadingElement | null>(null);
	let answerInputEl = $state<HTMLInputElement | null>(null);

	const awardedQuestionIds = new SvelteSet<string>();

	const currentMeta = $derived(DRILL_FAMILY_BY_ID[selectedFamily] ?? DRILL_FAMILIES[0]);
	const currentShortLabel = $derived(familyShortLabel(currentMeta));
	const totalSteps = $derived(question.stepsMd.length);
	const allStepsRevealed = $derived(revealedSteps >= totalSteps);
	const showNext = $derived(status === 'correct' || (status === 'wrong' && allStepsRevealed));
	const accuracyPct = $derived(Math.round((roundSolved / ROUND_SIZE) * 100));
	const progressStep = $derived(roundComplete ? ROUND_SIZE : roundPosition);
	const progressFill = $derived(roundComplete ? 80 : ((roundPosition - 1) / (ROUND_SIZE - 1)) * 80);

	let appliedDeepLink: string | null = null;

	$effect(() => {
		if (mode !== 'station') return;
		const params = page.url.searchParams;
		const f = params.get('family');
		const d = params.get('level');
		const key = `${f ?? ''}|${d ?? ''}`;
		if (key === appliedDeepLink) return;
		appliedDeepLink = key;
		const nextFamily = f && DRILL_FAMILIES.some((x) => x.id === f) ? (f as DrillFamilyId) : null;
		const nextDifficulty =
			d && DRILL_DIFFICULTIES.some((x) => x.id === d) ? (d as DrillDifficulty) : null;
		if (!nextFamily && !nextDifficulty) return;
		if (roundComplete) {
			startNewRound(nextFamily ?? selectedFamily, nextDifficulty ?? difficulty, false);
			return;
		}
		if (nextFamily) selectedFamily = nextFamily;
		if (nextDifficulty) difficulty = nextDifficulty;
		question = generateDrill(selectedFamily, difficulty);
		resetAttemptState();
	});

	function resetAttemptState() {
		userAnswer = '';
		status = 'idle';
		revealedSteps = 0;
		wrongAnswer = '';
		fehlerSaved = false;
		savingFehler = false;
	}

	function loadQuestion(fam: DrillFamilyId = selectedFamily, diff: DrillDifficulty = difficulty) {
		selectedFamily = fam;
		difficulty = diff;
		question = generateDrill(fam, diff);
		resetAttemptState();
	}

	function selectFamily(id: DrillFamilyId) {
		if (roundComplete) {
			startNewRound(id, difficulty, false);
			return;
		}
		loadQuestion(id, difficulty);
	}

	function selectDifficulty(id: DrillDifficulty) {
		if (id === difficulty && !roundComplete) return;
		if (roundComplete) {
			startNewRound(selectedFamily, id, false);
			return;
		}
		loadQuestion(selectedFamily, id);
	}

	async function focusQuestionHeading() {
		await tick();
		questionHeadingEl?.focus();
	}

	function nextQuestion() {
		if (roundPosition >= ROUND_SIZE) {
			roundComplete = true;
			void tick().then(() => summaryHeadingEl?.focus());
			return;
		}
		roundPosition += 1;
		question = generateDrill(selectedFamily, difficulty);
		resetAttemptState();
		void focusQuestionHeading();
	}

	function startNewRound(
		fam: DrillFamilyId = selectedFamily,
		diff: DrillDifficulty = difficulty,
		focus = true
	) {
		round += 1;
		roundPosition = 1;
		roundSolved = 0;
		roundXp = 0;
		roundComplete = false;
		selectedFamily = fam;
		difficulty = diff;
		question = generateDrill(fam, diff);
		resetAttemptState();
		if (focus) void focusQuestionHeading();
	}

	function submitAnswer(raw?: string) {
		if (status === 'correct') return;
		const answer = raw ?? userAnswer;
		if (!answer.trim()) return;
		if (raw !== undefined) userAnswer = raw;
		const ok = checkDrillAnswer(question, answer);
		if (ok) {
			status = 'correct';
			streak += 1;
			sessionSolved += 1;
			roundSolved += 1;
			roundXp += XP_PER_SOLVE;
			revealedSteps = question.stepsMd.length;
			if (!awardedQuestionIds.has(question.id)) {
				awardedQuestionIds.add(question.id);
				void gamificationStore.recordEvent('exercise', question.id, 'Drill gelöst');
			}
		} else {
			status = 'wrong';
			streak = 0;
			revealedSteps = 0;
			wrongAnswer = answer;
			fehlerSaved = false;
		}
	}

	async function retryQuestion() {
		if (question.answerKind !== 'numeric') return;
		status = 'idle';
		revealedSteps = 0;
		userAnswer = '';
		wrongAnswer = '';
		fehlerSaved = false;
		await tick();
		answerInputEl?.focus();
	}

	function revealNextStep() {
		if (status === 'idle') return;
		revealedSteps = Math.min(totalSteps, revealedSteps + 1);
	}

	function revealAllSteps() {
		if (status === 'idle') return;
		revealedSteps = totalSteps;
	}

	async function logToFehlerprotokoll() {
		if (savingFehler || fehlerSaved) return;
		savingFehler = true;
		try {
			await api.createFehler({
				occurred_on: new Date().toISOString().slice(0, 10),
				subject_slug: question.subjectSlug,
				document_slug: null,
				task_ref: `Drill: ${question.title} (${difficulty})`,
				error_category: 'wissensluecke',
				what_went_wrong: `Falsch beantwortet: "${wrongAnswer || userAnswer || 'leer'}" bei ${question.promptMd.slice(0, 120)}`,
				correct_principle: question.solutionSummaryMd.replace(/\$/g, '')
			});
			fehlerSaved = true;
			uiStore.toast('Ins Fehlerprotokoll übernommen.', 'success');
		} catch {
			uiStore.toast('Fehlerprotokoll konnte nicht gespeichert werden.', 'error');
		} finally {
			savingFehler = false;
		}
	}

	function handleWindowKeydown(e: KeyboardEvent) {
		if (e.key !== 'Enter' || e.defaultPrevented || e.isComposing || !showNext || roundComplete) {
			return;
		}
		if (typeof document === 'undefined') return;
		if (document.querySelector('[role="dialog"][aria-modal="true"], dialog[open]')) return;
		const target = e.target as HTMLElement | null;
		const interactive = target?.closest<HTMLElement>(
			'button, a[href], input, select, textarea, [role="tab"], [contenteditable="true"]'
		);
		if (interactive) {
			const disabled =
				'disabled' in interactive && Boolean((interactive as HTMLButtonElement).disabled);
			if (!disabled) return;
		}
		e.preventDefault();
		nextQuestion();
	}
</script>

<svelte:window onkeydown={handleWindowKeydown} />

{#snippet toolbar()}
	<span
		class="font-data inline-flex h-9 items-center gap-1.5 border border-[var(--accent)]/50 bg-[var(--accent-soft)] px-2.5 text-xs font-semibold text-[var(--accent)]"
		aria-label={`Serie: ${streak}`}
	>
		<Flame size={13} strokeWidth={2} aria-hidden="true" />
		Serie: {streak}
	</span>
	<FundamentumDrawer />
{/snippet}

<div
	class={mode === 'station'
		? 'mx-auto w-full max-w-[1120px] px-4 pt-5 pb-12 md:px-8 md:pt-8'
		: 'w-full'}
>
	{#if mode === 'station'}
		<header class="border-b border-[var(--border-strong)] pb-4">
			<div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
				<h1
					class="font-editorial text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl"
				>
					Üben <span class="sr-only">— Drill-Generator</span>
				</h1>
				<div class="flex flex-wrap items-center gap-2">
					{@render toolbar()}
				</div>
			</div>
			<p class="mt-1 max-w-[58ch] text-sm text-[var(--fg-secondary)]">
				Drill-Generator · {DRILL_FAMILIES.length} Aufgabentypen mit je 50+ Varianten.
			</p>
		</header>
	{:else}
		<header
			class="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--border)] pb-3"
		>
			<div class="min-w-0">
				<h2 class="font-editorial text-2xl font-semibold tracking-tight text-[var(--fg)]">
					{currentShortLabel}
				</h2>
				<p class="mt-0.5 text-sm text-[var(--fg-secondary)]">{currentMeta.shortDesc}</p>
			</div>
			<div class="flex flex-wrap items-center gap-2">
				{@render toolbar()}
			</div>
		</header>
	{/if}

	<div
		class={`mt-4 grid gap-4 ${
			mode === 'station'
				? 'lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-6 xl:grid-cols-[252px_minmax(0,1fr)] xl:gap-8'
				: 'min-w-0'
		}`}
	>
		{#if mode === 'station'}
			<ThemePicker selected={selectedFamily} onselect={selectFamily} />
		{/if}

		<div class="min-w-0">
			<!-- Slim session bar with red route thread -->
			<section
				class="border border-[var(--border)] bg-[var(--surface)] px-4 py-3"
				aria-label="Rundenfortschritt"
			>
				<div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
					<p class="font-data text-xs font-semibold text-[var(--fg)]">Runde {round}</p>
					<p class="font-data flex items-center gap-3 text-xs text-[var(--fg-muted)]">
						<span>
							Aufgabe <span class="font-semibold text-[var(--fg)]">{progressStep}</span> / {ROUND_SIZE}
						</span>
						<span aria-hidden="true" class="h-3 w-px bg-[var(--border-strong)]"></span>
						<span>{sessionSolved} gelöst</span>
					</p>
				</div>
				<div
					class="relative mt-3"
					role="progressbar"
					aria-label="Rundenfortschritt"
					aria-valuemin={0}
					aria-valuemax={ROUND_SIZE}
					aria-valuenow={progressStep}
					aria-valuetext={roundComplete
						? `Runde ${round} abgeschlossen`
						: `Aufgabe ${roundPosition} von ${ROUND_SIZE}`}
				>
					<div
						class="absolute top-[9px] right-[10%] left-[10%] h-[2px] bg-[var(--border-strong)]"
						aria-hidden="true"
					></div>
					<div
						class="absolute top-[9px] left-[10%] h-[2px] bg-[var(--accent)] transition-[width] duration-300"
						style={`width: ${progressFill}%`}
						aria-hidden="true"
					></div>
					<ol class="relative grid grid-cols-5" aria-hidden="true">
						{#each ROUND_STEPS as step (step)}
							{@const done = roundComplete || step < roundPosition}
							{@const current = !roundComplete && step === roundPosition}
							<li class="flex justify-center">
								<span
									class={`font-data flex h-5 w-5 items-center justify-center rounded-full border-2 text-[10px] font-semibold ${
										done
											? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
											: current
												? 'border-[var(--accent)] bg-[var(--surface-elevated)] text-[var(--accent)] ring-2 ring-[var(--accent-soft)]'
												: 'border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--fg-muted)]'
									}`}
								>
									{step}
								</span>
							</li>
						{/each}
					</ol>
				</div>
			</section>

			{#if !roundComplete}
				<!-- Calm topic toolbar: family context + difficulty -->
				<div class="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
					{#if mode === 'station'}
						<div class="min-w-0">
							<h2 class="font-editorial text-xl font-semibold tracking-tight text-[var(--fg)]">
								{currentShortLabel}
							</h2>
							<p class="mt-1 text-sm text-[var(--fg-secondary)]">{currentMeta.shortDesc}</p>
						</div>
					{/if}
					<div class="flex shrink-0 flex-col gap-1.5 sm:ml-auto sm:items-end">
						<span id="drill-difficulty-label" class="text-xs font-medium text-[var(--fg-muted)]">
							Schwierigkeit
						</span>
						<div
							role="group"
							aria-labelledby="drill-difficulty-label"
							class="inline-flex w-full border border-[var(--border-strong)] bg-[var(--surface)] p-0.5 sm:w-auto"
						>
							{#each DRILL_DIFFICULTIES as d (d.id)}
								{@const active = difficulty === d.id}
								<button
									type="button"
									aria-pressed={active}
									class={`touch-target flex-1 px-3 py-1.5 text-xs font-medium transition-colors sm:flex-none ${
										active
											? 'bg-[var(--fg)] text-[var(--bg)]'
											: 'text-[var(--fg-secondary)] hover:text-[var(--fg)]'
									}`}
									onclick={() => selectDifficulty(d.id)}
								>
									{d.label}
								</button>
							{/each}
						</div>
					</div>
				</div>
			{/if}

			{#if roundComplete}
				<!-- Round summary -->
				<section
					class="mt-4 border border-t-[3px] border-[var(--border-strong)] border-t-[var(--accent)] bg-[var(--surface-elevated)] p-5 sm:p-7"
					aria-labelledby="drill-round-summary-title"
				>
					<h2
						id="drill-round-summary-title"
						bind:this={summaryHeadingEl}
						tabindex="-1"
						class="font-editorial scroll-mt-24 text-2xl font-semibold tracking-tight text-[var(--fg)]"
					>
						Runde {round} abgeschlossen
					</h2>
					<p class="mt-1 text-sm text-[var(--fg-secondary)]">
						Fünf Aufgaben auf dem Weg. Dein Stand für diese Runde:
					</p>
					<dl class="mt-5 grid grid-cols-3 gap-px border border-[var(--border)] bg-[var(--border)]">
						<div class="bg-[var(--surface)] px-2 py-4 text-center sm:px-4">
							<dt class="text-xs font-medium text-[var(--fg-muted)]">Gelöst</dt>
							<dd class="font-data mt-1 text-xl font-semibold text-[var(--fg)] sm:text-2xl">
								{roundSolved} / {ROUND_SIZE}
							</dd>
						</div>
						<div class="bg-[var(--surface)] px-2 py-4 text-center sm:px-4">
							<dt class="text-xs font-medium text-[var(--fg-muted)]">Trefferquote</dt>
							<dd class="font-data mt-1 text-xl font-semibold text-[var(--fg)] sm:text-2xl">
								{accuracyPct} %
							</dd>
						</div>
						<div class="bg-[var(--surface)] px-2 py-4 text-center sm:px-4">
							<dt class="text-xs font-medium text-[var(--fg-muted)]">XP diese Runde</dt>
							<dd class="font-data mt-1 text-xl font-semibold text-[var(--fg)] sm:text-2xl">
								+{roundXp}
							</dd>
						</div>
					</dl>
					<div class="mt-5 flex flex-col gap-2.5 sm:flex-row sm:items-center">
						<button
							type="button"
							class="btn btn-primary touch-target h-11 w-full px-5 sm:w-auto"
							onclick={() => startNewRound()}
						>
							<RefreshCw size={15} strokeWidth={2} aria-hidden="true" />
							Noch eine Runde
						</button>
						<a href="/" class="btn btn-secondary touch-target h-11 w-full sm:w-auto">
							Weiterlernen
							<ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
						</a>
					</div>
					<p class="mt-3 text-xs text-[var(--fg-muted)]">
						Serie: {streak}, insgesamt {sessionSolved} gelöst.
					</p>
				</section>
			{:else}
				<!-- Question workspace -->
				<article
					class="mt-4 border border-t-[3px] border-[var(--border-strong)] border-t-[var(--accent)] bg-[var(--surface-elevated)] p-5 sm:p-7"
					aria-labelledby="drill-question-title"
				>
					<div class="flex items-start gap-3">
						<SubjectMark slug={question.subjectSlug} showCode size="xs" />
						<h2
							id="drill-question-title"
							bind:this={questionHeadingEl}
							tabindex="-1"
							class="font-editorial scroll-mt-24 text-xl leading-snug font-semibold tracking-tight text-[var(--fg)] sm:text-2xl"
						>
							{question.title}
						</h2>
					</div>

					<div class="mt-4 text-base">
						<MarkdownView markdown={question.promptMd} />
					</div>

					{#if question.pedigree}
						<PedigreeSvg spec={question.pedigree} />
					{/if}
					{#if question.iupac}
						<IupacSvg spec={question.iupac} />
					{/if}

					<!-- Answer area -->
					<div class="mt-6 border-t border-[var(--border)] pt-5">
						{#if question.answerKind === 'numeric'}
							<form
								class="flex flex-col gap-3 sm:flex-row sm:items-end"
								onsubmit={(e) => {
									e.preventDefault();
									submitAnswer();
								}}
							>
								<div class="w-full sm:w-56">
									<label for="drill-input" class="field-label">
										Deine Antwort{#if question.unit}
											<span class="font-normal text-[var(--fg-muted)]">
												&nbsp;({question.unit})
											</span>{/if}
									</label>
									<input
										id="drill-input"
										bind:this={answerInputEl}
										type="text"
										inputmode="decimal"
										autocomplete="off"
										bind:value={userAnswer}
										placeholder="z. B. 12.5"
										class="field-input font-data w-full text-base"
										disabled={status === 'correct'}
									/>
								</div>
								{#if status !== 'correct'}
									<button
										type="submit"
										class="btn btn-primary touch-target h-11 w-full px-5 sm:w-auto"
										disabled={!userAnswer.trim()}
									>
										Antwort prüfen
										<ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
									</button>
								{/if}
							</form>
						{:else if question.choices}
							<div
								class="grid gap-2.5 sm:grid-cols-2"
								role="group"
								aria-label="Antwortmöglichkeiten"
							>
								{#each question.choices as choice (choice)}
									{@const selected = userAnswer === choice}
									{@const isRight = status !== 'idle' && choice === question.choiceAnswer}
									{@const isWrongSelected = status === 'wrong' && selected && !isRight}
									<button
										type="button"
										class={`touch-target flex min-h-[48px] w-full items-center justify-between gap-3 border px-4 py-3 text-left text-sm font-medium transition-colors disabled:cursor-default ${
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
										<span class="min-w-0">{choice}</span>
										{#if isRight}
											<Check size={16} strokeWidth={2.2} class="shrink-0" aria-hidden="true" />
										{:else if isWrongSelected}
											<X size={16} strokeWidth={2.2} class="shrink-0" aria-hidden="true" />
										{/if}
									</button>
								{/each}
							</div>
						{/if}
					</div>

					<!-- Feedback line -->
					{#if status !== 'idle'}
						<div
							class={`mt-5 border-l-[3px] px-4 py-3.5 ${
								status === 'correct'
									? 'border-[var(--success)] bg-[var(--success-soft)]'
									: 'border-[var(--danger)] bg-[var(--danger-soft)]'
							}`}
							role="status"
							aria-live="polite"
						>
							<div class="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
								<div class="flex min-w-0 items-start gap-2">
									{#if status === 'correct'}
										<Check
											size={17}
											strokeWidth={2.4}
											class="mt-0.5 shrink-0 text-[var(--success)]"
											aria-hidden="true"
										/>
										<p class="text-sm text-[var(--success)]">
											<strong class="font-semibold">Richtig gelöst.</strong>
											+{XP_PER_SOLVE} XP, Serie {streak}.
										</p>
									{:else}
										<X
											size={17}
											strokeWidth={2.4}
											class="mt-0.5 shrink-0 text-[var(--danger)]"
											aria-hidden="true"
										/>
										<p class="text-sm text-[var(--danger)]">
											<strong class="font-semibold">Noch nicht richtig.</strong>
											Serie {streak}. Versuch es nochmal oder geh den Lösungsweg durch.
										</p>
									{/if}
								</div>
								{#if status === 'wrong'}
									<div class="flex flex-wrap gap-2">
										{#if question.answerKind === 'numeric'}
											<button
												type="button"
												class="btn btn-secondary touch-target text-xs"
												onclick={() => void retryQuestion()}
											>
												<RotateCcw size={13} strokeWidth={1.8} aria-hidden="true" />
												Nochmal versuchen
											</button>
										{/if}
										<button
											type="button"
											class="btn btn-secondary touch-target text-xs"
											disabled={savingFehler || fehlerSaved}
											onclick={() => void logToFehlerprotokoll()}
										>
											{#if fehlerSaved}
												<Check size={13} strokeWidth={2} aria-hidden="true" />
												Im Fehlerprotokoll
											{:else}
												<AlertTriangle size={13} strokeWidth={1.8} aria-hidden="true" />
												In Fehlerprotokoll übernehmen
											{/if}
										</button>
									</div>
								{/if}
							</div>
						</div>
					{/if}

					<!-- Worked solution on a vertical red thread -->
					{#if status !== 'idle'}
						<section
							class="mt-6 border-t border-[var(--border)] pt-5"
							aria-labelledby="drill-solution-title"
						>
							<div class="flex flex-wrap items-center justify-between gap-2">
								<h3 id="drill-solution-title" class="text-sm font-semibold text-[var(--fg)]">
									Lösungsweg
									<span class="font-data ml-1.5 text-xs font-normal text-[var(--fg-muted)]">
										{revealedSteps} / {totalSteps}
									</span>
								</h3>
								{#if status !== 'correct' && revealedSteps < totalSteps}
									<div class="flex flex-wrap gap-2">
										<button
											type="button"
											class="btn btn-secondary touch-target text-xs"
											onclick={revealNextStep}
										>
											{revealedSteps === 0 ? 'Lösungsschritt zeigen' : 'Nächster Schritt'}
											<ChevronDown size={14} strokeWidth={1.8} aria-hidden="true" />
										</button>
										<button
											type="button"
											class="btn btn-ghost touch-target text-xs"
											onclick={revealAllSteps}
										>
											Ganzen Weg zeigen
										</button>
									</div>
								{/if}
							</div>

							{#if revealedSteps > 0}
								<ol class="mt-4" aria-label="Lösungsschritte">
									{#each question.stepsMd.slice(0, revealedSteps) as step, i (i)}
										<li class={`relative flex gap-3.5 ${i < revealedSteps - 1 ? 'pb-5' : ''}`}>
											{#if i < revealedSteps - 1}
												<span
													aria-hidden="true"
													class="absolute top-7 bottom-0 left-[13px] w-[2px] bg-[var(--accent)]"
												></span>
											{/if}
											<span
												aria-hidden="true"
												class="font-data relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-[var(--accent)] bg-[var(--accent)] text-xs font-semibold text-[var(--accent-fg)]"
											>
												{i + 1}
											</span>
											<div class="min-w-0 flex-1 pt-0.5">
												<span class="sr-only">Schritt {i + 1}: </span>
												<MarkdownView markdown={step} compact />
											</div>
										</li>
									{/each}
								</ol>
								{#if allStepsRevealed}
									<div class="mt-4 border-l-2 border-[var(--accent)] pl-3.5">
										<p class="font-data text-[11px] font-semibold text-[var(--fg-secondary)]">
											Ergebnis
										</p>
										<div class="mt-0.5 text-sm text-[var(--fg)]">
											<MarkdownView markdown={question.solutionSummaryMd} compact />
										</div>
									</div>
								{/if}
							{:else if status === 'wrong'}
								<p class="mt-3 text-sm text-[var(--fg-secondary)]">
									Geh Schritt für Schritt vor oder lass dir den ganzen Weg zeigen.
								</p>
							{/if}
						</section>
					{/if}

					<!-- Single primary next action -->
					{#if showNext}
						<div
							class="mt-6 flex flex-col-reverse gap-3 border-t border-[var(--border)] pt-5 sm:flex-row sm:items-center sm:justify-between"
						>
							<p class="text-xs text-[var(--fg-muted)]">
								{roundPosition === ROUND_SIZE
									? 'Danach folgt die Rundenauswertung.'
									: `Aufgabe ${roundPosition + 1} von ${ROUND_SIZE} wartet.`}
							</p>
							<button
								type="button"
								class="btn btn-primary touch-target h-11 w-full px-5 sm:w-auto"
								onclick={nextQuestion}
							>
								Nächste Aufgabe
								<ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
							</button>
						</div>
					{/if}
				</article>
			{/if}

			<!-- Scratchpad: visible by default, collapsible -->
			<div class="mt-5">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<button
						type="button"
						class="touch-target inline-flex items-center gap-2 py-2 text-left text-sm font-semibold text-[var(--fg)]"
						aria-expanded={scratchOpen}
						aria-controls="drill-scratch-panel"
						onclick={() => (scratchOpen = !scratchOpen)}
					>
						<PenTool size={15} strokeWidth={1.8} aria-hidden="true" />
						Skizzenblock
						<ChevronDown
							size={15}
							strokeWidth={1.8}
							class={`transition-transform ${scratchOpen ? 'rotate-180' : ''}`}
							aria-hidden="true"
						/>
					</button>
					<span class="text-xs text-[var(--fg-muted)]">
						{scratchOpen ? 'Zum Rechnen und Skizzieren' : 'Ausgeblendet'}
					</span>
				</div>
				{#if scratchOpen}
					<div id="drill-scratch-panel" class="mt-2">
						<PencilCanvas
							scope="scratch"
							itemKey={`drill-${selectedFamily}`}
							title={`Skizzenblock · ${currentShortLabel}`}
							height={340}
							compact
						/>
					</div>
				{/if}
			</div>
		</div>
	</div>
</div>
