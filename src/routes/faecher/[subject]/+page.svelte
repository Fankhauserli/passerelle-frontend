<script lang="ts">
	import { page } from '$app/state';
	import { Box, Headphones, Play } from '@lucide/svelte';
	import { api } from '$lib/api/endpoints';
	import { cleanChapterTitle, cleanPodcastTitle } from '$lib/domain/format';
	import { inferLabIdsForChapter } from '$lib/markdown/studio-parser';
	import type { SubjectDetail } from '$lib/types';
	import SubjectMark from '$lib/components/SubjectMark.svelte';
	import StatusBadge from '$lib/components/StatusBadge.svelte';
	import ProgressBar from '$lib/components/ProgressBar.svelte';
	import ErrorState from '$lib/components/ErrorState.svelte';
	import { playerStore } from '$lib/stores/player.svelte';
	import { uiStore } from '$lib/stores/ui.svelte';

	let subject = $state<SubjectDetail | null>(null);
	let loading = $state(true);
	let errorMsg = $state<string | null>(null);
	let illustrationFailed = $state(false);

	const slug = $derived(page.params.subject || '');

	async function load(s: string) {
		if (!s) return;
		loading = true;
		errorMsg = null;
		illustrationFailed = false;
		try {
			subject = await api.subject(s);
		} catch (err) {
			errorMsg = err instanceof Error ? err.message : 'Fach konnte nicht geladen werden.';
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		void load(slug);
	});
</script>

