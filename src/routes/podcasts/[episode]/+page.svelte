<script lang="ts">
	import { page } from '$app/state';
	import { Pause, Play, Search } from '@lucide/svelte';
	import { api } from '$lib/api/endpoints';
	import { cleanChapterTitle, cleanPodcastTitle } from '$lib/domain/format';
	import { formatDuration } from '$lib/domain/countdown';
	import type { PodcastDetail } from '$lib/types';
	import SubjectMark from '$lib/components/SubjectMark.svelte';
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

	const filteredTurns = $derived.by(() => {
		if (!episode) return [];
		const q = transcriptQuery.trim().toLowerCase();
		if (!q) return episode.transcript;
		return episode.transcript.filter((t) => t.text.toLowerCase().includes(q));
	});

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
		<a href="/podcasts" class="hover:text-[var(--accent)]">Podcasts</a>
		<span class="mx-1.5">/</span>
		<span class="text-[var(--fg)]">{episode?.episode_code ?? slug}</span>
	</nav>

	{#if loading}
		<div class="h-72 animate-pulse rounded-[2px] bg-[var(--surface)]"></div>
	{:else if errorMsg}
		<ErrorState message={errorMsg} onRetry={() => load(slug)} />
	{:else if episode}
		<header class="border-b border-[var(--border-strong)] pb-6">
			<div class="flex items-center gap-2">
				<span class="font-data text-sm font-semibold text-[var(--accent)]">
					{episode.episode_code}
				</span>
				<SubjectMark slug={episode.subject_slug} showCode size="xs" />
				{#if episode.duration_seconds}
					<span class="font-data text-xs text-[var(--fg-muted)]">
						{formatDuration(episode.duration_seconds)}
					</span>
				{/if}
			</div>
			<h1 class="font-editorial mt-2 text-3xl font-medium text-[var(--fg)]">
				{cleanedEp?.title ?? episode.title}
			</h1>

			<div class="mt-5 flex flex-wrap items-center gap-3">
				<button type="button" class="btn btn-primary" onclick={togglePlay}>
					{#if isPlaying}
						<Pause size={16} strokeWidth={2} /> Pausieren
					{:else}
						<Play size={16} strokeWidth={2} />
						{episode.progress?.position_seconds ? 'Fortsetzen' : 'Episode abspielen'}
					{/if}
				</button>
				<span class="font-data text-xs text-[var(--fg-muted)]">
					{episode.turn_count} Beiträge · {episode.word_count} Wörter
				</span>
			</div>

			{#if episode.covered_chapters.length > 0}
				<div class="mt-4 flex flex-wrap gap-1.5">
					{#each episode.covered_chapters as ch (ch)}
						<a
							href={`/kapitel/${encodeURIComponent(ch)}`}
							class="rounded-[2px] border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-xs text-[var(--fg-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
						>
							{cleanChapterTitle(ch).title}
						</a>
					{/each}
				</div>
			{/if}
		</header>

		<!-- Interactive Transcript Viewer -->
		<section class="mt-6">
			<div class="mb-4 flex flex-wrap items-center justify-between gap-3">
				<h2 class="font-editorial text-xl font-semibold text-[var(--fg)]">
					Transkript (Lina & Alex)
				</h2>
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
						class="field-input pl-8 text-xs"
					/>
				</div>
			</div>

			<div class="space-y-2.5">
				{#each filteredTurns as turn, idx (idx)}
					{@const isLina = turn.speaker.toUpperCase() === 'LINA'}
					{@const highlighted = highlightedTurn === idx}
					<button
						type="button"
						class={`block w-full rounded-[2px] border-l-[3px] px-4 py-3 text-left transition-colors ${
							isLina
								? highlighted
									? 'border-[var(--accent)] bg-[var(--accent-soft)]'
									: 'border-[var(--accent)]/60 bg-[var(--surface-elevated)] hover:bg-[var(--surface)]'
								: highlighted
									? 'border-[var(--info)] bg-[var(--info-soft)]'
									: 'border-[var(--info)]/60 bg-[var(--surface)] hover:bg-[var(--surface-sunken)]/60'
						}`}
						onclick={() => (highlightedTurn = highlighted ? null : idx)}
					>
						<span
							class={`font-data mb-1 block text-[11px] font-semibold ${
								isLina ? 'text-[var(--accent)]' : 'text-[var(--info)]'
							}`}
						>
							{turn.speaker}
						</span>
						<p class="font-editorial text-[1.02rem] leading-relaxed text-[var(--fg)]">
							{turn.text}
						</p>
					</button>
				{/each}
			</div>
		</section>
	{/if}
</div>
