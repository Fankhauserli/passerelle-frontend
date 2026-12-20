<script lang="ts">
	import { page } from '$app/state';
	import { ArrowRight, Box, Headphones, Play } from '@lucide/svelte';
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
		<a href="/faecher" class="touch-target inline-flex items-center hover:text-[var(--accent)]">
			Fächer
		</a>
		<span class="mx-1.5">/</span>
		<span class="text-[var(--fg)]">{subject?.name ?? slug}</span>
	</nav>

	{#if loading}
		<div class="space-y-4 py-6">
			<div class="h-44 animate-pulse bg-[var(--surface)]"></div>
			<div class="h-72 animate-pulse bg-[var(--surface)]"></div>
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
				<p class="text-[11px] font-semibold text-[var(--accent)]">
					Dein roter Faden · Station 2 · Lernen
				</p>
				<div class="mt-1 flex items-center gap-3">
					<SubjectMark slug={subject.slug} showCode size="md" />
					<h1
						class="font-editorial text-4xl leading-none font-extrabold text-[var(--fg)] sm:text-5xl"
					>
						{subject.name}
					</h1>
				</div>
				<div
					class="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--fg-secondary)]"
				>
					<span class="inline-flex items-baseline gap-1.5">
						<strong class="font-editorial text-base font-bold text-[var(--fg)] tabular-nums">
							{mastered}/{total}
						</strong>
						gemeistert
					</span>
					<span class="inline-flex items-baseline gap-1.5">
						<strong class="font-editorial text-base font-bold text-[var(--fg)] tabular-nums">
							{totalHours}
						</strong>
						Std.
					</span>
					<span class="inline-flex items-baseline gap-1.5">
						<span class="text-[var(--fg-muted)]">BM-Gap</span>
						<strong class="font-semibold text-[var(--fg)]">{subject.bm_gap_summary}</strong>
					</span>
				</div>
				<div class="mt-3 max-w-md">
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
				<div class="flex items-baseline justify-between gap-3 border-b border-[var(--border)] pb-3">
					<h2 class="font-editorial text-2xl font-bold text-[var(--fg)]">Kapitel</h2>
					<span class="text-xs text-[var(--fg-muted)]">
						{subject.chapters.length} Kapitel
					</span>
				</div>

				{#if subject.chapters.length === 0}
					<p class="border-b border-[var(--border)] py-8 text-sm text-[var(--fg-muted)]">
						Noch keine Kapitel erfasst.
					</p>
				{:else}
					<ul class="divide-y divide-[var(--border)]">
						{#each subject.chapters as ch (ch.slug)}
							{@const labs = inferLabIdsForChapter(ch.slug)}
							{@const cleaned = cleanChapterTitle(ch.title, ch.slug)}
							{@const chapterNumber = ch.chapter_number ?? cleaned.number}
							{@const gapTone =
								ch.bm_gap === 'sehr hoch'
									? 'text-[var(--danger)]'
									: ch.bm_gap === 'hoch'
										? 'text-[var(--warning)]'
										: 'text-[var(--fg-muted)]'}
							<li>
								<a
									href={`/kapitel/${encodeURIComponent(ch.slug)}`}
									class="group flex flex-col gap-2.5 py-4 transition-colors hover:bg-[var(--surface)] sm:flex-row sm:items-start sm:gap-4"
								>
									<span
										class="font-editorial shrink-0 text-2xl leading-none font-bold text-[var(--fg-muted)] tabular-nums group-hover:text-[var(--accent)] sm:w-12 sm:pt-0.5"
									>
										{chapterNumber ? String(chapterNumber).padStart(2, '0') : '–'}
									</span>

									<div class="min-w-0 flex-1">
										<div class="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
											<h3
												class="font-editorial text-lg leading-snug font-bold text-[var(--fg)] group-hover:text-[var(--accent)]"
											>
												{cleaned.title}
											</h3>
											<StatusBadge status={ch.status} />
										</div>

										<div
											class="mt-2 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs text-[var(--fg-secondary)]"
										>
											<div class="inline-flex items-center gap-2">
												<div class="w-20 shrink-0 sm:w-24">
													<ProgressBar
														value={ch.objectives_checked}
														max={ch.objectives_total || 1}
														height={3}
														color={`var(${subject.accent_token})`}
														label={`Lernziele ${cleaned.title}`}
													/>
												</div>
												<span class="tabular-nums">
													{ch.objectives_checked}/{ch.objectives_total} Lernziele
												</span>
											</div>
											<span class="tabular-nums">{ch.estimated_hours ?? '–'} Std.</span>
											{#if ch.bm_gap}
												<span class={`font-medium ${gapTone}`}>BM-Gap: {ch.bm_gap}</span>
											{/if}
											{#if labs.length > 0}
												<span
													class="inline-flex items-center gap-1 font-medium text-[var(--accent)]"
												>
													<Box size={11} strokeWidth={1.8} />
													{labs.length === 1 ? '3D-Labor' : `${labs.length} Labore`}
												</span>
											{/if}
										</div>
									</div>

									<ArrowRight
										size={16}
										strokeWidth={1.8}
										class="hidden shrink-0 self-center text-[var(--fg-muted)] transition-colors group-hover:text-[var(--accent)] sm:block"
									/>
								</a>
							</li>
						{/each}
					</ul>
				{/if}
			</section>

			<aside class="min-w-0 space-y-8 lg:sticky lg:top-8 lg:self-start">
				{#if subject.podcasts.length > 0}
					<section class="border-t border-[var(--border-strong)] pt-4">
						<div
							class="flex items-baseline justify-between gap-2 border-b border-[var(--border)] pb-2"
						>
							<h2 class="font-editorial flex items-center gap-2 text-lg font-bold">
								<Headphones size={16} strokeWidth={1.7} /> Podcasts
							</h2>
							<span class="text-xs text-[var(--fg-muted)]">{subject.podcasts.length}</span>
						</div>
						<ul class="divide-y divide-[var(--border)]">
							{#each subject.podcasts as p (p.slug)}
								{@const ep = cleanPodcastTitle(p.episode_code, p.title)}
								<li class="flex items-center justify-between gap-2 py-2.5">
									<a
										href={`/podcasts/${encodeURIComponent(p.slug)}`}
										class="flex min-w-0 flex-1 items-baseline gap-2 text-sm hover:text-[var(--accent)]"
									>
										<span class="font-editorial shrink-0 text-xs font-bold text-[var(--accent)]">
											{ep.code}
										</span>
										<span class="min-w-0 truncate">{ep.title}</span>
									</a>
									<button
										type="button"
										class="inline-flex h-9 w-9 shrink-0 items-center justify-center border border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--fg)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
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
						<h2 class="font-editorial border-b border-[var(--border)] pb-2 text-lg font-bold">
							Grafiken & Fotos
						</h2>
						<div class="mt-3 grid grid-cols-2 gap-2">
							{#each subject.diagrams.slice(0, 6) as d (d.filename)}
								<button
									type="button"
									class="overflow-hidden border border-[var(--border)] bg-[var(--surface-sunken)] transition-colors hover:border-[var(--accent)]"
									aria-label={`${d.title || d.filename} vergrössern`}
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
