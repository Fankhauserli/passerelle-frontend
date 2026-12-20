<script lang="ts">
	import '$lib/styles/faden-workshop.css';
	import { SvelteMap } from 'svelte/reactivity';
	import { CalendarCheck } from '@lucide/svelte';
	import { api } from '$lib/api/endpoints';
	import { cleanWikilinkLabel } from '$lib/domain/format';
	import { currentStudyWeekNumber } from '$lib/domain/countdown';
	import type { ScheduleResponse, ScheduleWeek } from '$lib/types';
	import ErrorState from '$lib/components/ErrorState.svelte';
	import EmptyState from '$lib/components/EmptyState.svelte';
	import ExternalAidsChecklist from '$lib/components/ExternalAidsChecklist.svelte';

	let schedule = $state<ScheduleResponse | null>(null);
	let loading = $state(true);
	let errorMsg = $state<string | null>(null);

	const currentWeek = currentStudyWeekNumber();

	function weekMatchesCurrent(label: string): boolean {
		const m = /W(\d+)(?:[–-]W?(\d+))?/i.exec(label);
		if (!m) return false;
		const start = Number(m[1]);
		const end = m[2] ? Number(m[2]) : start;
		return currentWeek >= start && currentWeek <= end;
	}

	const phases = $derived.by(() => {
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
		return Array.from(map.entries()).map(([num, val]) => ({ num, ...val }));
	});

	const totalWeeks = $derived(schedule?.weeks.length ?? 0);
	const totalPhases = $derived(phases.length);
	const progressPct = $derived(Math.min(100, Math.round((currentWeek / 36) * 100)));

	const currentPhaseNum = $derived(
		phases.find((phase) => phase.weeks.some((w) => weekMatchesCurrent(w.week_range_label)))?.num ??
			null
	);

	function cleanCell(raw: string): string {
		return (raw || '')
			.replace(/\[\[([^\]|]+)\\?\|([^\]]+)\]\]/g, '$2')
			.replace(/\[\[([^\]]+)\]\]/g, (_, target: string) => cleanWikilinkLabel(target, target))
			.replace(/\*\*([^*]+)\*\*/g, '$1')
			.replace(/\*([^*]+)\*/g, '$1')
			.replace(/\s+/g, ' ')
			.trim();
	}

	function weekSpan(phase: { weeks: ScheduleWeek[] }): string {
		if (phase.weeks.length === 0) return '';
		const first = cleanCell(phase.weeks[0].week_range_label);
		const last = cleanCell(phase.weeks[phase.weeks.length - 1].week_range_label);
		const startMatch = /W(\d+)/i.exec(first);
		const lastMatches = [...last.matchAll(/W(\d+)/gi)];
		const endMatch = lastMatches[lastMatches.length - 1];
		if (startMatch && endMatch) {
			return startMatch[1] === endMatch[1]
				? `W${startMatch[1]}`
				: `W${startMatch[1]}–W${endMatch[1]}`;
		}
		return first === last ? first : `${first} – ${last}`;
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
				<p class="fw-lede">
					34-Wochen-Masterplan von W1 bis W36 — Phasen, Schwerpunkte und verknüpfte Kapitel, die
					aufeinander aufbauen.
				</p>
			</div>

			<section class="fw-zeitplan-progress" aria-label="Fortschritt im Zeitplan">
				<p class="fw-kicker">Dein Stand</p>
				<div class="fw-week-big">
					<span class="fw-week-big-label">Woche</span>
					<b>{currentWeek}</b>
					<span class="fw-week-big-max">/ 36</span>
				</div>
				<p class="fw-meta">Aktuell geschätzte Lernwoche</p>
				<div
					class="fw-progress"
					role="progressbar"
					aria-label="Fortschritt im 34-Wochen-Masterplan"
					aria-valuemin={0}
					aria-valuemax={36}
					aria-valuenow={currentWeek}
				>
					<span style={`width: ${progressPct}%`}></span>
				</div>
				<p class="fw-meta">
					{progressPct} % der 36 Wochen · {Math.max(0, 36 - currentWeek)} Wochen bis zum Ziel
				</p>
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
											{phase.weeks.length}
											{phase.weeks.length === 1 ? 'Woche' : 'Wochen'}{#if isCurrent}
												· Jetzt{/if}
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
					<p class="fw-kicker">Masterplan · W1–W36</p>
					<h2 class="fw-h2">Ein Plan, <em>der trägt.</em></h2>
				</div>
				<p class="fw-meta">
					{#if schedule}{totalWeeks} Wochen · {totalPhases} Phasen{:else}34 Wochen · 8 Phasen{/if}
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
										<p class="fw-kicker">
											Phase {String(phaseIdx + 1).padStart(2, '0')}{#if isCurrent}
												· Du bist hier{/if}
										</p>
										<h3 class="fw-h3" id={`phase-title-${phase.num}`}>{phase.name}</h3>
									</div>
									<p class="fw-meta">
										{phase.weeks.length}
										{phase.weeks.length === 1 ? 'Woche' : 'Wochen'} ·
										{weekSpan(phase)}
									</p>
								</header>

								<ol class="fw-weeks">
									{#each phase.weeks as w (w.id)}
										{@const active = weekMatchesCurrent(w.week_range_label)}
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
