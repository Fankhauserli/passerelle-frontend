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

	<header class="border-b border-[var(--border-strong)] pb-5">
		<h1 class="font-editorial text-3xl font-medium text-[var(--fg)] sm:text-4xl">
			Mündliche Prüfung Simulator
		</h1>
		<p class="mt-1 text-sm text-[var(--fg-secondary)]">
			Authentischer SBFI-Ablauf: 15 Min Vorbereitung + 15 Min Prüfungsgespräch mit Selbstbewertung.
		</p>

		<div class="mt-4 flex flex-wrap items-center justify-between gap-3">
			<div class="inline-flex border border-[var(--border-strong)] bg-[var(--surface)] p-0.5">
				{#each [['mathematik', 'Mathematik'], ['deutsch', 'Deutsch'], ['englisch', 'Englisch']] as const as [slug, label] (slug)}
					<button
						type="button"
						class={`touch-target rounded-[2px] px-3.5 py-1.5 text-xs font-medium ${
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

			<div class="inline-flex gap-1.5 text-xs">
				{#each [['prep', '1. Vorbereitung'], ['exam', '2. Gespräch'], ['rubric', '3. Bewertung']] as const as [p, label] (p)}
					<button
						type="button"
						class={`touch-target font-data rounded-[2px] border px-2.5 py-1 ${
							phase === p
								? 'border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-[var(--accent)]'
								: 'border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)]'
						}`}
						onclick={() => switchPhase(p)}
					>
						{label}
					</button>
				{/each}
			</div>
		</div>
	</header>

	<!-- Dual-Phase Timer Bar -->
	{#if phase !== 'rubric'}
		<section class="mt-6 border border-[var(--border-strong)] bg-[var(--surface)]">
			<div class="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5">
				<div>
					<p class="font-data text-xs font-semibold text-[var(--accent)]">
						{phase === 'prep' ? 'Phase 1: Vorbereitungszeit' : 'Phase 2: Prüfungsgespräch'}
					</p>
					<p class="font-data text-3xl font-medium text-[var(--fg)]">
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
	<section class="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
		<div class="space-y-5">
			<article
				class="border border-t-[3px] border-[var(--border-strong)] border-t-[var(--accent)] bg-[var(--surface-elevated)] p-5"
			>
				<div class="mb-3 flex flex-wrap gap-1.5">
					{#each PROMPTS[subject] as item, i (item.id)}
						<button
							type="button"
							class={`touch-target font-data rounded-[2px] border px-2 py-1 text-[11px] ${
								promptIdx === i
									? 'border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-[var(--accent)]'
									: 'border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)]'
							}`}
							onclick={() => (promptIdx = i)}
						>
							Aufgabe {i + 1}
						</button>
					{/each}
				</div>
				<h2 class="font-editorial text-xl font-semibold text-[var(--fg)]">{activePrompt.title}</h2>
				<p class="mt-2 text-sm leading-relaxed text-[var(--fg)]">{activePrompt.prompt}</p>
				<p class="font-data mt-3 text-xs text-[var(--fg-muted)]">Fokus: {activePrompt.focus}</p>
			</article>

			{#if phase === 'prep'}
				<div class="space-y-3">
					<div class="flex items-center justify-between">
						<label for="cue-notes" class="font-editorial text-lg font-semibold text-[var(--fg)]">
							Stichwort-Karteikarte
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
					<h3 class="font-editorial text-lg font-semibold text-[var(--fg)]">Deine Stichworte</h3>
					<p class="mt-2 text-sm whitespace-pre-wrap text-[var(--fg-secondary)]">
						{cueNotes.trim() || 'Keine Stichworte notiert — frei vortragen!'}
					</p>
				</div>
			{:else}
				<!-- Self-Rubric (SMK 1–6) -->
				<section
					class="space-y-4 border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-5"
				>
					<div class="flex items-baseline justify-between border-b border-[var(--border)] pb-3">
						<h3 class="font-editorial text-xl font-semibold text-[var(--fg)]">
							SMK-Selbsteinschätzung (1–6)
						</h3>
						<span class="font-data text-2xl font-semibold text-[var(--accent)]">
							Note {formatGrade(avgGrade)}
						</span>
					</div>

					{#each [{ id: 'oral-c1', label: 'Fachliche Korrektheit & Tiefe', val: critContent, setVal: (v: number) => (critContent = v) }, { id: 'oral-c2', label: 'Struktur & roter Faden', val: critStructure, setVal: (v: number) => (critStructure = v) }, { id: 'oral-c3', label: 'Sprache & Fachbegriffe', val: critLanguage, setVal: (v: number) => (critLanguage = v) }, { id: 'oral-c4', label: 'Transfer & Nachfragen', val: critTransfer, setVal: (v: number) => (critTransfer = v) }] as crit (crit.id)}
						<div class="space-y-1">
							<div class="flex justify-between text-sm">
								<label for={crit.id} class="text-[var(--fg)]">{crit.label}</label>
								<span class="font-data font-semibold text-[var(--fg)]">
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

					<div class="flex items-center justify-end gap-2 border-t border-[var(--border)] pt-4">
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
		<aside class="space-y-4">
			<section class="border border-[var(--border)] bg-[var(--surface)] p-4">
				<h3 class="font-editorial text-base font-semibold text-[var(--fg)]">
					Zeit-Checkpoints (Gespräch)
				</h3>
				<ol class="mt-3 space-y-2">
					{#each CHECKPOINTS as cp (cp.range)}
						{@const rangeStart = Number(cp.range.split('–')[0]) * 60}
						{@const active =
							phase === 'exam' &&
							elapsedInPhase >= rangeStart &&
							elapsedInPhase < rangeStart + 7 * 60}
						<li
							class={`border-l-2 px-3 py-2 text-xs ${
								active
									? 'border-[var(--accent)] bg-[var(--accent-soft)]/60 text-[var(--fg)]'
									: 'border-[var(--border-strong)] text-[var(--fg-secondary)]'
							}`}
						>
							<span class="font-data block font-semibold">{cp.range}</span>
							<span>{cp.label}</span>
						</li>
					{/each}
				</ol>
			</section>
		</aside>
	</section>
</div>
