<script lang="ts">
	import '$lib/components/der-faden-editorial.css';
	import { AlertCircle, ArrowRight, Check, Pause, Play, RefreshCw } from '@lucide/svelte';
	import { api } from '$lib/api/endpoints';
	import { cleanPodcastTitle } from '$lib/domain/format';
	import { SUBJECTS, getSubjectMeta } from '$lib/domain/subjects';
	import { formatDuration } from '$lib/domain/countdown';
	import type { PodcastSummary } from '$lib/types';
	import { playerStore } from '$lib/stores/player.svelte';

	let episodes = $state<PodcastSummary[]>([]);
	let loading = $state(true);
	let errorMsg = $state<string | null>(null);
	let subjectFilter = $state('');

	const filtered = $derived(
		subjectFilter ? episodes.filter((e) => e.subject_slug === subjectFilter) : episodes
	);

	const totalMinutes = $derived(
		Math.round(episodes.reduce((sum, e) => sum + (e.duration_seconds ?? 0), 0) / 60)
	);

	function subjectName(slug: string | null | undefined): string {
		return getSubjectMeta(slug)?.name ?? 'Podcast';
	}

	async function load() {
		loading = true;
		errorMsg = null;
		try {
			episodes = await api.podcasts();
		} catch (err) {
			errorMsg = err instanceof Error ? err.message : 'Podcasts konnten nicht geladen werden.';
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		void load();
	});

	function toggleEpisode(ep: PodcastSummary) {
		if (playerStore.track?.slug === ep.slug) {
			playerStore.togglePlay();
			return;
		}
		const cleaned = cleanPodcastTitle(ep.episode_code, ep.title);
		void playerStore.loadAndPlay(
			{
				slug: ep.slug,
				episodeCode: cleaned.code,
				title: cleaned.title,
				audioUrl: ep.audio_url,
				subjectSlug: ep.subject_slug
			},
			ep.progress?.position_seconds ?? 0
		);
	}
</script>

