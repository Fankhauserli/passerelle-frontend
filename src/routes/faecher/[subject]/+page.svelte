<script lang="ts">
	import { page } from '$app/state';
	import { ArrowRight, Box, Headphones, Pause, Play } from '@lucide/svelte';
	import { api } from '$lib/api/endpoints';
	import { cleanChapterTitle, cleanPodcastTitle } from '$lib/domain/format';
	import { getSubjectMeta, SUBJECTS } from '$lib/domain/subjects';
	import { inferLabIdsForChapter } from '$lib/markdown/studio-parser';
	import type { SubjectDetail } from '$lib/types';
	import SubjectMark from '$lib/components/SubjectMark.svelte';
	import StatusBadge from '$lib/components/StatusBadge.svelte';
	import ProgressBar from '$lib/components/ProgressBar.svelte';
	import ErrorState from '$lib/components/ErrorState.svelte';
	import { playerStore } from '$lib/stores/player.svelte';
	import { uiStore } from '$lib/stores/ui.svelte';

	type ChapterItem = SubjectDetail['chapters'][number];

	interface ChapterView extends ChapterItem {
		displayNumber: string | null;
		displayTitle: string;
		labCount: number;
	}

	let subject = $state<SubjectDetail | null>(null);
	let loading = $state(true);
	let errorMsg = $state<string | null>(null);
	let illustrationFailed = $state(false);

	const slug = $derived(page.params.subject || '');

	function pad2(n: number): string {
		return String(n).padStart(2, '0');
	}

	function viewChapter(ch: ChapterItem): ChapterView {
		const cleaned = cleanChapterTitle(ch.title, ch.slug);
		const number = ch.chapter_number ? pad2(ch.chapter_number) : cleaned.number;
		return {
			...ch,
			displayNumber: number,
			displayTitle: cleaned.title || ch.title,
			labCount: inferLabIdsForChapter(ch.slug).length
		};
	}

	const chapters = $derived.by((): ChapterView[] => {
		if (!subject) return [];
		const list = Array.isArray(subject.chapters) ? subject.chapters : [];
		return list.map(viewChapter);
	});

	const total = $derived(chapters.length);
	const mastered = $derived(chapters.filter((c) => c.status === 'gemeistert').length);
	const totalHours = $derived(
		Math.round(chapters.reduce((a, c) => a + (c.estimated_hours ?? 0), 0))
	);
	const pct = $derived(total > 0 ? Math.min(100, Math.round((mastered / total) * 100)) : 0);
	const nextChapter = $derived(
		chapters.find((c) => c.status === 'in_arbeit') ??
			chapters.find((c) => c.status !== 'gemeistert') ??
			null
	);
	const allDone = $derived(total > 0 && mastered >= total);
	const upcomingChapters = $derived.by(() => {
		if (chapters.length === 0) return [];
		if (!nextChapter) return [];
		const idx = chapters.findIndex((c) => c.slug === nextChapter.slug);
		if (idx < 0) return [];
		return chapters.slice(idx, idx + 4);
	});
	const subjectMeta = $derived(subject ? getSubjectMeta(subject.slug) : undefined);
	const etappeOrder = $derived(subjectMeta?.order ?? 1);
	const totalEtappen = $derived(SUBJECTS.length);
	const accent = $derived(
		subject
			? subject.accent_token
				? subject.accent_token.startsWith('--')
					? `var(${subject.accent_token})`
					: subject.accent_token
				: 'var(--accent-2)'
			: 'var(--accent-2)'
	);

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

	function podcastPlaying(podcastSlug: string): boolean {
		return playerStore.track?.slug === podcastSlug && playerStore.playing;
	}

	function togglePodcast(p: SubjectDetail['podcasts'][number]) {
		if (playerStore.track?.slug === p.slug) {
			playerStore.togglePlay();
			return;
		}
		const ep = cleanPodcastTitle(p.episode_code, p.title);
		void playerStore.loadAndPlay(
			{
				slug: p.slug,
				episodeCode: ep.code,
				title: ep.title,
				audioUrl: p.audio_url,
				subjectSlug: p.subject_slug ?? subject?.slug
			},
			p.progress?.position_seconds ?? 0
		);
	}
</script>

