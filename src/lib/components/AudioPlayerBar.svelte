<script lang="ts">
	import { Pause, Play, RotateCcw, RotateCw, X } from '@lucide/svelte';
	import { playerStore } from '$lib/stores/player.svelte';
	import { formatDuration } from '$lib/domain/countdown';
	import { cleanPodcastTitle } from '$lib/domain/format';

	const speeds = [0.75, 1, 1.25, 1.5, 1.75, 2];

	function cycleSpeed() {
		const idx = speeds.indexOf(playerStore.playbackRate);
		const next = speeds[(idx + 1) % speeds.length];
		playerStore.setRate(next);
	}

	const cleanedTrack = $derived(
		playerStore.track
			? cleanPodcastTitle(playerStore.track.episodeCode, playerStore.track.title)
			: null
	);
</script>

{#if playerStore.track && cleanedTrack}
	{@const progressPct =
		playerStore.duration > 0
			? Math.min(100, (playerStore.currentTime / playerStore.duration) * 100)
			: 0}
	<aside class="df-player" aria-label="Podcast-Player">
		<!-- Custom scrubber / seek bar -->
		<div class="df-player-scrub">
			<div class="df-player-track" aria-hidden="true">
				<div
					class="df-player-fill"
					style={`transform: scaleX(${(progressPct / 100).toFixed(4)});`}
				></div>
			</div>
			<input
				type="range"
				min={0}
				max={Math.max(1, Math.floor(playerStore.duration || 1))}
				value={Math.floor(playerStore.currentTime)}
				aria-label="Wiedergabeposition"
				class="df-player-range"
				oninput={(e) => playerStore.seekTo(Number((e.currentTarget as HTMLInputElement).value))}
			/>
		</div>

		<div class="df-player-body">
			<a
				href={`/podcasts/${encodeURIComponent(playerStore.track.slug)}`}
				class="df-player-tracklink"
			>
				<span class="df-player-code">{cleanedTrack.code}</span>
				<span class="df-player-info">
					<span class="df-player-title">{cleanedTrack.title}</span>
					<span class="df-player-time">
						{formatDuration(playerStore.currentTime)} / {formatDuration(playerStore.duration)}
						{#if playerStore.error}
							<span class="df-player-error"> · {playerStore.error}</span>
						{/if}
					</span>
				</span>
			</a>

			<div class="df-player-controls">
				<button
					type="button"
					class="df-player-btn"
					aria-label="15 Sekunden zurück"
					onclick={() => playerStore.skipBy(-15)}
				>
					<RotateCcw size={16} strokeWidth={1.7} aria-hidden="true" />
				</button>

				<button
					type="button"
					class="df-player-btn df-player-play"
					aria-label={playerStore.playing ? 'Pause' : 'Abspielen'}
					onclick={() => playerStore.togglePlay()}
				>
					{#if playerStore.playing}
						<Pause size={18} strokeWidth={2} aria-hidden="true" />
					{:else}
						<Play size={18} strokeWidth={2} aria-hidden="true" />
					{/if}
				</button>

				<button
					type="button"
					class="df-player-btn"
					aria-label="15 Sekunden vor"
					onclick={() => playerStore.skipBy(15)}
				>
					<RotateCw size={16} strokeWidth={1.7} aria-hidden="true" />
				</button>

				<button
					type="button"
					class="df-player-btn df-player-speed"
					aria-label="Wiedergabegeschwindigkeit ändern"
					onclick={cycleSpeed}
				>
					{playerStore.playbackRate.toFixed(2).replace(/\.00$/, '')}×
				</button>

				<button
					type="button"
					class="df-player-btn df-player-close"
					aria-label="Player schliessen"
					onclick={() => playerStore.close()}
				>
					<X size={16} strokeWidth={1.7} aria-hidden="true" />
				</button>
			</div>
		</div>
	</aside>
{/if}

<style>
	.df-player {
		--pl-bg: #0e2d2b;
		--pl-fg: #f1ecdf;
		--pl-muted: #aec0b7;
		--pl-soft: #9db5aa;
		--pl-accent: #c7d8cf;
		--pl-accent-fg: #0e2d2b;
		--pl-track: rgba(241, 236, 223, 0.2);
		--pl-hover: rgba(241, 236, 223, 0.1);
		--pl-error: #d7e2dc;
		--pl-focus: #f1ecdf;

		position: fixed;
		right: 0;
		bottom: 0;
		left: 0;
		z-index: 30;
		padding-bottom: env(safe-area-inset-bottom);
		background: var(--pl-bg);
		color: var(--pl-fg);
		font-family:
			'Public Sans Variable',
			'Public Sans',
			ui-sans-serif,
			system-ui,
			-apple-system,
			sans-serif;
	}

	:global([data-theme='dark']) .df-player {
		--pl-bg: #173b36;
		--pl-fg: #f1ecdf;
		--pl-muted: #b6c8be;
		--pl-soft: #9db5aa;
		--pl-accent: #9fc9b8;
		--pl-accent-fg: #0b1715;
		--pl-track: rgba(241, 236, 223, 0.18);
		--pl-hover: rgba(241, 236, 223, 0.1);
		--pl-error: #d7e2dc;
		--pl-focus: #f1ecdf;
	}

	.df-player-scrub {
		position: relative;
		width: 100%;
		height: 4px;
	}

	.df-player-scrub:focus-within {
		outline: 2px solid var(--pl-focus);
		outline-offset: -2px;
	}

	.df-player-track {
		position: absolute;
		inset: 0;
		overflow: hidden;
		background: var(--pl-track);
	}

	.df-player-fill {
		width: 100%;
		height: 100%;
		background: var(--pl-accent);
		transform-origin: left center;
		transition: transform 120ms linear;
	}

	.df-player-range {
		position: absolute;
		top: -12px;
		right: 0;
		left: 0;
		width: 100%;
		height: 28px;
		margin: 0;
		padding: 0;
		opacity: 0;
		cursor: pointer;
	}

	.df-player-body {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		min-height: 60px;
		padding: 8px clamp(10px, 2vw, 24px);
	}

	.df-player-tracklink {
		display: flex;
		flex: 1;
		align-items: center;
		gap: 10px;
		min-width: 0;
		min-height: 44px;
		color: inherit;
		text-decoration: none;
	}

	.df-player-tracklink:hover .df-player-title {
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.df-player-tracklink:focus-visible {
		outline: 2px solid var(--pl-focus);
		outline-offset: 2px;
	}

	.df-player-code {
		flex-shrink: 0;
		color: var(--pl-accent);
		font-family:
			'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
		font-size: 10px;
		font-weight: 600;
		letter-spacing: 0.04em;
	}

	.df-player-info {
		display: flex;
		flex-direction: column;
		gap: 1px;
		min-width: 0;
	}

	.df-player-title {
		overflow: hidden;
		color: var(--pl-fg);
		font-family: 'Newsreader Variable', 'Newsreader', Georgia, 'Times New Roman', serif;
		font-size: 16px;
		font-weight: 500;
		line-height: 1.2;
		letter-spacing: -0.01em;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.df-player-time {
		overflow: hidden;
		color: var(--pl-muted);
		font-family:
			'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
		font-size: 10px;
		line-height: 1.4;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-variant-numeric: tabular-nums;
	}

	.df-player-error {
		color: var(--pl-error);
	}

	.df-player-controls {
		display: flex;
		flex-shrink: 0;
		align-items: center;
		gap: 2px;
	}

	.df-player-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 0;
		border-radius: 2px;
		background: transparent;
		color: var(--pl-muted);
		cursor: pointer;
		transition:
			background-color 140ms ease,
			color 140ms ease;
	}

	.df-player-btn:hover {
		background: var(--pl-hover);
		color: var(--pl-fg);
	}

	.df-player-btn:focus-visible {
		outline: 2px solid var(--pl-focus);
		outline-offset: -2px;
	}

	.df-player-play {
		margin: 0 4px;
		background: var(--pl-accent);
		color: var(--pl-accent-fg);
	}

	.df-player-play:hover {
		background: #f1ecdf;
		color: #0e2d2b;
	}

	:global([data-theme='dark']) .df-player-play:hover {
		color: #0b1715;
	}

	.df-player-speed {
		width: auto;
		min-width: 48px;
		padding: 0 8px;
		font-family:
			'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
		font-size: 11px;
		font-weight: 500;
	}

	.df-player-close {
		color: var(--pl-soft);
	}

	@media (pointer: coarse), (max-width: 767px) {
		.df-player-range {
			top: -20px;
			height: 44px;
		}
	}

	@media (max-width: 639px) {
		.df-player-speed {
			display: none;
		}

		.df-player-title {
			font-size: 15px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.df-player-fill {
			transition: none;
		}
	}
</style>
