<script lang="ts">
	import '$lib/styles/faden-workshop.css';
	import { SvelteMap } from 'svelte/reactivity';
	import { CalendarCheck } from '@lucide/svelte';
	import { api } from '$lib/api/endpoints';
	import { cleanWikilinkLabel } from '$lib/domain/format';
	import { currentStudyWeekNumber } from '$lib/domain/countdown';
	import {
		formatWeekRange,
		summarizePhaseWeeks,
		summarizeSchedule,
		weekRangeMatchesWeek,
		type PhaseWeekSummary
	} from '$lib/domain/schedule';
	import type { ScheduleResponse, ScheduleWeek } from '$lib/types';
	import ErrorState from '$lib/components/ErrorState.svelte';
	import EmptyState from '$lib/components/EmptyState.svelte';
	import ExternalAidsChecklist from '$lib/components/ExternalAidsChecklist.svelte';

	let schedule = $state<ScheduleResponse | null>(null);
	let loading = $state(true);
	let errorMsg = $state<string | null>(null);

	const currentWeek = currentStudyWeekNumber();

	type PhaseView = {
		num: number;
		name: string;
		weeks: ScheduleWeek[];
		weekSummary: PhaseWeekSummary | null;
	};

	const phases = $derived.by((): PhaseView[] => {
		if (!schedule) return [];
		const map = new SvelteMap<number, { name: string; weeks: ScheduleWeek[] }>();
		for (const w of schedule.weeks) {
			const existing = map.get(w.phase_number);
			if (existing) {
				existing.weeks.push(w);
			} else {
				map.set(w.phase_number, { name: w.phase_name, weeks: [w] });
			}
		}
		return Array.from(map.entries()).map(([num, val]) => ({
			num,
			...val,
			weekSummary: summarizePhaseWeeks(val.weeks)
		}));
	});

	const overview = $derived(summarizeSchedule(schedule?.weeks ?? []));
	const progressMax = $derived(
		overview.weekCount > 0 ? overview.weekCount : Math.max(currentWeek, 1)
	);
	const progressNow = $derived(Math.min(currentWeek, progressMax));
	const progressPct = $derived(
		overview.weekCount > 0 ? Math.min(100, Math.round((currentWeek / overview.weekCount) * 100)) : 0
	);
	const remainingWeeks = $derived(
		Math.max(0, (overview.lastWeek ?? overview.weekCount) - currentWeek)
	);
	const scheduleWeekRange = $derived(
		overview.firstWeek !== null && overview.lastWeek !== null
			? formatWeekRange({ start: overview.firstWeek, end: overview.lastWeek })
			: ''
	);

	const currentPhaseNum = $derived(
		phases.find((phase) =>
			phase.weeks.some((w) => weekRangeMatchesWeek(w.week_range_label, currentWeek))
		)?.num ?? null
	);

	const masterplanKicker = $derived(
		scheduleWeekRange ? `Masterplan · ${scheduleWeekRange}` : 'Masterplan'
	);
	const masterplanLede = $derived.by(() => {
		if (schedule && overview.weekCount > 0) {
			const range = scheduleWeekRange ? ` von ${scheduleWeekRange}` : '';
			return `${overview.weekCount}-Wochen-Masterplan${range} — ${overview.phaseCount} Phasen, ${overview.entryCount} Phasenabschnitte, Schwerpunkte und verknüpfte Kapitel, die aufeinander aufbauen.`;
		}
		return 'Phasen, Schwerpunkte und verknüpfte Kapitel, die aufeinander aufbauen.';
	});

	function phaseKickerLabel(phaseIdx: number, isCurrent: boolean): string {
		const num = String(phaseIdx + 1).padStart(2, '0');
		return isCurrent ? `Phase ${num} · Du bist hier` : `Phase ${num}`;
	}

	function phaseNavLabel(phase: PhaseView, isCurrent: boolean): string {
		const base = phase.weekSummary
			? `${phase.weekSummary.weekCount} ${phase.weekSummary.weekCount === 1 ? 'Woche' : 'Wochen'}`
			: `${phase.weeks.length} ${phase.weeks.length === 1 ? 'Eintrag' : 'Einträge'}`;
		return isCurrent ? `${base} · Jetzt` : base;
	}

	function phaseHeadMeta(phase: PhaseView): string {
		if (!phase.weekSummary) {
			const n = phase.weeks.length;
			return `${n} ${n === 1 ? 'Abschnitt' : 'Abschnitte'}`;
		}
		const { start, end, weekCount, entryCount } = phase.weekSummary;
		const span = `${formatWeekRange({ start, end })} · ${weekCount} ${
			weekCount === 1 ? 'Woche' : 'Wochen'
		}`;
		return entryCount !== weekCount
			? `${span} · ${entryCount} ${entryCount === 1 ? 'Eintrag' : 'Einträge'}`
			: span;
	}

	function cleanCell(raw: string): string {
		return (raw || '')
			.replace(/\[\[([^\]|]+)\\?\|([^\]]+)\]\]/g, '$2')
			.replace(/\[\[([^\]]+)\]\]/g, (_, target: string) => cleanWikilinkLabel(target, target))
			.replace(/\*\*([^*]+)\*\*/g, '$1')
			.replace(/\*([^*]+)\*/g, '$1')
			.replace(/\s+/g, ' ')
			.trim();
	}

	async function load() {
		loading = true;
		errorMsg = null;
		try {
			schedule = await api.schedule();
		} catch (err) {
			errorMsg = err instanceof Error ? err.message : 'Zeitplan konnte nicht geladen werden.';
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		void load();
	});
