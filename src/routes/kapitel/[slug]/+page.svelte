<script lang="ts">
	import {
		BookOpen,
		Box,
		Check,
		ChevronLeft,
		ChevronRight,
		Circle,
		Clock,
		Eye,
		EyeOff,
		FlaskConical,
		Headphones,
		Layers,
		ListChecks,
		Maximize2,
		Minimize2,
		Pause,
		PenTool,
		Play,
		Plus,
		RotateCcw,
		Save,
		Sparkles
	} from '@lucide/svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { api } from '$lib/api/endpoints';
	import { cacheChapterOffline, getOfflineChapter } from '$lib/api/offline';
	import { getApiBaseUrl } from '$lib/config';
	import {
		cleanChapterTitle,
		cleanPodcastTitle,
		cleanWikilinkLabel,
		formatChapterEyebrow,
		isSectionEmpty
	} from '$lib/domain/format';
	import { getSubjectMeta, STATUS_LABELS } from '$lib/domain/subjects';
	import { parseSectionBlocks } from '$lib/markdown/blocks';
	import { parseStructuredChapter } from '$lib/markdown/studio-parser';
	import { drillFamilyForChapter } from '$lib/drills/context';
	import {
		DISCIPLINE_META,
		disciplineForSubject,
		type ContentBlock,
		type Discipline
	} from '$lib/blocks/types';
	import BlockRenderer from '$lib/blocks/BlockRenderer.svelte';
	import InlineLabTeaser from '$lib/blocks/InlineLabTeaser.svelte';
	import FocusTimer from '$lib/components/FocusTimer.svelte';
	import ChapterDrill from '$lib/components/drill/ChapterDrill.svelte';
	import FundamentumDrawer from '$lib/components/FundamentumDrawer.svelte';
	import PencilCanvas from '$lib/components/PencilCanvas.svelte';
	import { gamificationStore } from '$lib/stores/gamification.svelte';
	import type {
		ChapterDetail,
		ChapterObjective,
		ChapterStatus,
		ErrorCategory,
		StructuredExercise
	} from '$lib/types';
	import MarkdownView from '$lib/components/MarkdownView.svelte';
	import { renderInlineMathText } from '$lib/markdown/renderer';
	import ProgressBar from '$lib/components/ProgressBar.svelte';
	import StatusBadge from '$lib/components/StatusBadge.svelte';
	import SubjectMark from '$lib/components/SubjectMark.svelte';
	import ErrorState from '$lib/components/ErrorState.svelte';
	import EmptyState from '$lib/components/EmptyState.svelte';
	import LabEmbed from '$lib/components/LabEmbed.svelte';
	import { playerStore } from '$lib/stores/player.svelte';
	import { uiStore, type ReadingFontSize } from '$lib/stores/ui.svelte';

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
	let ratedExercises = $state<Record<string, 'sicher' | 'nochmal'>>({});
	let activeCardIdx = $state(0);
	let cardFlipped = $state(false);
	let selectedLabId = $state('');
	let brokenFigures = $state<Record<string, boolean>>({});
	let readProgressPct = $state(0);
	let lastPoppedStatus = $state<ChapterStatus | null>(null);
	let lastPoppedObjId = $state<string | null>(null);
	let sketchDrawerOpen = $state(false);

	// Quick Fehlerprotokoll add state
	let quickErrorEx = $state<StructuredExercise | null>(null);
	let quickErrorWrong = $state('');
	let quickErrorPrinciple = $state('');
	let quickErrorCategory = $state<ErrorCategory>('wissensluecke');
	let savingQuickError = $state(false);

	const slug = $derived(page.params.slug || '');
	const subjectMeta = $derived(getSubjectMeta(chapter?.subject_slug));
	const studio = $derived(chapter ? parseStructuredChapter(chapter) : null);

	const discipline = $derived<Discipline>(
		studio?.discipline ?? disciplineForSubject(chapter?.subject_slug)
	);
	const disciplineMeta = $derived(DISCIPLINE_META[discipline]);
	const accentVar = $derived(subjectMeta?.colorVar ?? 'var(--accent)');

	const cleanedTitle = $derived(
		chapter ? cleanChapterTitle(chapter.title, chapter.slug) : { number: null, title: '' }
	);
	const eyebrowText = $derived(
		chapter
			? formatChapterEyebrow(subjectMeta?.name, chapter.chapter_number, cleanedTitle.number)
			: ''
	);

	// Filter out empty or horizontal-rule-only sections so zero orphan headings appear
	const nonEmptySections = $derived(
		(studio?.sections ?? []).filter((s) => !isSectionEmpty(s.body_md, s.callouts?.length ?? 0))
	);

	// Parse each section into typed rich visual HTML blocks (using backend blocks[] when available)
	const parsedSections = $derived.by(() => {
		let offset = 0;
		const usedFilenames: string[] = [];
		const out: Array<{
			id: string;
			heading: string;
			blocks: ContentBlock[];
		}> = [];
		for (const sec of nonEmptySections) {
			const res = parseSectionBlocks(sec, offset);
			offset += res.figuresUsed;
			for (const b of res.blocks) {
				if (b.type === 'figure_plate' && !usedFilenames.includes(b.filename)) {
					usedFilenames.push(b.filename);
				}
			}
			out.push({ id: sec.id, heading: sec.heading, blocks: res.blocks });
		}
		return { sections: out, usedFilenames };
	});

	// Naturalist Atlas hero specimen plate (for natural discipline when a diagram exists)
	const heroSpecimen = $derived.by(() => {
		if (discipline !== 'natural') return null;
		const candidate = (studio?.featured_figures ?? []).find((f) => !brokenFigures[f.filename]);
		return candidate ?? null;
	});

	// Remaining figures not already displayed inline or in the naturalist hero
	const extraFigures = $derived(
		(studio?.featured_figures ?? [])
			.filter(
				(f) =>
					!brokenFigures[f.filename] &&
					!parsedSections.usedFilenames.includes(f.filename) &&
					f.filename !== heroSpecimen?.filename
			)
			.slice(0, 2)
	);

	// Where to inject the inline 3D/2D lab teaser mid-chapter
	const labTeaserAfterIndex = $derived(
		studio && studio.lab_ids.length > 0 && parsedSections.sections.length > 0
			? parsedSections.sections.length >= 2
				? 0
				: 0
			: -1
	);

	const solvedCount = $derived(Object.keys(ratedExercises).length);
	const totalExercises = $derived(studio?.exercises.length ?? 0);
	const activeFlashcard = $derived(studio?.chapter_flashcards[activeCardIdx] ?? null);

	const statusPills: Array<{ key: ChapterStatus; label: string; short: string }> = [
		{ key: 'offen', label: 'Offen', short: 'Offen' },
		{ key: 'in_arbeit', label: 'In Arbeit', short: 'Arbeit' },
		{ key: 'wiederholen', label: 'Wiederholen', short: 'Wdh.' },
		{ key: 'gemeistert', label: 'Gemeistert', short: 'Fertig' }
	];

	const studioTabs = $derived.by(() => {
		const exCount = studio?.exercises.length ?? 0;
		const cardCount = studio?.chapter_flashcards.length ?? 0;
		const labCount = studio?.lab_ids.length ?? 0;
		const objCount = chapter?.objectives.length ?? studio?.lernziele.length ?? 0;
		return [
			{
				key: 'modul' as StudioTab,
				label: 'Lernmodul',
				short: 'Modul',
				icon: BookOpen,
				badge: null
			},
			{
				key: 'labor' as StudioTab,
				label: '3D & Labor',
				short: '3D/Labor',
				icon: Box,
				badge: labCount > 0 ? String(labCount) : null
			},
			{
				key: 'ueben' as StudioTab,
				label: 'Üben & Recall',
				short: 'Üben',
				icon: Layers,
				badge: exCount + cardCount > 0 ? String(exCount + cardCount) : null
			},
			{
				key: 'ziele' as StudioTab,
				label: 'Lernziele & Notizen',
				short: 'Ziele',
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
		activeCardIdx = 0;
		cardFlipped = false;
		quickErrorEx = null;
		brokenFigures = {};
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

	$effect(() => {
		if (typeof window === 'undefined') return;
		const onScroll = () => {
			const max = document.documentElement.scrollHeight - window.innerHeight;
			readProgressPct = max > 20 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
		};
		window.addEventListener('scroll', onScroll, { passive: true });
		onScroll();
		return () => window.removeEventListener('scroll', onScroll);
	});

	// Guided 5-Step "Lernpfad" helper
	const lernpfadSteps = $derived.by(() => {
		const hasLab = (studio?.lab_ids.length ?? 0) > 0;
		const items: Array<{ key: string; label: string; tab: StudioTab }> = [
			{ key: 'einstieg', label: 'Einstieg', tab: 'modul' },
			{ key: 'konzept', label: 'Konzept', tab: 'modul' },
			...(hasLab ? [{ key: 'labor', label: '3D-Labor', tab: 'labor' as StudioTab }] : []),
			{ key: 'ueben', label: 'Üben', tab: 'ueben' },
			{ key: 'ziele', label: 'Meistern', tab: 'ziele' }
		];
		return items;
	});

	const chapterDrillFamily = $derived(
		chapter ? drillFamilyForChapter(chapter.subject_slug, chapter.slug, chapter.title) : null
	);

	const nextGuidedAction = $derived.by((): { label: string; run: () => void } | null => {
		if (!studio) return null;
		const hasLab = studio.lab_ids.length > 0;
		if (activeTab === 'modul') {
			return hasLab
				? { label: 'Weiter zum 3D-Labor', run: () => (activeTab = 'labor') }
				: { label: 'Weiter zu Üben & Recall', run: () => (activeTab = 'ueben') };
		}
		if (activeTab === 'labor') {
			return { label: 'Weiter zu Üben & Recall', run: () => (activeTab = 'ueben') };
		}
		if (activeTab === 'ueben') {
			return { label: 'Weiter zu Zielen & Meistern', run: () => (activeTab = 'ziele') };
		}
		if (chapter && chapter.progress.status !== 'gemeistert') {
			return {
				label: 'Kapitel als gemeistert markieren',
				run: () => void updateStatus('gemeistert')
			};
		}
		if (chapter?.next_chapter) {
			const nextSlug = chapter.next_chapter.slug;
			return {
				label: 'Nächstes Kapitel starten',
				run: () => void goto(`/kapitel/${encodeURIComponent(nextSlug)}`)
			};
		}
		return null;
	});

	function launchLab(id: string) {
		selectedLabId = id;
		activeTab = 'labor';
		void gamificationStore.recordEvent('lab', id, '3D-Labor erkundet');
		if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
	}

	function handleKeys(e: KeyboardEvent) {
		const target = e.target as HTMLElement | null;
		if (
			target &&
			(target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
		) {
			return;
		}
		if (e.metaKey || e.ctrlKey || e.altKey) return;

		if (e.key === 'f' || e.key === 'F') {
			e.preventDefault();
			uiStore.toggleFocusMode();
			return;
		}
		if (activeTab === 'ueben' && activeFlashcard) {
			if (e.key === ' ') {
				e.preventDefault();
				cardFlipped = !cardFlipped;
				return;
			}
			if (['1', '2', '3', '4'].includes(e.key) && studio?.chapter_flashcards.length) {
				e.preventDefault();
				cardFlipped = false;
				activeCardIdx = (activeCardIdx + 1) % studio.chapter_flashcards.length;
				return;
			}
		}
		if (e.key === 'j' && chapter?.next_chapter) {
			void goto(`/kapitel/${encodeURIComponent(chapter.next_chapter.slug)}`);
		} else if (e.key === 'k' && chapter?.prev_chapter) {
			void goto(`/kapitel/${encodeURIComponent(chapter.prev_chapter.slug)}`);
		}
	}

	async function updateStatus(next: ChapterStatus) {
		if (!chapter || chapter.progress.status === next) return;
		const prev = chapter.progress.status;
		chapter = { ...chapter, progress: { ...chapter.progress, status: next } };
		lastPoppedStatus = next;
		setTimeout(() => {
			if (lastPoppedStatus === next) lastPoppedStatus = null;
		}, 240);
		try {
			await api.setProgress(chapter.slug, { status: next });
			if (next === 'gemeistert') {
				void gamificationStore.recordEvent('chapter_mastered', chapter.slug, 'Kapitel gemeistert!');
			} else {
				uiStore.toast(`Status: ${STATUS_LABELS[next]}`, 'success');
			}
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
		lastPoppedObjId = obj.id;
		setTimeout(() => {
			if (lastPoppedObjId === obj.id) lastPoppedObjId = null;
		}, 240);
		try {
			await api.setObjectiveChecked(obj.id, next);
			if (next) {
				void gamificationStore.recordEvent('lernziel', obj.id, 'Lernziel abgehakt');
			}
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

	function togglePodcast(epSlug: string, rawTitle: string) {
		const cleaned = cleanPodcastTitle(epSlug, rawTitle);
		if (playerStore.track?.slug === epSlug) {
			playerStore.togglePlay();
			return;
		}
		void playerStore.loadAndPlay({
			slug: epSlug,
			episodeCode: cleaned.code,
			title: cleaned.title,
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
				task_ref: `${cleanedTitle.title} — ${quickErrorEx.title}`,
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

	function nextCard() {
		if (!studio?.chapter_flashcards.length) return;
		cardFlipped = false;
		activeCardIdx = (activeCardIdx + 1) % studio.chapter_flashcards.length;
	}

	function prevCard() {
		if (!studio?.chapter_flashcards.length) return;
		cardFlipped = false;
		activeCardIdx =
			(activeCardIdx - 1 + studio.chapter_flashcards.length) % studio.chapter_flashcards.length;
	}
</script>

<svelte:window onkeydown={handleKeys} />

<!-- Razor-thin Top Reading Progress Bar -->
{#if chapter && !loading}
	<div
		class="pointer-events-none fixed top-0 right-0 left-0 z-40 h-[2px] bg-transparent"
		aria-hidden="true"
	>
		<div
			class="h-full origin-left transition-transform duration-75"
			style={`transform: scaleX(${(readProgressPct / 100).toFixed(4)}); background-color: ${accentVar};`}
		></div>
	</div>
{/if}

<div
	class={`mx-auto px-4 py-5 md:px-8 md:py-8 reading-scale-${uiStore.fontSize} ${disciplineMeta.accentClass} ${
		uiStore.focusMode ? 'max-w-[780px]' : 'max-w-[1160px]'
	}`}
>
	{#if loading}
		<div class="space-y-4 py-6">
			<div class="h-10 w-2/3 animate-pulse rounded-[2px] bg-[var(--surface)]"></div>
			<div class="h-12 w-full animate-pulse rounded-[2px] bg-[var(--surface)]"></div>
			<div class="h-96 animate-pulse rounded-[2px] bg-[var(--surface)]"></div>
		</div>
	{:else if errorMsg}
		<ErrorState message={errorMsg} onRetry={() => load(slug)} />
	{:else if chapter && studio}
		<!-- Top Breadcrumb + Reading Comfort Controls (Timer, S/M/L, Focus Mode) -->
		<div class="mb-3 flex flex-wrap items-center justify-between gap-2">
			<nav
				class="flex min-w-0 items-center gap-1.5 text-xs text-[var(--fg-muted)]"
				aria-label="Breadcrumb"
			>
				<a
					href="/faecher"
					class="inline-flex min-h-[44px] shrink-0 items-center hover:text-[var(--accent)] md:min-h-0"
				>
					Fächer
				</a>
				<span class="inline-flex min-h-[44px] items-center md:min-h-0" aria-hidden="true">/</span>
				{#if subjectMeta}
					<span class="inline-flex min-h-[44px] shrink-0 items-center md:min-h-0">
						<SubjectMark slug={subjectMeta.slug} size="xs" />
					</span>
					<a
						href={`/faecher/${subjectMeta.slug}`}
						class="inline-flex min-h-[44px] min-w-0 items-center hover:text-[var(--accent)] md:min-h-0"
					>
						<span class="min-w-0 truncate">{subjectMeta.name}</span>
					</a>
				{/if}
			</nav>

			<div class="flex items-center gap-1.5">
				<div class="hidden md:block">
					<FocusTimer align="right" />
				</div>

				<!-- Font Size S / M / L -->
				<div
					class="inline-flex h-11 items-center border border-[var(--border)] bg-[var(--surface)] p-0.5 md:h-8"
					role="group"
					aria-label="Schriftgrösse"
				>
					{#each ['s', 'm', 'l'] as const as sz (sz)}
						<button
							type="button"
							class={`touch-target font-data h-full min-w-[34px] rounded-[1px] px-1.5 text-[11px] font-semibold uppercase transition-colors md:min-w-[26px] ${
								uiStore.fontSize === sz
									? 'bg-[var(--fg)] text-[var(--bg)]'
									: 'text-[var(--fg-secondary)] hover:text-[var(--fg)]'
							}`}
							onclick={() => uiStore.setFontSize(sz as ReadingFontSize)}
							aria-pressed={uiStore.fontSize === sz}
							title={`Schriftgrösse ${sz.toUpperCase()}`}
						>
							{sz}
						</button>
					{/each}
				</div>

				<FundamentumDrawer />

				<button
					type="button"
					class={`touch-target inline-flex h-11 items-center gap-1.5 rounded-[2px] border px-2.5 text-xs font-medium transition-colors md:h-8 ${
						sketchDrawerOpen
							? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
							: 'border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)] hover:border-[var(--accent)] hover:text-[var(--fg)]'
					}`}
					onclick={() => (sketchDrawerOpen = !sketchDrawerOpen)}
					aria-expanded={sketchDrawerOpen}
					title="Apple Pencil / Skizzenblock öffnen"
				>
					<PenTool size={13} strokeWidth={1.7} />
					<span class="hidden sm:inline">Skizzenblock</span>
				</button>

				<button
					type="button"
					class="hidden h-8 items-center gap-1.5 rounded-[2px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--fg-secondary)] hover:border-[var(--accent)] hover:text-[var(--fg)] md:inline-flex"
					onclick={() => uiStore.toggleFocusMode()}
					title="Lesemodus umschalten (Taste F)"
				>
					{#if uiStore.focusMode}
						<Minimize2 size={13} strokeWidth={1.7} /> Fokus beenden
					{:else}
						<Maximize2 size={13} strokeWidth={1.7} /> Fokusmodus
					{/if}
				</button>
			</div>
		</div>

		{#if offlineBadge}
			<div
				class="mb-4 border-l-[3px] border-[var(--warning)] bg-[var(--warning-soft)] px-3 py-2 text-xs text-[var(--fg)]"
			>
				Offline-Kopie geladen. Änderungen werden erst wieder mit Verbindung gespeichert.
			</div>
		{/if}

		<!-- Roter Faden: guided chapter route -->
		<nav class="mb-4" aria-label="Geführter Lernpfad">
			<p class="mb-2 text-[11px] font-semibold text-[var(--accent)]">
				Dein roter Faden in diesem Kapitel
			</p>
			<ol class="relative grid grid-cols-5 gap-0">
				<span
					class="pointer-events-none absolute top-[13px] right-[10%] left-[10%] h-0.5 bg-[var(--accent)]"
					aria-hidden="true"
				></span>
				{#each lernpfadSteps as step, idx (step.key)}
					{@const active =
						(step.key === 'einstieg' && activeTab === 'modul' && readProgressPct < 15) ||
						(step.key === 'konzept' && activeTab === 'modul' && readProgressPct >= 15) ||
						(step.key !== 'einstieg' && step.key !== 'konzept' && activeTab === step.tab)}
					<li class="relative min-w-0">
						<button
							type="button"
							class="group flex min-h-[44px] w-full flex-col items-start gap-1 px-0.5 text-left"
							onclick={() => (activeTab = step.tab)}
							aria-current={active ? 'step' : undefined}
						>
							<span
								class={`font-editorial relative z-10 flex h-7 w-7 items-center justify-center border-2 text-xs font-bold transition-colors ${
									active
										? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
										: 'border-[var(--border-strong)] bg-[var(--bg)] text-[var(--fg-muted)] group-hover:border-[var(--accent)] group-hover:text-[var(--fg)]'
								}`}
								aria-hidden="true"
							>
								{idx + 1}
							</span>
							<span
								class={`text-[11px] leading-tight font-semibold sm:text-xs ${
									active
										? 'text-[var(--fg)]'
										: 'text-[var(--fg-secondary)] group-hover:text-[var(--fg)]'
								}`}
							>
								{step.label}
							</span>
						</button>
					</li>
				{/each}
			</ol>
		</nav>

		<!-- Toggleable Apple Pencil / Skizzenblock Drawer -->
		{#if sketchDrawerOpen}
			<div class="mb-5">
				<PencilCanvas
					scope="chapter"
					itemKey={chapter.slug}
					title={`Skizzenblock · ${cleanedTitle.title}`}
					height={340}
				/>
			</div>
		{/if}

		<!-- Discipline-Specific Editorial Header -->
		<header
			class={`border-t-2 border-b border-[var(--border-strong)] ${
				discipline === 'exact'
					? 'blueprint-hero px-4 pt-5 sm:px-6'
					: discipline === 'natural'
						? 'atlas-plate-hero px-4 pt-5 sm:px-6'
						: discipline === 'humanities'
							? 'chronicle-hero px-4 pt-5 sm:px-6'
							: 'salon-hero px-4 pt-7 sm:px-8'
			}`}
			style={`border-top-color: ${accentVar};`}
		>
			<div class="flex flex-col gap-3">
				{#if discipline === 'natural' && heroSpecimen}
					{@const specimenUrl = `${getApiBaseUrl()}/api/media/diagrams/${encodeURIComponent(heroSpecimen.filename)}`}
					{@const isPhoto =
						/^foto[_-]/i.test(heroSpecimen.filename) || /\.jpe?g$/i.test(heroSpecimen.filename)}
					<div class="grid gap-5 pb-3 md:grid-cols-[1.15fr_0.85fr] md:items-center">
						<div>
							<p class="font-data text-xs font-semibold" style={`color: ${accentVar};`}>
								{disciplineMeta.edition} · {eyebrowText}
							</p>
							<h1
								class="font-editorial mt-1.5 text-2xl leading-tight font-medium tracking-tight text-[var(--fg)] sm:text-4xl"
							>
								{cleanedTitle.title}
							</h1>
							<p class="font-data mt-2 text-[11px] text-[var(--fg-muted)]">
								{disciplineMeta.motto}
							</p>
						</div>
						<button
							type="button"
							class={`group relative block overflow-hidden border border-[var(--border-strong)] ${isPhoto ? 'bg-[var(--surface-sunken)]' : 'editorial-plate-frame p-2.5'}`}
							onclick={() =>
								uiStore.openLightbox({ src: specimenUrl, title: heroSpecimen.caption })}
						>
							<img
								src={specimenUrl}
								alt={heroSpecimen.caption}
								class={`aspect-[16/10] w-full object-contain ${isPhoto ? '' : 'editorial-plate-img'}`}
								onerror={() => {
									brokenFigures = { ...brokenFigures, [heroSpecimen.filename]: true };
								}}
							/>
							<span
								class="font-data mt-1.5 block truncate text-left text-[10px] text-[var(--fg-muted)]"
							>
								Tafel I · {heroSpecimen.caption}
							</span>
						</button>
					</div>
				{:else if discipline === 'languages'}
					<div class="mx-auto max-w-2xl pb-3">
						<p class="font-data text-xs font-semibold" style={`color: ${accentVar};`}>
							{disciplineMeta.edition} · {eyebrowText}
						</p>
						<h1
							class="font-editorial mt-2 text-3xl leading-[1.15] font-normal tracking-tight text-[var(--fg)] italic sm:text-4xl"
						>
							{cleanedTitle.title}
						</h1>
						<div class="mx-auto mt-3 flex items-center justify-center gap-3" aria-hidden="true">
							<span class="h-[1px] w-10 bg-[var(--border-strong)]"></span>
							<span class="h-1.5 w-1.5 rotate-45" style={`background-color: ${accentVar};`}></span>
							<span class="h-[1px] w-10 bg-[var(--border-strong)]"></span>
						</div>
						<p class="font-data mt-2 text-[11px] text-[var(--fg-muted)]">
							{disciplineMeta.motto}
						</p>
					</div>
				{:else}
					<div class="flex flex-wrap items-start justify-between gap-3">
						<div>
							<p class="font-data text-xs font-semibold" style={`color: ${accentVar};`}>
								{disciplineMeta.edition} · {eyebrowText}
							</p>
							<h1
								class={`mt-1.5 text-2xl leading-tight tracking-tight text-[var(--fg)] sm:text-4xl ${
									discipline === 'exact' ? 'font-sans font-semibold' : 'font-editorial font-medium'
								}`}
							>
								{cleanedTitle.title}
							</h1>
						</div>
						<span
							class="font-data hidden shrink-0 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-elevated)]/80 px-2.5 py-1 text-[11px] text-[var(--fg-muted)] sm:inline-block"
						>
							{disciplineMeta.motto}
						</span>
					</div>
				{/if}

				<!-- Meta Pills + Tactile 4-State Status Control -->
				<div
					class={`flex flex-col gap-3 pb-1 lg:flex-row lg:items-center ${
						discipline === 'languages' ? 'lg:justify-center' : 'lg:justify-between'
					}`}
				>
					<div class="flex flex-wrap items-center gap-2">
						{#if chapter.bm_gap}
							<StatusBadge gap={chapter.bm_gap} />
						{/if}
						{#if chapter.estimated_hours}
							<span
								class="font-data rounded-[2px] border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[11px] whitespace-nowrap text-[var(--fg-secondary)]"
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
								3D-Labor
							</button>
						{/if}
						{#if chapterDrillFamily}
							<a
								href={`/ueben?family=${chapterDrillFamily}`}
								class="inline-flex items-center gap-1 border border-[var(--border-strong)] bg-[var(--surface)] px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap text-[var(--fg)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
							>
								Drill üben →
							</a>
						{/if}
					</div>

					<!-- Tactile 4-State Segmented Status Control -->
					<div
						class="grid grid-cols-4 border border-[var(--border-strong)] bg-[var(--surface)] p-0.5 sm:inline-flex"
						role="radiogroup"
						aria-label="Kapitelstatus"
					>
						{#each statusPills as pill (pill.key)}
							{@const active = chapter.progress.status === pill.key}
							<button
								type="button"
								role="radio"
								aria-checked={active}
								class={`inline-flex min-h-[44px] items-center justify-center gap-1 rounded-[2px] px-2 text-xs font-medium whitespace-nowrap transition-colors sm:min-h-[30px] sm:px-2.5 ${
									lastPoppedStatus === pill.key ? 'feedback-pop' : ''
								} ${
									active
										? pill.key === 'gemeistert'
											? 'bg-[var(--success)] text-[var(--solid-fg)]'
											: pill.key === 'wiederholen'
												? 'bg-[var(--warning)] text-[var(--solid-fg)]'
												: pill.key === 'in_arbeit'
													? 'bg-[var(--info)] text-[var(--solid-fg)]'
													: 'bg-[var(--fg)] text-[var(--bg)]'
										: 'text-[var(--fg-secondary)] hover:text-[var(--fg)]'
								}`}
								onclick={() => void updateStatus(pill.key)}
							>
								{#if pill.key === 'gemeistert'}
									<Check size={12} strokeWidth={2.2} class="hidden sm:inline" />
								{:else if pill.key === 'wiederholen'}
									<RotateCcw size={11} strokeWidth={2} class="hidden sm:inline" />
								{:else if pill.key === 'in_arbeit'}
									<Clock size={11} strokeWidth={2} class="hidden sm:inline" />
								{:else}
									<Circle size={9} strokeWidth={2} class="hidden sm:inline" />
								{/if}
								<span class="sm:hidden">{pill.short}</span>
								<span class="hidden sm:inline">{pill.label}</span>
							</button>
						{/each}
					</div>
				</div>
			</div>

			<!-- Unclipped 4-Tab Studio Bar (4 equal columns on mobile 390px!) -->
			<div
				class="mt-3 grid grid-cols-4 border-t border-[var(--border)] sm:flex sm:gap-1"
				role="tablist"
				aria-label="Lernatelier"
			>
				{#each studioTabs as t (t.key)}
					{@const Icon = t.icon}
					<button
						type="button"
						role="tab"
						aria-selected={activeTab === t.key}
						class={`inline-flex min-h-[44px] items-center justify-center gap-1 border-b-2 px-1 py-2 text-xs font-medium whitespace-nowrap transition-colors sm:gap-1.5 sm:px-3.5 sm:text-sm ${
							activeTab === t.key
								? 'border-[var(--accent)] text-[var(--accent)]'
								: 'border-transparent text-[var(--fg-secondary)] hover:text-[var(--fg)]'
						}`}
						onclick={() => (activeTab = t.key)}
					>
						<Icon size={14} strokeWidth={1.7} class="shrink-0" />
						<span class="truncate sm:hidden">{t.short}</span>
						<span class="hidden sm:inline">{t.label}</span>
						{#if t.badge}
							<span
								class="font-data hidden rounded-[2px] bg-[var(--surface-sunken)] px-1.5 text-[10px] text-[var(--fg-muted)] sm:inline"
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
			<div class={`grid gap-10 pt-6 ${uiStore.focusMode ? '' : 'xl:grid-cols-[1fr_240px]'}`}>
				<div class="min-w-0 space-y-6">
					<!-- Sleek Inline Podcast Studio Pill(s) + Collapsible GIBB TALS Context -->
					{#if studio.linked_podcasts.length > 0 || studio.gibb_context}
						<div class="space-y-3">
							{#if studio.linked_podcasts.length > 0}
								<div class="flex flex-wrap gap-2">
									{#each studio.linked_podcasts as p (p.episode_slug)}
										{@const ep = cleanPodcastTitle(p.episode_slug, p.title)}
										{@const playing =
											playerStore.track?.slug === p.episode_slug && playerStore.playing}
										<button
											type="button"
											class={`touch-target inline-flex max-w-full items-center gap-2.5 rounded-[2px] border px-3 py-2 text-left text-xs transition-colors ${
												playing
													? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
													: 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--fg)] hover:border-[var(--accent)]'
											}`}
											onclick={() => togglePodcast(p.episode_slug, p.title)}
										>
											<span
												class="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-fg)]"
											>
												{#if playing}
													<Pause size={11} strokeWidth={2.2} />
												{:else}
													<Play size={11} strokeWidth={2.2} class="ml-0.5" />
												{/if}
											</span>
											<span class="font-data shrink-0 font-semibold text-[var(--accent)]">
												{ep.code}
											</span>
											<span class="truncate font-medium">{ep.title}</span>
											<Headphones
												size={13}
												strokeWidth={1.7}
												class="ml-1 hidden shrink-0 text-[var(--fg-muted)] sm:inline"
											/>
										</button>
									{/each}
								</div>
							{/if}

							{#if studio.gibb_context}
								<details class="group border-l-[3px] border-[var(--accent)] bg-[var(--surface)]">
									<summary
										class="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-2.5 text-xs font-semibold text-[var(--fg)] select-none"
									>
										<span class="inline-flex items-center gap-1.5 text-[var(--accent)]">
											<Sparkles size={13} strokeWidth={1.8} />
											GIBB TALS Einordnung
										</span>
										<span
											class="font-data text-[11px] font-normal text-[var(--fg-muted)] group-open:hidden"
										>
											Einblenden
										</span>
										<span
											class="font-data hidden text-[11px] font-normal text-[var(--fg-muted)] group-open:inline"
										>
											Ausblenden
										</span>
									</summary>
									<div class="border-t border-[var(--border)] px-4 py-3 text-sm">
										<MarkdownView markdown={studio.gibb_context} />
									</div>
								</details>
							{/if}
						</div>
					{/if}

					<!-- Rich Visual HTML Block Modules (alternating plates, grids, timelines, formulas, quotes, step examples) -->
					<div class="space-y-9">
						{#each parsedSections.sections as sec, idx (sec.id)}
							<section
								id={sec.id}
								class={`scroll-mt-6 ${idx > 0 ? 'border-t border-[var(--border)] pt-7' : ''} ${
									discipline === 'humanities' && idx === 0 ? 'chronicle-lead' : ''
								}`}
							>
								<h2 class="section-heading mb-4 text-2xl text-[var(--fg)]">
									{#if discipline === 'exact'}
										<span
											class="font-data mr-2 text-sm font-medium opacity-70"
											style={`color: ${accentVar};`}
										>
											§{idx + 1}
										</span>
									{/if}
									<MarkdownView markdown={sec.heading} inline />
								</h2>
								<BlockRenderer blocks={sec.blocks} {accentVar} />
							</section>

							{#if idx === labTeaserAfterIndex && studio.lab_ids.length > 0}
								<InlineLabTeaser labId={studio.lab_ids[0]} onLaunch={launchLab} />
							{/if}
						{/each}
					</div>

					<!-- Extra Visual Figure Plates not already shown inline or as hero specimen -->
					{#if extraFigures.length > 0}
						<section class="grid gap-4 border-t border-[var(--border)] pt-6 sm:grid-cols-2">
							{#each extraFigures as fig, fIdx (fig.filename)}
								{@const figUrl = `${getApiBaseUrl()}/api/media/diagrams/${encodeURIComponent(fig.filename)}`}
								{@const isPhoto = /^foto[_-]/i.test(fig.filename) || /\.jpe?g$/i.test(fig.filename)}
								<figure
									class="overflow-hidden border border-[var(--border)] bg-[var(--surface-elevated)]"
								>
									<button
										type="button"
										class={`block w-full cursor-zoom-in ${isPhoto ? 'bg-[var(--surface-sunken)]' : 'editorial-plate-frame p-2.5'}`}
										onclick={() => uiStore.openLightbox({ src: figUrl, title: fig.caption })}
									>
										<img
											src={figUrl}
											alt={fig.caption}
											loading="lazy"
											class={`aspect-[16/10] w-full object-contain ${isPhoto ? '' : 'editorial-plate-img'}`}
											onerror={() => {
												brokenFigures = { ...brokenFigures, [fig.filename]: true };
											}}
										/>
									</button>
									<figcaption
										class="flex items-center justify-between gap-2 border-t border-[var(--border)] px-3 py-2 text-xs text-[var(--fg-secondary)]"
									>
										<span class="truncate">
											<strong class="font-data text-[var(--fg)]">
												Abb. {parsedSections.usedFilenames.length + fIdx + 1}
											</strong>
											{fig.caption}
										</span>
										<span class="shrink-0 text-[var(--accent)]">Zoom</span>
									</figcaption>
								</figure>
							{/each}
						</section>
					{/if}
				</div>

				<!-- Compact Sticky Outline (hidden in Focus Mode) -->
				{#if !uiStore.focusMode}
					<aside class="hidden xl:block">
						<div class="sticky top-6 space-y-5 border-l border-[var(--border)] pl-4">
							<div>
								<p class="pb-2 text-xs font-semibold text-[var(--fg-secondary)]">In diesem Modul</p>
								<ul class="space-y-1">
									{#each nonEmptySections as sec (sec.id)}
										<li>
											<a
												href={`#${sec.id}`}
												class="block truncate py-0.5 text-xs text-[var(--fg-muted)] hover:text-[var(--accent)]"
											>
												{@html renderInlineMathText(sec.heading)}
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
													{cleanWikilinkLabel(bl.title, bl.slug)}
												</a>
											</li>
										{/each}
									</ul>
								</div>
							{/if}
						</div>
					</aside>
				{/if}
			</div>

			<!-- TAB 2: 3D & LABOR -->
		{:else if activeTab === 'labor'}
			<div class="py-6">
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
			<div class="space-y-10 py-6">
				<ChapterDrill
					subjectSlug={chapter?.subject_slug}
					chapterSlug={chapter?.slug}
					chapterTitle={chapter?.title}
				/>

				<!-- Exercise Progress Header -->
				{#if totalExercises > 0}
					<section class="border-b border-[var(--border)] pb-4">
						<div class="flex flex-wrap items-baseline justify-between gap-2">
							<h2 class="font-editorial text-2xl font-semibold text-[var(--fg)]">Übungsaufgaben</h2>
							<span class="font-data text-xs font-medium text-[var(--fg-secondary)]">
								{solvedCount} / {totalExercises} gelöst
							</span>
						</div>
						<div class="mt-2.5 max-w-sm">
							<ProgressBar
								value={solvedCount}
								max={totalExercises}
								color="var(--success)"
								label="Gelöste Übungen"
							/>
						</div>
					</section>
				{/if}

				{#if studio.exercises.length === 0}
					<EmptyState
						title="Keine Übungsaufgaben in diesem Kapitel"
						description="Nutze die Karteikarten unten oder starte einen Probetest zur aktiven Überprüfung."
						actionLabel="Zu den Probetests"
						actionHref="/probetests"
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
											class={`font-data rounded-[2px] border px-2 py-0.5 text-[11px] font-medium ${
												rating === 'sicher'
													? 'border-[var(--success)]/40 bg-[var(--success-soft)] text-[var(--success)]'
													: 'border-[var(--warning)]/40 bg-[var(--warning-soft)] text-[var(--warning)]'
											}`}
										>
											{rating === 'sicher' ? 'Sicher' : 'Nochmal üben'}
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
										<button
											type="button"
											class={`touch-target rounded-[2px] border px-2.5 py-1 text-xs font-medium ${
												rating === 'sicher'
													? 'border-[var(--success)] bg-[var(--success-soft)] text-[var(--success)]'
													: 'border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)] hover:text-[var(--fg)]'
											}`}
											onclick={() => {
												ratedExercises = { ...ratedExercises, [ex.id]: 'sicher' };
												void gamificationStore.recordEvent('exercise', ex.id, 'Aufgabe gelöst');
											}}
										>
											Sicher
										</button>
										<button
											type="button"
											class={`touch-target rounded-[2px] border px-2.5 py-1 text-xs font-medium ${
												rating === 'nochmal'
													? 'border-[var(--warning)] bg-[var(--warning-soft)] text-[var(--warning)]'
													: 'border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)] hover:text-[var(--fg)]'
											}`}
											onclick={() => (ratedExercises = { ...ratedExercises, [ex.id]: 'nochmal' })}
										>
											Nochmal üben
										</button>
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

				<!-- Smooth 3D-Flip Chapter Flashcards (Space = flip, 1-4 = next) -->
				<section class="border-t border-[var(--border-strong)] pt-8">
					<div class="mb-4 flex flex-wrap items-baseline justify-between gap-2">
						<div>
							<h2 class="font-editorial text-2xl font-semibold text-[var(--fg)]">
								Kapitel-Karteikarten
							</h2>
							<p class="font-data text-[11px] text-[var(--fg-muted)]">
								Leertaste drehen · Tasten 1–4 nächste Karte
							</p>
						</div>
						<a
							href="/werkzeuge?tab=karten"
							class="text-xs font-medium text-[var(--accent)] hover:underline"
						>
							Zur SM-2 Wiederholung
						</a>
					</div>

					{#if !activeFlashcard}
						<p class="text-sm text-[var(--fg-muted)]">Keine Karteikarten in diesem Kapitel.</p>
					{:else}
						<div class="mx-auto max-w-xl">
							<div class="mb-2 flex items-center justify-between text-xs text-[var(--fg-muted)]">
								<span class="font-data">
									Karte {activeCardIdx + 1} / {studio.chapter_flashcards.length}
								</span>
								<div class="flex gap-1.5">
									<button
										type="button"
										class="btn btn-secondary !min-h-[32px] !px-2.5 text-xs"
										onclick={prevCard}
									>
										<ChevronLeft size={14} strokeWidth={1.8} />
									</button>
									<button
										type="button"
										class="btn btn-secondary !min-h-[32px] !px-2.5 text-xs"
										onclick={nextCard}
									>
										<ChevronRight size={14} strokeWidth={1.8} />
									</button>
								</div>
							</div>

							<button
								type="button"
								class="flashcard-scene block w-full cursor-pointer text-left"
								onclick={() => (cardFlipped = !cardFlipped)}
								aria-label={cardFlipped ? 'Frage anzeigen' : 'Antwort aufdecken'}
							>
								<div class={`flashcard-inner ${cardFlipped ? 'is-flipped' : ''}`}>
									<div
										class="flashcard-face flex min-h-[170px] flex-col justify-between rounded-none border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-6"
									>
										<span class="font-data text-[10px] font-semibold text-[var(--fg-muted)]">
											Frage · tippen zum Drehen
										</span>
										<div class="my-3">
											<MarkdownView markdown={activeFlashcard.question} />
										</div>
										<span class="text-xs text-[var(--accent)]">Antwort anzeigen</span>
									</div>

									<div
										class="flashcard-face flashcard-back flex flex-col justify-between rounded-none border border-[var(--accent)]/60 bg-[var(--accent-soft)] p-6"
									>
										<span class="font-data text-[10px] font-semibold text-[var(--accent)]">
											Antwort
										</span>
										<div class="my-3">
											<MarkdownView markdown={activeFlashcard.answer} />
										</div>
										<span class="text-xs text-[var(--fg-secondary)]">Tippen für Frage</span>
									</div>
								</div>
							</button>
						</div>
					{/if}
				</section>
			</div>

			<!-- TAB 4: LERNZIELE & NOTIZEN -->
		{:else if activeTab === 'ziele'}
			<div class="grid gap-10 py-6 lg:grid-cols-2">
				<section>
					<h2 class="font-editorial mb-3 text-xl font-semibold text-[var(--fg)]">SMK-Lernziele</h2>
					{#if chapter.objectives.length > 0}
						<ul
							class="divide-y divide-[var(--border)] border-t border-b border-[var(--border-strong)]"
						>
							{#each chapter.objectives as obj (obj.id)}
								<li>
									<label
										class={`flex min-h-[44px] cursor-pointer items-start gap-2.5 py-3 text-sm ${
											lastPoppedObjId === obj.id ? 'feedback-pop' : ''
										}`}
									>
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
						<EmptyState
							title="Keine Lernziele hinterlegt"
							description="Nutze deine eigenen Notizen rechts, um deine Ziele für dieses Kapitel festzuhalten."
						/>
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
						<span class="font-data hidden text-[11px] text-[var(--fg-muted)] sm:inline">
							j / k Kapitel · F Fokus
						</span>
					</div>
				</section>
			</div>
		{/if}

		<!-- Guided Next Step Action Strip -->
		{#if nextGuidedAction}
			<div
				class="mt-8 flex flex-wrap items-center justify-between gap-3 border border-l-[4px] border-[var(--accent)]/40 border-l-[var(--accent)] bg-[var(--surface-elevated)] px-4 py-3"
			>
				<span class="font-data text-xs text-[var(--fg-secondary)]">
					Nächster geführter Schritt in diesem Kapitel
				</span>
				<button
					type="button"
					class="btn btn-primary text-xs"
					onclick={() => {
						nextGuidedAction.run();
						if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
					}}
				>
					{nextGuidedAction.label}
					<ChevronRight size={14} strokeWidth={2} />
				</button>
			</div>
		{/if}

		<!-- Prev / Next Chapter Footer (clean titles!) -->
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
							{cleanChapterTitle(chapter.prev_chapter.title, chapter.prev_chapter.slug).title}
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
							{cleanChapterTitle(chapter.next_chapter.title, chapter.next_chapter.slug).title}
						</span>
					</div>
					<ChevronRight size={18} strokeWidth={1.7} class="shrink-0 text-[var(--fg-muted)]" />
				</a>
			{/if}
		</nav>
	{/if}
</div>
