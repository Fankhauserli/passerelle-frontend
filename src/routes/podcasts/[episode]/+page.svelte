<script lang="ts">
	import '$lib/components/der-faden-editorial.css';
	import { page } from '$app/state';
	import { AlertCircle, Pause, Play, RefreshCw, Search } from '@lucide/svelte';
	import { api } from '$lib/api/endpoints';
	import { cleanChapterTitle, cleanPodcastTitle } from '$lib/domain/format';
	import { formatDuration } from '$lib/domain/countdown';
	import { getSubjectMeta } from '$lib/domain/subjects';
	import type { PodcastDetail } from '$lib/types';
	import { playerStore } from '$lib/stores/player.svelte';

	let episode = $state<PodcastDetail | null>(null);
	let loading = $state(true);
	let errorMsg = $state<string | null>(null);
	let transcriptQuery = $state('');
	let highlightedTurn = $state<number | null>(null);
	let chapterTitles = $state<Record<string, string>>({});

	async function loadChapterTitles() {
		try {
			const list = await api.subjects();
			const map: Record<string, string> = {};
			for (const s of list) {
				for (const c of s.chapters ?? []) {
					map[c.slug] = cleanChapterTitle(c.title, c.slug).title;
				}
			}
			chapterTitles = map;
		} catch {
			// Optional polish: covered chapters fall back to slug-derived titles.
		}
	}

	const cleanedEp = $derived(
		episode ? cleanPodcastTitle(episode.episode_code, episode.title) : null
	);
	const subjectMeta = $derived(episode ? getSubjectMeta(episode.subject_slug) : undefined);

	const slug = $derived(page.params.episode || '');
	const isCurrent = $derived(episode !== null && playerStore.track?.slug === episode.slug);
	const isPlaying = $derived(isCurrent && playerStore.playing);
	const pos = $derived(episode?.progress?.position_seconds ?? 0);
	const dur = $derived(episode?.duration_seconds ?? episode?.progress?.duration_seconds ?? 0);
	const pct = $derived(dur > 0 ? Math.min(100, Math.round((pos / dur) * 100)) : 0);

	const filteredTurns = $derived.by(() => {
		if (!episode) return [];
		const q = transcriptQuery.trim().toLowerCase();
		if (!q) return episode.transcript;
		return episode.transcript.filter((t) => t.text.toLowerCase().includes(q));
	});

	function speakerName(raw: string): string {
		const upper = raw.toUpperCase();
		if (upper === 'LINA') return 'Lina';
		if (upper === 'ALEX') return 'Alex';
		return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
	}

	async function load(s: string) {
		if (!s) return;
		loading = true;
		errorMsg = null;
		try {
			episode = await api.podcast(s);
		} catch (err) {
			errorMsg = err instanceof Error ? err.message : 'Episode konnte nicht geladen werden.';
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		void load(slug);
		void loadChapterTitles();
	});

	function togglePlay() {
		if (!episode) return;
		if (isCurrent) {
			playerStore.togglePlay();
			return;
		}
		const cleaned = cleanedEp ?? cleanPodcastTitle(episode.episode_code, episode.title);
		void playerStore.loadAndPlay(
			{
				slug: episode.slug,
				episodeCode: cleaned.code,
				title: cleaned.title,
				audioUrl: episode.audio_url,
				subjectSlug: episode.subject_slug
			},
			episode.progress?.position_seconds ?? 0
		);
	}
</script>

