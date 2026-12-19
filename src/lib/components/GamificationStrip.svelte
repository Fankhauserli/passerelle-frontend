<script lang="ts">
	import { Flame, GraduationCap } from '@lucide/svelte';
	import type { GamificationState } from '$lib/types';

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
</script>

{#if compact}
	<div class="inline-flex items-center gap-2 text-[11px]">
		<span
			class="font-data inline-flex items-center gap-1 rounded-[2px] border border-[var(--border)] bg-[var(--surface-elevated)] px-2 py-0.5 text-[var(--fg)]"
			title={`Längste Serie: ${g.longest_streak} Tage`}
		>
			<Flame size={12} strokeWidth={2} class="text-[var(--accent)]" />
			{g.current_streak}d
		</span>
		<span
			class="font-data inline-flex items-center gap-1 rounded-[2px] border border-[var(--border)] bg-[var(--surface-elevated)] px-2 py-0.5 text-[var(--fg-secondary)]"
		>
			Lv. {g.level} · {g.level_title}
		</span>
	</div>
{:else}
	<div
		class="grid gap-3 border border-[var(--border)] bg-[var(--surface-elevated)] p-3.5 sm:grid-cols-3"
	>
		<!-- Daily Streak -->
		<div
			class="flex items-center gap-3 border-b border-[var(--border)] pb-3 sm:border-r sm:border-b-0 sm:pr-3 sm:pb-0"
		>
			<span
				class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]"
			>
				<Flame size={18} strokeWidth={1.9} />
			</span>
			<div>
				<p class="font-data text-lg leading-tight font-medium text-[var(--fg)]">
					{g.current_streak}
					{g.current_streak === 1 ? 'Tag' : 'Tage'}
				</p>
				<p class="text-[11px] text-[var(--fg-muted)]">
					Serie · Rekord {g.longest_streak}d
				</p>
			</div>
		</div>

		<!-- Daily XP Goal Ring -->
		<div
			class="flex items-center gap-3 border-b border-[var(--border)] pb-3 sm:border-r sm:border-b-0 sm:pr-3 sm:pb-0"
		>
			<svg class="h-10 w-10 shrink-0 -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
				<circle cx="18" cy="18" r={radius} fill="none" stroke="var(--border)" stroke-width="2.6" />
				<circle
					cx="18"
					cy="18"
					r={radius}
					fill="none"
					stroke={dailyPct >= 100 ? 'var(--success)' : 'var(--accent)'}
					stroke-width="2.6"
					stroke-dasharray={circ}
					stroke-dashoffset={offset}
				/>
			</svg>
			<div>
				<p class="font-data text-lg leading-tight font-medium text-[var(--fg)]">
					{g.today_xp} / {g.daily_xp_goal} XP
				</p>
				<p class="text-[11px] text-[var(--fg-muted)]">
					{dailyPct >= 100 ? 'Tagesziel erreicht' : 'Tagesziel'}
				</p>
			</div>
		</div>

		<!-- Level Badge -->
		<div class="flex items-center gap-3">
			<span
				class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--fg)]"
			>
				<GraduationCap size={18} strokeWidth={1.8} />
			</span>
			<div class="min-w-0">
				<p class="font-editorial truncate text-base leading-tight font-semibold text-[var(--fg)]">
					Lv. {g.level} · {g.level_title}
				</p>
				<p class="font-data text-[11px] text-[var(--fg-muted)]">
					{g.total_xp} / {g.next_level_xp} XP
				</p>
			</div>
		</div>
	</div>
{/if}
