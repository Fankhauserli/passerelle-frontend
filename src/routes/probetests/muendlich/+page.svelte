<script lang="ts">
	import { ArrowLeft, Check, Pause, PenTool, Play, RotateCcw } from '@lucide/svelte';
	import { formatDuration } from '$lib/domain/countdown';
	import { formatGrade } from '$lib/domain/grades';
	import PencilCanvas from '$lib/components/PencilCanvas.svelte';
	import ProgressBar from '$lib/components/ProgressBar.svelte';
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

<div class="mx-auto max-w-[1080px] px-4 py-6 md:px-8 md:py-9">
	<nav
		class="mb-3 flex items-center gap-1.5 text-xs text-[var(--fg-muted)]"
		aria-label="Breadcrumb"
	>
		<a href="/probetests" class="inline-flex items-center gap-1 hover:text-[var(--accent)]">
			<ArrowLeft size={13} strokeWidth={1.8} />
			Probetests
		</a>
		<span>/</span>
		<span class="text-[var(--fg)]">Mündliche Prüfung</span>
	</nav>

	<header class="border-b-2 border-[var(--fg)] pb-5">
		<p class="text-[11px] font-semibold text-[var(--accent)]">Prüfen · Station 4</p>
		<h1
			class="font-editorial mt-1 text-4xl leading-none font-extrabold text-[var(--fg)] sm:text-5xl"
		>
			Mündliche Prüfung Simulator
		</h1>
		<p class="mt-2 text-sm text-[var(--fg-secondary)]">
			Authentischer SBFI-Ablauf: 15 Min Vorbereitung + 15 Min Prüfungsgespräch mit Selbstbewertung.
		</p>

		<div class="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
			<div
				class="inline-flex w-fit border border-[var(--border-strong)] bg-[var(--surface)] p-0.5"
				role="group"
				aria-label="Prüfungsfach"
			>
				{#each SUBJECT_TABS as [slug, label] (slug)}
					<button
						type="button"
						aria-pressed={subject === slug}
						class={`touch-target px-3.5 py-1.5 text-sm font-semibold transition-colors ${
							subject === slug
								? 'bg-[var(--fg)] text-[var(--bg)]'
								: 'text-[var(--fg-secondary)] hover:text-[var(--fg)]'
						}`}
						onclick={() => selectSubject(slug)}
					>
						{label}
					</button>
				{/each}
			</div>

			<!-- Three phases strung on the red thread -->
			<ol class="flex flex-wrap items-center gap-y-2" aria-label="Prüfungsphasen">
				{#each PHASE_STEPS as [key, label], i (key)}
					<li class="flex items-center">
						<button
							type="button"
							aria-current={phase === key ? 'step' : undefined}
							aria-pressed={phase === key}
							class={`touch-target inline-flex items-center gap-2 px-1 py-1 text-xs font-semibold ${
								phase === key
									? 'text-[var(--fg)]'
									: 'text-[var(--fg-secondary)] hover:text-[var(--fg)]'
							}`}
							onclick={() => switchPhase(key)}
						>
							<span
								class={`font-editorial flex h-5 w-5 items-center justify-center border-2 text-[10px] font-bold ${
									phase === key
										? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
										: i < phaseIndex
											? 'border-[var(--accent)] bg-[var(--surface-elevated)] text-[var(--accent)]'
											: 'border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--fg-muted)]'
								}`}
								aria-hidden="true"
							>
								{i + 1}
							</span>
							<span><span class="sr-only">Schritt {i + 1}: </span>{label}</span>
						</button>
						{#if i < PHASE_STEPS.length - 1}
							<span class="mx-0.5 h-0.5 w-4 bg-[var(--accent)] sm:w-6" aria-hidden="true"></span>
						{/if}
					</li>
				{/each}
			</ol>
		</div>
	</header>

	<!-- Dual-Phase Timer Bar -->
	{#if phase !== 'rubric'}
		<section
			class="mt-6 border border-t-[3px] border-[var(--border)] border-t-[var(--accent)] bg-[var(--surface-elevated)]"
		>
			<div class="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
				<div>
					<p class="text-xs font-semibold text-[var(--accent)]">
						{phase === 'prep' ? 'Phase 1 · Vorbereitungszeit' : 'Phase 2 · Prüfungsgespräch'}
					</p>
					<p
						class="font-editorial mt-1 text-4xl leading-none font-bold text-[var(--fg)] tabular-nums sm:text-5xl"
					>
						{formatDuration(remainingSec)}
					</p>
				</div>
				<div class="flex flex-wrap items-center gap-2">
					<button type="button" class="btn btn-primary" onclick={() => (running = !running)}>
						{#if running}
							<Pause size={15} strokeWidth={2} /> Pause
						{:else}
							<Play size={15} strokeWidth={2} /> Start
						{/if}
					</button>
					<button
						type="button"
						class="btn btn-secondary text-xs"
						onclick={() => switchPhase(phase === 'prep' ? 'exam' : 'rubric')}
					>
						{phase === 'prep' ? 'Direkt zum Gespräch' : 'Zur Bewertung'}
					</button>
					<button
						type="button"
						class="btn btn-ghost"
						aria-label="Zurücksetzen"
						onclick={resetSimulation}
					>
						<RotateCcw size={15} strokeWidth={1.8} />
					</button>
				</div>
			</div>
			<ProgressBar
				value={elapsedInPhase}
				max={PHASE_SECONDS}
				height={3}
				color={remainingSec < 120 ? 'var(--danger)' : 'var(--accent)'}
				label="Phasenzeit"
			/>
		</section>
	{/if}

	<!-- Prompt Bank Selector + Active Prompt -->
	<section class="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
		<div class="min-w-0 space-y-6">
			<article
				class="border border-t-[3px] border-[var(--border)] border-t-[var(--accent)] bg-[var(--surface-elevated)] p-5"
			>
				<div class="flex flex-wrap items-center gap-2">
					<span class="mr-1 text-xs font-semibold text-[var(--fg-muted)]">Aufgabenpool</span>
					{#each PROMPTS[subject] as item, i (item.id)}
						<button
							type="button"
							aria-pressed={promptIdx === i}
							class={`touch-target border px-3 py-1 text-xs font-semibold transition-colors ${
								promptIdx === i
									? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
									: 'border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]'
							}`}
							onclick={() => (promptIdx = i)}
						>
							Aufgabe {i + 1}
						</button>
					{/each}
				</div>
				<h2 class="font-editorial mt-4 text-2xl leading-snug font-bold text-[var(--fg)]">
					{activePrompt.title}
				</h2>
				<p class="mt-2 text-[0.95rem] leading-relaxed text-[var(--fg)]">{activePrompt.prompt}</p>
				<p class="mt-3 border-t border-[var(--border)] pt-3 text-xs text-[var(--fg-secondary)]">
					<span class="font-semibold text-[var(--fg)]">Fokus:</span>
					{activePrompt.focus}
				</p>
			</article>

			{#if phase === 'prep'}
				<div class="space-y-3">
					<div
						class="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-2"
					>
						<label for="cue-notes" class="font-editorial text-lg font-bold text-[var(--fg)]">
							Stichwortkarte
						</label>
						<button
							type="button"
							class="btn btn-secondary text-xs"
							onclick={() => (scratchOpen = !scratchOpen)}
						>
							<PenTool size={13} strokeWidth={1.8} />
							{scratchOpen ? 'Skizzenblock ausblenden' : 'Apple Pencil / Skizzenblock'}
						</button>
					</div>
					<textarea
						id="cue-notes"
						rows={6}
						bind:value={cueNotes}
						placeholder="Gliederung, Schlüsselformeln, Thesen & Textbelege…"
						class="field-textarea text-sm"></textarea>

					{#if scratchOpen}
						<PencilCanvas
							scope="scratch"
							itemKey={`oral-${subject}`}
							title={`Vorbereitungs-Skizze · ${subject}`}
							height={300}
						/>
					{/if}
				</div>
			{:else if phase === 'exam'}
				<div class="border border-[var(--border)] bg-[var(--surface-elevated)] p-5">
					<h3 class="font-editorial text-lg font-bold text-[var(--fg)]">Deine Stichworte</h3>
					<p class="mt-2 text-sm whitespace-pre-wrap text-[var(--fg-secondary)]">
						{cueNotes.trim() || 'Keine Stichworte notiert — frei vortragen!'}
					</p>
				</div>
			{:else}
				<!-- Self-Rubric (SMK 1–6) -->
				<section
					class="space-y-5 border border-t-[3px] border-[var(--border)] border-t-[var(--accent)] bg-[var(--surface-elevated)] p-5"
				>
					<div
						class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-[var(--border)] pb-3"
					>
						<h3 class="font-editorial text-xl font-bold text-[var(--fg)]">
							SMK-Selbsteinschätzung (1–6)
						</h3>
						<span class="font-editorial text-2xl font-bold text-[var(--accent)] tabular-nums">
							Note {formatGrade(avgGrade)}
						</span>
					</div>

					{#each [{ id: 'oral-c1', label: 'Fachliche Korrektheit & Tiefe', val: critContent, setVal: (v: number) => (critContent = v) }, { id: 'oral-c2', label: 'Struktur & roter Faden', val: critStructure, setVal: (v: number) => (critStructure = v) }, { id: 'oral-c3', label: 'Sprache & Fachbegriffe', val: critLanguage, setVal: (v: number) => (critLanguage = v) }, { id: 'oral-c4', label: 'Transfer & Nachfragen', val: critTransfer, setVal: (v: number) => (critTransfer = v) }] as crit (crit.id)}
						<div class="space-y-1.5">
							<div class="flex items-baseline justify-between gap-3 text-sm">
								<label for={crit.id} class="font-medium text-[var(--fg)]">{crit.label}</label>
								<span class="font-editorial text-lg font-bold text-[var(--fg)] tabular-nums">
									{formatGrade(crit.val)}
								</span>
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
								class="w-full accent-[var(--accent)]"
							/>
						</div>
					{/each}

					<div
						class="flex flex-wrap items-center justify-end gap-3 border-t border-[var(--border)] pt-4"
					>
						{#if saved}
							<span
								class="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--success)]"
							>
								<Check size={16} strokeWidth={2.2} /> Simulation verbucht (+150 XP)
							</span>
						{:else}
							<button type="button" class="btn btn-primary" onclick={finishRubric}>
								Bewertung abschliessen (+150 XP)
							</button>
						{/if}
					</div>
				</section>
			{/if}
		</div>

		<!-- Pacing Checkpoints Rail -->
		<aside class="min-w-0 space-y-4">
			<section class="border border-[var(--border)] bg-[var(--surface)] p-4">
				<h3 class="font-editorial text-base font-bold text-[var(--fg)]">
					Zeit-Checkpoints (Gespräch)
				</h3>
				<ol class="relative mt-4 space-y-2 border-l-2 border-[var(--accent)] pb-1 pl-4">
					{#each CHECKPOINTS as cp (cp.range)}
						{@const rangeStart = Number(cp.range.split('–')[0]) * 60}
						{@const active =
							phase === 'exam' &&
							elapsedInPhase >= rangeStart &&
							elapsedInPhase < rangeStart + 7 * 60}
						<li
							class={`relative py-1.5 ${active ? 'text-[var(--fg)]' : 'text-[var(--fg-secondary)]'}`}
						>
							<span
								class={`absolute top-2.5 -left-[21px] h-2.5 w-2.5 border-2 ${
									active
										? 'border-[var(--accent)] bg-[var(--accent)]'
										: 'border-[var(--accent)] bg-[var(--surface)]'
								}`}
								aria-hidden="true"
							></span>
							<span
								class={`block text-xs font-semibold tabular-nums ${
									active ? 'text-[var(--accent)]' : 'text-[var(--fg-muted)]'
								}`}
							>
								{cp.range}
							</span>
							<span class="block text-xs">{cp.label}</span>
						</li>
					{/each}
				</ol>
			</section>
		</aside>
	</section>
</div>