<div class="mx-auto max-w-[1160px] px-4 py-6 md:px-8 md:py-9">
	<nav class="mb-3 text-xs text-[var(--fg-muted)]" aria-label="Breadcrumb">
		<a href="/faecher" class="hover:text-[var(--accent)]">Fächer</a>
		<span class="mx-1.5">/</span>
		<span class="text-[var(--fg)]">{subject?.name ?? slug}</span>
	</nav>

	{#if loading}
		<div class="space-y-4 py-6">
			<div class="h-44 animate-pulse rounded-[2px] bg-[var(--surface)]"></div>
			<div class="h-72 animate-pulse rounded-[2px] bg-[var(--surface)]"></div>
		</div>
	{:else if errorMsg}
		<ErrorState message={errorMsg} onRetry={() => load(slug)} />
	{:else if subject}
		{@const mastered = subject.chapters.filter((c) => c.status === 'gemeistert').length}
		{@const total = subject.chapters.length}
		{@const totalHours = subject.chapters.reduce((a, c) => a + (c.estimated_hours ?? 0), 0)}

		<header
			class="grid gap-6 border-t-2 border-b border-[var(--border-strong)] py-6 md:grid-cols-[1fr_280px] md:items-center"
			style={`border-top-color: var(${subject.accent_token});`}
		>
			<div>
				<div class="flex items-center gap-3">
					<SubjectMark slug={subject.slug} showCode size="md" />
					<h1 class="font-editorial text-3xl font-medium text-[var(--fg)]">{subject.name}</h1>
				</div>
				<div class="font-data mt-3 flex flex-wrap gap-5 text-xs text-[var(--fg-secondary)]">
					<span>{mastered}/{total} gemeistert</span>
					<span>{totalHours} Std.</span>
					<span>BM-Gap: {subject.bm_gap_summary}</span>
				</div>
				<div class="mt-4 max-w-md">
					<ProgressBar
						value={mastered}
						max={total}
						color={`var(${subject.accent_token})`}
						label={`Fortschritt ${subject.name}`}
					/>
				</div>
			</div>

			{#if !illustrationFailed}
				<div class="editorial-plate-frame overflow-hidden border border-[var(--border)]">
					<img
						src={`/illustrations/${subject.slug}.png`}
						alt={`Illustration ${subject.name}`}
						loading="eager"
						class="editorial-plate-img aspect-[16/9] w-full object-cover"
						onerror={() => (illustrationFailed = true)}
					/>
				</div>
			{/if}
		</header>

		<div class="grid min-w-0 gap-10 pt-8 lg:grid-cols-[minmax(0,1fr)_320px]">
			<section class="min-w-0">
				<h2 class="font-editorial pb-3 text-xl font-semibold text-[var(--fg)]">Kapitel</h2>
				<div class="grid gap-3 sm:grid-cols-2">
					{#each subject.chapters as ch (ch.slug)}
						{@const labs = inferLabIdsForChapter(ch.slug)}
						{@const cleaned = cleanChapterTitle(ch.title, ch.slug)}
						<a
							href={`/kapitel/${encodeURIComponent(ch.slug)}`}
							class="group flex min-w-0 flex-col justify-between overflow-hidden border border-[var(--border)] bg-[var(--surface-elevated)] p-4 transition-colors hover:border-[var(--accent)]"
						>
							<div>
								<div class="flex items-center justify-between gap-2">
									<div class="flex items-center gap-2">
										{#if cleaned.number || ch.chapter_number}
											<span class="font-data text-[11px] font-medium text-[var(--fg-muted)]">
												{String(ch.chapter_number ?? cleaned.number).padStart(2, '0')}
											</span>
										{/if}
										<StatusBadge status={ch.status} />
									</div>
									{#if labs.length > 0}
										<span
											class="font-data inline-flex items-center gap-1 text-[10px] font-medium text-[var(--accent)]"
										>
											<Box size={11} strokeWidth={1.8} />
											3D / Labor
										</span>
									{/if}
								</div>
								<h3
									class="font-editorial mt-2.5 text-lg leading-snug font-medium text-[var(--fg)] group-hover:text-[var(--accent)]"
								>
									{cleaned.title}
								</h3>
							</div>

							<div
								class="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-2.5 text-[11px] text-[var(--fg-muted)]"
							>
								<span class="font-data">
									{ch.objectives_checked}/{ch.objectives_total} Lernziele
								</span>
								<span class="font-data">
									{ch.estimated_hours ?? '–'} h
								</span>
							</div>
						</a>
					{/each}
				</div>
			</section>

			<aside class="min-w-0 space-y-8">
				{#if subject.podcasts.length > 0}
					<section class="border-t border-[var(--border-strong)] pt-4">
						<h2 class="font-editorial flex items-center gap-2 pb-3 text-lg font-semibold">
							<Headphones size={16} strokeWidth={1.7} /> Podcasts
						</h2>
						<ul class="divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
							{#each subject.podcasts as p (p.slug)}
								{@const ep = cleanPodcastTitle(p.episode_code, p.title)}
								<li class="flex items-center justify-between gap-2 py-2.5">
									<a
										href={`/podcasts/${encodeURIComponent(p.slug)}`}
										class="flex min-w-0 flex-1 items-baseline gap-1 text-sm hover:text-[var(--accent)]"
									>
										<span class="font-data shrink-0 text-xs font-semibold text-[var(--accent)]">
											{ep.code}
										</span>
										<span class="min-w-0 truncate">{ep.title}</span>
									</a>
									<button
										type="button"
										class="touch-target inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] text-[var(--fg)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
										aria-label={`${ep.code} abspielen`}
										onclick={() =>
											void playerStore.loadAndPlay(
												{
													slug: p.slug,
													episodeCode: ep.code,
													title: ep.title,
													audioUrl: p.audio_url,
													subjectSlug: p.subject_slug
												},
												p.progress?.position_seconds ?? 0
											)}
									>
										<Play size={13} strokeWidth={2} class="ml-0.5" />
									</button>
								</li>
							{/each}
						</ul>
					</section>
				{/if}

				{#if subject.diagrams.length > 0}
					<section class="border-t border-[var(--border-strong)] pt-4">
						<h2 class="font-editorial pb-3 text-lg font-semibold">Grafiken & Fotos</h2>
						<div class="grid grid-cols-2 gap-2">
							{#each subject.diagrams.slice(0, 6) as d (d.filename)}
								<button
									type="button"
									class="overflow-hidden rounded-[2px] border border-[var(--border)] bg-[var(--surface-sunken)] hover:border-[var(--accent)]"
									onclick={() =>
										uiStore.openLightbox({
											src: d.url,
											title: d.title || d.filename
										})}
								>
									<img
										src={d.url}
										alt={d.title || d.filename}
										loading="lazy"
										class="aspect-[4/3] w-full object-cover"
									/>
								</button>
							{/each}
						</div>
					</section>
				{/if}
			</aside>
		</div>
	{/if}
</div>
