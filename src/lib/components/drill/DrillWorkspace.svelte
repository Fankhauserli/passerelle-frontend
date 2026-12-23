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
		generateDrillForRound,
		normalizeDrillPrompt,
		type DrillDifficulty,
		type DrillFamilyId,
		type DrillQuestion
	} from '$lib/drills';
	import { DRILL_FAMILY_BY_ID, familyShortLabel, subjectNameForFamily } from '$lib/drills/groups';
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

	/** Normalized prompts already used by earlier questions in the current round. */
	const roundPromptKeys = new SvelteSet<string>();

	function drawRoundQuestion(fam: DrillFamilyId, diff: DrillDifficulty): DrillQuestion {
		const next = generateDrillForRound(fam, diff, roundPromptKeys);
		roundPromptKeys.add(normalizeDrillPrompt(next.promptMd));
		return next;
	}

	let question = $state<DrillQuestion>(drawRoundQuestion(startFamily, startDifficulty));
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
	const subjectLabel = $derived(subjectNameForFamily(currentMeta));
	const totalSteps = $derived(question.stepsMd.length);
	const allStepsRevealed = $derived(revealedSteps >= totalSteps);
	const showNext = $derived(status === 'correct' || (status === 'wrong' && allStepsRevealed));
	const accuracyPct = $derived(Math.round((roundSolved / ROUND_SIZE) * 100));
	const progressStep = $derived(roundComplete ? ROUND_SIZE : roundPosition);
	const gamification = $derived(gamificationStore.guided?.gamification ?? null);
	const levelPct = $derived.by(() => {
		const g = gamification;
		if (!g) return 0;
		const current = g.current_level_xp ?? 0;
		const span = Math.max(1, g.next_level_xp - current);
		return Math.max(0, Math.min(100, Math.round(((g.total_xp - current) / span) * 100)));
	});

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
		replaceRoundQuestion(selectedFamily, difficulty);
	});

	function resetAttemptState() {
		userAnswer = '';
		status = 'idle';
		revealedSteps = 0;
		wrongAnswer = '';
		fehlerSaved = false;
		savingFehler = false;
	}

	function replaceRoundQuestion(fam: DrillFamilyId, diff: DrillDifficulty) {
		// Replacing the current question (topic/level switch) does not advance the
		// round, so release its key and draw a fresh prompt avoiding earlier ones.
		roundPromptKeys.delete(normalizeDrillPrompt(question.promptMd));
		question = drawRoundQuestion(fam, diff);
		resetAttemptState();
	}

	function loadQuestion(fam: DrillFamilyId = selectedFamily, diff: DrillDifficulty = difficulty) {
		selectedFamily = fam;
		difficulty = diff;
		replaceRoundQuestion(fam, diff);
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
		question = drawRoundQuestion(selectedFamily, difficulty);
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
		roundPromptKeys.clear();
		question = drawRoundQuestion(fam, diff);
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
	<span class="streak-badge font-data" aria-label={`Serie: ${streak}`}>
		<Flame size={13} strokeWidth={2} aria-hidden="true" />
		Serie: {streak}
	</span>
	<FundamentumDrawer />
{/snippet}

{#snippet roundBar()}
	<div
		class="round-bar"
		role="progressbar"
		aria-label="Rundenfortschritt"
		aria-valuemin={0}
		aria-valuemax={ROUND_SIZE}
		aria-valuenow={progressStep}
		aria-valuetext={roundComplete
			? `Runde ${round} abgeschlossen`
			: `Aufgabe ${roundPosition} von ${ROUND_SIZE}`}
	>
		{#each ROUND_STEPS as step (step)}
			{@const done = roundComplete || step < roundPosition}
			{@const current = !roundComplete && step === roundPosition}
			<span class:is-done={done} class:is-current={current} aria-hidden="true"></span>
		{/each}
	</div>
{/snippet}

{#snippet workspaceContent()}
	<header class="ws-head">
		<div class="ws-head-main">
			<p class="ws-kicker font-data">
				{mode === 'embedded' ? 'DRILL IM KAPITEL' : 'AKTIVES THEMA'} · {subjectLabel}
			</p>
			<h2 class="ws-title">{currentShortLabel}</h2>
			<p class="ws-desc">{currentMeta.shortDesc}</p>
		</div>
		<div class="ws-tools">
			{@render toolbar()}
		</div>
	</header>

	{#if !roundComplete}
		<div class="ws-settings">
			<span id="drill-difficulty-label" class="ws-setting-label font-data">Schwierigkeit</span>
			<div role="group" aria-labelledby="drill-difficulty-label" class="seg-control">
				{#each DRILL_DIFFICULTIES as d (d.id)}
					{@const active = difficulty === d.id}
					<button
						type="button"
						aria-pressed={active}
						class:is-active={active}
						class="seg-btn"
						onclick={() => selectDifficulty(d.id)}
					>
						{d.label}
					</button>
				{/each}
			</div>
			<span class="ws-setting-note font-data">
				{ROUND_SIZE} Aufgaben · +{XP_PER_SOLVE} XP je Treffer
			</span>
		</div>
	{/if}

	{#if roundComplete}
		<section class="summary" aria-labelledby="drill-round-summary-title">
			<p class="summary-kicker font-data">RUNDE {round} · AUSWERTUNG</p>
			<h2
				id="drill-round-summary-title"
				bind:this={summaryHeadingEl}
				tabindex="-1"
				class="summary-title"
			>
				Runde {round} abgeschlossen
			</h2>
			<p class="summary-lede">Fünf Aufgaben auf dem Weg. Dein Stand für diese Runde:</p>
			<dl class="summary-stats">
				<div class="summary-stat">
					<dt class="font-data">Gelöst</dt>
					<dd>{roundSolved} / {ROUND_SIZE}</dd>
				</div>
				<div class="summary-stat">
					<dt class="font-data">Trefferquote</dt>
					<dd>{accuracyPct} %</dd>
				</div>
				<div class="summary-stat">
					<dt class="font-data">XP diese Runde</dt>
					<dd>+{roundXp}</dd>
				</div>
			</dl>
			<div class="summary-actions">
				<button type="button" class="dbtn dbtn-primary" onclick={() => startNewRound()}>
					<RefreshCw size={15} strokeWidth={2} aria-hidden="true" />
					Noch eine Runde
				</button>
				<a href="/" class="dbtn dbtn-secondary">
					Weiterlernen
					<ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
				</a>
			</div>
			<p class="summary-foot font-data">
				Serie: {streak}, insgesamt {sessionSolved} gelöst.
			</p>
		</section>
	{:else}
		<article class="drill-article" aria-labelledby="drill-question-title">
			<div class="q-head">
				<div class="q-title-row">
					<SubjectMark slug={question.subjectSlug} showCode size="xs" />
					<h2 id="drill-question-title" bind:this={questionHeadingEl} tabindex="-1" class="q-title">
						{question.title}
					</h2>
				</div>
				<p class="q-meta font-data">
					<span>Aufgabe {roundPosition} / {ROUND_SIZE}</span>
					<span>{currentShortLabel}</span>
				</p>
			</div>

			<div class="drill-prompt">
				<MarkdownView markdown={question.promptMd} />
			</div>

			{#if question.pedigree}
				<PedigreeSvg spec={question.pedigree} />
			{/if}
			{#if question.iupac}
				<IupacSvg spec={question.iupac} />
			{/if}

			<div class="answer-area">
				{#if question.answerKind === 'numeric'}
					<form
						class="answer-form"
						onsubmit={(e) => {
							e.preventDefault();
							submitAnswer();
						}}
					>
						<div class="answer-field">
							<label for="drill-input" class="answer-label font-data">
								Deine Antwort{#if question.unit}
									<span class="answer-unit">({question.unit})</span>{/if}
							</label>
							<input
								id="drill-input"
								bind:this={answerInputEl}
								type="text"
								inputmode="decimal"
								autocomplete="off"
								bind:value={userAnswer}
								placeholder="z. B. 12.5"
								class="drill-input font-data"
								disabled={status === 'correct'}
							/>
						</div>
						{#if status !== 'correct'}
							<button
								type="submit"
								class="dbtn dbtn-primary answer-submit"
								disabled={!userAnswer.trim()}
							>
								Antwort prüfen
								<ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
							</button>
						{/if}
					</form>
				{:else if question.choices}
					<div class="choices" role="group" aria-label="Antwortmöglichkeiten">
						{#each question.choices as choice (choice)}
							{@const selected = userAnswer === choice}
							{@const isRight = status !== 'idle' && choice === question.choiceAnswer}
							{@const isWrongSelected = status === 'wrong' && selected && !isRight}
							<button
								type="button"
								class:is-right={isRight}
								class:is-wrong={isWrongSelected}
								class:is-selected={selected && !isRight && !isWrongSelected}
								class="choice"
								disabled={status === 'correct'}
								onclick={() => submitAnswer(choice)}
							>
								<span class="choice-text">{choice}</span>
								{#if isRight}
									<Check size={16} strokeWidth={2.2} class="choice-icon" aria-hidden="true" />
								{:else if isWrongSelected}
									<X size={16} strokeWidth={2.2} class="choice-icon" aria-hidden="true" />
								{/if}
							</button>
						{/each}
					</div>
				{/if}
			</div>

			{#if status !== 'idle'}
				<div
					class:is-correct={status === 'correct'}
					class:is-wrong={status === 'wrong'}
					class="feedback"
					role="status"
					aria-live="polite"
				>
					<div class="feedback-main">
						{#if status === 'correct'}
							<Check size={17} strokeWidth={2.4} class="feedback-icon" aria-hidden="true" />
							<p>
								<strong>Richtig gelöst.</strong>
								+{XP_PER_SOLVE} XP, Serie {streak}.
							</p>
						{:else}
							<X size={17} strokeWidth={2.4} class="feedback-icon" aria-hidden="true" />
							<p>
								<strong>Noch nicht richtig.</strong>
								Serie {streak}. Versuch es nochmal oder geh den Lösungsweg durch.
							</p>
						{/if}
					</div>
					{#if status === 'wrong'}
						<div class="feedback-actions">
							{#if question.answerKind === 'numeric'}
								<button
									type="button"
									class="dbtn dbtn-secondary dbtn-small"
									onclick={() => void retryQuestion()}
								>
									<RotateCcw size={13} strokeWidth={1.8} aria-hidden="true" />
									Nochmal versuchen
								</button>
							{/if}
							<button
								type="button"
								class="dbtn dbtn-secondary dbtn-small"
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
			{/if}

			{#if status !== 'idle'}
				<section class="solution" aria-labelledby="drill-solution-title">
					<div class="solution-head">
						<h3 id="drill-solution-title" class="solution-title">
							Lösungsweg
							<span class="solution-count font-data">{revealedSteps} / {totalSteps}</span>
						</h3>
						{#if status !== 'correct' && revealedSteps < totalSteps}
							<div class="solution-actions">
								<button
									type="button"
									class="dbtn dbtn-secondary dbtn-small"
									onclick={revealNextStep}
								>
									{revealedSteps === 0 ? 'Lösungsschritt zeigen' : 'Nächster Schritt'}
									<ChevronDown size={14} strokeWidth={1.8} aria-hidden="true" />
								</button>
								<button type="button" class="dbtn dbtn-ghost dbtn-small" onclick={revealAllSteps}>
									Ganzen Weg zeigen
								</button>
							</div>
						{/if}
					</div>

					{#if revealedSteps > 0}
						<ol class="steps" aria-label="Lösungsschritte">
							{#each question.stepsMd.slice(0, revealedSteps) as step, i (i)}
								<li class="step-item">
									<span class="step-num relative" aria-hidden="true">{i + 1}</span>
									<div class="step-body">
										<span class="sr-only">Schritt {i + 1}: </span>
										<MarkdownView markdown={step} compact />
									</div>
								</li>
							{/each}
						</ol>
						{#if allStepsRevealed}
							<div class="result-plate">
								<p class="result-label font-data">Ergebnis</p>
								<div class="result-body">
									<MarkdownView markdown={question.solutionSummaryMd} compact />
								</div>
							</div>
						{/if}
					{:else if status === 'wrong'}
						<p class="solution-hint">
							Geh Schritt für Schritt vor oder lass dir den ganzen Weg zeigen.
						</p>
					{/if}
				</section>
			{/if}

			{#if showNext}
				<div class="next-row">
					<p class="next-hint font-data">
						{roundPosition === ROUND_SIZE
							? 'Danach folgt die Rundenauswertung.'
							: `Aufgabe ${roundPosition + 1} von ${ROUND_SIZE} wartet.`}
					</p>
					<button type="button" class="dbtn dbtn-primary" onclick={nextQuestion}>
						Nächste Aufgabe
						<ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
					</button>
				</div>
			{/if}
		</article>
	{/if}

	<div class="scratch">
		<div class="scratch-head">
			<button
				type="button"
				class="scratch-toggle"
				aria-expanded={scratchOpen}
				aria-controls="drill-scratch-panel"
				onclick={() => (scratchOpen = !scratchOpen)}
			>
				<PenTool size={15} strokeWidth={1.8} aria-hidden="true" />
				<span>Skizzenblock</span>
				<ChevronDown
					size={15}
					strokeWidth={1.8}
					class={`scratch-chevron ${scratchOpen ? 'is-open' : ''}`}
					aria-hidden="true"
				/>
			</button>
			<span class="scratch-hint font-data">
				{scratchOpen ? 'Zum Rechnen und Skizzieren' : 'Ausgeblendet'}
			</span>
		</div>
		{#if scratchOpen}
			<div id="drill-scratch-panel" class="scratch-panel">
				<PencilCanvas
					scope="scratch"
					itemKey={`drill-${selectedFamily}`}
					title={`Skizzenblock · ${currentShortLabel}`}
					height={mode === 'embedded' ? 280 : 340}
					compact
				/>
			</div>
		{/if}
	</div>
{/snippet}

<div class={`faden-drill ${mode === 'station' ? 'is-station' : 'is-embedded'}`}>
	{#if mode === 'station'}
		<div class="station-grid">
			<div class="ed-col">
				<div class="ed-top">
					<p class="ed-kicker font-data">ÜBEN · AUF DEM FADEN</p>
					<h1 class="ed-title">Üben <em>Drill-Generator</em></h1>
					<p class="ed-lede">
						Fünf Aufgaben, ein Weg: Wähle dein Thema, prüfe deinen Stand und sichere dir XP auf dem
						Faden.
					</p>
					<p class="ed-fact font-data">
						{DRILL_FAMILIES.length} Aufgabentypen · 50+ Varianten · 3 Stufen
					</p>
				</div>

				<section class="round-panel" aria-label="Rundenstand">
					<div class="round-head">
						<div>
							<p class="ed-lab font-data">DEIN FORTSCHRITT</p>
							<p class="round-name font-data">Runde {round}</p>
						</div>
						<p class="round-step font-data">
							Aufgabe <b>{progressStep}</b> / {ROUND_SIZE}
						</p>
					</div>
					{@render roundBar()}
					<div class="round-meta font-data">
						<span>{sessionSolved} gelöst</span>
						<span>+{roundXp} XP in dieser Runde</span>
					</div>
				</section>

				<section class="game-stats" aria-label="Spielstand">
					<div class="game-stat">
						<span class="ed-lab font-data">SERIE</span>
						<span class="game-value">
							<b>{streak}</b>
							<small>{streak === 1 ? 'Tag' : 'Tage'}</small>
						</span>
					</div>
					<div class="game-stat">
						<span class="ed-lab font-data">GELÖST</span>
						<span class="game-value">
							<b>{sessionSolved}</b>
							<small>Aufgaben</small>
						</span>
					</div>
					<div class="game-stat">
						<span class="ed-lab font-data">XP DIESE RUNDE</span>
						<span class="game-value">
							<b>+{roundXp}</b>
							<small>XP</small>
						</span>
					</div>
				</section>

				{#if gamification}
					<div class="level-block">
						<div class="level-head">
							<span class="ed-lab font-data">STUFE {gamification.level}</span>
							<span class="level-title">{gamification.level_title}</span>
						</div>
						<div class="level-bar" aria-hidden="true">
							<span style={`width: ${levelPct}%`}></span>
						</div>
						<p class="level-meta font-data">
							{gamification.total_xp} / {gamification.next_level_xp} XP
						</p>
					</div>
				{/if}

				<div class="themen-slot">
					<ThemePicker selected={selectedFamily} onselect={selectFamily} />
				</div>

				<p class="ed-note font-data">
					Richtig gelöst: +{XP_PER_SOLVE} XP · Fehler wandern ins Fehlerprotokoll
				</p>
			</div>

			<div class="ws-col">
				{@render workspaceContent()}
			</div>
		</div>
	{:else}
		<div class="embedded-panel">
			<section class="round-panel is-compact" aria-label="Rundenstand">
				<div class="round-head">
					<p class="round-name font-data">Runde {round}</p>
					<p class="round-step font-data">
						Aufgabe <b>{progressStep}</b> / {ROUND_SIZE} · {sessionSolved} gelöst
					</p>
				</div>
				{@render roundBar()}
			</section>
			<div class="embedded-ws">
				{@render workspaceContent()}
			</div>
		</div>
	{/if}
</div>

<style>
	.faden-drill {
		--faden-serif: var(--font-serif, var(--font-display, 'Newsreader Variable', Georgia, serif));
		--faden-mono: var(--font-mono, 'JetBrains Mono Variable', ui-monospace, monospace);
		--faden-sage: var(--accent-2, #38665a);
		--faden-sage-strong: color-mix(in srgb, var(--faden-sage) 78%, var(--fg));
		--faden-muted-strong: color-mix(in srgb, var(--fg-muted) 72%, var(--fg));
		--plate: var(--surface-sunken);
		--field: var(--surface-elevated);
		width: 100%;
		min-width: 0;
		color: var(--fg);
		font-family: var(--font-sans, 'Public Sans Variable', system-ui, sans-serif);
	}

	:global([data-theme='dark']) .faden-drill {
		--faden-sage: var(--accent-2, #9fc9b8);
	}

	/* ---------- Station spread: full-bleed fog editorial + paper workspace ---------- */
	.is-station .station-grid {
		display: grid;
		grid-template-columns: minmax(300px, 32vw) minmax(0, 1fr);
		width: 100%;
		height: calc(100vh - var(--topbar-h, 0px));
		height: calc(100dvh - var(--topbar-h, 0px));
		max-height: calc(100vh - var(--topbar-h, 0px));
		max-height: calc(100dvh - var(--topbar-h, 0px));
		overflow: hidden;
		background: var(--surface);
	}

	.is-station .ed-col {
		display: flex;
		flex-direction: column;
		gap: 1.65rem;
		min-width: 0;
		height: 100%;
		overflow-y: auto;
		overscroll-behavior: contain;
		scrollbar-width: thin;
		scrollbar-color: var(--border-strong) transparent;
		background: var(--bg);
		padding: clamp(28px, 3.4vw, 56px) clamp(22px, 2.8vw, 46px) 44px;
	}

	.is-station .ws-col {
		min-width: 0;
		height: 100%;
		overflow-y: auto;
		overscroll-behavior: contain;
		scrollbar-width: thin;
		scrollbar-color: var(--border-strong) transparent;
		background: var(--surface);
		padding: clamp(28px, 3.4vw, 56px) clamp(22px, 3.8vw, 64px) 56px;
	}

	.ed-top {
		display: flex;
		flex-direction: column;
		gap: 0.7rem;
	}

	.ed-kicker {
		margin: 0;
		font-family: var(--faden-mono);
		font-size: 0.625rem;
		font-weight: 500;
		letter-spacing: 0.08em;
		color: var(--faden-sage-strong);
	}

	.ed-title {
		margin: 0;
		font-family: var(--faden-serif);
		font-size: clamp(3.1rem, 5.2vw, 5.3rem);
		font-weight: 520;
		line-height: 0.88;
		letter-spacing: -0.045em;
		color: var(--fg);
		overflow-wrap: anywhere;
	}

	.ed-title em {
		display: block;
		margin-top: 0.24em;
		font-size: 0.4em;
		font-style: italic;
		font-weight: 400;
		letter-spacing: -0.02em;
		line-height: 1.05;
		color: var(--fg-secondary);
	}

	.ed-lede {
		margin: 0.35rem 0 0;
		max-width: 33ch;
		font-family: var(--faden-serif);
		font-size: clamp(1.05rem, 1.45vw, 1.25rem);
		font-weight: 400;
		line-height: 1.38;
		color: var(--fg-secondary);
	}

	.ed-fact {
		margin: 0;
		font-family: var(--faden-mono);
		font-size: 0.625rem;
		letter-spacing: 0.02em;
		color: var(--faden-muted-strong);
	}

	.ed-lab {
		margin: 0;
		font-family: var(--faden-mono);
		font-size: 0.59375rem;
		font-weight: 500;
		letter-spacing: 0.06em;
		color: var(--faden-muted-strong);
	}

	/* Round progress (segmented, no rail/dots) */
	.round-panel {
		display: flex;
		flex-direction: column;
		gap: 0.65rem;
		min-width: 0;
	}

	.round-head {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 0.75rem 1rem;
		flex-wrap: wrap;
	}

	.round-name {
		margin: 0.1rem 0 0;
		font-family: var(--faden-mono);
		font-size: 0.875rem;
		font-weight: 600;
		color: var(--fg);
	}

	.round-step {
		margin: 0;
		font-family: var(--faden-mono);
		font-size: 0.6875rem;
		color: var(--faden-muted-strong);
	}

	.round-step b {
		font-weight: 600;
		color: var(--fg);
	}

	.round-bar {
		display: flex;
		gap: 4px;
		width: 100%;
		height: 5px;
	}

	.round-bar span {
		flex: 1 1 0;
		background: var(--border);
		transition: background-color 160ms ease;
	}

	.round-bar span.is-done {
		background: var(--accent);
	}

	.round-bar span.is-current {
		background: var(--faden-sage);
	}

	.round-meta {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0.25rem 0.75rem;
		font-family: var(--faden-mono);
		font-size: 0.625rem;
		color: var(--faden-muted-strong);
	}

	/* Gamification stats */
	.game-stats {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem 1.75rem;
	}

	.game-stat {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		min-width: 0;
	}

	.game-value {
		display: inline-flex;
		align-items: baseline;
		gap: 0.3rem;
		font-family: var(--faden-serif);
		color: var(--fg);
	}

	.game-value b {
		font-size: clamp(1.6rem, 2.2vw, 2rem);
		font-weight: 520;
		line-height: 1;
		letter-spacing: -0.03em;
	}

	.game-value small {
		font-family: var(--faden-mono);
		font-size: 0.59375rem;
		font-weight: 500;
		letter-spacing: 0.02em;
		color: var(--faden-muted-strong);
	}

	.level-block {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		max-width: 320px;
	}

	.level-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.75rem;
	}

	.level-title {
		font-family: var(--faden-serif);
		font-size: 1.05rem;
		font-weight: 500;
		letter-spacing: -0.015em;
		color: var(--fg);
	}

	.level-bar {
		height: 3px;
		background: var(--border);
		overflow: hidden;
	}

	.level-bar span {
		display: block;
		height: 100%;
		background: var(--faden-sage);
	}

	.level-meta {
		margin: 0;
		font-family: var(--faden-mono);
		font-size: 0.625rem;
		color: var(--faden-muted-strong);
	}

	.themen-slot {
		min-width: 0;
		margin-top: 0.25rem;
	}

	.ed-note {
		margin: auto 0 0;
		padding-top: 1.25rem;
		font-family: var(--faden-mono);
		font-size: 0.59375rem;
		line-height: 1.7;
		color: var(--faden-muted-strong);
	}

	/* ---------- Workspace ---------- */
	.ws-head {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		justify-content: space-between;
		gap: 0.9rem 1.5rem;
	}

	.ws-head-main {
		min-width: 0;
		max-width: 58ch;
	}

	.ws-kicker {
		margin: 0;
		font-family: var(--faden-mono);
		font-size: 0.59375rem;
		font-weight: 500;
		letter-spacing: 0.06em;
		color: var(--faden-sage-strong);
	}

	.ws-title {
		margin: 0.3rem 0 0;
		font-family: var(--faden-serif);
		font-size: clamp(1.7rem, 2.8vw, 2.35rem);
		font-weight: 540;
		line-height: 1.05;
		letter-spacing: -0.03em;
		color: var(--fg);
		overflow-wrap: anywhere;
	}

	.ws-desc {
		margin: 0.4rem 0 0;
		font-size: 0.875rem;
		line-height: 1.5;
		color: var(--fg-secondary);
	}

	.ws-tools {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.streak-badge {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		min-height: 36px;
		padding: 0.35rem 0.65rem;
		background: var(--surface-sunken);
		color: var(--fg-secondary);
		font-family: var(--faden-mono);
		font-size: 0.6875rem;
		font-weight: 500;
		white-space: nowrap;
	}

	.streak-badge :global(svg) {
		color: var(--faden-sage-strong);
	}

	.ws-settings {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.55rem 0.85rem;
		margin-top: 1.35rem;
	}

	.ws-setting-label {
		font-family: var(--faden-mono);
		font-size: 0.625rem;
		font-weight: 500;
		letter-spacing: 0.05em;
		color: var(--faden-muted-strong);
	}

	.seg-control {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 2px;
		padding: 2px;
		background: var(--surface-sunken);
	}

	.seg-btn {
		min-height: 44px;
		min-width: 44px;
		padding: 0.35rem 0.85rem;
		border: 0;
		background: transparent;
		color: var(--fg-secondary);
		font-family: var(--font-sans, 'Public Sans Variable', system-ui, sans-serif);
		font-size: 0.75rem;
		font-weight: 550;
		cursor: pointer;
		transition:
			background-color 140ms ease,
			color 140ms ease;
	}

	.seg-btn:hover {
		color: var(--fg);
	}

	.seg-btn.is-active {
		background: var(--accent);
		color: var(--accent-fg);
	}

	.ws-setting-note {
		font-family: var(--faden-mono);
		font-size: 0.59375rem;
		color: var(--faden-muted-strong);
	}

	/* Question */
	.drill-article {
		display: flex;
		flex-direction: column;
		gap: 1.4rem;
		min-width: 0;
		margin-top: 1.75rem;
	}

	.q-head {
		display: flex;
		flex-direction: column;
		gap: 0.55rem;
	}

	.q-title-row {
		display: flex;
		align-items: flex-start;
		gap: 0.65rem;
		min-width: 0;
	}

	.q-title {
		margin: 0;
		font-family: var(--faden-serif);
		font-size: clamp(1.1rem, 1.7vw, 1.4rem);
		font-weight: 560;
		line-height: 1.2;
		letter-spacing: -0.02em;
		color: var(--fg);
		overflow-wrap: anywhere;
		scroll-margin-top: 6rem;
	}

	.q-title:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 4px;
	}

	.q-meta {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem 0.9rem;
		margin: 0;
		font-family: var(--faden-mono);
		font-size: 0.59375rem;
		letter-spacing: 0.02em;
		color: var(--faden-muted-strong);
	}

	.drill-prompt {
		min-width: 0;
		max-width: 100%;
	}

	.drill-prompt :global(.editorial-prose) {
		max-width: 62ch;
		font-family: var(--faden-serif);
		font-size: clamp(1.2rem, 1.9vw, 1.55rem);
		font-weight: 430;
		line-height: 1.42;
		color: var(--fg);
		overflow-wrap: anywhere;
	}

	.drill-prompt :global(.editorial-prose p:first-child) {
		margin-top: 0;
	}

	.drill-prompt :global(.editorial-prose p:last-child) {
		margin-bottom: 0;
	}

	.drill-prompt :global(.katex-display),
	.step-body :global(.katex-display),
	.result-body :global(.katex-display) {
		max-width: 100%;
		overflow-x: auto;
		overflow-y: hidden;
	}

	/* Answer */
	.answer-area {
		min-width: 0;
	}

	.answer-form {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: 0.75rem;
	}

	.answer-field {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		flex: 1 1 220px;
		max-width: 340px;
		min-width: 0;
	}

	.answer-label {
		font-family: var(--faden-mono);
		font-size: 0.625rem;
		font-weight: 500;
		letter-spacing: 0.04em;
		color: var(--fg-secondary);
	}

	.answer-unit {
		font-weight: 400;
		color: var(--faden-muted-strong);
	}

	.drill-input {
		width: 100%;
		min-width: 0;
		min-height: 50px;
		padding: 0.7rem 0.9rem;
		border: 1px solid var(--border-strong);
		border-radius: 0;
		background: var(--field);
		color: var(--fg);
		font-family: var(--faden-mono);
		font-size: 1.05rem;
		line-height: 1.3;
	}

	.drill-input::placeholder {
		color: var(--faden-muted-strong);
	}

	.drill-input:focus {
		outline: 2px solid var(--accent);
		outline-offset: -1px;
		border-color: var(--accent);
	}

	.drill-input:disabled {
		opacity: 0.65;
	}

	.answer-submit {
		flex: 0 0 auto;
	}

	.choices {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
		gap: 0.55rem;
	}

	.choice {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		width: 100%;
		min-height: 50px;
		padding: 0.75rem 0.95rem;
		border: 1px solid var(--border);
		border-radius: 0;
		background: var(--field);
		color: var(--fg);
		font-family: var(--font-sans, 'Public Sans Variable', system-ui, sans-serif);
		font-size: 0.875rem;
		font-weight: 500;
		line-height: 1.4;
		text-align: left;
		cursor: pointer;
		transition:
			background-color 140ms ease,
			border-color 140ms ease,
			color 140ms ease;
	}

	.choice:hover:not(:disabled) {
		border-color: var(--border-strong);
		background: var(--surface);
	}

	.choice:disabled {
		cursor: default;
	}

	.choice-text {
		min-width: 0;
		overflow-wrap: anywhere;
	}

	.choice-icon {
		flex-shrink: 0;
	}

	.choice.is-selected {
		border-color: var(--accent);
		background: var(--accent-soft);
		color: var(--accent);
	}

	.choice.is-right {
		border-color: var(--success);
		background: var(--success-soft);
		color: var(--success);
	}

	.choice.is-wrong {
		border-color: var(--danger);
		background: var(--danger-soft);
		color: var(--danger);
	}

	/* Buttons */
	.dbtn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.55rem;
		min-height: 44px;
		padding: 0.65rem 1.1rem;
		border: 1px solid transparent;
		border-radius: 0;
		font-family: var(--font-sans, 'Public Sans Variable', system-ui, sans-serif);
		font-size: 0.8125rem;
		font-weight: 600;
		letter-spacing: 0.005em;
		line-height: 1.2;
		text-decoration: none;
		cursor: pointer;
		transition:
			background-color 140ms ease,
			color 140ms ease,
			border-color 140ms ease;
	}

	.dbtn:disabled {
		opacity: 0.45;
		cursor: not-allowed;
	}

	.dbtn-primary {
		background: var(--accent);
		border-color: var(--accent);
		color: var(--accent-fg);
	}

	.dbtn-primary:hover:not(:disabled) {
		background: var(--accent-hover);
		border-color: var(--accent-hover);
	}

	.dbtn-secondary {
		background: var(--field);
		border-color: var(--border-strong);
		color: var(--fg);
	}

	.dbtn-secondary:hover:not(:disabled) {
		background: var(--surface-sunken);
		border-color: var(--fg-muted);
	}

	.dbtn-ghost {
		background: transparent;
		border-color: transparent;
		color: var(--fg-secondary);
	}

	.dbtn-ghost:hover:not(:disabled) {
		background: var(--surface-sunken);
		color: var(--fg);
	}

	.dbtn-small {
		min-height: 40px;
		padding: 0.45rem 0.8rem;
		font-size: 0.72rem;
	}

	/* Feedback */
	.feedback {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		justify-content: space-between;
		gap: 0.8rem 1rem;
		padding: 0.9rem 1rem;
	}

	.feedback.is-correct {
		background: var(--success-soft);
		color: var(--success);
	}

	.feedback.is-wrong {
		background: var(--danger-soft);
		color: var(--danger);
	}

	.feedback-main {
		display: flex;
		align-items: flex-start;
		gap: 0.55rem;
		min-width: 0;
	}

	.feedback-icon {
		flex-shrink: 0;
		margin-top: 0.15rem;
	}

	.feedback-main p {
		margin: 0;
		font-size: 0.875rem;
		line-height: 1.45;
	}

	.feedback-main strong {
		font-weight: 650;
	}

	.feedback-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.45rem;
	}

	/* Solution stages — typographic steps, no rails/dots */
	.solution {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		min-width: 0;
	}

	.solution-head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.6rem 1rem;
	}

	.solution-title {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		margin: 0;
		font-family: var(--faden-serif);
		font-size: 1.15rem;
		font-weight: 560;
		letter-spacing: -0.015em;
		color: var(--fg);
	}

	.solution-count {
		font-family: var(--faden-mono);
		font-size: 0.6875rem;
		font-weight: 400;
		color: var(--faden-muted-strong);
	}

	.solution-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.45rem;
	}

	.steps {
		display: flex;
		flex-direction: column;
		gap: 0.45rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.step-item {
		display: grid;
		grid-template-columns: 2rem minmax(0, 1fr);
		column-gap: 0.85rem;
		align-items: start;
		padding: 0.9rem 1rem;
		background: var(--plate);
		min-width: 0;
	}

	.step-num {
		font-family: var(--faden-serif);
		font-size: 1.45rem;
		font-style: italic;
		font-weight: 500;
		line-height: 1.05;
		color: var(--faden-sage-strong);
	}

	.step-body {
		min-width: 0;
	}

	.step-body :global(.editorial-prose) {
		max-width: none;
		font-size: 0.92rem;
		line-height: 1.58;
		color: var(--fg);
	}

	.result-plate {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		padding: 1rem 1.1rem;
		background: var(--plate);
	}

	.result-label {
		margin: 0;
		font-family: var(--faden-mono);
		font-size: 0.59375rem;
		font-weight: 600;
		letter-spacing: 0.06em;
		color: var(--faden-sage-strong);
	}

	.result-body {
		min-width: 0;
	}

	.result-body :global(.editorial-prose) {
		max-width: none;
		color: var(--fg);
	}

	.solution-hint {
		margin: 0;
		font-size: 0.875rem;
		color: var(--fg-secondary);
	}

	.next-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem 1rem;
		padding-top: 0.5rem;
	}

	.next-hint {
		margin: 0;
		font-family: var(--faden-mono);
		font-size: 0.625rem;
		color: var(--faden-muted-strong);
	}

	/* Summary */
	.summary {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		margin-top: 1.75rem;
		padding: clamp(1.1rem, 2.2vw, 1.75rem);
		background: var(--plate);
	}

	.summary-kicker {
		margin: 0;
		font-family: var(--faden-mono);
		font-size: 0.59375rem;
		font-weight: 500;
		letter-spacing: 0.06em;
		color: var(--faden-sage-strong);
	}

	.summary-title {
		margin: 0;
		font-family: var(--faden-serif);
		font-size: clamp(1.9rem, 3.3vw, 2.75rem);
		font-weight: 530;
		line-height: 1.04;
		letter-spacing: -0.035em;
		color: var(--fg);
		scroll-margin-top: 6rem;
	}

	.summary-title:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 4px;
	}

	.summary-lede {
		margin: 0;
		font-size: 0.9rem;
		color: var(--fg-secondary);
	}

	.summary-stats {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0.5rem;
		margin: 0.65rem 0 0;
	}

	.summary-stat {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
		padding: 0.85rem 0.75rem;
		background: var(--surface);
		min-width: 0;
	}

	.summary-stat dt {
		font-family: var(--faden-mono);
		font-size: 0.59375rem;
		font-weight: 500;
		letter-spacing: 0.03em;
		color: var(--faden-muted-strong);
	}

	.summary-stat dd {
		margin: 0;
		font-family: var(--faden-serif);
		font-size: clamp(1.35rem, 2.3vw, 1.9rem);
		font-weight: 560;
		line-height: 1;
		letter-spacing: -0.03em;
		color: var(--fg);
	}

	.summary-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.55rem;
		margin-top: 0.75rem;
	}

	.summary-foot {
		margin: 0.35rem 0 0;
		font-family: var(--faden-mono);
		font-size: 0.625rem;
		color: var(--faden-muted-strong);
	}

	/* Scratchpad */
	.scratch {
		display: flex;
		flex-direction: column;
		gap: 0.55rem;
		min-width: 0;
		margin-top: 1.85rem;
	}

	.scratch-head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.35rem 0.9rem;
	}

	.scratch-toggle {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 44px;
		padding: 0.35rem 0;
		border: 0;
		background: transparent;
		color: var(--fg);
		font-family: var(--font-sans, 'Public Sans Variable', system-ui, sans-serif);
		font-size: 0.875rem;
		font-weight: 600;
		cursor: pointer;
	}

	.scratch-toggle:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}

	.scratch-chevron {
		transition: transform 160ms ease;
	}

	.scratch-chevron.is-open {
		transform: rotate(180deg);
	}

	.scratch-hint {
		font-family: var(--faden-mono);
		font-size: 0.59375rem;
		color: var(--faden-muted-strong);
	}

	.scratch-panel {
		min-width: 0;
	}

	/* ---------- Embedded panel in chapter reader ---------- */
	.is-embedded .embedded-panel {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
		width: 100%;
		min-width: 0;
		padding: clamp(18px, 2.4vw, 28px);
		background: var(--surface-sunken);
		--plate: var(--surface-elevated);
	}

	.is-embedded .embedded-ws {
		min-width: 0;
	}

	.is-embedded .round-panel.is-compact {
		gap: 0.55rem;
	}

	.is-embedded .round-panel.is-compact .round-head {
		align-items: baseline;
	}

	.is-embedded .round-panel.is-compact .round-name {
		margin: 0;
		font-size: 0.78rem;
	}

	.is-embedded .ws-head {
		padding-bottom: 0.9rem;
		border-bottom: 1px solid var(--border);
	}

	.is-embedded .ws-title {
		font-size: clamp(1.45rem, 2.4vw, 1.85rem);
	}

	.is-embedded .drill-article {
		margin-top: 1.3rem;
		gap: 1.15rem;
	}

	.is-embedded .drill-prompt :global(.editorial-prose) {
		font-size: clamp(1.08rem, 1.6vw, 1.3rem);
	}

	.is-embedded .summary {
		margin-top: 1.3rem;
	}

	.is-embedded .scratch {
		margin-top: 1.4rem;
	}

	/* ---------- Responsive ---------- */
	@media (max-width: 1023px) {
		.is-station .station-grid {
			grid-template-columns: minmax(0, 1fr);
			height: auto;
			max-height: none;
			min-height: 0;
			overflow: visible;
		}

		.is-station .ed-col,
		.is-station .ws-col {
			height: auto;
			overflow: visible;
		}

		.is-station .ed-col {
			padding: 28px 20px 26px;
			gap: 1.35rem;
		}

		.is-station .ws-col {
			padding: 26px 20px 40px;
		}

		.ed-note {
			margin-top: 0;
			padding-top: 0;
		}
	}

	@media (max-width: 767px) {
		.is-station .ed-col,
		.is-station .ws-col {
			padding-left: 18px;
			padding-right: 18px;
		}

		.ed-title {
			font-size: clamp(2.9rem, 16vw, 3.9rem);
		}

		.ed-lede {
			font-size: 1.05rem;
		}

		.game-stats {
			gap: 0.85rem 1.35rem;
		}

		.ws-tools {
			width: 100%;
		}

		.seg-btn {
			min-height: 44px;
			padding: 0.4rem 0.85rem;
		}

		.streak-badge {
			min-height: 44px;
		}

		.answer-field {
			max-width: none;
			flex-basis: 100%;
		}

		.answer-submit {
			width: 100%;
		}

		.dbtn {
			min-height: 44px;
		}

		.dbtn-small {
			min-height: 44px;
		}

		.choice {
			min-height: 48px;
		}

		.step-item {
			grid-template-columns: 1.6rem minmax(0, 1fr);
			column-gap: 0.65rem;
			padding: 0.8rem 0.85rem;
		}

		.summary-stats {
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: 0.3rem;
		}

		.summary-stat {
			padding: 0.7rem 0.45rem;
		}

		.summary-stat dd {
			font-size: 1.25rem;
		}

		.summary-actions {
			flex-direction: column;
		}

		.summary-actions .dbtn {
			width: 100%;
		}

		.next-row {
			flex-direction: column-reverse;
			align-items: stretch;
		}

		.next-row .dbtn {
			width: 100%;
		}

		.is-embedded .ws-head {
			padding-bottom: 0.75rem;
		}
	}
</style>
