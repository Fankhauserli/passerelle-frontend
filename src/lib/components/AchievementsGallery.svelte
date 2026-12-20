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
	import ProgressBar from './ProgressBar.svelte';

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

<section class="bg-[var(--surface-sunken)] p-5 sm:p-6">
	<div class="mb-2 flex flex-wrap items-baseline justify-between gap-2">
		<div>
			<p class="font-data text-[10px] tracking-[0.06em] text-[var(--accent-2)] uppercase">
				Meilensteine
			</p>
			<h3 class="font-editorial mt-1 text-2xl leading-tight font-semibold text-[var(--fg)]">
				Akademische Abzeichen
			</h3>
		</div>
		<span class="font-data text-[11px] text-[var(--fg-secondary)]">
			{unlockedCount} / {achievements.length} freigeschaltet
		</span>
	</div>

	<div class="mt-3 grid gap-x-8 sm:grid-cols-2 xl:grid-cols-3">
		{#each achievements as ach (ach.id)}
			{@const Icon = iconFor(ach.icon)}
			{@const pct =
				ach.target > 0 ? Math.min(100, Math.round((ach.progress / ach.target) * 100)) : 0}
			<article class="flex items-start gap-3 border-t border-[var(--border)] py-3.5">
				<span
					class={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center ${
						ach.unlocked
							? 'bg-[var(--accent)] text-[var(--accent-fg)]'
							: 'bg-[var(--surface)] text-[var(--fg-muted)]'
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
						<h4
							class={`truncate text-xs font-semibold ${
								ach.unlocked ? 'text-[var(--fg)]' : 'text-[var(--fg-secondary)]'
							}`}
						>
							{ach.title}
						</h4>
						<span class="font-data shrink-0 text-[10px] text-[var(--fg-secondary)]">
							{Math.min(ach.progress, ach.target)}/{ach.target}
						</span>
					</div>
					<p class="mt-0.5 text-[11px] leading-snug text-[var(--fg-secondary)]">
						{ach.description}
					</p>
					<div class="mt-2">
						<ProgressBar
							value={pct}
							max={100}
							height={2}
							color={ach.unlocked ? 'var(--accent-2)' : 'var(--border-strong)'}
							label={`${ach.title} Fortschritt`}
						/>
					</div>
				</div>
			</article>
		{/each}
	</div>
</section>
