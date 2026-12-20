<script lang="ts">
	import { page } from '$app/state';
	import { Pause, Play, Search } from '@lucide/svelte';
	import { api } from '$lib/api/endpoints';
	import { cleanChapterTitle, cleanPodcastTitle } from '$lib/domain/format';
	import { formatDuration } from '$lib/domain/countdown';
	import type { PodcastDetail } from '$lib/types';
	import SubjectMark from '$lib/components/SubjectMark.svelte';
	import ProgressBar from '$lib/components/ProgressBar.svelte';
	import ErrorState from '$lib/components/ErrorState.svelte';
	import { playerStore } from '$lib/stores/player.svelte';

	let episode = $state<PodcastDetail | null>(null);
	let loading = $state(true);
	let errorMsg = $state<string | null>(null);
	let transcriptQuery = $state('');
	let highlightedTurn = $state<number | null>(null);

	const cleanedEp = $derived(
		episode ? cleanPodcastTitle(episode.episode_code, episode.title) : null
	);

	const slug = $derived(page.params.episode || '');
	const isCurrent = $derived(episode !== null && playerStore.track?.slug === episode.slug);
	const isPlaying = $derived(isCurrent && playerStore.playing);
	const pos = $derived(episode?.progress?.position_seconds ?? 0);
	const dur = $derived(episode?.duration_seconds ?? episode?.progress?.duration_seconds ?? 0);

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
	});

	function togglePlay() {
		if (!episode) return;
		if (isCurrent) {
			playerStore.togglePlay();
			return;
		}
		void playerStore.loadAndPlay(
			{
				slug: episode.slug,
				episodeCode: episode.episode_code,
				title: episode.title,
				audioUrl: episode.audio_url,
				subjectSlug: episode.subject_slug
			},
			episode.progress?.position_seconds ?? 0
		);
	}
</script>