<div class="df-page pe-page">
	{#if loading}
		<div class="pe-loading">
			<div class="pe-skel pe-skel-rail" aria-hidden="true"></div>
			<div class="pe-skel pe-skel-main" aria-hidden="true"></div>
		</div>
	{:else if errorMsg}
		<div class="pe-error-shell">
			<nav class="pe-crumb" aria-label="Breadcrumb">
				<a href="/podcasts">Podcasts</a>
				<span aria-hidden="true">/</span>
				<span>{slug}</span>
			</nav>
			<div class="df-error" role="alert">
				<AlertCircle size={18} strokeWidth={1.7} class="df-error-icon" aria-hidden="true" />
				<div>
					<p class="df-error-title">Episode konnte nicht geladen werden</p>
					<p class="df-error-text">{errorMsg}</p>
					<button type="button" class="df-btn df-btn-secondary" onclick={() => load(slug)}>
						<RefreshCw size={14} strokeWidth={1.7} aria-hidden="true" />
						Erneut versuchen
					</button>
				</div>
			</div>
		</div>
	{:else if episode}
		<div class="pe-spread">
			<aside class="pe-rail" aria-labelledby="pe-title">
				<nav class="pe-crumb" aria-label="Breadcrumb">
					<a href="/podcasts">Podcasts</a>
					<span aria-hidden="true">/</span>
					<span>{episode.episode_code}</span>
				</nav>

				<header class="pe-head">
					<p class="df-kicker pe-kicker">
						Episode · {episode.episode_code}
						{#if subjectMeta}
							· <span class={`pe-subject df-subj df-subj-${episode.subject_slug ?? ''}`}>
								{subjectMeta.name}
							</span>
						{/if}
					</p>
					<h1 id="pe-title" class="pe-title">{cleanedEp?.title ?? episode.title}</h1>
					<p class="pe-meta">
						{episode.turn_count} Beiträge · {episode.word_count} Wörter
						{#if dur > 0}· {formatDuration(dur)}{/if}
					</p>

					<!-- Audio player call-to-action -->
					<div class="pe-player">
						<p class="df-kicker pe-player-kicker">
							{isPlaying ? 'Läuft gerade' : pos > 0 ? 'Weiterhören' : 'Jetzt anhören'}
						</p>
						<button type="button" class="df-btn df-btn-primary pe-play" onclick={togglePlay}>
							{#if isPlaying}
								<Pause size={17} strokeWidth={2} aria-hidden="true" /> Pausieren
							{:else}
								<Play size={17} strokeWidth={2} aria-hidden="true" />
								{pos > 0 ? 'Fortsetzen' : 'Episode abspielen'}
							{/if}
						</button>

						{#if pos > 0 && dur > 0}
							<div class="pe-progress-block">
								<div
									class="df-progress pe-progress"
									role="progressbar"
									aria-label="Hörfortschritt"
									aria-valuemin={0}
									aria-valuemax={100}
									aria-valuenow={pct}
								>
									<span style={`transform: scaleX(${(pct / 100).toFixed(4)})`}></span>
								</div>
								<p class="pe-progress-meta">
									<b>{pct}%</b> gehört · {formatDuration(pos)} von {formatDuration(dur)}
								</p>
							</div>
						{/if}
					</div>

					{#if episode.covered_chapters.length > 0}
						<section class="pe-chapters" aria-labelledby="pe-chapters-heading">
							<h2 id="pe-chapters-heading" class="pe-chapters-lab">Behandelte Kapitel</h2>
							<ul class="pe-chapter-list">
								{#each episode.covered_chapters as ch (ch)}
									<li>
										<a href={`/kapitel/${encodeURIComponent(ch)}`} class="pe-chapter-link">
											<span class="pe-chapter-title">
												{chapterTitles[ch] ?? cleanChapterTitle(ch).title}
											</span>
											<span class="pe-chapter-arrow" aria-hidden="true">→</span>
										</a>
									</li>
								{/each}
							</ul>
						</section>
					{/if}

					<p class="pe-back"><a href="/podcasts">← Alle Podcasts</a></p>
				</header>
			</aside>

			<section class="pe-main" aria-labelledby="pe-transcript-heading">
				<div class="pe-transcript-head">
					<div class="pe-transcript-intro">
						<p class="df-kicker pe-transcript-kicker">Hörtext zum Nachlesen</p>
						<h2 id="pe-transcript-heading" class="pe-transcript-title">
							Transkript (Lina &amp; Alex)
						</h2>
						<p class="pe-transcript-count">
							{filteredTurns.length} von {episode.transcript.length} Beiträgen
							{#if transcriptQuery.trim()}
								· gefiltert nach «{transcriptQuery.trim()}»
							{/if}
						</p>
					</div>
					<div class="pe-search">
						<span class="pe-search-icon" aria-hidden="true">
							<Search size={15} strokeWidth={1.7} />
						</span>
						<input
							type="search"
							bind:value={transcriptQuery}
							placeholder="Im Transkript suchen…"
							aria-label="Im Transkript suchen"
							class="df-input pe-search-input"
						/>
					</div>
				</div>

				{#if filteredTurns.length === 0}
					<div class="pe-empty">
						<p>Keine Beiträge für «{transcriptQuery.trim()}» gefunden.</p>
						<button
							type="button"
							class="df-btn df-btn-secondary"
							onclick={() => (transcriptQuery = '')}
						>
							Suche zurücksetzen
						</button>
					</div>
				{:else}
					<ol class="pe-turns" aria-label="Transkript">
						{#each filteredTurns as turn, idx (idx)}
							{@const isLina = turn.speaker.toUpperCase() === 'LINA'}
							{@const highlighted = highlightedTurn === idx}
							<li>
								<button
									type="button"
									aria-pressed={highlighted}
									class="pe-turn"
									class:is-lina={isLina}
									class:is-alex={!isLina}
									class:is-highlighted={highlighted}
									onclick={() => (highlightedTurn = highlighted ? null : idx)}
								>
									<span class="pe-speaker">{speakerName(turn.speaker)}</span>
									<span class="pe-turn-text">{turn.text}</span>
								</button>
							</li>
						{/each}
					</ol>
				{/if}
			</section>
		</div>
	{/if}
</div>

<style>
	.pe-page {
		min-height: calc(100vh - var(--topbar-h, 76px));
		background: var(--df-paper);
	}

	.pe-loading {
		display: grid;
		grid-template-columns: minmax(320px, 35vw) minmax(0, 1fr);
		min-height: calc(100vh - var(--topbar-h, 76px));
	}

	.pe-skel {
		background: var(--df-sunken);
		animation: pe-pulse 1.6s ease-in-out infinite;
	}

	.pe-skel-rail {
		margin: 32px;
	}

	.pe-skel-main {
		margin: 32px clamp(24px, 3.8vw, 68px);
	}

	@keyframes pe-pulse {
		50% {
			opacity: 0.45;
		}
	}

	.pe-error-shell {
		min-height: calc(100vh - var(--topbar-h, 76px));
		padding: 30px clamp(20px, 3.6vw, 64px) 48px;
		background: var(--df-paper);
	}

	.pe-spread {
		display: grid;
		grid-template-columns: minmax(320px, 35vw) minmax(0, 1fr);
		min-height: calc(100vh - var(--topbar-h, 76px));
	}

	.pe-rail {
		min-width: 0;
		padding: 34px clamp(22px, 3.4vw, 56px) 40px;
		background: var(--df-bg);
	}

	.pe-crumb {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
		margin-bottom: 26px;
		color: var(--df-muted);
		font-family: var(--df-mono);
		font-size: 9.5px;
		letter-spacing: 0.02em;
	}

	.pe-crumb a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		margin: -12px 0;
		color: var(--df-fg2);
		text-decoration: none;
	}

	.pe-crumb a:hover {
		color: var(--df-fg);
	}

	.pe-crumb span[aria-hidden='true'] {
		color: var(--df-border-strong);
	}

	.pe-kicker {
		margin-bottom: 8px;
	}

	.pe-subject {
		font-weight: 500;
	}

	.pe-title {
		margin: 0 0 10px;
		color: var(--df-fg);
		font-family: var(--df-serif);
		font-size: clamp(34px, 3.4vw, 54px);
		font-weight: 540;
		line-height: 0.98;
		letter-spacing: -0.035em;
		overflow-wrap: anywhere;
	}

	.pe-meta {
		margin: 0 0 20px;
		color: var(--df-muted);
		font-family: var(--df-mono);
		font-size: 9.5px;
		letter-spacing: 0.02em;
		line-height: 1.7;
	}

	.pe-player {
		padding: 16px 18px 18px;
		margin-bottom: 24px;
		border-radius: 2px;
		background: var(--df-sunken);
	}

	.pe-player-kicker {
		margin-bottom: 8px;
		color: var(--df-fg2);
	}

	.pe-play {
		width: 100%;
	}

	.pe-progress-block {
		margin-top: 12px;
	}

	.pe-progress {
		height: 3px;
		margin-bottom: 5px;
		background: var(--df-border);
	}

	.pe-progress-meta {
		margin: 0;
		color: var(--df-fg2);
		font-family: var(--df-mono);
		font-size: 9.5px;
		line-height: 1.6;
	}

	.pe-progress-meta b {
		color: var(--df-fg);
		font-weight: 600;
	}

	.pe-chapters {
		margin-bottom: 20px;
	}

	.pe-chapters-lab {
		margin: 0 0 4px;
		color: var(--df-muted);
		font-family: var(--df-mono);
		font-size: 9.5px;
		font-weight: 500;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}

	.pe-chapter-list {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.pe-chapter-link {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 12px;
		min-height: 44px;
		padding: 10px 0;
		color: var(--df-fg);
		font-family: var(--df-serif);
		font-size: 17px;
		font-weight: 500;
		letter-spacing: -0.01em;
		line-height: 1.25;
		text-decoration: none;
	}

	.pe-chapter-link:hover {
		color: var(--df-accent-2);
	}

	.pe-chapter-arrow {
		flex-shrink: 0;
		color: var(--df-accent-2);
		font-family: var(--df-mono);
		font-size: 12px;
	}

	.pe-back {
		margin: 0;
		font-family: var(--df-serif);
		font-size: 15px;
		font-style: italic;
	}

	.pe-back a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: var(--df-fg2);
		text-decoration: none;
	}

	.pe-back a:hover {
		color: var(--df-fg);
	}

	.pe-main {
		--pe-turn-bleed: 16px;
		min-width: 0;
		padding: 34px clamp(24px, 3.8vw, 68px) 56px;
		background: var(--df-paper);
	}

	.pe-transcript-head {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: 12px 20px;
		margin-bottom: 16px;
	}

	.pe-transcript-intro {
		min-width: 0;
	}

	.pe-transcript-kicker {
		margin-bottom: 5px;
	}

	.pe-transcript-title {
		margin: 0 0 4px;
		color: var(--df-fg);
		font-family: var(--df-serif);
		font-size: clamp(27px, 2.6vw, 38px);
		font-weight: 520;
		line-height: 1.05;
		letter-spacing: -0.025em;
	}

	.pe-transcript-count {
		margin: 0;
		color: var(--df-muted);
		font-family: var(--df-mono);
		font-size: 9.5px;
		line-height: 1.6;
	}

	.pe-search {
		position: relative;
		flex-shrink: 0;
		width: min(100%, 280px);
	}

	.pe-search-icon {
		position: absolute;
		top: 50%;
		left: 11px;
		display: inline-flex;
		align-items: center;
		color: var(--df-muted);
		pointer-events: none;
		transform: translateY(-50%);
	}

	.pe-search-input {
		padding-left: 34px;
	}

	.pe-turns {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.pe-turn {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 4px;
		width: calc(100% + 2 * var(--pe-turn-bleed));
		margin: 0 calc(-1 * var(--pe-turn-bleed));
		padding: 14px var(--pe-turn-bleed);
		border: 0;
		border-radius: 2px;
		background: transparent;
		color: var(--df-fg);
		text-align: left;
		cursor: pointer;
		transition: background-color 140ms ease;
	}

	.pe-turn:hover {
		background: var(--df-elevated);
	}

	.pe-turn.is-highlighted.is-lina {
		background: var(--df-accent-soft);
	}

	.pe-turn.is-highlighted.is-alex {
		background: var(--df-info-soft);
	}

	.pe-speaker {
		font-family: var(--df-mono);
		font-size: 9.5px;
		font-weight: 600;
		letter-spacing: 0.05em;
		line-height: 1.5;
		text-transform: uppercase;
	}

	.pe-turn.is-lina .pe-speaker {
		color: var(--df-accent-2);
	}

	.pe-turn.is-alex .pe-speaker {
		color: var(--df-info);
	}

	.pe-turn.is-highlighted .pe-speaker {
		color: var(--df-fg);
	}

	.pe-turn-text {
		max-width: 72ch;
		color: var(--df-fg);
		font-family: var(--df-serif);
		font-size: clamp(17px, 1.35vw, 19.5px);
		font-weight: 400;
		line-height: 1.56;
	}

	.pe-empty {
		padding: 34px 0;
		color: var(--df-fg2);
	}

	.pe-empty p {
		margin: 0 0 12px;
		font-family: var(--df-serif);
		font-size: 19px;
		font-style: italic;
	}

	@media (max-width: 980px) {
		.pe-loading,
		.pe-spread {
			grid-template-columns: minmax(0, 1fr);
		}

		.pe-skel-rail,
		.pe-skel-main {
			margin: 20px;
		}

		.pe-rail {
			padding: 24px 20px 26px;
		}

		.pe-crumb {
			margin-bottom: 18px;
		}

		.pe-title {
			font-size: clamp(34px, 10vw, 46px);
		}

		.pe-main {
			--pe-turn-bleed: 14px;
			padding: 26px 20px 40px;
		}

		.pe-transcript-title {
			font-size: 27px;
		}

		.pe-search {
			width: 100%;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.pe-skel {
			animation: none;
		}
	}
</style>