<div class="df-page pd-page">
	<div class="pd-spread">
		<section class="pd-intro" aria-labelledby="pd-title">
			<p class="df-kicker pd-kicker">Werkstatt · Hören unterwegs</p>
			<h1 id="pd-title" class="pd-title" aria-label="Lernpodcasts">
				<span class="pd-title-line">Lern</span><em>podcasts<span aria-hidden="true">.</span></em>
			</h1>
			<p class="pd-lede">
				{episodes.length} Episoden mit Lina &amp; Alex · inkl. durchsuchbarem Transkript
			</p>

			{#if totalMinutes > 0}
				<div class="pd-total">
					<p class="pd-total-lab">Gesamtspielzeit</p>
					<p class="pd-total-val">
						{Math.floor(totalMinutes / 60)}<small> h </small>{totalMinutes % 60}<small> min</small>
					</p>
				</div>
			{/if}

			<div class="pd-filter-block">
				<p class="pd-filter-lab">Nach Fach filtern</p>
				<div class="pd-filters" role="group" aria-label="Nach Fach filtern">
					<button
						type="button"
						aria-pressed={subjectFilter === ''}
						class="pd-filter"
						class:is-active={subjectFilter === ''}
						onclick={() => (subjectFilter = '')}
					>
						<span class="pd-filter-name">Alle</span>
						<span class="pd-filter-count">({episodes.length})</span>
					</button>
					{#each SUBJECTS as s (s.slug)}
						{@const count = episodes.filter((e) => e.subject_slug === s.slug).length}
						{#if count > 0}
							<button
								type="button"
								aria-pressed={subjectFilter === s.slug}
								class="pd-filter"
								class:is-active={subjectFilter === s.slug}
								onclick={() => (subjectFilter = s.slug)}
							>
								<span class={`pd-filter-code df-subj df-subj-${s.slug}`} aria-hidden="true">
									{s.short}
								</span>
								<span class="pd-filter-name">{s.name}</span>
								<span class="pd-filter-count">({count})</span>
							</button>
						{/if}
					{/each}
				</div>
			</div>

			<div class="pd-intro-foot">
				<p>Transkripte sind durchsuchbar · dein Hörfortschritt wird automatisch gespeichert.</p>
			</div>
		</section>

		<section class="pd-main" aria-labelledby="pd-list-title">
			<header class="pd-main-head">
				<div class="pd-main-head-row">
					<span class="df-mono pd-main-kicker">Der Podcast-Atlas</span>
					<span class="df-mono pd-main-meta">
						{filtered.length} von {episodes.length} Episoden
					</span>
				</div>
				<h2 id="pd-list-title" class="pd-main-title">Gespräche, die <em>bleiben.</em></h2>
				<p class="pd-main-sub">
					Lina &amp; Alex führen durch jedes Kapitel — höre unterwegs und lies im Transkript nach.
				</p>
			</header>

			{#if loading}
				<div class="pd-skeleton" aria-hidden="true">
					{#each [1, 2, 3, 4] as n (n)}
						<div class="pd-skeleton-row"></div>
					{/each}
				</div>
			{:else if errorMsg}
				<div class="df-error" role="alert">
					<AlertCircle size={18} strokeWidth={1.7} class="df-error-icon" aria-hidden="true" />
					<div>
						<p class="df-error-title">Podcasts konnten nicht geladen werden</p>
						<p class="df-error-text">{errorMsg}</p>
						<button type="button" class="df-btn df-btn-secondary" onclick={load}>
							<RefreshCw size={14} strokeWidth={1.7} aria-hidden="true" />
							Erneut versuchen
						</button>
					</div>
				</div>
			{:else if filtered.length === 0}
				<p class="pd-empty">Keine Episoden in diesem Fach.</p>
			{:else}
				<ul class="pd-list" aria-label="Podcast-Episoden">
					{#each filtered as ep (ep.slug)}
						{@const cleaned = cleanPodcastTitle(ep.episode_code, ep.title)}
						{@const isCurrent = playerStore.track?.slug === ep.slug}
						{@const isPlaying = isCurrent && playerStore.playing}
						{@const pos = ep.progress?.position_seconds ?? 0}
						{@const dur = ep.duration_seconds ?? ep.progress?.duration_seconds ?? 0}
						{@const completed = ep.progress?.completed ?? false}
						{@const pct = pos > 0 && dur > 0 ? Math.min(100, Math.round((pos / dur) * 100)) : 0}
						<li class="pd-ep" class:is-current={isCurrent}>
							<button
								type="button"
								class="pd-play"
								class:is-current={isCurrent}
								aria-label={isPlaying ? `${cleaned.code} pausieren` : `${cleaned.code} abspielen`}
								onclick={() => toggleEpisode(ep)}
							>
								{#if isPlaying}
									<Pause size={17} strokeWidth={2} aria-hidden="true" />
								{:else}
									<Play size={17} strokeWidth={2} aria-hidden="true" />
								{/if}
							</button>

							<div class="pd-ep-main">
								<div class="pd-ep-meta">
									<span class="df-mono pd-ep-code">{cleaned.code}</span>
									<span class={`pd-ep-subject df-subj df-subj-${ep.subject_slug ?? ''}`}>
										{subjectName(ep.subject_slug)}
									</span>
									{#if isPlaying}
										<span class="pd-ep-live">Läuft</span>
									{/if}
									{#if completed}
										<span class="pd-ep-done">
											<Check size={12} strokeWidth={2.2} aria-hidden="true" /> Gehört
										</span>
									{/if}
								</div>
								<h3 class="pd-ep-title">
									<a href={`/podcasts/${encodeURIComponent(ep.slug)}`}>{cleaned.title}</a>
								</h3>
								<div class="pd-ep-details">
									<span class="df-mono pd-ep-duration">{dur > 0 ? formatDuration(dur) : '–'}</span>
									<span>{ep.turn_count} Gesprächsbeiträge</span>
									{#if pos > 0 && dur > 0}
										<span class="pd-ep-progress">
											<span
												class="df-progress pd-ep-progress-bar"
												role="progressbar"
												aria-label={`Hörfortschritt ${cleaned.code}`}
												aria-valuemin={0}
												aria-valuemax={100}
												aria-valuenow={pct}
											>
												<span style={`transform: scaleX(${(pct / 100).toFixed(4)})`}></span>
											</span>
											<span class="df-mono pd-ep-pct">{pct}%</span>
										</span>
									{/if}
								</div>
							</div>

							<a href={`/podcasts/${encodeURIComponent(ep.slug)}`} class="pd-ep-transcript">
								<span>Transkript</span>
								<ArrowRight size={14} strokeWidth={1.8} aria-hidden="true" />
							</a>
						</li>
					{/each}
				</ul>
			{/if}
		</section>
	</div>
</div>

<style>
	.pd-page {
		min-height: calc(100vh - var(--topbar-h, 76px));
		background: var(--df-bg);
	}

	.pd-spread {
		display: grid;
		grid-template-columns: minmax(320px, 31vw) minmax(0, 1fr);
		min-height: calc(100vh - var(--topbar-h, 76px));
	}

	.pd-intro {
		display: flex;
		flex-direction: column;
		min-width: 0;
		padding: 44px clamp(24px, 3.4vw, 60px) 36px;
		background: var(--df-bg);
	}

	.pd-kicker {
		margin-bottom: 22px;
	}

	.pd-title {
		margin: 0 0 18px;
		color: var(--df-fg);
		font-family: var(--df-serif);
		font-size: clamp(46px, 5vw, 76px);
		font-weight: 520;
		line-height: 0.88;
		letter-spacing: -0.045em;
	}

	.pd-title-line,
	.pd-title em {
		display: block;
	}

	.pd-title em {
		font-weight: 420;
		font-style: italic;
	}

	.pd-lede {
		max-width: 34ch;
		margin: 0 0 26px;
		color: var(--df-fg2);
		font-family: var(--df-serif);
		font-size: clamp(17px, 1.5vw, 20px);
		line-height: 1.4;
	}

	.pd-total {
		margin-bottom: 26px;
	}

	.pd-total-lab {
		margin: 0 0 3px;
		color: var(--df-muted);
		font-family: var(--df-mono);
		font-size: 9.5px;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}

	.pd-total-val {
		margin: 0;
		color: var(--df-fg);
		font-family: var(--df-serif);
		font-size: 34px;
		font-weight: 560;
		line-height: 1;
		letter-spacing: -0.03em;
		font-variant-numeric: tabular-nums;
	}

	.pd-total-val small {
		color: var(--df-fg2);
		font-family: var(--df-sans);
		font-size: 13px;
		font-weight: 500;
		letter-spacing: 0;
	}

	.pd-filter-block {
		margin-bottom: 8px;
	}

	.pd-filter-lab {
		margin: 0 0 4px;
		color: var(--df-muted);
		font-family: var(--df-mono);
		font-size: 9.5px;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}

	.pd-filters {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 2px;
		margin: 0 -10px;
	}

	.pd-filter {
		display: inline-flex;
		align-items: baseline;
		gap: 8px;
		min-height: 44px;
		padding: 8px 10px;
		border: 0;
		border-radius: 2px;
		background: transparent;
		color: var(--df-fg2);
		font-family: var(--df-sans);
		font-size: 13.5px;
		font-weight: 500;
		text-align: left;
		cursor: pointer;
		transition:
			background-color 140ms ease,
			color 140ms ease;
	}

	.pd-filter:hover {
		background: var(--df-elevated);
		color: var(--df-fg);
	}

	.pd-filter.is-active {
		background: var(--df-accent-soft);
		color: var(--df-fg);
		font-weight: 650;
	}

	.pd-filter.is-active .pd-filter-code {
		color: var(--df-fg);
	}

	.pd-filter-code {
		min-width: 18px;
		font-family: var(--df-mono);
		font-size: 10px;
		font-weight: 600;
		letter-spacing: 0.03em;
	}

	.pd-filter-count {
		color: var(--df-muted);
		font-family: var(--df-mono);
		font-size: 9.5px;
	}

	.pd-intro-foot {
		margin-top: auto;
		padding-top: 24px;
		color: var(--df-muted);
		font-family: var(--df-mono);
		font-size: 9.5px;
		line-height: 1.8;
	}

	.pd-intro-foot p {
		margin: 0;
	}

	.pd-main {
		min-width: 0;
		padding: 34px clamp(24px, 3.6vw, 64px) 44px;
		background: var(--df-paper);
	}

	.pd-main-head-row {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 6px 16px;
		margin-bottom: 8px;
	}

	.pd-main-kicker {
		color: var(--df-accent-2);
		font-size: 10px;
		letter-spacing: 0.05em;
		text-transform: uppercase;
	}

	.pd-main-meta {
		color: var(--df-muted);
		font-size: 9px;
		letter-spacing: 0.03em;
		text-transform: uppercase;
	}

	.pd-main-title {
		margin: 0 0 4px;
		color: var(--df-fg);
		font-family: var(--df-serif);
		font-size: clamp(28px, 2.7vw, 38px);
		font-weight: 480;
		line-height: 1.05;
		letter-spacing: -0.025em;
	}

	.pd-main-title em {
		color: var(--df-accent-2);
		font-style: italic;
	}

	.pd-main-sub {
		max-width: 58ch;
		margin: 0 0 18px;
		color: var(--df-fg2);
		font-family: var(--df-serif);
		font-size: 16px;
		font-style: italic;
	}

	.pd-list {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.pd-ep {
		display: flex;
		align-items: center;
		gap: 16px;
		margin: 0 -18px;
		padding: 14px 18px;
		transition: background-color 140ms ease;
	}

	.pd-ep:hover {
		background: var(--df-elevated);
	}

	.pd-ep.is-current {
		background: var(--df-sunken);
	}

	.pd-play {
		display: inline-flex;
		flex-shrink: 0;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 1px solid var(--df-border-strong);
		border-radius: 2px;
		background: var(--df-paper);
		color: var(--df-fg);
		cursor: pointer;
		transition:
			background-color 140ms ease,
			color 140ms ease,
			border-color 140ms ease;
	}

	.pd-play:hover {
		border-color: var(--df-accent);
		color: var(--df-accent);
	}

	.pd-play.is-current {
		border-color: var(--df-accent);
		background: var(--df-accent);
		color: var(--df-accent-fg);
	}

	.pd-play :global(svg) {
		margin-left: 2px;
	}

	.pd-ep-main {
		flex: 1;
		min-width: 0;
	}

	.pd-ep-meta {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 3px 8px;
		margin-bottom: 2px;
		font-family: var(--df-mono);
		font-size: 9.5px;
		letter-spacing: 0.04em;
		line-height: 1.5;
		text-transform: uppercase;
	}

	.pd-ep-code {
		color: var(--df-fg);
		font-weight: 600;
	}

	.pd-ep-subject {
		font-weight: 500;
	}

	.pd-ep-live {
		color: var(--df-accent-2);
		font-weight: 600;
	}

	.pd-ep.is-current .pd-ep-live {
		color: var(--df-fg);
	}

	.pd-ep-done {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		color: var(--df-success);
		font-weight: 600;
	}

	.pd-ep-title {
		margin: 0 0 5px;
		color: var(--df-fg);
		font-family: var(--df-serif);
		font-size: clamp(20px, 1.9vw, 25px);
		font-weight: 540;
		line-height: 1.12;
		letter-spacing: -0.02em;
	}

	.pd-ep-title a {
		display: inline-block;
		color: inherit;
		text-decoration: none;
	}

	.pd-ep-title a:hover {
		color: var(--df-accent-2);
	}

	.pd-ep-details {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px 14px;
		color: var(--df-fg2);
		font-size: 12px;
		line-height: 1.5;
	}

	.pd-ep-duration {
		color: var(--df-muted);
		font-size: 10px;
	}

	.pd-ep-progress {
		display: inline-flex;
		align-items: center;
		gap: 8px;
	}

	.pd-ep-progress-bar {
		display: inline-block;
		width: 90px;
		height: 3px;
	}

	.pd-ep-pct {
		color: var(--df-muted);
		font-size: 9.5px;
	}

	.pd-ep-transcript {
		display: none;
		flex-shrink: 0;
		align-items: center;
		gap: 6px;
		min-height: 44px;
		padding: 8px 4px;
		color: var(--df-fg2);
		font-family: var(--df-mono);
		font-size: 9.5px;
		letter-spacing: 0.03em;
		text-decoration: none;
		text-transform: uppercase;
	}

	.pd-ep-transcript:hover {
		color: var(--df-fg);
	}

	.pd-skeleton {
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding: 16px 0;
	}

	.pd-skeleton-row {
		height: 86px;
		background: var(--df-sunken);
		animation: pd-pulse 1.6s ease-in-out infinite;
	}

	@keyframes pd-pulse {
		50% {
			opacity: 0.45;
		}
	}

	.pd-empty {
		margin: 0;
		padding: 32px 0;
		color: var(--df-fg2);
		font-family: var(--df-serif);
		font-size: 20px;
		font-style: italic;
	}

	@media (min-width: 640px) {
		.pd-ep-transcript {
			display: inline-flex;
		}
	}

	@media (max-width: 980px) {
		.pd-spread {
			grid-template-columns: minmax(0, 1fr);
			min-height: 0;
		}

		.pd-intro {
			padding: 28px 20px 24px;
		}

		.pd-kicker {
			margin-bottom: 16px;
		}

		.pd-title {
			margin-bottom: 14px;
			font-size: clamp(46px, 14vw, 66px);
		}

		.pd-lede {
			margin-bottom: 20px;
			font-size: 18px;
		}

		.pd-total {
			margin-bottom: 20px;
		}

		.pd-filters {
			flex-direction: row;
			flex-wrap: wrap;
			gap: 2px 4px;
		}

		.pd-intro-foot {
			margin-top: 4px;
			padding-top: 14px;
		}

		.pd-main {
			padding: 28px 20px 34px;
		}

		.pd-main-title {
			font-size: 27px;
		}

		.pd-ep {
			margin: 0 -14px;
			padding: 13px 14px;
			gap: 12px;
		}

		.pd-ep-progress-bar {
			width: 64px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.pd-skeleton-row {
			animation: none;
		}
	}
</style>
