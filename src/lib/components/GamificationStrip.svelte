<script lang="ts">
	import { Flame, GraduationCap } from '@lucide/svelte';
	import type { GamificationState } from '$lib/types';
	import ProgressBar from './ProgressBar.svelte';

	let {
		state: g,
		compact = false
	}: {
		state: GamificationState;
		compact?: boolean;
	} = $props();

	const dailyPct = $derived(
		g.daily_xp_goal > 0 ? Math.min(100, Math.round((g.today_xp / g.daily_xp_goal) * 100)) : 0
	);
	const radius = 15;
	const circ = 2 * Math.PI * radius;
	const offset = $derived(circ * (1 - dailyPct / 100));
	const levelPct = $derived(
		g.next_level_xp > 0 ? Math.min(100, Math.round((g.total_xp / g.next_level_xp) * 100)) : 0
	);
</script>

{#if compact}
	<div class="inline-flex items-center gap-2 text-[11px]">
		<span
			class="font-data inline-flex items-center gap-1 text-[var(--fg-secondary)]"
			title={`Längste Serie: ${g.longest_streak} Tage`}
		>
			<Flame size={12} strokeWidth={2} class="text-[var(--accent-2)]" />
			{g.current_streak}d
		</span>
		<span class="font-data text-[var(--fg-secondary)]">
			Stufe {g.level} · {g.level_title}
		</span>
	</div>
{:else}
	<div class="grid gap-6 sm:grid-cols-3 sm:gap-8">
		<div>
			<p class="font-data text-[10px] tracking-[0.06em] text-[var(--accent-2)] uppercase">Serie</p>
			<p
				class="font-editorial mt-1 text-4xl leading-none font-medium text-[var(--fg)] tabular-nums"
			>
				{g.current_streak}
				<span class="ml-1 text-base font-normal text-[var(--fg-secondary)] italic">
					{g.current_streak === 1 ? 'Tag' : 'Tage'}
				</span>
			</p>
			<p class="mt-2 flex items-center gap-1.5 text-[11px] text-[var(--fg-secondary)]">
				<Flame size={12} strokeWidth={1.9} class="text-[var(--accent-2)]" />
				Rekord {g.longest_streak}
				{g.longest_streak === 1 ? 'Tag' : 'Tage'}
			</p>
		</div>

		<div class="flex items-start gap-3">
			<svg class="mt-4 h-11 w-11 shrink-0 -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
				<circle cx="18" cy="18" r={radius} fill="none" stroke="var(--border)" stroke-width="2.4" />
				<circle
					cx="18"
					cy="18"
					r={radius}
					fill="none"
					stroke={dailyPct >= 100 ? 'var(--success)' : 'var(--accent-2)'}
					stroke-width="2.4"
					stroke-dasharray={circ}
					stroke-dashoffset={offset}
				/>
			</svg>
			<div>
				<p class="font-data text-[10px] tracking-[0.06em] text-[var(--accent-2)] uppercase">
					Tagesziel
				</p>
				<p
					class="font-editorial mt-1 text-2xl leading-none font-medium text-[var(--fg)] tabular-nums"
				>
					{g.today_xp}
					<span class="text-base font-normal text-[var(--fg-secondary)]">
						/ {g.daily_xp_goal} XP
					</span>
				</p>
				<p class="mt-2 text-[11px] text-[var(--fg-secondary)]">
					{dailyPct >= 100 ? 'Tagesziel erreicht' : `${dailyPct} % des Tagesziels`}
				</p>
			</div>
		</div>

		<div>
			<p
				class="font-data flex items-center gap-1.5 text-[10px] tracking-[0.06em] text-[var(--accent-2)] uppercase"
			>
				<GraduationCap size={12} strokeWidth={1.8} />
				Stufe {g.level}
			</p>
			<p class="font-editorial mt-1 text-2xl leading-tight font-semibold text-[var(--fg)]">
				{g.level_title}
			</p>
			<div class="mt-2 flex items-baseline justify-between gap-2">
				<span class="font-data text-[11px] text-[var(--fg-secondary)] tabular-nums">
					{g.total_xp} XP
				</span>
				<span class="font-data text-[11px] text-[var(--fg-muted)] tabular-nums">
					{g.next_level_xp} XP
				</span>
			</div>
			<div class="mt-1.5">
				<ProgressBar
					value={g.total_xp}
					max={g.next_level_xp || 1}
					height={3}
					color="var(--accent-2)"
					label={`Stufe ${g.level} Fortschritt, ${levelPct} Prozent`}
				/>
			</div>
		</div>
	</div>
{/if}
