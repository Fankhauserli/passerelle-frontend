<script lang="ts">
	import { ArrowRight, Box } from '@lucide/svelte';
	import { api } from '$lib/api/endpoints';
	import { PRUEFUNGSBEREICHE } from '$lib/domain/subjects';
	import { pickCurrentSubjectSlug } from '$lib/domain/journey';
	import { gamificationStore } from '$lib/stores/gamification.svelte';
	import { cleanChapterTitle } from '$lib/domain/format';
	import { inferLabIdsForChapter } from '$lib/markdown/studio-parser';
	import type { SubjectSummary } from '$lib/types';
	import SubjectMark from '$lib/components/SubjectMark.svelte';
	import StatusBadge from '$lib/components/StatusBadge.svelte';
	import ProgressBar from '$lib/components/ProgressBar.svelte';
	import ErrorState from '$lib/components/ErrorState.svelte';

	type ChapterItem = SubjectSummary['chapters'][number];

	interface ChapterView extends ChapterItem {
		displayNumber: string | null;
		displayTitle: string;
		labCount: number;
	}

	interface SubjectView {
		slug: string;
		name: string;
		order: number;
		accentToken: string;
		gap: string;
		weightPct: number;
		chapters: ChapterView[];
		total: number;
		mastered: number;
		inProgress: number;
		hours: number;
		pct: number;
		nextChapter: ChapterView | null;
		allDone: boolean;
	}

	let subjects = $state<SubjectSummary[]>([]);
	let loading = $state(true);
	let errorMsg = $state<string | null>(null);
	let filterSlug = $state('');

	const NUMBER_WORDS: Record<number, string> = {
		0: 'null',
		1: 'ein',
		2: 'zwei',
		3: 'drei',
		4: 'vier',
		5: 'fünf',
		6: 'sechs',
		7: 'sieben',
		8: 'acht',
		9: 'neun',
		10: 'zehn',
		11: 'elf',
		12: 'zwölf'
	};

	function pad2(n: number): string {
		return String(n).padStart(2, '0');
	}

	function numberWord(n: number): string {
		return NUMBER_WORDS[n] ?? String(n);
	}

	function capitalize(word: string): string {
		return word.charAt(0).toUpperCase() + word.slice(1);
	}

	function accentColor(token: string | null | undefined): string {
		if (!token) return 'var(--accent-2)';
		return token.startsWith('--') ? `var(${token})` : token;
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

	const views = $derived.by((): SubjectView[] => {
		const sorted = [...subjects].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
		return sorted.map((subject, idx) => {
			const chapters = (Array.isArray(subject.chapters) ? subject.chapters : []).map(viewChapter);
			const total = chapters.length;
			const mastered = chapters.filter((c) => c.status === 'gemeistert').length;
			const inProgress = chapters.filter((c) => c.status === 'in_arbeit').length;
			const nextChapter =
				chapters.find((c) => c.status === 'in_arbeit') ??
				chapters.find((c) => c.status !== 'gemeistert') ??
				null;
			return {
				slug: subject.slug,
				name: subject.name,
				order: idx + 1,
				accentToken: subject.accent_token,
				gap: subject.bm_gap_summary,
				weightPct: subject.tals_weight_pct,
				chapters,
				total,
				mastered,
				inProgress,
				hours: Math.round(chapters.reduce((acc, c) => acc + (c.estimated_hours ?? 0), 0)),
				pct: total > 0 ? Math.round((mastered / total) * 100) : 0,
				nextChapter,
				allDone: total > 0 && mastered >= total
			};
		});
	});

	const filteredViews = $derived(filterSlug ? views.filter((v) => v.slug === filterSlug) : views);

	const totalChapters = $derived(views.reduce((acc, v) => acc + v.total, 0));
	const masteredChapters = $derived(views.reduce((acc, v) => acc + v.mastered, 0));
	const totalHours = $derived(views.reduce((acc, v) => acc + v.hours, 0));
	const overallPct = $derived(
		totalChapters > 0 ? Math.min(100, Math.round((masteredChapters / totalChapters) * 100)) : 0
	);
	const currentSubjectSlug = $derived.by(() => {
		const guidedHrefs = (gamificationStore.guided?.steps ?? [])
			.filter((step) => !step.completed)
			.map((step) => step.href);
		return pickCurrentSubjectSlug(views, { guidedHrefs });
	});
	const etappenWord = $derived(
		`${capitalize(numberWord(views.length))} ${views.length === 1 ? 'Etappe' : 'Etappen'}`
	);
	const pruefungenWord = $derived(
		`${capitalize(numberWord(PRUEFUNGSBEREICHE.length))} ${
			PRUEFUNGSBEREICHE.length === 1 ? 'Prüfungsstein' : 'Prüfungssteine'
		}`
	);

	async function load() {
		loading = true;
		errorMsg = null;
		try {
			subjects = await api.subjects();
		} catch (err) {
			errorMsg = err instanceof Error ? err.message : 'Fächer konnten nicht geladen werden.';
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		void load();
	});
</script>

<svelte:head>
	<title>Katalog — Passerelle 2027</title>
</svelte:head>

{#if loading}
	<div class="katalog-page">
		<div class="sr-only" role="status">Katalog wird geladen…</div>
		<div class="spread" aria-hidden="true">
			<div class="left">
				<div class="sk sk-short"></div>
				<div class="sk sk-title"></div>
				<div class="sk sk-lede"></div>
				<div class="sk sk-block"></div>
			</div>
			<div class="right">
				<div class="sk sk-short"></div>
				<div class="sk sk-heading"></div>
				{#each [1, 2, 3, 4] as n (n)}
					<div class="sk sk-group"></div>
				{/each}
			</div>
		</div>
	</div>
{:else if errorMsg}
	<div class="katalog-error">
		<ErrorState message={errorMsg} onRetry={load} />
	</div>
{:else}
	<div class="katalog-page">
		<div class="spread">
			<aside class="left" aria-labelledby="katalog-title">
				<div class="left-sticky">
					<p class="kicker">KATALOG · FÄCHER &amp; LERNMODULE</p>
					<h1 id="katalog-title" class="katalog-title">
						Katalog<span class="title-dot">.</span>
					</h1>
					<p class="lede">
						Alle {totalChapters} Kapitel in {numberWord(views.length)} Etappen — vom ersten Einstieg bis
						zur Prüfung, in ruhiger Reihenfolge.
					</p>

					<div class="progress-block">
						<div class="progress-top">
							<span class="pct">{overallPct}<small>%</small></span>
							<span class="progress-meta">
								<b>{masteredChapters} von {totalChapters}</b> Kapiteln gemeistert
							</span>
						</div>
						<ProgressBar
							value={masteredChapters}
							max={totalChapters || 1}
							height={4}
							color="var(--accent-2)"
							label="Fortschritt im Katalog"
						/>
						<p class="progress-foot">
							{views.length} Etappen · {PRUEFUNGSBEREICHE.length} Prüfungsbereiche · {totalHours}
							Std. Umfang
						</p>
					</div>

					<div class="filter-block">
						<label for="etappe-filter" class="filter-label">ETAPPE WÄHLEN</label>
						<select id="etappe-filter" bind:value={filterSlug} class="field-select filter-select">
							<option value="">Alle Etappen ({views.length})</option>
							{#each views as subj (subj.slug)}
								<option value={subj.slug}>
									{pad2(subj.order)}
									{subj.name} · {subj.mastered}/{subj.total}
								</option>
							{/each}
						</select>
						{#if filterSlug}
							<button type="button" class="filter-reset" onclick={() => (filterSlug = '')}>
								Alle Etappen zeigen
							</button>
						{/if}
					</div>

					<div class="left-foot">
						<p>Vom ersten Kapitel bis zur Prüfung — jeder Schritt hängt am vorigen.</p>
						<a href="/labore" class="left-link">
							<Box size={13} strokeWidth={1.8} /> 3D-Labore &amp; Simulationen
						</a>
					</div>
				</div>
			</aside>

			<section class="right" aria-labelledby="journey-title">
				<div class="fhead">
					<span class="l">DER FADEN · KATALOG</span>
					<span class="r">
						{views.length} ETAPPEN · {totalChapters} KAPITEL · {PRUEFUNGSBEREICHE.length}
						PRÜFUNGEN
					</span>
				</div>
				<h2 id="journey-title" class="journey-title">{etappenWord}, <em>ein</em> Weg.</h2>
				<p class="fsub">Vom ersten Kapitel bis zur Prüfung — jeder Schritt hängt am vorigen.</p>

				{#if filteredViews.length === 0}
					<p class="empty">Keine Etappe ausgewählt.</p>
				{:else}
					<div class="etappen">
						{#each filteredViews as subj (subj.slug)}
							{@const isNow = subj.slug === currentSubjectSlug}
							{@const accent = accentColor(subj.accentToken)}
							<article
								class="etappe-block"
								class:now={isNow}
								aria-labelledby={`etappe-${subj.slug}`}
							>
								<div class="etappe-head">
									<div class="etappe-head-main">
										<p class="ek">
											ETAPPE {pad2(subj.order)}{isNow ? ' · DU BIST HIER' : ''}
										</p>
										<div class="en-row">
											<SubjectMark slug={subj.slug} motif size="md" />
											<div class="en-text">
												<h3 id={`etappe-${subj.slug}`} class="en">
													<a href={`/faecher/${subj.slug}`}>{subj.name}</a>
												</h3>
												<p class="etappe-gap">
													BM-Gap {subj.gap} · Gewichtung {Math.round(subj.weightPct)} %
												</p>
											</div>
										</div>
									</div>
									<div class="eprog">
										<span class="eprog-count">
											<b>{subj.mastered}</b> von {subj.total} Kapiteln
										</span>
										<span class="eprog-pct">
											{subj.pct} % · {subj.hours} Std.
										</span>
										<div class="eprog-bar">
											<ProgressBar
												value={subj.mastered}
												max={subj.total || 1}
												height={3}
												color={accent}
												label={`Fortschritt ${subj.name}`}
											/>
										</div>
									</div>
								</div>

								<div class="etappe-next-row">
									{#if subj.nextChapter}
										<a
											href={`/kapitel/${encodeURIComponent(subj.nextChapter.slug)}`}
											class="etappe-next"
										>
											weiter mit
											{subj.nextChapter.displayNumber
												? `${subj.nextChapter.displayNumber} `
												: ''}{subj.nextChapter.displayTitle}
											<ArrowRight size={13} strokeWidth={1.8} />
										</a>
									{:else if subj.allDone}
										<span class="etappe-done">Etappe abgeschlossen</span>
									{:else}
										<span class="etappe-done">Noch keine Kapitel erfasst</span>
									{/if}
									<a href={`/faecher/${subj.slug}`} class="etappe-open"> Etappe ansehen </a>
								</div>

								{#if subj.chapters.length === 0}
									<p class="empty">Noch keine Kapitel erfasst.</p>
								{:else}
									<ol class="chapter-list">
										{#each subj.chapters as ch (ch.slug)}
											{@const isNext = subj.nextChapter?.slug === ch.slug}
											<li>
												<a
													href={`/kapitel/${encodeURIComponent(ch.slug)}`}
													class="chapter-row"
													class:next={isNext}
													aria-current={isNext ? 'step' : undefined}
												>
													<span class="chapter-num">{ch.displayNumber ?? '–'}</span>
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
							</article>
						{/each}
					</div>
				{/if}

				<a href="/probetests" class="ziel" aria-label="Ziel Prüfung 2027 — zu den Probetests">
					<span class="ziel-main">
						<span class="zk">ZIEL · PRÜFUNG 2027</span>
						<span class="ziel-title">{pruefungenWord} bis zur Prüfung.</span>
					</span>
					<span class="ziel-link">
						Probetests ansehen <span aria-hidden="true">→</span>
					</span>
				</a>
			</section>
		</div>
	</div>
{/if}

<style>
	.katalog-page {
		background-color: var(--bg);
	}

	.katalog-error {
		padding: 2.5rem var(--pad-x) 4rem;
	}

	.spread {
		display: grid;
		grid-template-columns: minmax(320px, 31vw) minmax(0, 1fr);
		background-color: var(--bg);
	}

	.left {
		background-color: var(--bg);
		color: var(--fg);
		position: sticky;
		top: 0;
		align-self: start;
		min-height: calc(100vh - var(--topbar-h));
	}

	.left-sticky {
		display: flex;
		flex-direction: column;
		min-height: calc(100vh - var(--topbar-h));
		padding: 44px clamp(26px, 3.2vw, 56px) 34px;
	}

	.kicker {
		font-family: var(--font-mono);
		font-size: 10px;
		letter-spacing: 0.04em;
		color: var(--fg-secondary);
		margin: 0 0 18px;
	}

	.katalog-title {
		font-family: var(--font-display);
		font-weight: 520;
		font-size: clamp(3.25rem, 5.4vw, 4.75rem);
		line-height: 0.92;
		letter-spacing: -0.045em;
		color: var(--fg);
		margin: 0 0 18px;
	}

	.title-dot {
		color: var(--accent-2);
	}

	.lede {
		font-family: var(--font-display);
		font-size: 19px;
		line-height: 1.38;
		color: var(--fg-secondary);
		max-width: 30ch;
		margin: 0 0 30px;
	}

	.progress-block {
		margin-bottom: 28px;
		max-width: 320px;
	}

	.progress-top {
		display: flex;
		align-items: baseline;
		gap: 14px;
		margin-bottom: 8px;
	}

	.pct {
		font-family: var(--font-display);
		font-weight: 500;
		font-size: 44px;
		line-height: 0.9;
		letter-spacing: -0.04em;
		color: var(--fg);
		font-variant-numeric: tabular-nums;
	}

	.pct small {
		font-size: 17px;
		color: var(--accent-2);
		margin-left: 2px;
	}

	.progress-meta {
		font-size: 11.5px;
		line-height: 1.35;
		color: var(--fg-secondary);
	}

	.progress-meta b {
		display: block;
		color: var(--fg);
		font-weight: 550;
	}

	.progress-foot {
		font-family: var(--font-mono);
		font-size: 9px;
		line-height: 1.7;
		color: var(--fg-secondary);
		margin: 8px 0 0;
	}

	.filter-block {
		max-width: 320px;
	}

	.filter-label {
		display: block;
		font-family: var(--font-mono);
		font-size: 9px;
		letter-spacing: 0.05em;
		color: var(--fg-secondary);
		margin-bottom: 6px;
	}

	.filter-select {
		background-color: var(--surface);
		border-color: var(--border-strong);
		font-size: 0.8125rem;
	}

	.filter-reset {
		margin-top: 8px;
		border: 0;
		background: transparent;
		padding: 0;
		font-family: var(--font-display);
		font-style: italic;
		font-size: 14px;
		color: var(--fg-secondary);
		text-decoration: underline;
		text-underline-offset: 3px;
		cursor: pointer;
	}

	.filter-reset:hover {
		color: var(--fg);
	}

	.left-foot {
		margin-top: auto;
		padding-top: 32px;
		font-family: var(--font-mono);
		font-size: 9px;
		line-height: 1.8;
		color: var(--fg-secondary);
		max-width: 300px;
	}

	.left-foot p {
		margin: 0 0 10px;
	}

	.left-link {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-family: var(--font-sans);
		font-size: 12px;
		font-weight: 500;
		color: var(--fg);
		text-decoration: none;
	}

	.left-link:hover {
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.right {
		min-width: 0;
		background-color: var(--surface);
		padding: 34px clamp(28px, 3.6vw, 64px) 44px clamp(28px, 3.8vw, 72px);
	}

	.fhead {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 4px 16px;
		margin-bottom: 8px;
	}

	.fhead .l {
		font-family: var(--font-mono);
		font-size: 10px;
		letter-spacing: 0.03em;
		color: var(--accent-2);
	}

	.fhead .r {
		font-family: var(--font-mono);
		font-size: 9px;
		letter-spacing: 0.02em;
		color: var(--fg-secondary);
	}

	.journey-title {
		font-family: var(--font-display);
		font-weight: 480;
		font-size: clamp(1.85rem, 2.4vw, 2.0625rem);
		letter-spacing: -0.025em;
		line-height: 1.1;
		color: var(--fg);
		margin: 0 0 4px;
	}

	.journey-title em {
		font-style: italic;
		color: var(--accent-2);
	}

	.fsub {
		font-family: var(--font-display);
		font-size: 16px;
		font-style: italic;
		color: var(--fg-secondary);
		margin: 0 0 24px;
	}

	.etappen {
		display: flex;
		flex-direction: column;
	}

	.etappe-block {
		padding: 22px 18px 18px;
		margin: 0 -18px;
		transition: background-color var(--dur-fast) var(--ease-out);
	}

	.etappe-block.now {
		background-color: var(--surface-sunken);
	}

	.etappe-head {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 20px;
	}

	.etappe-head-main {
		min-width: 0;
	}

	.ek {
		font-family: var(--font-mono);
		font-size: 8.5px;
		letter-spacing: 0.05em;
		color: var(--fg-secondary);
		margin: 0 0 4px;
	}

	.etappe-block.now .ek {
		color: var(--fg);
	}

	.en-row {
		display: flex;
		align-items: center;
		gap: 14px;
		min-width: 0;
	}

	.en-text {
		min-width: 0;
	}

	.en {
		font-family: var(--font-display);
		font-weight: 520;
		font-size: clamp(1.85rem, 2.6vw, 2.25rem);
		letter-spacing: -0.028em;
		line-height: 1.05;
		color: var(--fg);
		margin: 0;
	}

	.en a {
		display: inline-flex;
		align-items: center;
		color: inherit;
		text-decoration: none;
	}

	.en a:hover {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 4px;
	}

	.etappe-gap {
		font-family: var(--font-mono);
		font-size: 9px;
		color: var(--fg-secondary);
		margin: 4px 0 0;
	}

	.eprog {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 2px;
		flex-shrink: 0;
		text-align: right;
	}

	.eprog-count {
		font-family: var(--font-mono);
		font-size: 9px;
		color: var(--fg-secondary);
		white-space: nowrap;
	}

	.eprog-count b {
		font-family: var(--font-display);
		font-size: 23px;
		font-weight: 560;
		letter-spacing: -0.02em;
		color: var(--fg);
		margin-right: 2px;
	}

	.eprog-pct {
		font-family: var(--font-mono);
		font-size: 8.5px;
		color: var(--fg-secondary);
		white-space: nowrap;
	}

	.eprog-bar {
		width: 140px;
		margin-top: 5px;
	}

	.etappe-next-row {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 4px 18px;
		margin: 4px 0 8px;
	}

	.etappe-next {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-family: var(--font-display);
		font-style: italic;
		font-size: 15px;
		color: var(--fg-secondary);
		text-decoration: none;
	}

	.etappe-next:hover {
		color: var(--fg);
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.etappe-done {
		font-family: var(--font-display);
		font-style: italic;
		font-size: 15px;
		color: var(--fg-secondary);
	}

	.etappe-open {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-family: var(--font-mono);
		font-size: 9px;
		letter-spacing: 0.03em;
		color: var(--fg-secondary);
		text-decoration: none;
		white-space: nowrap;
	}

	.etappe-open:hover {
		color: var(--fg);
		text-decoration: underline;
		text-underline-offset: 3px;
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
		gap: 14px;
		min-height: 52px;
		padding: 10px 8px;
		margin: 0 -8px;
		color: inherit;
		text-decoration: none;
		transition: background-color var(--dur-fast) var(--ease-out);
	}

	.chapter-row:hover {
		background-color: color-mix(in srgb, var(--surface-sunken) 50%, transparent);
	}

	.chapter-row.next {
		background-color: color-mix(in srgb, var(--surface-sunken) 55%, transparent);
	}

	.chapter-num {
		font-family: var(--font-display);
		font-size: 20px;
		font-weight: 500;
		letter-spacing: -0.02em;
		color: var(--fg-secondary);
		font-variant-numeric: tabular-nums;
		width: 28px;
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
		gap: 3px;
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
		font-size: 19px;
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
		white-space: nowrap;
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
		gap: 10px;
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
		padding: 12px 0;
		margin: 0;
	}

	.ziel {
		margin-top: 26px;
		background-color: var(--accent);
		color: var(--accent-fg);
		padding: 20px 24px 19px;
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 12px 24px;
		text-decoration: none;
		transition: background-color var(--dur-fast) var(--ease-out);
	}

	.ziel:hover {
		background-color: var(--accent-hover);
	}

	.ziel-main {
		display: block;
		min-width: 0;
	}

	.zk {
		display: block;
		font-family: var(--font-mono);
		font-size: 8.5px;
		letter-spacing: 0.06em;
		color: var(--on-deep-muted);
		margin-bottom: 4px;
	}

	.ziel-title {
		display: block;
		font-family: var(--font-display);
		font-weight: 520;
		font-size: 27px;
		letter-spacing: -0.025em;
		line-height: 1.1;
	}

	.ziel-link {
		font-family: var(--font-mono);
		font-size: 9px;
		letter-spacing: 0.03em;
		color: var(--on-deep-muted);
		white-space: nowrap;
	}

	:global([data-theme='dark']) .ziel {
		background-color: var(--deep-surface);
		color: var(--on-deep);
	}

	:global([data-theme='dark']) .ziel:hover {
		background-color: var(--deep-surface-hover);
	}

	:global([data-theme='dark']) .zk,
	:global([data-theme='dark']) .ziel-link {
		color: var(--on-deep-muted);
	}

	/* Loading skeleton */
	.sk {
		background-color: var(--surface-sunken);
		animation: pulse 1.8s ease-in-out infinite;
	}

	.sk-short {
		height: 10px;
		width: 42%;
		margin-bottom: 22px;
	}

	.sk-title {
		height: 60px;
		width: 75%;
		margin-bottom: 18px;
	}

	.sk-lede {
		height: 78px;
		width: 85%;
		margin-bottom: 26px;
	}

	.sk-block {
		height: 120px;
		width: 80%;
	}

	.sk-heading {
		height: 34px;
		width: 50%;
		margin-bottom: 20px;
	}

	.sk-group {
		height: 150px;
		width: 100%;
		margin-bottom: 18px;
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
		.spread {
			grid-template-columns: minmax(0, 1fr);
		}

		.left {
			position: static;
			min-height: 0;
		}

		.left-sticky {
			min-height: 0;
			padding: 28px 20px 26px;
		}

		.katalog-title {
			font-size: 56px;
		}

		.lede {
			font-size: 17.5px;
			margin-bottom: 22px;
			max-width: 36ch;
		}

		.progress-block,
		.filter-block {
			max-width: none;
		}

		.left-foot {
			padding-top: 24px;
			max-width: none;
		}

		.right {
			padding: 26px 20px 34px;
		}

		.etappe-block {
			padding: 18px 12px 14px;
			margin: 0 -12px;
		}

		.etappe-head {
			flex-direction: column;
			align-items: flex-start;
			gap: 10px;
		}

		.eprog {
			align-items: flex-start;
			text-align: left;
			width: 100%;
		}

		.eprog-bar {
			width: 100%;
			max-width: 220px;
		}

		.chapter-side {
			gap: 4px;
		}

		.chapter-arrow {
			display: none;
		}

		.chapter-num {
			font-size: 17px;
			width: 22px;
		}

		.chapter-title {
			font-size: 17px;
		}
	}

	@media (max-width: 480px) {
		.etappe-next-row {
			flex-direction: column;
			align-items: flex-start;
			gap: 6px;
		}

		.chapter-row {
			align-items: flex-start;
			gap: 10px;
		}

		.chapter-side {
			padding-top: 2px;
		}
	}
</style>
