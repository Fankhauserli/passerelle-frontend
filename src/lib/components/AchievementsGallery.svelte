<script lang="ts">
	import {
		Award,
		BookOpen,
		Box,
		Compass,
		Flame,
		GraduationCap,
		Headphones,
		Layers,
		Lock,
		PenTool,
		ShieldCheck,
		Target,
		Timer
	} from '@lucide/svelte';
	import type { AchievementItem } from '$lib/types';

	let {
		achievements
	}: {
		achievements: AchievementItem[];
	} = $props();

	const unlockedCount = $derived(achievements.filter((a) => a.unlocked).length);

	function iconFor(name: string) {
		switch (name) {
			case 'flame':
				return Flame;
			case 'target':
				return Target;
			case 'box':
				return Box;
			case 'headphones':
				return Headphones;
			case 'shield':
				return ShieldCheck;
			case 'award':
				return Award;
			case 'pen':
				return PenTool;
			case 'layers':
				return Layers;
			case 'timer':
				return Timer;
			case 'book':
				return BookOpen;
			case 'graduation':
				return GraduationCap;
			default:
				return Compass;
		}
	}
</script>

<section class="border border-[var(--border)] bg-[var(--surface-elevated)] p-4">
	<div class="mb-3 flex flex-wrap items-baseline justify-between gap-2">
		<h3 class="font-editorial text-base font-semibold text-[var(--fg)]">Akademische Abzeichen</h3>
		<span class="font-data text-[11px] text-[var(--fg-muted)]">
			{unlockedCount} / {achievements.length} freigeschaltet
		</span>
	</div>

	<div class="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
		{#each achievements as ach (ach.id)}
			{@const Icon = iconFor(ach.icon)}
			{@const pct =
				ach.target > 0 ? Math.min(100, Math.round((ach.progress / ach.target) * 100)) : 0}
			<article
				class={`flex items-start gap-2.5 border p-3 transition-colors ${
					ach.unlocked
						? 'border-[var(--accent)]/45 bg-[var(--accent-soft)]/35'
						: 'border-[var(--border)] bg-[var(--surface)]/70 opacity-85'
				}`}
			>
				<span
					class={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] border ${
						ach.unlocked
							? 'border-[var(--accent)]/50 bg-[var(--accent)] text-[var(--solid-fg)]'
							: 'border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--fg-muted)]'
					}`}
				>
					{#if ach.unlocked}
						<Icon size={15} strokeWidth={1.9} />
					{:else}
						<Lock size={13} strokeWidth={1.8} />
					{/if}
				</span>
				<div class="min-w-0 flex-1">
					<div class="flex items-baseline justify-between gap-2">
						<h4 class="truncate text-xs font-semibold text-[var(--fg)]">{ach.title}</h4>
						<span class="font-data shrink-0 text-[10px] text-[var(--fg-muted)]">
							{Math.min(ach.progress, ach.target)}/{ach.target}
						</span>
					</div>
					<p class="mt-0.5 text-[11px] leading-snug text-[var(--fg-secondary)]">
						{ach.description}
					</p>
					<div class="mt-1.5 h-1 w-full overflow-hidden rounded-[1px] bg-[var(--surface-sunken)]">
						<div
							class="h-full origin-left transition-transform duration-300"
							style={`transform: scaleX(${(pct / 100).toFixed(4)}); background-color: ${ach.unlocked ? 'var(--accent)' : 'var(--border-strong)'};`}
						></div>
					</div>
				</div>
			</article>
		{/each}
	</div>
</section>
