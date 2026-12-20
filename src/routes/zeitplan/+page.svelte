<script lang="ts">
	import { SvelteMap } from 'svelte/reactivity';
	import { CalendarCheck } from '@lucide/svelte';
	import { api } from '$lib/api/endpoints';
	import { cleanWikilinkLabel } from '$lib/domain/format';
	import { currentStudyWeekNumber } from '$lib/domain/countdown';
	import type { ScheduleResponse, ScheduleWeek } from '$lib/types';
	import ErrorState from '$lib/components/ErrorState.svelte';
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

<div class="mx-auto max-w-[1160px] px-4 py-6 md:px-8 md:py-9">
	<header class="border-b border-[var(--border-strong)] pb-5">
		<div class="flex flex-wrap items-baseline justify-between gap-4">
			<div>
				<h1 class="font-editorial text-3xl font-medium text-[var(--fg)]">Zeitplan 2026 / 2027</h1>
				<p class="mt-1 text-sm text-[var(--fg-secondary)]">
					34-Wochen-Masterplan (W1–W36) · Aktuell geschätzte Lernwoche:
					<strong class="font-data text-[var(--accent)]">W{currentWeek}</strong>
				</p>
			</div>
			<a href="/werkzeuge?tab=review" class="btn btn-secondary">
				<CalendarCheck size={15} strokeWidth={1.7} /> Wochenreview öffnen
			</a>
		</div>
	</header>

	{#if loading}
		<div class="space-y-6 py-8">
			<div class="h-52 animate-pulse rounded-[2px] bg-[var(--surface)]"></div>
			<div class="h-52 animate-pulse rounded-[2px] bg-[var(--surface)]"></div>
		</div>
	{:else if errorMsg}
		<div class="py-8">
			<ErrorState message={errorMsg} onRetry={load} />
		</div>
	{:else if schedule}
		<div class="space-y-10 py-8">
			{#each phases as phase (phase.num)}
				<section>
					<h2 class="font-editorial pb-3 text-xl font-semibold text-[var(--fg)]">
						Phase {phase.num}: {phase.name}
					</h2>
					<div class="border-t border-b border-[var(--border-strong)] md:overflow-x-auto">
						<table class="block w-full border-collapse text-sm md:table">
							<thead
								class="hidden bg-[var(--surface)] text-left text-xs text-[var(--fg-secondary)] md:table-header-group"
							>
								<tr>
									<th class="w-36 px-3 py-2.5 font-semibold">Woche</th>
									<th class="px-3 py-2.5 font-semibold">Schwerpunkte & verknüpfte Kapitel</th>
								</tr>
							</thead>
							<tbody class="block divide-y divide-[var(--border)] md:table-row-group">
								{#each phase.weeks as w (w.id)}
									{@const active = weekMatchesCurrent(w.week_range_label)}
									<tr
										class={`block border-l-2 px-3 py-4 transition-colors md:table-row md:border-l-0 md:px-0 md:py-0 ${
											active
												? 'border-l-[var(--accent)] bg-[var(--accent-soft)]'
												: 'border-transparent hover:bg-[var(--surface)]'
										}`}
									>
										<td class="block min-w-0 px-0 pb-2 align-top md:table-cell md:px-3 md:py-3">
											<span class="font-data text-xs font-semibold text-[var(--fg)]">
												{cleanCell(w.week_range_label)}
											</span>
											{#if active}
												<span class="mt-1 block text-[11px] font-semibold text-[var(--accent)]">
													Aktuelle Woche
												</span>
											{/if}
										</td>
										<td class="block min-w-0 px-0 align-top md:table-cell md:px-3 md:py-3">
											{#if w.payload?.cells && w.payload.cells.length > 0}
												<div
													class="grid gap-1.5 text-xs text-[var(--fg-secondary)] md:grid-cols-2 lg:grid-cols-3"
												>
													{#each w.payload.cells as cell, i (i)}
														<div class="min-w-0 [overflow-wrap:anywhere] break-words">
															{cleanCell(cell)}
														</div>
													{/each}
												</div>
											{/if}
											{#if w.payload?.links && w.payload.links.length > 0}
												<div class="mt-2 flex flex-wrap gap-1.5">
													{#each w.payload.links as link (link.slug)}
														<a
															href={`/kapitel/${encodeURIComponent(link.slug)}`}
															class="touch-target inline-flex max-w-full items-center justify-center rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-2.5 py-1 text-left text-xs leading-snug text-[var(--fg)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
														>
															<span class="min-w-0 [overflow-wrap:anywhere]">
																{cleanWikilinkLabel(link.label, link.slug)}
															</span>
														</a>
													{/each}
												</div>
											{/if}
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				</section>
			{/each}
		</div>
	{/if}

	<div class="mt-10">
		<ExternalAidsChecklist />
	</div>
</div>
