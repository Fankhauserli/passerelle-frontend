<script lang="ts">
	import '$lib/components/der-faden-editorial.css';
	import { ArrowLeft, Check, Pause, PenTool, Play, RotateCcw } from '@lucide/svelte';
	import { formatDuration } from '$lib/domain/countdown';
	import { formatGrade } from '$lib/domain/grades';
	import PencilCanvas from '$lib/components/PencilCanvas.svelte';
	import { gamificationStore } from '$lib/stores/gamification.svelte';
	import { uiStore } from '$lib/stores/ui.svelte';

	type OralSubject = 'mathematik' | 'deutsch' | 'englisch';
	type Phase = 'prep' | 'exam' | 'rubric';

	interface PromptItem {
		id: string;
		title: string;
		prompt: string;
		focus: string;
	}

	const PROMPTS: Record<OralSubject, PromptItem[]> = {
		mathematik: [
			{
				id: 'm1',
				title: 'Analysis: Kurvendiskussion & Flächen',
				prompt:
					'Diskutiere f(x) = x·e^(−x) vollständig (Definitionsbereich, Nullstellen, Extrema, Wendepunkt, Asymptote) und erkläre geometrisch, was ∫₀^∞ f(x) dx bedeutet.',
				focus: 'Saubere Herleitung + geometrische Deutung'
			},
			{
				id: 'm2',
				title: 'Vektorgeometrie im Raum',
				prompt:
					'Gegeben sind drei Punkte A, B, C im Raum. Leite Schritt für Schritt die Koordinatengleichung der Ebene E her und erkläre, wie du den Abstand eines Punktes P zu E berechnest.',
				focus: 'Kreuzprodukt, Normalenvektor & Hesse-Form'
			},
			{
				id: 'm3',
				title: 'Stochastik: Bedingte Wahrscheinlichkeit',
				prompt:
					'Erkläre anhand eines medizinischen Tests (1% Prävalenz, 90% Sensitivität, 10% falsch-positiv) den Satz von Bayes anschaulich im Baumdiagramm und in der Vierfeldertafel.',
				focus: 'Trennung P(A|B) vs. P(B|A)'
			}
		],
		deutsch: [
			{
				id: 'd1',
				title: 'Epochenvergleich Aufklärung ↔ Sturm und Drang',
				prompt:
					'Vergleiche das Menschen- und Weltbild der Aufklärung (Kant, Lessing) mit dem Sturm und Drang (junger Goethe, Schiller). Belege deine Thesen an einem Pflichtwerk.',
				focus: 'Strukturierter Vergleich + Textbezug'
			},
			{
				id: 'd2',
				title: 'Dramenanalyse & Konfliktstruktur',
				prompt:
					'Erläutere die zentrale Konfliktlinie eines deiner Pflichtdramen (z. B. offenes vs. geschlossenes Drama, Wendepunkt, Tragik) und bewerte die Rolle der Hauptfigur.',
				focus: 'Fachbegriffe & eigene Deutung'
			},
			{
				id: 'd3',
				title: 'Gegenwartsbezug & Urteilskompetenz',
				prompt:
					'Diskutiere, inwiefern ein klassisches Werk deiner Werkliste eine aktuelle gesellschaftliche Frage (Freiheit, Verantwortung, Wahrheit) spiegelt.',
				focus: 'Transfer & klares Schlussfazit'
			}
		],
		englisch: [
			{
				id: 'e1',
				title: 'Literary Analysis: Conflict & Setting',
				prompt:
					'Present one major conflict from your chosen reading list work and explain how the author uses setting, narrative perspective, or symbolism to sharpen it.',
				focus: 'Academic register + close reference'
			},
			{
				id: 'e2',
				title: 'Character Development & Motivation',
				prompt:
					'Trace how the protagonist changes between the opening and the climax of the novel/play. Evaluate whether their final choice is justified.',
				focus: 'Coherent structure + critical judgement'
			},
			{
				id: 'e3',
				title: 'Global Context Discussion',
				prompt:
					'Connect a central theme of your text (identity, power, technology, inequality) to a contemporary debate. Respond naturally to follow-up questions.',
				focus: 'Fluency, nuance & counter-arguments'
			}
		]
	};

	const CHECKPOINTS = [
		{ range: '0–2 min', label: 'Einstieg & Gliederung' },
		{ range: '2–9 min', label: 'Hauptanalyse & Belege' },
		{ range: '9–13 min', label: 'Vertiefung & Nachfragen' },
		{ range: '13–15 min', label: 'Fazit & Einordnung' }
	];

	const SUBJECT_TABS = [
		['mathematik', 'Mathematik'],
		['deutsch', 'Deutsch'],
		['englisch', 'Englisch']
	] as const;

	const PHASE_STEPS = [
		['prep', 'Vorbereitung'],
		['exam', 'Gespräch'],
		['rubric', 'Bewertung']
	] as const;

	const PHASE_SECONDS = 15 * 60;

	let subject = $state<OralSubject>('mathematik');
	let promptIdx = $state(0);
	let phase = $state<Phase>('prep');
	let running = $state(false);
	let remainingSec = $state(PHASE_SECONDS);
	let cueNotes = $state('');
	let scratchOpen = $state(false);

	// 4 rubric criteria (Swiss 1–6 scale)
	let critContent = $state(4.5);
	let critStructure = $state(4.5);
	let critLanguage = $state(4.5);
	let critTransfer = $state(4.0);
	let saved = $state(false);

	const activePrompt = $derived(PROMPTS[subject][promptIdx] ?? PROMPTS[subject][0]);
	const avgGrade = $derived(
		Math.round(((critContent + critStructure + critLanguage + critTransfer) / 4) * 2) / 2
	);
	const elapsedInPhase = $derived(PHASE_SECONDS - remainingSec);
	const phaseIndex = $derived(PHASE_STEPS.findIndex(([key]) => key === phase));
	const phasePct = $derived(
		PHASE_SECONDS > 0 ? Math.min(100, (elapsedInPhase / PHASE_SECONDS) * 100) : 0
	);
	const isPhaseLow = $derived(remainingSec < 120);

	$effect(() => {
		if (!running) return;
		const id = window.setInterval(() => {
			if (remainingSec <= 1) {
				running = false;
				if (phase === 'prep') {
					phase = 'exam';
					remainingSec = PHASE_SECONDS;
					uiStore.toast('Vorbereitung beendet — Prüfungsgespräch starten!', 'info');
				} else if (phase === 'exam') {
					phase = 'rubric';
					remainingSec = 0;
					uiStore.toast('Gespräch abgeschlossen — jetzt selbst bewerten.', 'success');
				}
			} else {
				remainingSec -= 1;
			}
		}, 1000);
		return () => window.clearInterval(id);
	});

	function selectSubject(next: OralSubject) {
		subject = next;
		promptIdx = 0;
		resetSimulation();
	}

	function resetSimulation() {
		running = false;
		phase = 'prep';
		remainingSec = PHASE_SECONDS;
		saved = false;
	}

	function switchPhase(next: Phase) {
		running = false;
		phase = next;
		remainingSec = next === 'rubric' ? 0 : PHASE_SECONDS;
	}

	function finishRubric() {
		saved = true;
		void gamificationStore.recordEvent(
			'probetest',
			`oral-${subject}-${activePrompt.id}`,
			`Mündliche Simulation: Note ${formatGrade(avgGrade)}`
		);
	}