</script>

<div class="fw-page fw-zeitplan">
	<div class="fw-split">
		<aside class="fw-rail fw-zeitplan-rail" aria-label="Zeitplan-Übersicht">
			<div>
				<p class="fw-kicker">Werkstatt · Zeitplan 2026 / 2027</p>
				<h1 class="fw-h1 fw-zeitplan-h1">Zeitplan <em>2026 / 2027.</em></h1>
				<p class="fw-lede">{masterplanLede}</p>
			</div>

			<section class="fw-zeitplan-progress" aria-label="Fortschritt im Zeitplan">
				<p class="fw-kicker">Dein Stand</p>
				<div class="fw-week-big">
					<span class="fw-week-big-label">Woche</span>
					<b>{currentWeek}</b>
					{#if schedule && overview.weekCount > 0}
						<span class="fw-week-big-max">/ {overview.weekCount}</span>
					{/if}
				</div>
				<p class="fw-meta">Aktuell geschätzte Lernwoche</p>
				<div
					class="fw-progress"
					role="progressbar"
					aria-label={`Fortschritt im ${
						overview.weekCount > 0 ? `${overview.weekCount}-Wochen-Masterplan` : 'Zeitplan'
					}`}
					aria-valuemin={0}
					aria-valuemax={progressMax}
					aria-valuenow={progressNow}
				>
					<span style={`width: ${progressPct}%`}></span>
				</div>
				{#if schedule && overview.weekCount > 0}
					<p class="fw-meta">
						{progressPct} % der {overview.weekCount} Wochen · {remainingWeeks}
						{remainingWeeks === 1 ? 'Woche' : 'Wochen'} bis zum Ziel
					</p>
				{/if}
			</section>

			{#if phases.length > 0}
				<nav class="fw-phase-nav" aria-label="Phasen">
					<p class="fw-kicker">Phasen & Meilensteine</p>
					<ol>
						{#each phases as phase, idx (phase.num)}
							{@const isCurrent = phase.num === currentPhaseNum}
							<li>
								<a
									href={`#phase-${phase.num}`}
									class="fw-phase-link"
									class:is-current={isCurrent}
									aria-current={isCurrent ? 'location' : undefined}
								>
									<span class="fw-phase-link-num">{String(idx + 1).padStart(2, '0')}</span>
									<span>
										<span class="fw-phase-link-name">{phase.name}</span>
										<span class="fw-phase-link-meta">
											{phaseNavLabel(phase, isCurrent)}
										</span>
									</span>
								</a>
							</li>
						{/each}
					</ol>
				</nav>
			{/if}

			<div class="fw-zeitplan-rail-actions">
				<a href="/werkzeuge?tab=review" class="btn btn-primary">
					<CalendarCheck size={15} strokeWidth={1.7} /> Wochenreview öffnen
				</a>
			</div>
		</aside>

		<main class="fw-main fw-zeitplan-main" aria-label="Zeitplan">
			<header class="fw-section-head fw-zeitplan-main-head">
				<div>
					<p class="fw-kicker">{masterplanKicker}</p>
					<h2 class="fw-h2">Ein Plan, <em>der trägt.</em></h2>
				</div>
				<p class="fw-meta">
					{#if schedule && overview.weekCount > 0}
						{overview.weekCount} Wochen · {overview.phaseCount} Phasen ·
						{overview.entryCount} Phasenabschnitte
					{/if}
				</p>
			</header>

			{#if loading}
				<div class="fw-zeitplan-skeleton" aria-busy="true" aria-label="Zeitplan wird geladen">
					<span></span>
					<span></span>
					<span></span>
				</div>
			{:else if errorMsg}
				<ErrorState message={errorMsg} onRetry={load} />
			{:else if schedule}
				{#if phases.length === 0}
					<div class="fw-empty">
						<EmptyState
							title="Noch kein Zeitplan veröffentlicht"
							description="Sobald der Masterplan bereitsteht, erscheinen hier Phasen, Wochen und verknüpfte Kapitel."
						/>
					</div>
				{:else}
					<div class="fw-phases">
						{#each phases as phase, phaseIdx (phase.num)}
							{@const isCurrent = phase.num === currentPhaseNum}
							<section
								class="fw-phase"
								id={`phase-${phase.num}`}
								aria-labelledby={`phase-title-${phase.num}`}
							>
								<header class="fw-phase-head">
									<div>
										<p class="fw-kicker">{phaseKickerLabel(phaseIdx, isCurrent)}</p>
										<h3 class="fw-h3" id={`phase-title-${phase.num}`}>{phase.name}</h3>
									</div>
									<p class="fw-meta">{phaseHeadMeta(phase)}</p>
								</header>

								<ol class="fw-weeks">
									{#each phase.weeks as w (w.id)}
										{@const active = weekRangeMatchesWeek(w.week_range_label, currentWeek)}
										{@const focus =
											typeof w.payload?.focus === 'string' ? cleanCell(w.payload.focus) : ''}
										<li class="fw-week" class:is-current={active}>
											<div class="fw-week-label">
												<span class="fw-week-range">{cleanCell(w.week_range_label)}</span>
												{#if active}
													<span class="fw-week-now">Aktuelle Woche</span>
												{/if}
												{#if focus}
													<span class="fw-week-focus">{focus}</span>
												{/if}
											</div>
											<div class="fw-week-body">
												{#if w.payload?.cells && w.payload.cells.length > 0}
													<ul class="fw-week-cells">
														{#each w.payload.cells as cell, i (i)}
															<li>{cleanCell(cell)}</li>
														{/each}
													</ul>
												{/if}
												{#if w.payload?.links && w.payload.links.length > 0}
													<div class="fw-week-links">
														{#each w.payload.links as link (link.slug)}
															<a
																href={`/kapitel/${encodeURIComponent(link.slug)}`}
																class="fw-week-link"
															>
																<span>{cleanWikilinkLabel(link.label, link.slug)}</span>
																<span aria-hidden="true">→</span>
															</a>
														{/each}
													</div>
												{/if}
											</div>
										</li>
									{/each}
								</ol>
							</section>
						{/each}
					</div>
				{/if}
			{/if}

			<div class="fw-aids fw-zeitplan-aids">
				<ExternalAidsChecklist />
			</div>
		</main>
	</div>
</div>