<svelte:head>
	<title>{subject ? `${subject.name} — Passerelle 2027` : 'Etappe — Passerelle 2027'}</title>
</svelte:head>

<div class="etappe-page">
	<div class="layout">
		<main class="main">
			<nav class="crumb" aria-label="Breadcrumb">
				<a href="/faecher">Katalog</a>
				<span aria-hidden="true">/</span>
				<span class="crumb-current">{subject?.name ?? slug}</span>
			</nav>

			{#if loading}
				<div class="sr-only" role="status">Etappe wird geladen…</div>
				<div class="loading" aria-hidden="true">
					<div class="sk sk-kicker"></div>
					<div class="sk sk-title"></div>
					<div class="sk sk-lede"></div>
					<div class="sk sk-plate"></div>
					{#each [1, 2, 3, 4] as n (n)}
						<div class="sk sk-row"></div>
					{/each}
				</div>
			{:else if errorMsg}
				<ErrorState message={errorMsg} onRetry={() => load(slug)} />
			{:else if subject}
				<header class="hero">
					<p class="kicker">
						ETAPPE {pad2(etappeOrder)} · {subjectMeta?.short ?? subject.folder_name} · {subject.name}
					</p>
					<div class="hero-row">
						<SubjectMark slug={subject.slug} motif size="xl" />
						<div class="hero-text">
							<h1>{subject.name}</h1>
							<p class="hero-lede">
								{mastered === 0 && total > 0
									? `Die Etappe beginnt mit ${chapters[0]?.displayTitle ?? 'dem ersten Kapitel'}.`
									: allDone
										? `Alle ${total} Kapitel dieser Etappe sind gemeistert.`
										: `Weiter mit ${nextChapter?.displayTitle ?? 'dem nächsten Kapitel'} — Schritt für Schritt durch ${total} Kapitel.`}
							</p>
						</div>
					</div>

					<div class="meta-row">
						<span class="meta-item">
							<b>{mastered}/{total}</b> gemeistert
						</span>
						<span class="meta-item">
							<b>{totalHours}</b> Std.
						</span>
						<span class="meta-item">
							BM-Gap <b>{subject.bm_gap_summary}</b>
						</span>
						<span class="meta-item">
							Gewichtung <b>{Math.round(subject.tals_weight_pct)} %</b>
						</span>
						{#if subject.target_grade_range}
							<span class="meta-item">
								Ziel <b>{subject.target_grade_range}</b>
							</span>
						{/if}
					</div>
					<div class="hero-progress">
						<ProgressBar
							value={mastered}
							max={total || 1}
							height={4}
							color={accent}
							label={`Fortschritt ${subject.name}`}
						/>
					</div>
				</header>

				{#if !illustrationFailed}
					<figure class="illustration-plate">
						<img
							src={`/illustrations/${subject.slug}.png`}
							alt={`Illustration ${subject.name}`}
							loading="eager"
							onerror={() => (illustrationFailed = true)}
						/>
						<figcaption>
							<span>Etappe {pad2(etappeOrder)} · {subject.name}</span>
							<span>
								{mastered} von {total} Kapiteln · {pct} %
							</span>
						</figcaption>
					</figure>
				{/if}

				<section class="chapters" aria-labelledby="chapters-title">
					<div class="section-head">
						<div>
							<p class="section-kicker">KAPITEL AUF DIESEM FADEN</p>
							<h2 id="chapters-title">Schritt für Schritt.</h2>
						</div>
						<span class="section-count">{total} Kapitel · {mastered} gemeistert</span>
					</div>

					{#if chapters.length === 0}
						<p class="empty">Noch keine Kapitel erfasst.</p>
					{:else}
						<ol class="chapter-list">
							{#each chapters as ch, idx (ch.slug)}
								{@const isNext = nextChapter?.slug === ch.slug}
								<li>
									<a
										href={`/kapitel/${encodeURIComponent(ch.slug)}`}
										class="chapter-row"
										class:next={isNext}
										aria-current={isNext ? 'step' : undefined}
									>
										<span class="chapter-num">{ch.displayNumber ?? pad2(idx + 1)}</span>
										<span class="chapter-main">
											<span class="chapter-title-row">
												<span class="chapter-title">{ch.displayTitle}</span>
												{#if isNext}
													<span class="chapter-flag">WEITER</span>
												{/if}
											</span>
											<span class="chapter-meta">
												<span>{ch.objectives_checked}/{ch.objectives_total} Lernziele</span>
												<span>{ch.estimated_hours ?? '–'} Std.</span>
												{#if ch.bm_gap}
													<span>BM-Gap {ch.bm_gap}</span>
												{/if}
												{#if ch.labCount > 0}
													<span class="chapter-lab">
														<Box size={11} strokeWidth={1.8} />
														{ch.labCount === 1 ? '3D-Labor' : `${ch.labCount} Labore`}
													</span>
												{/if}
											</span>
										</span>
										<span class="chapter-side">
											<StatusBadge status={ch.status} />
											<span class="chapter-arrow">
												<ArrowRight size={15} strokeWidth={1.8} />
											</span>
										</span>
									</a>
								</li>
							{/each}
						</ol>
					{/if}
				</section>

				{#if subject.podcasts.length > 0 || subject.diagrams.length > 0}
					<div class="material-grid">
						{#if subject.podcasts.length > 0}
							<section aria-labelledby="subject-podcasts-title">
								<div class="section-head compact">
									<div>
										<p class="section-kicker">HÖREN</p>
										<h2 id="subject-podcasts-title" class="material-title">
											<Headphones size={18} strokeWidth={1.7} /> Podcasts zur Etappe
										</h2>
									</div>
									<span class="section-count">{subject.podcasts.length}</span>
								</div>
								<ul class="podcast-list">
									{#each subject.podcasts as p (p.slug)}
										{@const ep = cleanPodcastTitle(p.episode_code, p.title)}
										<li>
											<div class="podcast-row">
												<a href={`/podcasts/${encodeURIComponent(p.slug)}`} class="podcast-link">
													<span class="podcast-code">{ep.code}</span>
													<span class="podcast-name">{ep.title}</span>
												</a>
												<button
													type="button"
													class="podcast-play"
													aria-label={`${ep.code} ${podcastPlaying(p.slug) ? 'pausieren' : 'abspielen'}`}
													onclick={() => togglePodcast(p)}
												>
													{#if podcastPlaying(p.slug)}
														<Pause size={13} strokeWidth={2} />
													{:else}
														<Play size={13} strokeWidth={2} class="ml-0.5" />
													{/if}
												</button>
											</div>
										</li>
									{/each}
								</ul>
							</section>
						{/if}

						{#if subject.diagrams.length > 0}
							<section aria-labelledby="subject-diagrams-title">
								<div class="section-head compact">
									<div>
										<p class="section-kicker">SEHEN</p>
										<h2 id="subject-diagrams-title" class="material-title">Grafiken &amp; Fotos</h2>
									</div>
									<span class="section-count">{subject.diagrams.length}</span>
								</div>
								<div class="diagram-grid">
									{#each subject.diagrams.slice(0, 6) as d (d.filename)}
										<button
											type="button"
											class="diagram-btn"
											aria-label={`${d.title || d.filename} vergrössern`}
											onclick={() =>
												uiStore.openLightbox({
													src: d.url,
													title: d.title || d.filename
												})}
										>
											<img src={d.url} alt={d.title || d.filename} loading="lazy" />
										</button>
									{/each}
								</div>
							</section>
						{/if}
					</div>
				{/if}

				<div class="main-back">
					<a href="/faecher">← Zurück zum Katalog</a>
				</div>
			{/if}
		</main>

		<div class="rail-cell">
			{#if subject}
				<aside class="rail" aria-label="Etappe im Überblick">
					<div class="rprog">
						<p class="rlab">DEINE ETAPPE</p>
						<p class="pct">{pct}<small>%</small></p>
						<p class="rmeta">{mastered} / {total} KAPITEL · {totalHours} STD.</p>
						<p class="reward">BM-Gap: <b>{subject.bm_gap_summary}</b></p>
					</div>

					{#if upcomingChapters.length > 0}
						<div>
							<p class="rlab">AUF DIESEM FADEN</p>
							<div class="rstages">
								{#each upcomingChapters as ch, idx (ch.slug)}
									{@const isNow = idx === 0}
									<a
										href={`/kapitel/${encodeURIComponent(ch.slug)}`}
										class="rstage"
										class:now={isNow}
									>
										<span class="rn">{ch.displayNumber ?? pad2(idx + 1)}</span>
										<span class="rt">{ch.displayTitle}</span>
										<span class="rs">{isNow ? 'JETZT' : `${ch.estimated_hours ?? '–'} STD.`}</span>
									</a>
								{/each}
							</div>
						</div>
					{/if}

					{#if nextChapter}
						<div class="rnext">
							<p class="rl">WEITER AUF DEM FADEN</p>
							<h3>
								{nextChapter.displayNumber
									? `${nextChapter.displayNumber} `
									: ''}{nextChapter.displayTitle}
							</h3>
							<p>
								KAPITEL {nextChapter.displayNumber ?? '–'} VON {total} · {nextChapter.estimated_hours ??
									'–'}
								STD.
								{#if nextChapter.bm_gap}
									· GAP {nextChapter.bm_gap.toUpperCase()}
								{/if}
							</p>
							<a class="rgo" href={`/kapitel/${encodeURIComponent(nextChapter.slug)}`}>
								Nächstes Kapitel <span aria-hidden="true">→</span>
							</a>
						</div>
					{:else if allDone}
						<div class="rnext">
							<p class="rl">ETAPPE ABGESCHLOSSEN</p>
							<h3>Alle {total} Kapitel gemeistert.</h3>
							<p>WEITER IM KATALOG · ETAPPE {pad2(etappeOrder)} VON {pad2(totalEtappen)}</p>
							<a class="rgo" href="/faecher">Weiter im Katalog <span aria-hidden="true">→</span></a>
						</div>
					{/if}

					<div class="rback">
						<a href="/faecher">← Zurück zum Faden</a>
						<span>ETAPPE {pad2(etappeOrder)} · {etappeOrder} / {totalEtappen}</span>
					</div>
				</aside>
			{/if}
		</div>
	</div>
</div>

<style>
	.etappe-page {
		background-color: var(--surface);
	}

	.layout {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(300px, 29vw);
		min-height: calc(100vh - var(--topbar-h));
	}

	.rail-cell {
		background-color: var(--bg);
	}

	.main {
		min-width: 0;
		background-color: var(--surface);
		padding: 30px clamp(28px, 4vw, 64px) 56px;
	}

	.crumb {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10px;
		font-family: var(--font-mono);
		font-size: 9.5px;
		letter-spacing: 0.02em;
		color: var(--fg-secondary);
		margin-bottom: 24px;
	}

	.crumb a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		margin: -12px 0;
		color: var(--fg-secondary);
		text-decoration: none;
	}

	.crumb a:hover {
		color: var(--fg);
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.crumb-current {
		color: var(--fg);
	}

	.hero {
		margin-bottom: 30px;
	}

	.kicker {
		font-family: var(--font-mono);
		font-size: 9.5px;
		letter-spacing: 0.03em;
		color: var(--accent-2);
		margin: 0 0 12px;
	}

	.hero-row {
		display: flex;
		align-items: flex-start;
		gap: clamp(16px, 2.4vw, 28px);
	}

	.hero-text {
		min-width: 0;
	}

	.hero h1 {
		font-family: var(--font-display);
		font-weight: 520;
		font-size: clamp(3rem, 5.6vw, 4.75rem);
		line-height: 0.94;
		letter-spacing: -0.04em;
		color: var(--fg);
		margin: 0 0 12px;
	}

	.hero-lede {
		font-family: var(--font-display);
		font-size: 21px;
		line-height: 1.36;
		font-weight: 400;
		color: var(--fg-secondary);
		max-width: 46ch;
		margin: 0;
	}

	.meta-row {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 6px 22px;
		margin-top: 22px;
		font-size: 12px;
		color: var(--fg-secondary);
	}

	.meta-item b {
		font-family: var(--font-display);
		font-size: 16px;
		font-weight: 560;
		color: var(--fg);
		letter-spacing: -0.01em;
	}

	.hero-progress {
		margin-top: 12px;
		max-width: 440px;
	}

	.illustration-plate {
		margin: 0 0 34px;
		background-color: var(--surface-sunken);
		padding: 12px;
	}

	.illustration-plate img {
		display: block;
		width: 100%;
		aspect-ratio: 16 / 8;
		object-fit: cover;
		background-color: var(--surface-sunken);
		filter: grayscale(1) contrast(1.06);
		mix-blend-mode: multiply;
	}

	:global([data-theme='dark']) .illustration-plate img {
		filter: grayscale(1) invert(1) contrast(0.92) brightness(0.82);
		mix-blend-mode: normal;
	}

	.illustration-plate figcaption {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 4px 16px;
		padding: 9px 2px 1px;
		font-family: var(--font-mono);
		font-size: 8.5px;
		letter-spacing: 0.03em;
		color: var(--fg-secondary);
	}

	.section-head {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: 8px 18px;
		margin-bottom: 12px;
	}

	.section-head.compact {
		margin-bottom: 8px;
	}

	.section-kicker {
		font-family: var(--font-mono);
		font-size: 9px;
		letter-spacing: 0.04em;
		color: var(--accent-2);
		margin: 0 0 3px;
	}

	.section-head h2 {
		font-family: var(--font-display);
		font-weight: 520;
		font-size: clamp(1.6rem, 2.4vw, 2rem);
		letter-spacing: -0.025em;
		line-height: 1.1;
		color: var(--fg);
		margin: 0;
	}

	.material-title {
		display: flex;
		align-items: center;
		gap: 8px;
	}

	.section-count {
		font-family: var(--font-mono);
		font-size: 9px;
		color: var(--fg-secondary);
	}

	.chapter-list {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.chapter-list li {
		border-top: 1px solid var(--border);
	}

	.chapter-row {
		display: flex;
		align-items: center;
		gap: 16px;
		min-height: 58px;
		padding: 11px 10px;
		margin: 0 -10px;
		color: inherit;
		text-decoration: none;
		transition: background-color var(--dur-fast) var(--ease-out);
	}

	.chapter-row:hover {
		background-color: color-mix(in srgb, var(--surface-sunken) 50%, transparent);
	}

	.chapter-row.next {
		background-color: color-mix(in srgb, var(--surface-sunken) 58%, transparent);
	}

	.chapter-num {
		font-family: var(--font-display);
		font-size: 22px;
		font-weight: 500;
		letter-spacing: -0.02em;
		color: var(--fg-secondary);
		font-variant-numeric: tabular-nums;
		width: 32px;
		flex-shrink: 0;
	}

	.chapter-row.next .chapter-num {
		color: var(--fg);
	}

	.chapter-main {
		min-width: 0;
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 4px;
	}

	.chapter-title-row {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 4px 10px;
	}

	.chapter-title {
		font-family: var(--font-display);
		font-weight: 500;
		font-size: 21px;
		letter-spacing: -0.018em;
		line-height: 1.2;
		color: var(--fg);
	}

	.chapter-row:hover .chapter-title {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 3px;
	}

	.chapter-flag {
		font-family: var(--font-mono);
		font-size: 8px;
		letter-spacing: 0.05em;
		color: var(--accent-2);
	}

	.chapter-meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 2px 12px;
		font-family: var(--font-mono);
		font-size: 9px;
		color: var(--fg-secondary);
	}

	.chapter-lab {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		color: var(--accent-2);
	}

	.chapter-row.next .chapter-flag,
	.chapter-row.next .chapter-lab {
		color: var(--fg);
	}

	.chapter-side {
		display: inline-flex;
		align-items: center;
		gap: 12px;
		flex-shrink: 0;
	}

	.chapter-arrow {
		display: inline-flex;
		align-items: center;
		color: var(--fg-secondary);
	}

	.empty {
		font-size: 13px;
		color: var(--fg-secondary);
		padding: 14px 0;
		margin: 0;
	}

	.material-grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 32px;
		margin-top: 40px;
		padding-top: 24px;
		border-top: 1px solid var(--border);
		align-items: start;
	}

	.podcast-list {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.podcast-list li {
		border-top: 1px solid var(--border);
	}

	.podcast-row {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 8px 0;
		min-height: 48px;
	}

	.podcast-link {
		display: flex;
		align-items: baseline;
		gap: 9px;
		min-width: 0;
		flex: 1;
		color: inherit;
		text-decoration: none;
	}

	.podcast-link:hover .podcast-name {
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.podcast-code {
		font-family: var(--font-mono);
		font-size: 9.5px;
		font-weight: 500;
		color: var(--accent-2);
		flex-shrink: 0;
	}

	.podcast-name {
		font-size: 13.5px;
		color: var(--fg);
		min-width: 0;
		overflow-wrap: anywhere;
	}

	.podcast-play {
		display: inline-grid;
		place-items: center;
		width: 44px;
		height: 44px;
		min-width: 44px;
		min-height: 44px;
		flex-shrink: 0;
		border: 1px solid var(--border-strong);
		background-color: transparent;
		color: var(--fg);
		cursor: pointer;
		transition:
			background-color var(--dur-fast) var(--ease-out),
			border-color var(--dur-fast) var(--ease-out);
	}

	.podcast-play:hover {
		background-color: var(--surface-sunken);
		border-color: var(--accent-2);
	}

	.diagram-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 10px;
	}

	.diagram-btn {
		padding: 0;
		border: 0;
		background-color: var(--surface-sunken);
		overflow: hidden;
		cursor: zoom-in;
	}

	.diagram-btn img {
		display: block;
		width: 100%;
		aspect-ratio: 4 / 3;
		object-fit: cover;
		transition: transform var(--dur-slow) var(--ease-out);
	}

	.diagram-btn:hover img {
		transform: scale(1.025);
	}

	.main-back {
		margin-top: 34px;
	}

	.main-back a {
		display: inline-flex;
		align-items: center;
		font-family: var(--font-display);
		font-style: italic;
		font-size: 16px;
		color: var(--fg-secondary);
		text-decoration: none;
	}

	.main-back a:hover {
		color: var(--fg);
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.rail {
		position: sticky;
		top: 0;
		min-height: calc(100vh - var(--topbar-h));
		background-color: var(--bg);
		padding: 38px clamp(22px, 2.6vw, 44px) 30px;
		display: flex;
		flex-direction: column;
		gap: 28px;
	}

	.rlab {
		font-family: var(--font-mono);
		font-size: 9px;
		letter-spacing: 0.04em;
		color: var(--fg-secondary);
		margin: 0 0 8px;
	}

	.rprog .pct {
		font-family: var(--font-display);
		font-weight: 500;
		font-size: 64px;
		line-height: 1;
		letter-spacing: -0.04em;
		color: var(--fg);
		margin: 0;
		font-variant-numeric: tabular-nums;
	}

	.rprog .pct small {
		font-size: 24px;
		color: var(--accent-2);
		font-weight: 500;
		margin-left: 2px;
	}

	.rprog .rmeta {
		font-family: var(--font-mono);
		font-size: 9px;
		letter-spacing: 0.02em;
		color: var(--fg-secondary);
		margin: 8px 0 0;
	}

	.rprog .reward {
		font-family: var(--font-display);
		font-style: italic;
		font-size: 20px;
		color: var(--fg);
		margin: 14px 0 0;
	}

	.rprog .reward b {
		font-style: normal;
		font-weight: 600;
	}

	.rstages {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.rstage {
		display: grid;
		grid-template-columns: 26px minmax(0, 1fr) auto;
		align-items: baseline;
		gap: 8px;
		padding: 7px 12px;
		margin: 0 -12px;
		color: inherit;
		text-decoration: none;
		transition: background-color var(--dur-fast) var(--ease-out);
	}

	.rstage:hover {
		background-color: color-mix(in srgb, var(--surface-sunken) 55%, transparent);
	}

	.rstage .rn {
		font-family: var(--font-mono);
		font-size: 8.5px;
		color: var(--fg-secondary);
	}

	.rstage .rt {
		font-family: var(--font-display);
		font-size: 19px;
		font-weight: 450;
		letter-spacing: -0.015em;
		color: var(--fg-secondary);
		line-height: 1.15;
	}

	.rstage .rs {
		font-family: var(--font-mono);
		font-size: 8px;
		letter-spacing: 0.02em;
		color: var(--fg-secondary);
		white-space: nowrap;
	}

	.rstage.now {
		background-color: var(--surface-sunken);
	}

	.rstage.now .rn,
	.rstage.now .rs {
		color: var(--fg);
	}

	.rstage.now .rt {
		color: var(--fg);
		font-weight: 600;
		font-size: 21px;
	}

	.rnext {
		margin-top: auto;
		background-color: var(--accent);
		color: var(--accent-fg);
		padding: 22px 22px 20px;
	}

	.rnext .rl {
		font-family: var(--font-mono);
		font-size: 8.5px;
		letter-spacing: 0.05em;
		color: var(--on-deep-muted);
		margin: 0 0 5px;
	}

	.rnext h3 {
		font-family: var(--font-display);
		font-weight: 520;
		font-size: 25px;
		letter-spacing: -0.025em;
		line-height: 1.12;
		color: inherit;
		margin: 0 0 5px;
	}

	.rnext p {
		font-family: var(--font-mono);
		font-size: 8.5px;
		line-height: 1.6;
		color: var(--on-deep-secondary);
		margin: 0 0 14px;
	}

	.rgo {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		background-color: var(--on-deep-muted);
		color: #0e2d2b;
		padding: 11px 15px;
		font-size: 12.5px;
		font-weight: 650;
		text-decoration: none;
		min-height: 44px;
	}

	.rgo span {
		font-family: var(--font-mono);
		font-weight: 400;
	}

	.rback {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 6px 12px;
		font-family: var(--font-mono);
		font-size: 9px;
		color: var(--fg-secondary);
	}

	.rback a {
		font-family: var(--font-display);
		font-style: italic;
		font-size: 15px;
		color: var(--fg);
		text-decoration: none;
	}

	.rback a:hover {
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	:global([data-theme='dark']) .rnext {
		background-color: var(--deep-surface);
		color: var(--on-deep);
	}

	:global([data-theme='dark']) .rnext .rl {
		color: var(--on-deep-muted);
	}

	:global([data-theme='dark']) .rgo {
		background-color: var(--deep-button-bg);
		color: var(--deep-button-fg);
	}

	.loading .sk {
		background-color: var(--surface-sunken);
		animation: pulse 1.8s ease-in-out infinite;
	}

	.sk-kicker {
		height: 10px;
		width: 36%;
		margin-bottom: 16px;
	}

	.sk-title {
		height: 64px;
		width: 68%;
		margin-bottom: 16px;
	}

	.sk-lede {
		height: 48px;
		width: 60%;
		margin-bottom: 26px;
	}

	.sk-plate {
		height: 240px;
		width: 100%;
		margin-bottom: 26px;
	}

	.sk-row {
		height: 54px;
		width: 100%;
		margin-bottom: 8px;
	}

	@keyframes pulse {
		0%,
		100% {
			opacity: 1;
		}
		50% {
			opacity: 0.55;
		}
	}

	@media (max-width: 980px) {
		.layout {
			grid-template-columns: minmax(0, 1fr);
			min-height: 0;
		}

		.main {
			padding: 22px 18px 36px;
		}

		.crumb {
			margin-bottom: 18px;
		}

		.hero {
			margin-bottom: 24px;
		}

		.hero-row {
			gap: 14px;
		}

		.hero h1 {
			font-size: 42px;
		}

		.hero-lede {
			font-size: 18px;
		}

		.illustration-plate img {
			aspect-ratio: 16 / 9;
		}

		.material-grid {
			grid-template-columns: minmax(0, 1fr);
			gap: 28px;
		}

		.rail {
			position: static;
			min-height: 0;
			padding: 28px 18px 34px;
		}

		.rprog .pct {
			font-size: 52px;
		}

		.rnext {
			margin-top: 6px;
		}
	}

	@media (max-width: 560px) {
		.hero-row {
			flex-direction: column;
			align-items: flex-start;
			gap: 8px;
		}

		.hero h1 {
			font-size: 38px;
		}

		.chapter-row {
			align-items: flex-start;
			gap: 10px;
		}

		.chapter-side {
			padding-top: 2px;
		}

		.chapter-arrow {
			display: none;
		}

		.chapter-title {
			font-size: 18px;
		}

		.chapter-num {
			font-size: 18px;
			width: 24px;
		}
	}
</style>