</script>

<div class="df-page oral-page">
	<div class="oral-spread">
		<div class="oral-main">
			<nav class="oral-crumb" aria-label="Breadcrumb">
				<a href="/probetests">
					<ArrowLeft size={13} strokeWidth={1.8} aria-hidden="true" />
					Probetests
				</a>
				<span aria-hidden="true">/</span>
				<span>Mündliche Prüfung</span>
			</nav>

			<header class="oral-head">
				<p class="df-kicker oral-kicker">Prüfen · Mündliche Prüfung</p>
				<h1 class="oral-title">Mündliche Prüfung <em>Simulator</em></h1>
				<p class="oral-lede">
					Authentischer SBFI-Ablauf: 15 Min Vorbereitung + 15 Min Prüfungsgespräch mit
					Selbstbewertung.
				</p>

				<div class="oral-controls">
					<div class="oral-subjects" role="group" aria-label="Prüfungsfach">
						{#each SUBJECT_TABS as [slug, label] (slug)}
							<button
								type="button"
								aria-pressed={subject === slug}
								class="oral-subject-btn"
								class:is-active={subject === slug}
								onclick={() => selectSubject(slug)}
							>
								{label}
							</button>
						{/each}
					</div>

					<ol class="oral-phases" aria-label="Prüfungsphasen">
						{#each PHASE_STEPS as [key, label], i (key)}
							<li>
								<button
									type="button"
									aria-current={phase === key ? 'step' : undefined}
									aria-pressed={phase === key}
									class="oral-phase-btn"
									class:is-active={phase === key}
									class:is-done={i < phaseIndex}
									onclick={() => switchPhase(key)}
								>
									<span class="oral-phase-num" aria-hidden="true">
										{String(i + 1).padStart(2, '0')}
									</span>
									<span><span class="sr-only">Schritt {i + 1}: </span>{label}</span>
								</button>
							</li>
						{/each}
					</ol>
				</div>
			</header>

			{#if phase !== 'rubric'}
				<section class="oral-timer" aria-label="Phasenzeit und Steuerung">
					<div class="oral-timer-inner">
						<div class="oral-timer-main">
							<p class="df-kicker oral-timer-kicker">
								{phase === 'prep' ? 'Phase 1 · Vorbereitungszeit' : 'Phase 2 · Prüfungsgespräch'}
							</p>
							<div class="oral-clock" class:is-low={isPhaseLow}>
								{formatDuration(remainingSec)}
							</div>
						</div>
						<div class="oral-timer-controls">
							<button
								type="button"
								class="df-btn df-btn-primary"
								onclick={() => (running = !running)}
							>
								{#if running}
									<Pause size={15} strokeWidth={2} aria-hidden="true" /> Pause
								{:else}
									<Play size={15} strokeWidth={2} aria-hidden="true" /> Start
								{/if}
							</button>
							<button
								type="button"
								class="df-btn df-btn-secondary"
								onclick={() => switchPhase(phase === 'prep' ? 'exam' : 'rubric')}
							>
								{phase === 'prep' ? 'Direkt zum Gespräch' : 'Zur Bewertung'}
							</button>
							<button
								type="button"
								class="df-btn df-btn-ghost df-btn-icon"
								aria-label="Zurücksetzen"
								onclick={resetSimulation}
							>
								<RotateCcw size={15} strokeWidth={1.8} aria-hidden="true" />
							</button>
						</div>
					</div>
					<div
						class="df-progress oral-timer-progress"
						role="progressbar"
						aria-label="Phasenzeit"
						aria-valuemin={0}
						aria-valuemax={100}
						aria-valuenow={Math.round(phasePct)}
					>
						<span
							style={`transform: scaleX(${(phasePct / 100).toFixed(4)}); background-color: ${
								isPhaseLow ? 'var(--df-danger)' : 'var(--df-accent-2)'
							};`}
						></span>
					</div>
				</section>
			{/if}

			<!-- Prompt Bank Selector + Active Prompt -->
			<article class="oral-prompt" aria-labelledby="oral-prompt-title">
				<div class="oral-pool-row">
					<span class="oral-pool-label">Aufgabenpool</span>
					<div class="oral-pool-btns">
						{#each PROMPTS[subject] as item, i (item.id)}
							<button
								type="button"
								aria-pressed={promptIdx === i}
								class="oral-pool-btn"
								class:is-active={promptIdx === i}
								onclick={() => (promptIdx = i)}
							>
								Aufgabe {i + 1}
							</button>
						{/each}
					</div>
				</div>
				<p class="df-kicker oral-prompt-kicker">
					Aufgabe {promptIdx + 1} von {PROMPTS[subject].length}
				</p>
				<h2 id="oral-prompt-title" class="oral-prompt-title">{activePrompt.title}</h2>
				<p class="oral-prompt-text">{activePrompt.prompt}</p>
				<p class="oral-prompt-focus">
					<span class="oral-focus-label">Fokus</span>
					{activePrompt.focus}
				</p>
			</article>

			{#if phase === 'prep'}
				<section class="oral-workspace">
					<div class="oral-workspace-head">
						<label for="cue-notes" class="oral-cue-label">Stichwortkarte</label>
						<button
							type="button"
							class="df-btn df-btn-secondary oral-pencil-btn"
							onclick={() => (scratchOpen = !scratchOpen)}
						>
							<PenTool size={13} strokeWidth={1.8} aria-hidden="true" />
							{scratchOpen ? 'Skizzenblock ausblenden' : 'Apple Pencil / Skizzenblock'}
						</button>
					</div>
					<textarea
						id="cue-notes"
						rows={6}
						bind:value={cueNotes}
						placeholder="Gliederung, Schlüsselformeln, Thesen & Textbelege…"
						class="df-textarea oral-cue"></textarea>

					{#if scratchOpen}
						<div class="oral-scratch">
							<PencilCanvas
								scope="scratch"
								itemKey={`oral-${subject}`}
								title={`Vorbereitungs-Skizze · ${subject}`}
								height={300}
							/>
						</div>
					{/if}
				</section>
			{:else if phase === 'exam'}
				<section class="oral-notes-plate" aria-labelledby="oral-notes-heading">
					<h3 id="oral-notes-heading" class="oral-notes-title">Deine Stichworte</h3>
					<p class="oral-notes-text">
						{cueNotes.trim() || 'Keine Stichworte notiert — frei vortragen!'}
					</p>
				</section>
			{:else}
				<!-- Self-Rubric (SMK 1–6) -->
				<section class="oral-rubric" aria-labelledby="oral-rubric-heading">
					<div class="oral-rubric-head">
						<h3 id="oral-rubric-heading" class="oral-rubric-title">SMK-Selbsteinschätzung (1–6)</h3>
						<span class="oral-rubric-grade">Note {formatGrade(avgGrade)}</span>
					</div>

					<div class="oral-crits">
						{#each [{ id: 'oral-c1', label: 'Fachliche Korrektheit & Tiefe', val: critContent, setVal: (v: number) => (critContent = v) }, { id: 'oral-c2', label: 'Struktur & roter Faden', val: critStructure, setVal: (v: number) => (critStructure = v) }, { id: 'oral-c3', label: 'Sprache & Fachbegriffe', val: critLanguage, setVal: (v: number) => (critLanguage = v) }, { id: 'oral-c4', label: 'Transfer & Nachfragen', val: critTransfer, setVal: (v: number) => (critTransfer = v) }] as crit (crit.id)}
							<div class="oral-crit">
								<div class="oral-crit-head">
									<label for={crit.id} class="oral-crit-label">{crit.label}</label>
									<span class="oral-crit-val">{formatGrade(crit.val)}</span>
								</div>
								<input
									id={crit.id}
									aria-label={crit.label}
									type="range"
									min="1"
									max="6"
									step="0.5"
									value={crit.val}
									oninput={(e) => crit.setVal(Number((e.currentTarget as HTMLInputElement).value))}
									class="oral-range"
								/>
							</div>
						{/each}
					</div>

					<div class="oral-rubric-foot">
						{#if saved}
							<span class="oral-saved">
								<Check size={16} strokeWidth={2.2} aria-hidden="true" /> Simulation verbucht (+150 XP)
							</span>
						{:else}
							<button type="button" class="df-btn df-btn-primary" onclick={finishRubric}>
								Bewertung abschliessen (+150 XP)
							</button>
						{/if}
					</div>
				</section>
			{/if}
		</div>

		<aside class="oral-rail" aria-labelledby="oral-checkpoints-title">
			<div class="oral-rail-inner">
				<div>
					<p class="df-kicker oral-rail-kicker">Taktgefühl</p>
					<h2 id="oral-checkpoints-title" class="oral-rail-title">
						Zeit-Checkpoints <em>(Gespräch)</em>
					</h2>
					<ol class="oral-checkpoints">
						{#each CHECKPOINTS as cp (cp.range)}
							{@const rangeStart = Number(cp.range.split('–')[0]) * 60}
							{@const active =
								phase === 'exam' &&
								elapsedInPhase >= rangeStart &&
								elapsedInPhase < rangeStart + 7 * 60}
							<li class="oral-checkpoint" class:is-active={active}>
								<span class="oral-cp-range">{cp.range}</span>
								<span class="oral-cp-label">{cp.label}</span>
							</li>
						{/each}
					</ol>
				</div>
				<div class="oral-rail-note">
					<p class="df-kicker oral-rail-kicker">Ablauf</p>
					<p class="oral-rail-text">
						15 Minuten Vorbereitung mit Stichwortkarte, danach 15 Minuten Prüfungsgespräch. Die
						Checkpoints helfen dir beim Takt.
					</p>
				</div>
			</div>
		</aside>
	</div>
</div>

<style>
	.oral-page {
		min-height: calc(100vh - var(--topbar-h, 76px));
		background: var(--df-paper);
	}

	.oral-spread {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(290px, 28vw);
		min-height: calc(100vh - var(--topbar-h, 76px));
	}

	.oral-main {
		--oral-pad: clamp(20px, 3.6vw, 64px);
		min-width: 0;
		padding: 24px var(--oral-pad) 56px;
		background: var(--df-paper);
	}

	.oral-crumb {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
		margin-bottom: 20px;
		color: var(--df-muted);
		font-family: var(--df-mono);
		font-size: 9.5px;
		letter-spacing: 0.02em;
	}

	.oral-crumb a {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 44px;
		margin: -12px 0;
		color: var(--df-fg2);
		text-decoration: none;
	}

	.oral-crumb a:hover {
		color: var(--df-fg);
	}

	.oral-crumb span[aria-hidden='true'] {
		color: var(--df-border-strong);
	}

	.oral-head {
		margin-bottom: 22px;
	}

	.oral-kicker {
		margin-bottom: 8px;
	}

	.oral-title {
		margin: 0 0 12px;
		color: var(--df-fg);
		font-family: var(--df-serif);
		font-size: clamp(38px, 4.4vw, 66px);
		font-weight: 540;
		line-height: 0.96;
		letter-spacing: -0.04em;
	}

	.oral-title em {
		font-weight: 420;
		font-style: italic;
	}

	.oral-lede {
		max-width: 56ch;
		margin: 0 0 20px;
		color: var(--df-fg2);
		font-family: var(--df-serif);
		font-size: clamp(16px, 1.5vw, 19px);
		line-height: 1.4;
	}

	.oral-controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10px 20px;
	}

	.oral-subjects {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 2px;
		padding: 3px;
		border-radius: 2px;
		background: var(--df-sunken);
	}

	.oral-subject-btn {
		min-height: 44px;
		padding: 0 15px;
		border: 0;
		border-radius: 2px;
		background: transparent;
		color: var(--df-fg2);
		font-family: var(--df-sans);
		font-size: 13px;
		font-weight: 600;
		cursor: pointer;
		transition:
			background-color 140ms ease,
			color 140ms ease;
	}

	.oral-subject-btn:hover {
		color: var(--df-fg);
	}

	.oral-subject-btn.is-active {
		background: var(--df-accent);
		color: var(--df-accent-fg);
	}

	.oral-phases {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.oral-phase-btn {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
		padding: 0 13px;
		border: 0;
		border-radius: 2px;
		background: transparent;
		color: var(--df-fg2);
		font-family: var(--df-sans);
		font-size: 12.5px;
		font-weight: 600;
		cursor: pointer;
		transition:
			background-color 140ms ease,
			color 140ms ease;
	}

	.oral-phase-btn:hover {
		background: var(--df-elevated);
		color: var(--df-fg);
	}

	.oral-phase-btn.is-active {
		background: var(--df-accent-soft);
		color: var(--df-fg);
		font-weight: 650;
	}

	.oral-phase-btn.is-done:not(.is-active) {
		color: var(--df-accent-2);
	}

	.oral-phase-num {
		font-family: var(--df-mono);
		font-size: 9px;
		letter-spacing: 0.04em;
		opacity: 0.8;
	}

	.oral-timer {
		margin: 0 calc(-1 * var(--oral-pad)) 22px;
		padding: 18px var(--oral-pad) 16px;
		background: var(--df-sunken);
	}

	.oral-timer-inner {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 10px 20px;
	}

	.oral-timer-main {
		min-width: 0;
	}

	.oral-timer-kicker {
		margin-bottom: 4px;
		color: var(--df-fg2);
	}

	.oral-clock {
		color: var(--df-fg);
		font-family: var(--df-serif);
		font-size: clamp(38px, 4vw, 50px);
		font-weight: 560;
		line-height: 1;
		letter-spacing: -0.03em;
		font-variant-numeric: tabular-nums;
	}

	.oral-clock.is-low {
		color: var(--df-danger);
	}

	.oral-timer-controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
	}

	.oral-timer-progress {
		height: 3px;
		margin-top: 12px;
		background: var(--df-border);
	}

	.oral-prompt {
		padding: 20px 22px;
		margin-bottom: 22px;
		border-radius: 2px;
		background: var(--df-sunken);
	}

	.oral-pool-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px 12px;
		margin-bottom: 14px;
	}

	.oral-pool-label {
		color: var(--df-fg2);
		font-family: var(--df-mono);
		font-size: 9.5px;
		font-weight: 500;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}

	.oral-pool-btns {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}

	.oral-pool-btn {
		min-height: 44px;
		padding: 0 13px;
		border: 1px solid var(--df-border-strong);
		border-radius: 2px;
		background: var(--df-paper);
		color: var(--df-fg2);
		font-family: var(--df-sans);
		font-size: 12px;
		font-weight: 600;
		cursor: pointer;
		transition:
			background-color 140ms ease,
			border-color 140ms ease,
			color 140ms ease;
	}

	.oral-pool-btn:hover {
		border-color: var(--df-accent);
		color: var(--df-fg);
	}

	.oral-pool-btn.is-active {
		border-color: var(--df-accent-2);
		background: var(--df-accent-soft);
		color: var(--df-fg);
	}

	.oral-prompt-kicker {
		margin-bottom: 4px;
		color: var(--df-fg2);
	}

	.oral-prompt-title {
		margin: 0 0 8px;
		color: var(--df-fg);
		font-family: var(--df-serif);
		font-size: clamp(25px, 2.6vw, 34px);
		font-weight: 540;
		line-height: 1.08;
		letter-spacing: -0.025em;
	}

	.oral-prompt-text {
		max-width: 70ch;
		margin: 0 0 12px;
		color: var(--df-fg);
		font-family: var(--df-serif);
		font-size: clamp(17px, 1.4vw, 19px);
		line-height: 1.5;
	}

	.oral-prompt-focus {
		margin: 0;
		color: var(--df-fg2);
		font-size: 12.5px;
		line-height: 1.55;
	}

	.oral-focus-label {
		margin-right: 6px;
		color: var(--df-fg);
		font-family: var(--df-mono);
		font-size: 9px;
		font-weight: 600;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}

	.oral-workspace {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.oral-workspace-head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 8px 12px;
	}

	.oral-cue-label {
		color: var(--df-fg);
		font-family: var(--df-serif);
		font-size: 21px;
		font-weight: 540;
		letter-spacing: -0.02em;
	}

	.oral-cue {
		min-height: 168px;
	}

	.oral-scratch {
		margin-top: 12px;
	}

	.oral-notes-plate,
	.oral-rubric {
		padding: 20px 22px;
		border-radius: 2px;
		background: var(--df-sunken);
	}

	.oral-notes-title {
		margin: 0 0 8px;
		color: var(--df-fg);
		font-family: var(--df-serif);
		font-size: 23px;
		font-weight: 540;
		letter-spacing: -0.02em;
	}

	.oral-notes-text {
		margin: 0;
		color: var(--df-fg2);
		font-size: 14px;
		line-height: 1.65;
		white-space: pre-wrap;
	}

	.oral-rubric-head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 6px 12px;
		margin-bottom: 16px;
	}

	.oral-rubric-title {
		margin: 0;
		color: var(--df-fg);
		font-family: var(--df-serif);
		font-size: 24px;
		font-weight: 540;
		letter-spacing: -0.02em;
	}

	.oral-rubric-grade {
		color: var(--df-accent-2);
		font-family: var(--df-serif);
		font-size: 27px;
		font-weight: 560;
		font-variant-numeric: tabular-nums;
	}

	.oral-crits {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}

	.oral-crit-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 12px;
		margin-bottom: 2px;
	}

	.oral-crit-label {
		color: var(--df-fg);
		font-size: 13.5px;
		font-weight: 500;
	}

	.oral-crit-val {
		color: var(--df-fg);
		font-family: var(--df-serif);
		font-size: 18px;
		font-weight: 560;
		font-variant-numeric: tabular-nums;
	}

	.oral-range {
		width: 100%;
		accent-color: var(--df-accent-2);
		cursor: pointer;
	}

	.oral-rubric-foot {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: flex-end;
		gap: 12px;
		margin-top: 18px;
	}

	.oral-saved {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		color: var(--df-success);
		font-size: 14px;
		font-weight: 550;
	}

	.oral-rail {
		min-width: 0;
		padding: 40px clamp(20px, 2.8vw, 44px) 44px;
		background: var(--df-bg);
	}

	.oral-rail-inner {
		position: sticky;
		top: 28px;
		display: flex;
		flex-direction: column;
		gap: 26px;
	}

	.oral-rail-kicker {
		margin-bottom: 6px;
	}

	.oral-rail-title {
		margin: 0 0 12px;
		color: var(--df-fg);
		font-family: var(--df-serif);
		font-size: 25px;
		font-weight: 520;
		line-height: 1.1;
		letter-spacing: -0.025em;
	}

	.oral-rail-title em {
		font-weight: 420;
		font-style: italic;
	}

	.oral-checkpoints {
		display: flex;
		flex-direction: column;
		gap: 2px;
		margin: 0 -12px;
		padding: 0;
		list-style: none;
	}

	.oral-checkpoint {
		display: flex;
		flex-direction: column;
		gap: 1px;
		padding: 9px 12px;
		border-radius: 2px;
		color: var(--df-fg2);
	}

	.oral-checkpoint.is-active {
		background: var(--df-sunken);
		color: var(--df-fg);
	}

	.oral-cp-range {
		color: var(--df-accent-2);
		font-family: var(--df-mono);
		font-size: 9px;
		font-weight: 600;
		letter-spacing: 0.04em;
	}

	.oral-checkpoint.is-active .oral-cp-range {
		color: var(--df-fg);
	}

	.oral-cp-label {
		font-family: var(--df-serif);
		font-size: 17px;
		font-weight: 480;
		line-height: 1.2;
	}

	.oral-checkpoint.is-active .oral-cp-label {
		font-weight: 600;
	}

	.oral-rail-note {
		padding-top: 4px;
	}

	.oral-rail-text {
		margin: 0;
		color: var(--df-fg2);
		font-size: 12.5px;
		line-height: 1.6;
	}

	@media (max-width: 980px) {
		.oral-spread {
			grid-template-columns: minmax(0, 1fr);
			min-height: 0;
		}

		.oral-main {
			--oral-pad: 20px;
			padding: 18px var(--oral-pad) 34px;
		}

		.oral-rail {
			padding: 26px 20px 36px;
		}

		.oral-rail-inner {
			position: static;
		}

		.oral-title {
			font-size: clamp(34px, 10vw, 46px);
		}

		.oral-timer-inner {
			align-items: flex-start;
		}

		.oral-timer-controls {
			width: 100%;
		}

		.oral-timer-controls :global(.df-btn) {
			flex: 1 1 auto;
		}

		.oral-timer-controls :global(.df-btn-icon) {
			flex: 0 0 44px;
		}

		.oral-prompt,
		.oral-rubric,
		.oral-notes-plate {
			padding: 16px;
		}

		.oral-pencil-btn {
			width: 100%;
		}
	}
</style>
