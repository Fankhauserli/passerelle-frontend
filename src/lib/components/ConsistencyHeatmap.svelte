<script lang="ts">
	import type { HeatmapDay } from '$lib/types';

	let {
		days
	}: {
		days: HeatmapDay[];
	} = $props();

	function intensityClass(xp: number): string {
		if (xp <= 0) return 'bg-[var(--surface-sunken)] border-[var(--border)]';
		if (xp < 50) return 'bg-[var(--success-soft)] border-[var(--success)]/35';
		if (xp < 120) return 'bg-[var(--success)]/60 border-[var(--success)]/50';
		if (xp < 200) return 'bg-[var(--success)] border-[var(--success)]';
		return 'bg-[var(--accent)] border-[var(--accent)]';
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

<section class="border border-[var(--border)] bg-[var(--surface-elevated)] p-4">
	<div class="mb-3 flex flex-wrap items-baseline justify-between gap-2">
		<div>
			<h3 class="font-editorial text-base font-semibold text-[var(--fg)]">
				12-Wochen-Lernkontinuität
			</h3>
			<p class="font-data text-[11px] text-[var(--fg-muted)]">
				{totalActiveDays} aktive Lerntage in den letzten 12 Wochen
			</p>
		</div>
		<div class="flex items-center gap-1 text-[10px] text-[var(--fg-muted)]">
			<span>Weniger</span>
			<span
				class="h-2.5 w-2.5 rounded-[1px] border border-[var(--border)] bg-[var(--surface-sunken)]"
			></span>
			<span
				class="h-2.5 w-2.5 rounded-[1px] border border-[var(--success)]/35 bg-[var(--success-soft)]"
			></span>
			<span
				class="h-2.5 w-2.5 rounded-[1px] border border-[var(--success)]/50 bg-[var(--success)]/60"
			></span>
			<span class="h-2.5 w-2.5 rounded-[1px] border border-[var(--success)] bg-[var(--success)]"
			></span>
			<span class="h-2.5 w-2.5 rounded-[1px] border border-[var(--accent)] bg-[var(--accent)]"
			></span>
			<span>Mehr</span>
		</div>
	</div>

	<div class="overflow-x-auto pb-1">
		<div class="inline-flex gap-1" role="img" aria-label="12-Wochen-Lernkontinuität Heatmap">
			{#each weeks as col, ci (`w-${ci}`)}
				<div class="flex flex-col gap-1">
					{#each col as day (day.date)}
						<div
							class={`h-3 w-3 rounded-[1px] border transition-colors sm:h-3.5 sm:w-3.5 ${intensityClass(day.xp)}`}
							title={`${day.date}: ${day.xp} XP (${day.actions} Aktionen)`}
						></div>
					{/each}
				</div>
			{/each}
		</div>
	</div>
</section>