<div class="mx-auto max-w-[900px] px-4 py-6 md:px-8 md:py-9">
	<nav class="mb-3 text-xs text-[var(--fg-muted)]" aria-label="Breadcrumb">
		<a href="/podcasts" class="touch-target inline-flex items-center hover:text-[var(--accent)]">
			Podcasts
		</a>
		<span class="mx-1.5">/</span>
		<span class="text-[var(--fg)]">{episode?.episode_code ?? slug}</span>
	</nav>

	{#if loading}
		<div class="h-72 animate-pulse bg-[var(--surface)]"></div>
	{:else if errorMsg}
		<ErrorState message={errorMsg} onRetry={() => load(slug)} />
	{:else if episode}
		<header class="border-b-2 border-[var(--fg)] pb-5">
			<div class="flex flex-wrap items-center gap-2">
				<span class="font-editorial text-sm font-bold text-[var(--accent)]">
					{episode.episode_code}
				</span>
				<SubjectMark slug={episode.subject_slug} showCode size="xs" />
				{#if dur > 0}
					<span class="text-xs text-[var(--fg-muted)] tabular-nums">{formatDuration(dur)}</span>
				{/if}
			</div>
			<h1
				class="font-editorial mt-2 text-3xl leading-tight font-extrabold text-[var(--fg)] sm:text-4xl"
			>
				{cleanedEp?.title ?? episode.title}
			</h1>

			<!-- Audio player call-to-action -->
			<div
				class="mt-5 flex flex-col gap-4 border border-t-[3px] border-[var(--border)] border-t-[var(--accent)] bg-[var(--surface-elevated)] p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
			>
				<div class="min-w-0">
					<p class="text-xs text-[var(--fg-secondary)]">
						{episode.turn_count} Beiträge · {episode.word_count} Wörter
						{#if dur > 0}· {formatDuration(dur)}{/if}
					</p>
					{#if pos > 0 && dur > 0}
						<div class="mt-2 max-w-xs">
							<ProgressBar value={pos} max={dur} height={3} label="Hörfortschritt" />
							<p class="mt-1 text-[11px] text-[var(--fg-muted)]">
								{Math.round(Math.min(100, (pos / dur) * 100))}% gehört · {formatDuration(pos)}
							</p>
						</div>
					{/if}
				</div>
				<button
					type="button"
					class="btn btn-primary shrink-0 self-start sm:self-center"
					onclick={togglePlay}
				>
					{#if isPlaying}
						<Pause size={16} strokeWidth={2} /> Pausieren
					{:else}
						<Play size={16} strokeWidth={2} />
						{pos > 0 ? 'Fortsetzen' : 'Episode abspielen'}
					{/if}
				</button>
			</div>

			{#if episode.covered_chapters.length > 0}
				<div class="mt-4">
					<p class="text-[11px] font-semibold text-[var(--fg-muted)]">Behandelte Kapitel</p>
					<div class="mt-2 flex flex-wrap gap-1.5">
						{#each episode.covered_chapters as ch (ch)}
							<a
								href={`/kapitel/${encodeURIComponent(ch)}`}
								class="border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs text-[var(--fg-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
							>
								{cleanChapterTitle(ch).title}
							</a>
						{/each}
					</div>
				</div>
			{/if}
		</header>

		<!-- Interactive transcript viewer -->
		<section class="mt-8">
			<div
				class="flex flex-col gap-3 border-b border-[var(--border)] pb-3 sm:flex-row sm:items-end sm:justify-between"
			>
				<div>
					<h2 class="font-editorial text-2xl font-bold text-[var(--fg)]">
						Transkript (Lina & Alex)
					</h2>
					<p class="mt-0.5 text-xs text-[var(--fg-secondary)]">
						{filteredTurns.length} von {episode.transcript.length} Beiträgen
						{#if transcriptQuery.trim()}
							· gefiltert nach «{transcriptQuery.trim()}»
						{/if}
					</p>
				</div>
				<div class="relative w-full sm:w-64">
					<Search
						size={15}
						strokeWidth={1.7}
						class="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[var(--fg-muted)]"
					/>
					<input
						type="search"
						bind:value={transcriptQuery}
						placeholder="Im Transkript suchen…"
						aria-label="Im Transkript suchen"
						class="field-input pl-8 text-sm"
					/>
				</div>
			</div>

			{#if filteredTurns.length === 0}
				<div class="border-b border-[var(--border)] py-10 text-center">
					<p class="text-sm text-[var(--fg-secondary)]">
						Keine Beiträge für «{transcriptQuery.trim()}» gefunden.
					</p>
					<button
						type="button"
						class="btn btn-secondary mt-3 text-xs"
						onclick={() => (transcriptQuery = '')}
					>
						Suche zurücksetzen
					</button>
				</div>
			{:else}
				<ol class="divide-y divide-[var(--border)] border-b border-[var(--border)]">
					{#each filteredTurns as turn, idx (idx)}
						{@const isLina = turn.speaker.toUpperCase() === 'LINA'}
						{@const highlighted = highlightedTurn === idx}
						<li>
							<button
								type="button"
								aria-pressed={highlighted}
								class={`block w-full border-l-2 px-4 py-3.5 text-left transition-colors ${
									highlighted
										? isLina
											? 'border-[var(--accent)] bg-[var(--accent-soft)]'
											: 'border-[var(--info)] bg-[var(--info-soft)]'
										: 'border-transparent hover:border-[var(--border-strong)] hover:bg-[var(--surface)]'
								}`}
								onclick={() => (highlightedTurn = highlighted ? null : idx)}
							>
								<span
									class={`mb-1 flex items-center gap-1.5 text-xs font-semibold ${
										isLina ? 'text-[var(--accent)]' : 'text-[var(--info)]'
									}`}
								>
									<span
										class={`h-1.5 w-1.5 ${isLina ? 'bg-[var(--accent)]' : 'bg-[var(--info)]'}`}
										aria-hidden="true"
									></span>
									{speakerName(turn.speaker)}
								</span>
								<p class="text-[0.95rem] leading-relaxed text-[var(--fg)]">{turn.text}</p>
							</button>
						</li>
					{/each}
				</ol>
			{/if}
		</section>
	{/if}
</div>
