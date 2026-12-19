<script lang="ts">
	import { Pause, Play, RotateCcw, RotateCw, X } from '@lucide/svelte';
	import { playerStore } from '$lib/stores/player.svelte';
	import { formatDuration } from '$lib/domain/countdown';
	import SubjectMark from './SubjectMark.svelte';

	const speeds = [0.75, 1, 1.25, 1.5, 1.75, 2];

	function cycleSpeed() {
		const idx = speeds.indexOf(playerStore.playbackRate);
		const next = speeds[(idx + 1) % speeds.length];
		playerStore.setRate(next);
	}
</script>

{#if playerStore.track}
	{@const progressPct =
		playerStore.duration > 0
			? Math.min(100, (playerStore.currentTime / playerStore.duration) * 100)
			: 0}
	<aside
		class="fixed right-0 bottom-[calc(var(--mobile-tabs-h)+env(safe-area-inset-bottom))] left-0 z-30 border-t border-[var(--border-strong)] bg-[var(--surface-elevated)] md:bottom-0 md:left-[var(--rail-left)]"
		aria-label="Podcast-Player"
	>
		<!-- Hairline Scrubber -->
		<div class="relative h-1.5 w-full bg-[var(--surface-sunken)]">
			<div class="h-full bg-[var(--accent)]" style={`width: ${progressPct}%;`}></div>
			<input
				type="range"
				min={0}
				max={Math.max(1, Math.floor(playerStore.duration || 1))}
				value={Math.floor(playerStore.currentTime)}
				aria-label="Wiedergabeposition"
				class="absolute inset-0 -top-1.5 h-4 w-full cursor-pointer opacity-0"
				oninput={(e) => playerStore.seekTo(Number((e.currentTarget as HTMLInputElement).value))}
			/>
		</div>

		<div class="flex h-[60px] items-center justify-between gap-3 px-3 md:px-5">
			<a
				href={`/podcasts/${encodeURIComponent(playerStore.track.slug)}`}
				class="flex min-w-0 flex-1 items-center gap-2.5 text-left hover:opacity-85"
			>
				<SubjectMark slug={playerStore.track.subjectSlug} size="sm" />
				<div class="min-w-0">
					<div class="flex items-center gap-1.5">
						<span class="font-data text-[11px] font-semibold text-[var(--accent)]">
							{playerStore.track.episodeCode}
						</span>
						<span class="truncate text-sm font-medium text-[var(--fg)]">
							{playerStore.track.title}
						</span>
					</div>
					<div class="font-data text-[11px] text-[var(--fg-muted)]">
						{formatDuration(playerStore.currentTime)} / {formatDuration(playerStore.duration)}
						{#if playerStore.error}
							<span class="ml-2 text-[var(--danger)]">{playerStore.error}</span>
						{/if}
					</div>
				</div>
			</a>

			<div class="flex shrink-0 items-center gap-1 md:gap-2">
				<button
					type="button"
					class="touch-target inline-flex h-9 w-9 items-center justify-center rounded-[2px] text-[var(--fg-secondary)] hover:bg-[var(--surface)] hover:text-[var(--fg)]"
					aria-label="15 Sekunden zurück"
					onclick={() => playerStore.skipBy(-15)}
				>
					<RotateCcw size={16} strokeWidth={1.7} />
				</button>

				<button
					type="button"
					class="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
					aria-label={playerStore.playing ? 'Pause' : 'Abspielen'}
					onclick={() => playerStore.togglePlay()}
				>
					{#if playerStore.playing}
						<Pause size={18} strokeWidth={2} />
					{:else}
						<Play size={18} strokeWidth={2} class="ml-0.5" />
					{/if}
				</button>

				<button
					type="button"
					class="touch-target inline-flex h-9 w-9 items-center justify-center rounded-[2px] text-[var(--fg-secondary)] hover:bg-[var(--surface)] hover:text-[var(--fg)]"
					aria-label="15 Sekunden vor"
					onclick={() => playerStore.skipBy(15)}
				>
					<RotateCw size={16} strokeWidth={1.7} />
				</button>

				<button
					type="button"
					class="font-data hidden h-8 min-w-[48px] items-center justify-center rounded-[2px] border border-[var(--border-strong)] px-1.5 text-xs font-medium text-[var(--fg)] hover:bg-[var(--surface)] sm:inline-flex"
					aria-label="Wiedergabegeschwindigkeit ändern"
					onclick={cycleSpeed}
				>
					{playerStore.playbackRate.toFixed(2).replace(/\.00$/, '')}×
				</button>

				<button
					type="button"
					class="inline-flex h-8 w-8 items-center justify-center rounded-[2px] text-[var(--fg-muted)] hover:bg-[var(--surface)] hover:text-[var(--fg)]"
					aria-label="Player schliessen"
					onclick={() => playerStore.close()}
				>
					<X size={16} strokeWidth={1.7} />
				</button>
			</div>
		</div>
	</aside>
{/if}
