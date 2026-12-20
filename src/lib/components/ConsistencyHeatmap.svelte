<script lang="ts">
	import type { HeatmapDay } from '$lib/types';

	let {
		days
	}: {
		days: HeatmapDay[];
	} = $props();

	function intensityClass(xp: number): string {
		if (xp <= 0) return 'bg-[var(--surface)]';
		if (xp < 50) return 'bg-[var(--accent-soft)]';
		if (xp < 120) return 'bg-[var(--accent-2)]/35';
		if (xp < 200) return 'bg-[var(--accent-2)]/65';
		return 'bg-[var(--accent-2)]';
	}

	const weeks = $derived.by(() => {
		const cols: HeatmapDay[][] = [];
		for (let i = 0; i < days.length; i += 7) {
			cols.push(days.slice(i, i + 7));
		}
		return cols;
	});

	const totalActiveDays = $derived(days.filter((d) => d.xp > 0 || d.actions > 0).length);
</script>

<section class="bg-[var(--surface-sunken)] p-5 sm:p-6">
	<div class="mb-4 flex flex-wrap items-end justify-between gap-3">
		<div>
			<p class="font-data text-[10px] tracking-[0.06em] text-[var(--accent-2)] uppercase">
				Rhythmus
			</p>
			<h3 class="font-editorial mt-1 text-2xl leading-tight font-semibold text-[var(--fg)]">
				12-Wochen-Lernkontinuität
			</h3>
			<p class="font-data mt-1 text-[11px] text-[var(--fg-secondary)]">
				{totalActiveDays} aktive Lerntage in den letzten 12 Wochen
			</p>
		</div>
		<div class="flex items-center gap-1 text-[10px] text-[var(--fg-secondary)]">
			<span class="font-data">Weniger</span>
			<span class="h-2.5 w-2.5 bg-[var(--surface)]"></span>
			<span class="h-2.5 w-2.5 bg-[var(--accent-soft)]"></span>
			<span class="h-2.5 w-2.5 bg-[var(--accent-2)]/35"></span>
			<span class="h-2.5 w-2.5 bg-[var(--accent-2)]/65"></span>
			<span class="h-2.5 w-2.5 bg-[var(--accent-2)]"></span>
			<span class="font-data">Mehr</span>
		</div>
	</div>

	<div class="overflow-x-auto pb-1">
		<div class="inline-flex gap-1" role="img" aria-label="12-Wochen-Lernkontinuität Heatmap">
			{#each weeks as col, ci (`w-${ci}`)}
				<div class="flex flex-col gap-1">
					{#each col as day (day.date)}
						<div
							class={`h-3 w-3 transition-colors sm:h-3.5 sm:w-3.5 ${intensityClass(day.xp)}`}
							title={`${day.date}: ${day.xp} XP (${day.actions} Aktionen)`}
						></div>
					{/each}
				</div>
			{/each}
		</div>
	</div>
</section>
