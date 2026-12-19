<script lang="ts">
	import {
		Box,
		ChevronLeft,
		ChevronRight,
		Eye,
		EyeOff,
		FlaskConical,
		Headphones,
		Layers,
		ListChecks,
		Plus,
		Save,
		Sparkles,
		BookOpen
	} from '@lucide/svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { api } from '$lib/api/endpoints';
	import { cacheChapterOffline, getOfflineChapter } from '$lib/api/offline';
	import { getApiBaseUrl } from '$lib/config';
	import { getSubjectMeta, STATUS_LABELS } from '$lib/domain/subjects';
	import { parseStructuredChapter } from '$lib/markdown/studio-parser';
	import type {
		ChapterDetail,
		ChapterObjective,
		ChapterStatus,
		ErrorCategory,
		StructuredExercise
	} from '$lib/types';
	import MarkdownView from '$lib/components/MarkdownView.svelte';
	import StatusBadge from '$lib/components/StatusBadge.svelte';
	import SubjectMark from '$lib/components/SubjectMark.svelte';
	import ErrorState from '$lib/components/ErrorState.svelte';
	import EmptyState from '$lib/components/EmptyState.svelte';
	import LabEmbed from '$lib/components/LabEmbed.svelte';
	import { playerStore } from '$lib/stores/player.svelte';
	import { uiStore } from '$lib/stores/ui.svelte';

	type StudioTab = 'modul' | 'labor' | 'ueben' | 'ziele';

	let chapter = $state<ChapterDetail | null>(null);
	let loading = $state(true);
	let errorMsg = $state<string | null>(null);
	let activeTab = $state<StudioTab>('modul');
	let noteDraft = $state('');
	let savingNote = $state(false);
	let offlineBadge = $state(false);

	// Interactive Üben & Recall state
	let revealedExercises = $state<Record<string, boolean>>({});
	let ratedExercises = $state<Record<string, 'gut' | 'unsicher' | 'schwer'>>({});
	let flippedCards = $state<Record<string, boolean>>({});
	let selectedLabId = $state('');

	// Quick Fehlerprotokoll add state
	let quickErrorEx = $state<StructuredExercise | null>(null);
	let quickErrorWrong = $state('');
	let quickErrorPrinciple = $state('');
	let quickErrorCategory = $state<ErrorCategory>('wissensluecke');
	let savingQuickError = $state(false);
	let brokenFigures = $state<Record<string, boolean>>({});

	const slug = $derived(page.params.slug || '');
	const subjectMeta = $derived(getSubjectMeta(chapter?.subject_slug));
	const studio = $derived(chapter ? parseStructuredChapter(chapter) : null);
	const statuses: ChapterStatus[] = ['offen', 'in_arbeit', 'wiederholen', 'gemeistert'];

	const studioTabs = $derived.by(() => {
		const exCount = studio?.exercises.length ?? 0;
		const cardCount = studio?.chapter_flashcards.length ?? 0;
		const labCount = studio?.lab_ids.length ?? 0;
		const objCount = chapter?.objectives.length ?? studio?.lernziele.length ?? 0;
		return [
			{ key: 'modul' as StudioTab, label: 'Lernmodul', icon: BookOpen, badge: null },
			{
				key: 'labor' as StudioTab,
				label: '3D & Labor',
				icon: Box,
				badge: labCount > 0 ? String(labCount) : null
			},
			{
				key: 'ueben' as StudioTab,
				label: 'Üben & Recall',
				icon: Layers,
				badge: exCount + cardCount > 0 ? String(exCount + cardCount) : null
			},
			{
				key: 'ziele' as StudioTab,
				label: 'Lernziele & Notizen',
				icon: ListChecks,
				badge: objCount > 0 ? String(objCount) : null
			}
		];
	});

	async function load(s: string) {
		if (!s) return;
		loading = true;
		errorMsg = null;
		offlineBadge = false;
		activeTab = 'modul';
		revealedExercises = {};
		ratedExercises = {};
		flippedCards = {};
		quickErrorEx = null;
		try {
			const res = await api.chapter(s);
			chapter = res;
			noteDraft = res.note?.body_markdown ?? '';
			const parsed = parseStructuredChapter(res);
			selectedLabId = parsed.lab_ids[0] ?? '';
			void cacheChapterOffline(res);
		} catch (err) {
			const cached = await getOfflineChapter(s);
			if (cached) {
				chapter = cached;
				noteDraft = cached.note?.body_markdown ?? '';
				const parsed = parseStructuredChapter(cached);
				selectedLabId = parsed.lab_ids[0] ?? '';
				offlineBadge = true;
			} else {
				errorMsg = err instanceof Error ? err.message : 'Kapitel konnte nicht geladen werden.';
			}
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		void load(slug);
	});

	function handleKeys(e: KeyboardEvent) {
		const target = e.target as HTMLElement | null;
		if (
			target &&
			(target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
		) {
			return;
		}
		if (e.metaKey || e.ctrlKey || e.altKey) return;
		if (e.key === 'j' && chapter?.next_chapter) {
			void goto(`/kapitel/${encodeURIComponent(chapter.next_chapter.slug)}`);
		} else if (e.key === 'k' && chapter?.prev_chapter) {
			void goto(`/kapitel/${encodeURIComponent(chapter.prev_chapter.slug)}`);
		}
	}

	async function updateStatus(next: ChapterStatus) {
		if (!chapter) return;
		const prev = chapter.progress.status;
		chapter = { ...chapter, progress: { ...chapter.progress, status: next } };
		try {
			await api.setProgress(chapter.slug, { status: next });
			uiStore.toast(`Status: ${STATUS_LABELS[next]}`, 'success');
		} catch {
			chapter = { ...chapter, progress: { ...chapter.progress, status: prev } };
			uiStore.toast('Status konnte nicht gespeichert werden.', 'error');
		}
	}

	async function toggleObjective(obj: ChapterObjective) {
		if (!chapter) return;
		const next = !obj.checked;
		chapter = {
			...chapter,
			objectives: chapter.objectives.map((o) => (o.id === obj.id ? { ...o, checked: next } : o))
		};
		try {
			await api.setObjectiveChecked(obj.id, next);
		} catch {
			chapter = {
				...chapter,
				objectives: chapter.objectives.map((o) =>
					o.id === obj.id ? { ...o, checked: obj.checked } : o
				)
			};
			uiStore.toast('Lernziel konnte nicht gespeichert werden.', 'error');
		}
	}

	async function saveNote() {
		if (!chapter) return;
		savingNote = true;
		try {
			await api.saveNote(chapter.slug, noteDraft);
			uiStore.toast('Notiz gespeichert.', 'success');
		} catch {
			uiStore.toast('Notiz konnte nicht gespeichert werden.', 'error');
		} finally {
			savingNote = false;
		}
	}

	function playPodcast(epSlug: string, title: string) {
		const epMatch = /^(EP\d{2})/i.exec(epSlug);
		void playerStore.loadAndPlay({
			slug: epSlug,
			episodeCode: epMatch ? epMatch[1].toUpperCase() : 'EP',
			title,
			audioUrl: `/api/media/audio/${encodeURIComponent(epSlug)}.mp3`,
			subjectSlug: chapter?.subject_slug
		});
	}

	async function submitQuickError(e: SubmitEvent) {
		e.preventDefault();
		if (!chapter || !quickErrorEx || !quickErrorWrong.trim() || !quickErrorPrinciple.trim()) return;
		savingQuickError = true;
		try {
			await api.createFehler({
				occurred_on: new Date().toISOString().slice(0, 10),
				subject_slug: chapter.subject_slug || 'mathematik',
				document_slug: chapter.slug,
				task_ref: `${chapter.title} — ${quickErrorEx.title}`,
				error_category: quickErrorCategory,
				what_went_wrong: quickErrorWrong.trim(),
				correct_principle: quickErrorPrinciple.trim()
			});
			quickErrorEx = null;
			quickErrorWrong = '';
			quickErrorPrinciple = '';
			uiStore.toast('Ins Fehlerprotokoll übernommen.', 'success');
		} catch {
			uiStore.toast('Speichern fehlgeschlagen.', 'error');
		} finally {
			savingQuickError = false;
		}
	}
</script>

<svelte:window onkeydown={handleKeys} />

<div class="mx-auto max-w-[1160px] px-4 py-6 md:px-8 md:py-9">
	{#if loading}
		<div class="space-y-4 py-6">
			<div class="h-10 w-2/3 animate-pulse rounded-[2px] bg-[var(--surface)]"></div>
			<div class="h-12 w-full animate-pulse rounded-[2px] bg-[var(--surface)]"></div>
			<div class="h-96 animate-pulse rounded-[2px] bg-[var(--surface)]"></div>
		</div>
	{:else if errorMsg}
		<ErrorState message={errorMsg} onRetry={() => load(slug)} />
	{:else if chapter && studio}
		<!-- Breadcrumb & Studio Header -->
		<nav
			class="mb-3 flex flex-wrap items-center gap-1.5 text-xs text-[var(--fg-muted)]"
			aria-label="Breadcrumb"
		>
			<a href="/faecher" class="hover:text-[var(--accent)]">Fächer</a>
			<span>/</span>
			{#if subjectMeta}
				<SubjectMark slug={subjectMeta.slug} size="xs" />
				<a href={`/faecher/${subjectMeta.slug}`} class="hover:text-[var(--accent)]">
					{subjectMeta.name}
				</a>
				<span>/</span>
			{/if}
			<span class="truncate text-[var(--fg-secondary)]">{chapter.title}</span>
		</nav>

		{#if offlineBadge}
			<div
				class="mb-4 border-l-[3px] border-[var(--warning)] bg-[var(--warning-soft)] px-3 py-2 text-xs text-[var(--fg)]"
			>
				Offline-Kopie geladen. Änderungen werden erst wieder mit Verbindung gespeichert.
			</div>
		{/if}

		<header
			class="border-t-2 border-b border-[var(--border-strong)] py-5"
			style={`border-top-color: ${subjectMeta?.colorVar ?? 'var(--accent)'};`}
		>
			<div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
				<div class="min-w-0 flex-1">
					<h1
						class="font-editorial text-2xl font-medium tracking-tight text-[var(--fg)] sm:text-3xl"
					>
						{chapter.title}
					</h1>
					<div class="mt-3 flex flex-wrap items-center gap-2">
						<StatusBadge status={chapter.progress.status} />
						{#if chapter.bm_gap}
							<StatusBadge gap={chapter.bm_gap} />
						{/if}
						{#if chapter.estimated_hours}
							<span
								class="font-data rounded-[2px] border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 text-[11px] whitespace-nowrap text-[var(--fg-secondary)]"
							>
								{chapter.estimated_hours} Std.
							</span>
						{/if}
						{#if studio.lab_ids.length > 0}
							<button
								type="button"
								class="font-data inline-flex items-center gap-1 rounded-[2px] border border-[var(--accent)]/50 bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium whitespace-nowrap text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
								onclick={() => (activeTab = 'labor')}
							>
								<FlaskConical size={11} strokeWidth={1.8} />
								Labor starten
							</button>
						{/if}
					</div>
				</div>

				<div class="flex shrink-0 items-center gap-2">
					<label for="studio-status" class="sr-only">Kapitelstatus</label>
					<select
						id="studio-status"
						class="field-select w-full text-xs sm:w-36"
						value={chapter.progress.status}
						onchange={(e) =>
							void updateStatus((e.currentTarget as HTMLSelectElement).value as ChapterStatus)}
					>
						{#each statuses as st (st)}
							<option value={st}>{STATUS_LABELS[st]}</option>
						{/each}
					</select>
				</div>
			</div>

			<!-- 4-Tab Learning Studio Navigation -->
			<div class="mt-5 flex gap-1 overflow-x-auto" role="tablist" aria-label="Lernatelier">
				{#each studioTabs as t (t.key)}
					{@const Icon = t.icon}
					<button
						type="button"
						role="tab"
						aria-selected={activeTab === t.key}
						class={`inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
							activeTab === t.key
								? 'border-[var(--accent)] text-[var(--accent)]'
								: 'border-transparent text-[var(--fg-secondary)] hover:text-[var(--fg)]'
						}`}
						onclick={() => (activeTab = t.key)}
					>
						<Icon size={15} strokeWidth={1.7} />
						{t.label}
						{#if t.badge}
							<span
								class="font-data py-0.2 rounded-[2px] bg-[var(--surface-sunken)] px-1.5 text-[10px] text-[var(--fg-muted)]"
							>
								{t.badge}
							</span>
						{/if}
					</button>
				{/each}
			</div>
		</header>

		<!-- TAB 1: LERNMODUL -->
		{#if activeTab === 'modul'}
			<div class="grid gap-10 pt-8 xl:grid-cols-[1fr_250px]">
				<div class="min-w-0 space-y-8">
					<!-- Podcast Launcher Pills -->
					{#if studio.linked_podcasts.length > 0 || chapter.related_podcasts.length > 0}
						<div class="flex flex-wrap gap-2">
							{#each studio.linked_podcasts as p (p.episode_slug)}
								<button
									type="button"
									class="inline-flex items-center gap-2 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
									onclick={() => playPodcast(p.episode_slug, p.title)}
								>
									<Headphones size={14} strokeWidth={1.8} class="text-[var(--accent)]" />
									<span>{p.title}</span>
								</button>
							{/each}
						</div>
					{/if}

					<!-- GIBB TALS Context Strip -->
					{#if studio.gibb_context}
						<section class="border-l-[3px] border-[var(--accent)] bg-[var(--surface)] px-5 py-4">
							<div
								class="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)]"
							>
								<Sparkles size={13} strokeWidth={1.8} />
								GIBB Technische BM (TALS) Einordnung
							</div>
							<MarkdownView markdown={studio.gibb_context} />
						</section>
					{/if}

					<!-- Featured Visual Plates from 98_Skizzen -->
					{#if studio.featured_figures.filter((f) => !brokenFigures[f.filename]).length > 0}
						<section class="grid gap-4 sm:grid-cols-2">
							{#each studio.featured_figures
								.filter((f) => !brokenFigures[f.filename])
								.slice(0, 2) as fig (fig.filename)}
								{@const figUrl = `${getApiBaseUrl()}/api/media/diagrams/${encodeURIComponent(fig.filename)}`}
								<figure
									class="overflow-hidden border border-[var(--border)] bg-[var(--surface-elevated)]"
								>
									<button
										type="button"
										class="block w-full cursor-zoom-in bg-[var(--surface-sunken)]"
										onclick={() => uiStore.openLightbox({ src: figUrl, title: fig.caption })}
									>
										<img
											src={figUrl}
											alt={fig.caption}
											loading="lazy"
											class="aspect-[16/10] w-full object-contain"
											onerror={() => {
												brokenFigures = { ...brokenFigures, [fig.filename]: true };
											}}
										/>
									</button>
									<figcaption
										class="flex items-center justify-between gap-2 border-t border-[var(--border)] px-3 py-2 text-xs text-[var(--fg-secondary)]"
									>
										<span class="truncate">{fig.caption}</span>
										<span class="shrink-0 text-[var(--accent)]">Vergrössern</span>
									</figcaption>
								</figure>
							{/each}
						</section>
					{/if}

					<!-- Structured Concept Modules -->
					<div class="space-y-8">
						{#each studio.sections as sec (sec.id)}
							<section id={sec.id} class="scroll-mt-6 border-t border-[var(--border)] pt-6">
								<h2 class="font-editorial mb-4 text-2xl font-semibold text-[var(--fg)]">
									{sec.heading}
								</h2>
								<MarkdownView markdown={sec.body_md} />
							</section>
						{/each}
					</div>
				</div>

				<!-- Compact Sticky Chapter Outline (Desktop) -->
				<aside class="hidden xl:block">
					<div class="sticky top-6 space-y-5 border-l border-[var(--border)] pl-4">
						<div>
							<p class="pb-2 text-xs font-semibold text-[var(--fg-secondary)]">In diesem Modul</p>
							<ul class="space-y-1">
								{#each studio.sections as sec (sec.id)}
									<li>
										<a
											href={`#${sec.id}`}
											class="block truncate py-0.5 text-xs text-[var(--fg-muted)] hover:text-[var(--accent)]"
										>
											{sec.heading}
										</a>
									</li>
								{/each}
							</ul>
						</div>

						{#if chapter.backlinks.length > 0}
							<div class="border-t border-[var(--border)] pt-4">
								<p class="pb-2 text-xs font-semibold text-[var(--fg-secondary)]">Verknüpfungen</p>
								<ul class="space-y-1">
									{#each chapter.backlinks.slice(0, 6) as bl (bl.slug)}
										<li>
											<a
												href={`/kapitel/${encodeURIComponent(bl.slug)}`}
												class="block truncate text-xs text-[var(--info)] hover:text-[var(--accent)] hover:underline"
											>
												{bl.title}
											</a>
										</li>
									{/each}
								</ul>
							</div>
						{/if}
					</div>
				</aside>
			</div>

			<!-- TAB 2: 3D & LABOR -->
		{:else if activeTab === 'labor'}
			<div class="py-8">
				{#if studio.lab_ids.length === 0}
					<EmptyState
						title="Kein spezifisches Kapitel-Labor verknüpft"
						description="Entdecke alle 12 interaktiven 3D- und Simulations-Labore im Labor-Katalog."
						actionLabel="Alle Labore öffnen"
						actionHref="/labore"
					/>
				{:else}
					{#if studio.lab_ids.length > 1}
						<div class="mb-4 flex flex-wrap gap-2">
							{#each studio.lab_ids as id (id)}
								<button
									type="button"
									class={`btn text-xs ${selectedLabId === id ? 'btn-primary' : 'btn-secondary'}`}
									onclick={() => (selectedLabId = id)}
								>
									<Box size={14} strokeWidth={1.7} />
									{id}
								</button>
							{/each}
						</div>
					{/if}
					<LabEmbed labId={selectedLabId || studio.lab_ids[0]} />
				{/if}
			</div>

			<!-- TAB 3: ÜBEN & RECALL -->
		{:else if activeTab === 'ueben'}
			<div class="space-y-10 py-8">
				<!-- Interactive Practice Exercises -->
				<section>
					<h2 class="font-editorial mb-4 text-2xl font-semibold text-[var(--fg)]">
						Interaktive Aufgaben ({studio.exercises.length})
					</h2>

					{#if studio.exercises.length === 0}
						<EmptyState
							title="Keine Übungsaufgaben in diesem Kapitel"
							description="Nutze die Karteikarten unten oder die Probetests zur aktiven Überprüfung."
						/>
					{:else}
						<div class="space-y-4">
							{#each studio.exercises as ex, i (ex.id)}
								{@const revealed = Boolean(revealedExercises[ex.id])}
								{@const rating = ratedExercises[ex.id]}
								<article
									class="border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-5"
								>
									<div class="mb-3 flex flex-wrap items-center justify-between gap-2">
										<h3 class="font-editorial text-lg font-semibold text-[var(--fg)]">
											{ex.title || `Aufgabe ${i + 1}`}
										</h3>
										{#if rating}
											<span
												class="font-data rounded-[2px] border border-[var(--border)] px-2 py-0.5 text-[11px] font-medium text-[var(--fg-secondary)]"
											>
												Selbstcheck: {rating}
											</span>
										{/if}
									</div>

									<MarkdownView markdown={ex.prompt_md} />

									<div
										class="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-3"
									>
										{#if ex.solution_md}
											<button
												type="button"
												class="btn btn-secondary text-xs"
												onclick={() =>
													(revealedExercises = {
														...revealedExercises,
														[ex.id]: !revealed
													})}
											>
												{#if revealed}
													<EyeOff size={14} strokeWidth={1.7} /> Musterlösung verbergen
												{:else}
													<Eye size={14} strokeWidth={1.7} /> Musterlösung anzeigen
												{/if}
											</button>
										{/if}

										<div class="ml-auto flex flex-wrap items-center gap-1.5">
											{#each ['gut', 'unsicher', 'schwer'] as const as r (r)}
												<button
													type="button"
													class={`rounded-[2px] border px-2 py-1 text-xs font-medium capitalize ${
														rating === r
															? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
															: 'border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)]'
													}`}
													onclick={() => (ratedExercises = { ...ratedExercises, [ex.id]: r })}
												>
													{r}
												</button>
											{/each}
											<button
												type="button"
												class="btn btn-ghost text-xs text-[var(--warning)]"
												onclick={() => {
													quickErrorEx = ex;
													quickErrorWrong = '';
													quickErrorPrinciple = '';
												}}
											>
												<Plus size={13} strokeWidth={1.8} /> Fehlerprotokoll
											</button>
										</div>
									</div>

									{#if revealed && ex.solution_md}
										<div
											class="mt-4 border-l-[3px] border-[var(--success)] bg-[var(--success-soft)] px-4 py-3"
										>
											<p class="mb-2 text-xs font-semibold text-[var(--success)]">Musterlösung</p>
											<MarkdownView markdown={ex.solution_md} />
										</div>
									{/if}
								</article>
							{/each}
						</div>
					{/if}
				</section>

				<!-- Inline Quick Fehlerprotokoll Form -->
				{#if quickErrorEx}
					<form
						class="space-y-3 border-t-2 border-[var(--warning)] bg-[var(--surface)] p-5"
						onsubmit={submitQuickError}
					>
						<h3 class="font-editorial text-lg font-semibold text-[var(--fg)]">
							Ins Fehlerprotokoll übernehmen: {quickErrorEx.title}
						</h3>
						<div>
							<label for="qe-cat" class="field-label">Fehlerkategorie</label>
							<select id="qe-cat" bind:value={quickErrorCategory} class="field-select text-sm">
								<option value="wissensluecke">Wissenslücke</option>
								<option value="fluechtigkeit">Flüchtigkeitsfehler</option>
								<option value="zeit">Zeitdruck</option>
								<option value="lesefehler">Lesefehler</option>
							</select>
						</div>
						<div class="grid gap-3 sm:grid-cols-2">
							<div>
								<label for="qe-wrong" class="field-label">Was ging schief?</label>
								<textarea
									id="qe-wrong"
									rows={2}
									bind:value={quickErrorWrong}
									class="field-textarea text-sm"
									required></textarea>
							</div>
							<div>
								<label for="qe-right" class="field-label">Korrektes Prinzip</label>
								<textarea
									id="qe-right"
									rows={2}
									bind:value={quickErrorPrinciple}
									class="field-textarea text-sm"
									required></textarea>
							</div>
						</div>
						<div class="flex gap-2">
							<button type="submit" class="btn btn-primary text-xs" disabled={savingQuickError}>
								{savingQuickError ? 'Speichern…' : 'Fehler speichern'}
							</button>
							<button
								type="button"
								class="btn btn-ghost text-xs"
								onclick={() => (quickErrorEx = null)}
							>
								Abbrechen
							</button>
						</div>
					</form>
				{/if}

				<!-- Chapter Active Recall Flashcards -->
				<section class="border-t border-[var(--border-strong)] pt-8">
					<div class="mb-4 flex items-baseline justify-between gap-2">
						<h2 class="font-editorial text-2xl font-semibold text-[var(--fg)]">
							Kapitel-Karteikarten ({studio.chapter_flashcards.length})
						</h2>
						<a
							href="/werkzeuge?tab=karten"
							class="text-xs font-medium text-[var(--accent)] hover:underline"
						>
							SM-2 Wiederholung öffnen
						</a>
					</div>

					{#if studio.chapter_flashcards.length === 0}
						<p class="text-sm text-[var(--fg-muted)]">Keine Karteikarten in diesem Kapitel.</p>
					{:else}
						<div class="grid gap-3 sm:grid-cols-2">
							{#each studio.chapter_flashcards as card (card.id)}
								{@const flipped = Boolean(flippedCards[card.id])}
								<button
									type="button"
									class="flex min-h-[120px] flex-col justify-between border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-4 text-left hover:border-[var(--accent)]"
									onclick={() => (flippedCards = { ...flippedCards, [card.id]: !flipped })}
								>
									<span class="font-data text-[10px] font-medium text-[var(--fg-muted)]">
										{flipped ? 'Antwort (klicken für Frage)' : 'Frage (klicken zum Aufdecken)'}
									</span>
									<div class="mt-2">
										<MarkdownView markdown={flipped ? card.answer : card.question} />
									</div>
								</button>
							{/each}
						</div>
					{/if}
				</section>
			</div>

			<!-- TAB 4: LERNZIELE & NOTIZEN -->
		{:else if activeTab === 'ziele'}
			<div class="grid gap-10 py-8 lg:grid-cols-2">
				<section>
					<h2 class="font-editorial mb-3 text-xl font-semibold text-[var(--fg)]">SMK-Lernziele</h2>
					{#if chapter.objectives.length > 0}
						<ul
							class="divide-y divide-[var(--border)] border-t border-b border-[var(--border-strong)]"
						>
							{#each chapter.objectives as obj (obj.id)}
								<li>
									<label class="flex cursor-pointer items-start gap-2.5 py-3 text-sm">
										<input
											type="checkbox"
											checked={obj.checked}
											onchange={() => void toggleObjective(obj)}
											class="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent)]"
										/>
										<span
											class={obj.checked
												? 'text-[var(--fg-muted)] line-through'
												: 'text-[var(--fg)]'}
										>
											{obj.text}
										</span>
									</label>
								</li>
							{/each}
						</ul>
					{:else if studio.lernziele.length > 0}
						<ul class="divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
							{#each studio.lernziele as lz (lz.id)}
								<li class="py-2.5 text-sm text-[var(--fg)]">{lz.text}</li>
							{/each}
						</ul>
					{:else}
						<p class="text-sm text-[var(--fg-muted)]">Keine Lernziele vorhanden.</p>
					{/if}
				</section>

				<section>
					<label
						for="studio-note"
						class="font-editorial mb-3 block text-xl font-semibold text-[var(--fg)]"
					>
						Persönliche Notizen
					</label>
					<textarea
						id="studio-note"
						rows={9}
						bind:value={noteDraft}
						placeholder="Merksätze, offene Fragen, Eselsbrücken…"
						class="field-textarea text-sm"></textarea>
					<div class="mt-3 flex items-center justify-between gap-3">
						<button
							type="button"
							class="btn btn-primary text-xs"
							disabled={savingNote}
							onclick={() => void saveNote()}
						>
							<Save size={14} strokeWidth={1.7} />
							{savingNote ? 'Speichern…' : 'Notiz speichern'}
						</button>
						<span class="font-data text-[11px] text-[var(--fg-muted)]">
							j / k Kapitel wechseln
						</span>
					</div>
				</section>
			</div>
		{/if}

		<!-- Prev / Next Chapter Footer -->
		<nav
			class="mt-12 grid gap-3 border-t border-[var(--border-strong)] pt-6 sm:grid-cols-2"
			aria-label="Kapitelnavigation"
		>
			{#if chapter.prev_chapter}
				<a
					href={`/kapitel/${encodeURIComponent(chapter.prev_chapter.slug)}`}
					class="flex items-center gap-2 rounded-[2px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-left hover:border-[var(--accent)]"
				>
					<ChevronLeft size={18} strokeWidth={1.7} class="shrink-0 text-[var(--fg-muted)]" />
					<div class="min-w-0">
						<span class="block text-[11px] text-[var(--fg-muted)]">Vorheriges Kapitel</span>
						<span class="font-editorial block truncate text-sm font-medium text-[var(--fg)]">
							{chapter.prev_chapter.title}
						</span>
					</div>
				</a>
			{:else}
				<div></div>
			{/if}

			{#if chapter.next_chapter}
				<a
					href={`/kapitel/${encodeURIComponent(chapter.next_chapter.slug)}`}
					class="flex items-center justify-end gap-2 rounded-[2px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-right hover:border-[var(--accent)]"
				>
					<div class="min-w-0">
						<span class="block text-[11px] text-[var(--fg-muted)]">Nächstes Kapitel</span>
						<span class="font-editorial block truncate text-sm font-medium text-[var(--fg)]">
							{chapter.next_chapter.title}
						</span>
					</div>
					<ChevronRight size={18} strokeWidth={1.7} class="shrink-0 text-[var(--fg-muted)]" />
				</a>
			{/if}
		</nav>
	{/if}
</div>
