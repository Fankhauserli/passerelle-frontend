<script lang="ts">
	import { ArrowRight, Check, Pause, Play } from '@lucide/svelte';
	import { api } from '$lib/api/endpoints';
	import { cleanPodcastTitle } from '$lib/domain/format';
	import { SUBJECTS } from '$lib/domain/subjects';
	import { formatDuration } from '$lib/domain/countdown';
	import type { PodcastSummary } from '$lib/types';
	import SubjectMark from '$lib/components/SubjectMark.svelte';
	import ProgressBar from '$lib/components/ProgressBar.svelte';
	import ErrorState from '$lib/components/ErrorState.svelte';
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
		void playerStore.loadAndPlay(
			{
				slug: ep.slug,
				episodeCode: ep.episode_code,
				title: ep.title,
				audioUrl: ep.audio_url,
				subjectSlug: ep.subject_slug
			},
			ep.progress?.position_seconds ?? 0
		);
	}
</script>

<div class="mx-auto max-w-[1080px] px-4 py-6 md:px-8 md:py-9">
	<header class="border-b-2 border-[var(--fg)] pb-5">
		<div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
			<div>
				<p class="text-[11px] font-semibold text-[var(--accent)]">Werkstatt · Hören unterwegs</p>
				<h1
					class="font-editorial mt-1 text-4xl leading-none font-extrabold text-[var(--fg)] sm:text-5xl"
				>
					Lernpodcasts
				</h1>
				<p class="mt-2 text-sm text-[var(--fg-secondary)]">
					{episodes.length} Episoden mit Lina & Alex · inkl. durchsuchbarem Transkript
				</p>
			</div>
			{#if totalMinutes > 0}
				<div class="shrink-0 text-left sm:text-right">
					<div class="font-editorial text-2xl leading-none font-bold text-[var(--fg)] tabular-nums">
						{Math.floor(totalMinutes / 60)} h {totalMinutes % 60} min
					</div>
					<div class="mt-1 text-[11px] text-[var(--fg-muted)]">Gesamtspielzeit</div>
				</div>
			{/if}
		</div>

		<div class="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Nach Fach filtern">
			<button
				type="button"
				aria-pressed={subjectFilter === ''}
				class={`border px-3 py-1.5 text-xs font-semibold transition-colors ${
					subjectFilter === ''
						? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
						: 'border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]'
				}`}
				onclick={() => (subjectFilter = '')}
			>
				Alle ({episodes.length})
			</button>
			{#each SUBJECTS as s (s.slug)}
				{@const count = episodes.filter((e) => e.subject_slug === s.slug).length}
				{#if count > 0}
					<button
						type="button"
						aria-pressed={subjectFilter === s.slug}
						class={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-semibold transition-colors ${
							subjectFilter === s.slug
								? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
								: 'border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]'
						}`}
						onclick={() => (subjectFilter = s.slug)}
					>
						<SubjectMark slug={s.slug} size="xs" />
						{s.name} ({count})
					</button>
				{/if}
			{/each}
		</div>
	</header>

	{#if loading}
		<div class="space-y-3 py-8">
			{#each [1, 2, 3, 4, 5] as n (n)}
				<div class="h-16 animate-pulse bg-[var(--surface)]"></div>
			{/each}
		</div>
	{:else if errorMsg}
		<div class="py-8">
			<ErrorState message={errorMsg} onRetry={load} />
		</div>
	{:else if filtered.length === 0}
		<p class="border-b border-[var(--border)] py-8 text-sm text-[var(--fg-muted)]">
			Keine Episoden in diesem Fach.
		</p>
	{:else}
		<ul class="divide-y divide-[var(--border)] border-b border-[var(--border-strong)]">
			{#each filtered as ep (ep.slug)}
				{@const cleaned = cleanPodcastTitle(ep.episode_code, ep.title)}
				{@const isCurrent = playerStore.track?.slug === ep.slug}
				{@const isPlaying = isCurrent && playerStore.playing}
				{@const pos = ep.progress?.position_seconds ?? 0}
				{@const dur = ep.duration_seconds ?? ep.progress?.duration_seconds ?? 0}
				{@const completed = ep.progress?.completed ?? false}
				{@const pct = pos > 0 && dur > 0 ? Math.min(100, Math.round((pos / dur) * 100)) : 0}
				<li
					class={`flex items-start gap-3 py-4 transition-colors sm:items-center sm:gap-4 ${
						isCurrent ? 'bg-[var(--surface)]' : 'hover:bg-[var(--surface)]/60'
					}`}
				>
					<button
						type="button"
						class={`touch-target inline-flex h-11 w-11 shrink-0 items-center justify-center border transition-colors ${
							isCurrent
								? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
								: 'border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--fg)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
						}`}
						aria-label={isPlaying ? `${cleaned.code} pausieren` : `${cleaned.code} abspielen`}
						onclick={() => toggleEpisode(ep)}
					>
						{#if isPlaying}
							<Pause size={16} strokeWidth={2} />
						{:else}
							<Play size={16} strokeWidth={2} class="ml-0.5" />
						{/if}
					</button>

					<div class="min-w-0 flex-1">
						<div class="flex flex-wrap items-center gap-x-2 gap-y-1">
							<span class="font-editorial text-xs font-bold text-[var(--accent)]">
								{cleaned.code}
							</span>
							<SubjectMark slug={ep.subject_slug} size="xs" />
							{#if isPlaying}
								<span class="text-[11px] font-semibold text-[var(--accent)]">Läuft</span>
							{/if}
							{#if completed}
								<span
									class="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--success)]"
								>
									<Check size={12} strokeWidth={2.2} /> Gehört
								</span>
							{/if}
						</div>
						<a
							href={`/podcasts/${encodeURIComponent(ep.slug)}`}
							class="font-editorial mt-1 block text-base leading-snug font-bold text-[var(--fg)] hover:text-[var(--accent)] sm:text-lg"
						>
							{cleaned.title}
						</a>
						<div
							class="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[var(--fg-muted)]"
						>
							<span class="tabular-nums">{dur > 0 ? formatDuration(dur) : '–'}</span>
							<span>{ep.turn_count} Gesprächsbeiträge</span>
							{#if pos > 0 && dur > 0}
								<div class="inline-flex items-center gap-2">
									<div class="w-20 sm:w-28">
										<ProgressBar
											value={pos}
											max={dur}
											height={3}
											label={`Hörfortschritt ${cleaned.code}`}
										/>
									</div>
									<span class="tabular-nums">{pct}%</span>
								</div>
							{/if}
						</div>
					</div>

					<a
						href={`/podcasts/${encodeURIComponent(ep.slug)}`}
						class="hidden shrink-0 items-center gap-1 self-center text-xs font-semibold text-[var(--fg-secondary)] hover:text-[var(--accent)] sm:inline-flex"
					>
						Transkript <ArrowRight size={13} strokeWidth={1.8} />
					</a>
				</li>
			{/each}
		</ul>
	{/if}
</div>
