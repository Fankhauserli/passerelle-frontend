<script lang="ts">
	import { tick } from 'svelte';
	import {
		Check,
		ChevronLeft,
		ChevronRight,
		Circle,
		Clock,
		Eye,
		EyeOff,
		Headphones,
		Maximize2,
		Minimize2,
		Pause,
		PenTool,
		Play,
		Plus,
		RefreshCw,
		RotateCcw,
		Save,
		Sparkles,
		ZoomIn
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
		isSectionEmpty
	} from '$lib/domain/format';
	import { BM_GAP_LABELS, STATUS_LABELS, SUBJECTS, getSubjectMeta } from '$lib/domain/subjects';
	import { LOCAL_XP_FALLBACK } from '$lib/domain/gamification';
	import { parseSectionBlocks } from '$lib/markdown/blocks';
	import { parseStructuredChapter } from '$lib/markdown/studio-parser';
	import { drillFamilyForChapter } from '$lib/drills/context';
	import { getLabById } from '$lib/labs/registry';
	import {
		DISCIPLINE_META,
		disciplineForSubject,
		type ContentBlock,
		type Discipline,
		type TimelineItem
	} from '$lib/blocks/types';
	import BlockRenderer from '$lib/blocks/BlockRenderer.svelte';
	import FigurePlateShowcase from '$lib/blocks/FigurePlateShowcase.svelte';
	import InlineLabTeaser from '$lib/blocks/InlineLabTeaser.svelte';
	import SubjectVisual from '$lib/blocks/SubjectVisual.svelte';
	import MarkdownView from '$lib/components/MarkdownView.svelte';
	import FocusTimer from '$lib/components/FocusTimer.svelte';
	import FundamentumDrawer from '$lib/components/FundamentumDrawer.svelte';
	import PencilCanvas from '$lib/components/PencilCanvas.svelte';
	import ChapterDrill from '$lib/components/drill/ChapterDrill.svelte';
	import LabEmbed from '$lib/components/LabEmbed.svelte';
	import { gamificationStore } from '$lib/stores/gamification.svelte';
	import { playerStore } from '$lib/stores/player.svelte';
	import { uiStore, type ReadingFontSize } from '$lib/stores/ui.svelte';
	import type {
		ChapterDetail,
		ChapterObjective,
		ChapterStatus,
		DocLinkRef,
		ErrorCategory,
		StructuredExercise
	} from '$lib/types';
	import '$lib/blocks/faden-chapter.css';

	interface SubjectChapterLite {
		slug: string;
		title: string;
	}

	interface StageDef {
		key: string;
		anchor: string;
		num: string;
		label: string;
		hint: string;
	}

	type StageState = 'done' | 'now' | 'todo';

	let chapter = $state<ChapterDetail | null>(null);
	let subjectChapters = $state<SubjectChapterLite[]>([]);
	let loading = $state(true);
	let errorMsg = $state<string | null>(null);
	let offlineBadge = $state(false);
	let noteDraft = $state('');
	let savingNote = $state(false);

	// Interactive Üben & Active Recall state
	let revealedExercises = $state<Record<string, boolean>>({});
	let ratedExercises = $state<Record<string, 'sicher' | 'nochmal'>>({});
	let activeCardIdx = $state(0);
	let cardFlipped = $state(false);
	let selectedLabId = $state('');
	let brokenFigures = $state<Record<string, boolean>>({});
	let sketchDrawerOpen = $state(false);
	let lastPoppedStatus = $state<ChapterStatus | null>(null);
	let lastPoppedObjId = $state<string | null>(null);

	// Quick Fehlerprotokoll form
	let quickErrorEx = $state<StructuredExercise | null>(null);
	let quickErrorWrong = $state('');
	let quickErrorPrinciple = $state('');
	let quickErrorCategory = $state<ErrorCategory>('wissensluecke');
	let savingQuickError = $state(false);

	// Reading progress / rail scrollspy
	let rootEl = $state<HTMLElement | null>(null);
	let readProgressPct = $state(0);
	let activeStageKey = $state('stage-0');
	let lastSyncedPct = 0;
	let subjectRequestId = 0;

	const slug = $derived(page.params.slug || '');
	const subjectSlug = $derived(chapter?.subject_slug ?? '');
	const subjectMeta = $derived(getSubjectMeta(subjectSlug));
	const subjectName = $derived(subjectMeta?.name ?? chapter?.subject_slug ?? 'Kapitel');
	const studio = $derived(chapter ? parseStructuredChapter(chapter) : null);
	const discipline = $derived<Discipline>(studio?.discipline ?? disciplineForSubject(subjectSlug));
	const disciplineMeta = $derived(DISCIPLINE_META[discipline]);
	const cleanedTitle = $derived(
		chapter ? cleanChapterTitle(chapter.title, chapter.slug) : { number: null, title: '' }
	);

	// ── Etappe / chapter position metadata ──────────────────────────────
	const etappeNumber = $derived.by(() => {
		const idx = SUBJECTS.findIndex((s) => s.slug === subjectSlug);
		return idx >= 0 ? idx + 1 : 0;
	});
	const totalChapters = $derived(subjectChapters.length);
	const chapterPosition = $derived.by(() => {
		if (!chapter) return 0;
		const idx = subjectChapters.findIndex((c) => c.slug === chapter!.slug);
		if (idx >= 0) return idx + 1;
		if (chapter.chapter_number && chapter.chapter_number > 0) return chapter.chapter_number;
		const parsed = cleanedTitle.number ? Number.parseInt(cleanedTitle.number, 10) : NaN;
		return Number.isFinite(parsed) ? parsed : 0;
	});
	const displayChapterPosition = $derived.by(() => {
		if (chapterPosition > 0) return chapterPosition;
		if (chapter?.chapter_number && chapter.chapter_number > 0) return chapter.chapter_number;
		const parsed = cleanedTitle.number ? Number.parseInt(cleanedTitle.number, 10) : NaN;
		return Number.isFinite(parsed) ? parsed : 0;
	});
	const chapterNumberLabel = $derived(
		cleanedTitle.number ??
			(displayChapterPosition > 0 ? String(displayChapterPosition).padStart(2, '0') : '—')
	);

	const nextChapter = $derived.by(() => {
		if (!chapter?.next_chapter) return null;
		const parsed = cleanChapterTitle(chapter.next_chapter.title, chapter.next_chapter.slug);
		return { slug: chapter.next_chapter.slug, title: parsed.title, number: parsed.number };
	});
	const prevChapter = $derived.by(() => {
		if (!chapter?.prev_chapter) return null;
		const parsed = cleanChapterTitle(chapter.prev_chapter.title, chapter.prev_chapter.slug);
		return { slug: chapter.prev_chapter.slug, title: parsed.title, number: parsed.number };
	});
	const nextPosition = $derived.by(() => {
		if (!nextChapter) return 0;
		const idx = subjectChapters.findIndex((c) => c.slug === nextChapter.slug);
		if (idx >= 0) return idx + 1;
		if (chapter && chapterPosition > 0) return chapterPosition + 1;
		const parsed = nextChapter.number ? Number.parseInt(nextChapter.number, 10) : NaN;
		return Number.isFinite(parsed) ? parsed : 0;
	});

	// ── Parsed chapter structure ────────────────────────────────────────
	const nonEmptySections = $derived(
		(studio?.sections ?? []).filter((s) => !isSectionEmpty(s.body_md, s.callouts?.length ?? 0))
	);

	const parsedSections = $derived.by(() => {
		let offset = 0;
		const used: string[] = [];
		const sections: Array<{ id: string; heading: string; blocks: ContentBlock[] }> = [];
		for (const sec of nonEmptySections) {
			const res = parseSectionBlocks(sec, offset);
			offset += res.figuresUsed;
			for (const b of res.blocks) {
				if (b.type === 'figure_plate' && !used.includes(b.filename)) {
					used.push(b.filename);
				}
			}
			sections.push({ id: sec.id, heading: sec.heading, blocks: res.blocks });
		}
		return { sections, usedFilenames: used };
	});

	const hasFallbackSection = $derived(
		Boolean(chapter && parsedSections.sections.length === 0 && chapter.body_markdown.trim())
	);
	const conceptCount = $derived(parsedSections.sections.length);
	const subjectHeadings = $derived.by(() => {
		const out: string[] = [];
		const seen: string[] = [];
		const add = (raw: string) => {
			const heading = raw.replace(/\s+#+\s*$/, '').trim();
			if (!heading || seen.includes(heading)) return;
			seen.push(heading);
			out.push(heading);
		};
		for (const sec of parsedSections.sections) add(sec.heading);
		const raw = chapter?.body_markdown ?? '';
		for (const match of raw.matchAll(/^#{2,4}\s+(.+?)\s*$/gm)) {
			add(match[1]);
			if (out.length >= 48) break;
		}
		return out;
	});
	const subjectTimelineItems = $derived.by(() => {
		const out: TimelineItem[] = [];
		for (const sec of parsedSections.sections) {
			for (const b of sec.blocks) {
				if (b.type === 'timeline') out.push(...b.items);
			}
		}
		return out;
	});

	// ── Real figures & editorial plates ─────────────────────────────────
	const heroFigure = $derived.by(() => {
		if (!studio) return null;
		return (
			(studio.featured_figures ?? []).find(
				(f) => !brokenFigures[f.filename] && !parsedSections.usedFilenames.includes(f.filename)
			) ?? null
		);
	});
	const extraFigures = $derived.by(() => {
		if (!studio) return [];
		return (studio.featured_figures ?? [])
			.filter(
				(f) =>
					!brokenFigures[f.filename] &&
					!parsedSections.usedFilenames.includes(f.filename) &&
					f.filename !== heroFigure?.filename
			)
			.slice(0, 4);
	});
	const showSubjectVisualTop = $derived(!heroFigure || parsedSections.sections.length === 0);
	const heroIsPhoto = $derived(
		Boolean(
			heroFigure &&
			(/^foto[_-]/i.test(heroFigure.filename) || /^photo[_-]/i.test(heroFigure.filename))
		)
	);
	const heroTitle = $derived(
		heroFigure ? prettyFigureLabel(heroFigure.caption, heroFigure.filename) : ''
	);
	const heroDescription = $derived(
		`Visuelle Übersicht zu «${cleanedTitle.title}». ${disciplineMeta.motto}.`
	);

	function figureUrl(filename: string): string {
		return `${getApiBaseUrl()}/api/media/diagrams/${encodeURIComponent(filename)}`;
	}

	function prettyFigureLabel(raw: string, filename: string): string {
		let s = (raw || filename.replace(/\.[a-z0-9]+$/i, ''))
			.replace(/[_-]+/g, ' ')
			.replace(/\s+/g, ' ')
			.trim();
		s = s.replace(/^(Grafik|Foto)\s+/i, '');
		s = s.replace(
			/^(Mathe|Mathematik|Physik|Chemie|Bio|Biologie|Geo|Geografie|Deutsch|Englisch|Geschichte|Sprachen|GS|GG|MA|PH|CH|BI|DE|EN)\s+/i,
			''
		);
		s = s.replace(/\bvs\b/gi, 'vs.');
		s = s.replace(/\b3d\b/gi, '3D');
		if (!s) return cleanedTitle.title || 'Abbildung';
		return s.charAt(0).toUpperCase() + s.slice(1);
	}

	// ── Lede derived from real chapter prose ────────────────────────────
	function clipInlineMarkdown(md: string, max: number): string {
		if (md.length <= max) return md;
		let inMath = false;
		let lastCut = -1;
		for (let i = 0; i < Math.min(md.length, max); i++) {
			const ch = md[i];
			if (ch === '\\') {
				i++;
				continue;
			}
			if (ch === '$') inMath = !inMath;
			if (!inMath && /[.!?]/.test(ch) && (i + 1 >= md.length || /\s/.test(md[i + 1]))) {
				lastCut = i + 1;
			}
		}
		if (lastCut > 60) return md.slice(0, lastCut).trim();
		let cut = max;
		if (md[cut - 1] === '$') {
			const open = md.slice(0, cut).lastIndexOf('$', cut - 2);
			if (open > 40) cut = open;
		}
		let slice = md.slice(0, cut).trim();
		let dollars = 0;
		for (let i = 0; i < slice.length; i++) {
			if (slice[i] === '\\') {
				i++;
				continue;
			}
			if (slice[i] === '$') dollars++;
		}
		if (dollars % 2 === 1) {
			const last = slice.lastIndexOf('$');
			slice = slice.slice(0, last).trim();
		}
		// Never end a lede mid-word; trim back to the last word boundary.
		const lastSpace = slice.lastIndexOf(' ');
		if (lastSpace > 60 && slice.length > 40) slice = slice.slice(0, lastSpace).trim();
		return `${slice} …`;
	}

	const ledeMarkdown = $derived.by(() => {
		if (!chapter) return '';
		const candidates: string[] = [];
		for (const sec of parsedSections.sections) {
			for (const block of sec.blocks) {
				if (block.type !== 'prose') continue;
				for (const para of block.body_md.split(/\n{2,}/)) {
					const trimmed = para.trim();
					if (
						!trimmed ||
						trimmed.startsWith('#') ||
						trimmed.startsWith('|') ||
						trimmed.includes('$$') ||
						/^[-*+]\s/.test(trimmed) ||
						/^\d+[.)]\s/.test(trimmed) ||
						/^!\[\[/.test(trimmed)
					) {
						continue;
					}
					const oneLine = trimmed
						.replace(/^>\s?/gm, '')
						.replace(/\n+/g, ' ')
						.replace(/\s+/g, ' ')
						.trim();
					if (oneLine.length >= 55) candidates.push(oneLine);
				}
			}
			if (candidates.length > 0) break;
		}
		if (candidates.length > 0) {
			const chosen = candidates.find((c) => (c.match(/\$/g)?.length ?? 0) <= 4) ?? candidates[0];
			return clipInlineMarkdown(chosen, 250);
		}
		const firstObjective = chapter.objectives.find((o) => o.text?.trim());
		if (firstObjective) return firstObjective.text.trim();
		return `${cleanedTitle.title} — ${disciplineMeta.edition}.`;
	});

	// ── Counts, meta, XP ────────────────────────────────────────────────
	const wordCount = $derived.by(() => {
		const raw = chapter?.body_markdown ?? '';
		return raw.trim() ? raw.trim().split(/\s+/).length : 0;
	});
	const readingMinutes = $derived(Math.max(5, Math.round(wordCount / 180) || 10));
	const totalExercises = $derived(studio?.exercises.length ?? 0);
	const solvedCount = $derived(Object.keys(ratedExercises).length);
	const chapterDrillFamily = $derived(
		chapter ? drillFamilyForChapter(chapter.subject_slug, chapter.slug, chapter.title) : null
	);
	const objectivesTotal = $derived(chapter?.objectives.length ?? 0);
	const objectivesChecked = $derived(chapter?.objectives.filter((o) => o.checked).length ?? 0);
	const activeFlashcard = $derived(studio?.chapter_flashcards[activeCardIdx] ?? null);
	const remainingXp = $derived.by(() => {
		if (!chapter) return 0;
		let xp = 0;
		if (chapter.progress.status !== 'gemeistert') xp += LOCAL_XP_FALLBACK.chapter_mastered;
		xp += (objectivesTotal - objectivesChecked) * LOCAL_XP_FALLBACK.lernziel;
		const unrated = Math.max(0, totalExercises - solvedCount);
		xp += unrated * LOCAL_XP_FALLBACK.exercise;
		return xp;
	});

	const podcasts = $derived.by(() => {
		const seen: string[] = [];
		const out: Array<{ episode_slug: string; title: string }> = [];
		for (const p of studio?.linked_podcasts ?? []) {
			if (!seen.includes(p.episode_slug)) {
				seen.push(p.episode_slug);
				out.push({ episode_slug: p.episode_slug, title: p.title });
			}
		}
		for (const p of chapter?.related_podcasts ?? []) {
			if (!seen.includes(p.slug)) {
				seen.push(p.slug);
				out.push({ episode_slug: p.slug, title: p.title });
			}
		}
		return out;
	});

	// ── Stages (rail navigation + scrollspy) ────────────────────────────
	const stages = $derived.by((): StageDef[] => {
		if (!chapter || !studio) return [];
		const list: StageDef[] = [];
		let n = 0;
		const nextNum = () => String(++n).padStart(2, '0');

		if (parsedSections.sections.length > 0) {
			parsedSections.sections.forEach((_sec, idx) => {
				list.push({
					key: `stage-${idx}`,
					anchor: `stage-${idx}`,
					num: nextNum(),
					label: idx === 0 ? 'Einstieg' : `Konzept ${idx}`,
					hint: idx === 0 ? 'START' : 'LESEN'
				});
			});
		} else if (hasFallbackSection) {
			list.push({
				key: 'stage-0',
				anchor: 'stage-0',
				num: nextNum(),
				label: 'Einstieg',
				hint: 'START'
			});
		}

		if (studio.lab_ids.length > 0) {
			list.push({
				key: 'stage-labor',
				anchor: 'stage-labor',
				num: nextNum(),
				label: 'Labor',
				hint: `+ ${LOCAL_XP_FALLBACK.lab} XP`
			});
		}
		list.push({
			key: 'stage-ueben',
			anchor: 'stage-ueben',
			num: nextNum(),
			label: 'Üben',
			hint: `+ ${LOCAL_XP_FALLBACK.exercise} XP`
		});
		if (studio.chapter_flashcards.length > 0) {
			list.push({
				key: 'stage-karten',
				anchor: 'stage-karten',
				num: nextNum(),
				label: 'Karten',
				hint: `${studio.chapter_flashcards.length} KARTEN`
			});
		}
		const openObjectives = Math.max(0, objectivesTotal - objectivesChecked);
		list.push({
			key: 'stage-ziele',
			anchor: 'stage-ziele',
			num: nextNum(),
			label: 'Ziele & Notizen',
			hint: openObjectives > 0 ? `${openObjectives} OFFEN` : 'BEREIT'
		});
		list.push({
			key: 'stage-weiter',
			anchor: 'stage-weiter',
			num: nextNum(),
			label: 'Weiter',
			hint:
				chapter.progress.status === 'gemeistert'
					? 'FERTIG'
					: `+ ${LOCAL_XP_FALLBACK.chapter_mastered} XP`
		});
		return list;
	});

	// Backlinks can point at chapters, MOCs, podcasts, probetests or dashboards; route
	// each to its real destination instead of blindly treating every slug as a chapter.
	function backlinkHref(bl: DocLinkRef): string | null {
		const slug = (bl.slug || '').trim();
		const type = (bl.doc_type || '').toLowerCase();
		if (!slug && type !== 'dashboard') return null;
		if (type === 'chapter') return `/kapitel/${encodeURIComponent(slug)}`;
		if (type === 'podcast') return `/podcasts/${encodeURIComponent(slug)}`;
		if (type === 'probetest') return `/probetests/${encodeURIComponent(slug)}`;
		if (type === 'moc') {
			const key = slug.replace(/^00_MOC_/i, '').toLowerCase();
			if (key === 'grafiken_und_infografiken') return '/werkzeuge?tab=grafiken';
			if (key === 'podcasts') return '/podcasts';
			if (key === 'probetests') return '/probetests';
			const subject = SUBJECTS.find((s) => s.name.toLowerCase() === key || s.slug === key);
			return subject ? `/faecher/${subject.slug}` : null;
		}
		if (type === 'dashboard') {
			if (/zeitplan/i.test(slug)) return '/zeitplan';
			if (/home|dashboard/i.test(slug)) return '/';
		}
		return null;
	}

	const backlinkItems = $derived.by(() => {
		const out: Array<{ slug: string; title: string; href: string }> = [];
		for (const bl of chapter?.backlinks ?? []) {
			const href = backlinkHref(bl);
			if (!href) continue;
			out.push({ slug: bl.slug, title: cleanWikilinkLabel(bl.title, bl.slug), href });
			if (out.length >= 6) break;
		}
		return out;
	});

	const stageNumByKey = $derived(new Map(stages.map((s) => [s.key, s.num])));
	function stageNum(key: string): string {
		return stageNumByKey.get(key) ?? '';
	}

	const stagesWithState = $derived.by(() => {
		const activeIdx = stages.findIndex((s) => s.key === activeStageKey);
		return stages.map((stage, idx) => {
			const state: StageState =
				activeIdx < 0 ? 'todo' : idx < activeIdx ? 'done' : idx === activeIdx ? 'now' : 'todo';
			let stateLabel = stage.hint;
			if (state === 'now') stateLabel = 'JETZT';
			else if (state === 'done') {
				stateLabel =
					stage.key === 'stage-ueben' || stage.key === 'stage-ziele' ? 'ERLEDIGT' : 'GELESEN';
			}
			return { ...stage, state, stateLabel };
		});
	});

	let railStagesEl = $state<HTMLElement | null>(null);
	let railStagesOverflow = $state(false);

	$effect(() => {
		const el = railStagesEl;
		const stageSignature = stagesWithState.map((s) => s.key).join('|');
		if (typeof window === 'undefined') return;
		if (!el || !stageSignature) {
			railStagesOverflow = false;
			return;
		}
		const updateOverflow = () => {
			railStagesOverflow = el.scrollHeight - el.clientHeight > 2;
		};
		updateOverflow();
		const observer =
			typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateOverflow) : null;
		observer?.observe(el);
		window.addEventListener('resize', updateOverflow);
		return () => {
			observer?.disconnect();
			window.removeEventListener('resize', updateOverflow);
		};
	});

	const statusPills: Array<{ key: ChapterStatus; label: string; short: string }> = [
		{ key: 'offen', label: 'Offen', short: 'Offen' },
		{ key: 'in_arbeit', label: 'In Arbeit', short: 'Arbeit' },
		{ key: 'wiederholen', label: 'Wiederholen', short: 'Wdh.' },
		{ key: 'gemeistert', label: 'Gemeistert', short: 'Fertig' }
	];

	// ── Data loading ────────────────────────────────────────────────────
	async function loadSubjectContext(subjectSlugValue: string | null) {
		if (!subjectSlugValue) return;
		const reqId = ++subjectRequestId;
		try {
			const subjects = await api.subjects();
			if (reqId !== subjectRequestId) return;
			const found = subjects.find((s) => s.slug === subjectSlugValue);
			if (!found) return;
			const chapters = Array.isArray(found.chapters) ? found.chapters : [];
			subjectChapters = chapters.map((c) => ({ slug: c.slug, title: c.title }));
		} catch {
			// Optional context only (offline / older backend): header degrades gracefully.
		}
	}

	async function load(s: string) {
		if (!s) return;
		loading = true;
		errorMsg = null;
		offlineBadge = false;
		subjectChapters = [];
		revealedExercises = {};
		ratedExercises = {};
		activeCardIdx = 0;
		cardFlipped = false;
		quickErrorEx = null;
		quickErrorWrong = '';
		quickErrorPrinciple = '';
		brokenFigures = {};
		sketchDrawerOpen = false;
		lastPoppedStatus = null;
		lastPoppedObjId = null;
		readProgressPct = 0;
		lastSyncedPct = 0;
		activeStageKey = 'stage-0';
		try {
			const res = await api.chapter(s);
			chapter = res;
			noteDraft = res.note?.body_markdown ?? '';
			const parsed = parseStructuredChapter(res);
			selectedLabId = parsed.lab_ids[0] ?? '';
			readProgressPct = clampPct(res.progress?.scroll_pct ?? 0);
			lastSyncedPct = readProgressPct;
			void cacheChapterOffline(res);
			void loadSubjectContext(res.subject_slug);
		} catch (err) {
			const cached = await getOfflineChapter(s);
			if (cached) {
				chapter = cached;
				noteDraft = cached.note?.body_markdown ?? '';
				const parsed = parseStructuredChapter(cached);
				selectedLabId = parsed.lab_ids[0] ?? '';
				offlineBadge = true;
				readProgressPct = clampPct(cached.progress?.scroll_pct ?? 0);
				lastSyncedPct = readProgressPct;
				void loadSubjectContext(cached.subject_slug);
			} else {
				chapter = null;
				errorMsg = err instanceof Error ? err.message : 'Kapitel konnte nicht geladen werden.';
			}
		} finally {
			loading = false;
		}
	}

	function clampPct(value: number): number {
		if (!Number.isFinite(value)) return 0;
		return Math.min(100, Math.max(0, Math.round(value)));
	}

	$effect(() => {
		void load(slug);
	});

	function handleScroll() {
		if (typeof window === 'undefined' || loading || !chapter) return;
		const max = document.documentElement.scrollHeight - window.innerHeight;
		const rawPct = max > 20 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
		const rounded = Math.round(rawPct);
		if (rounded > readProgressPct) readProgressPct = rounded;

		const nodes = rootEl?.querySelectorAll<HTMLElement>('[data-stage]');
		if (nodes && nodes.length > 0) {
			const probe = Math.min(window.innerHeight * 0.35, 280);
			let current = activeStageKey;
			for (const node of Array.from(nodes)) {
				const rect = node.getBoundingClientRect();
				if (rect.top <= probe) current = node.dataset.stage || current;
			}
			if (current !== activeStageKey) activeStageKey = current;
		}

		if (chapter && !offlineBadge && readProgressPct - lastSyncedPct >= 5) {
			lastSyncedPct = readProgressPct;
			void api.setProgress(chapter.slug, { scroll_pct: readProgressPct }).catch(() => {});
		}
	}

	$effect(() => {
		if (typeof window === 'undefined') return;
		const listener = () => handleScroll();
		window.addEventListener('scroll', listener, { passive: true });
		window.addEventListener('resize', listener);
		listener();
		return () => {
			window.removeEventListener('scroll', listener);
			window.removeEventListener('resize', listener);
		};
	});

	$effect(() => {
		const loadedKey = chapter?.slug;
		if (!loadedKey || typeof window === 'undefined') return;
		let cancelled = false;
		void tick().then(() => {
			if (cancelled) return;
			requestAnimationFrame(() => handleScroll());
		});
		return () => {
			cancelled = true;
		};
	});

	// ── Actions & mutations (preserved from previous reader) ────────────
	function launchLab(id: string) {
		selectedLabId = id;
		void gamificationStore.recordEvent('lab', id, '3D-Labor erkundet');
		if (typeof document !== 'undefined') {
			const el = document.getElementById('stage-labor');
			if (el) {
				const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
				el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
				return;
			}
			window.scrollTo({ top: 0, behavior: 'smooth' });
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

	function isTypingTarget(target: EventTarget | null): boolean {
		if (!(target instanceof HTMLElement)) return false;
		const tag = target.tagName;
		return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
	}

	function cardsInView(): boolean {
		if (typeof document === 'undefined') return false;
		const el = document.getElementById('stage-karten');
		if (!el) return false;
		const rect = el.getBoundingClientRect();
		return rect.top < window.innerHeight - 80 && rect.bottom > 100;
	}

	function handleKeys(e: KeyboardEvent) {
		if (isTypingTarget(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
		if (uiStore.lightbox || uiStore.commandOpen) return;

		if (e.key === 'f' || e.key === 'F') {
			e.preventDefault();
			uiStore.toggleFocusMode();
			return;
		}
		if ((activeStageKey === 'stage-karten' || cardsInView()) && activeFlashcard) {
			const target = e.target instanceof HTMLElement ? e.target : null;
			const interactive = target?.closest('button, a, summary, input, [role="button"]');
			if (e.key === ' ' && !interactive) {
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

	const typingHint = 'j / k Kapitel · F Fokus';
</script>

<svelte:window onkeydown={handleKeys} />

<div
	class={`faden-chapter reading-scale-${uiStore.fontSize} ${disciplineMeta.accentClass}`}
	class:is-focus={uiStore.focusMode}
	data-discipline={discipline}
	bind:this={rootEl}
>
	{#if loading}
		<div class="faden-layout" aria-busy="true" aria-label="Kapitel wird geladen">
			<div class="faden-main">
				<div class="faden-main-inner faden-loading">
					<div class="faden-skeleton" style="height: 12px; width: 34%; margin-bottom: 24px;"></div>
					<div class="faden-skeleton" style="height: 14px; width: 26%; margin-bottom: 14px;"></div>
					<div class="faden-skeleton" style="height: 64px; width: 78%; margin-bottom: 16px;"></div>
					<div class="faden-skeleton" style="height: 18px; width: 62%; margin-bottom: 10px;"></div>
					<div class="faden-skeleton" style="height: 18px; width: 48%; margin-bottom: 34px;"></div>
					<div class="faden-skeleton" style="height: 280px; width: 100%;"></div>
				</div>
			</div>
			<div class="faden-rail-cell">
				<div class="faden-rail">
					<div class="faden-skeleton is-fog" style="height: 80px; width: 70%;"></div>
					<div class="faden-skeleton is-fog" style="height: 180px; width: 100%;"></div>
					<div class="faden-skeleton is-fog" style="height: 150px; width: 100%;"></div>
				</div>
			</div>
		</div>
	{:else if errorMsg}
		<div class="faden-main">
			<div class="faden-main-inner">
				<div class="faden-error" role="alert">
					<div class="stage-kicker">KAPITEL NICHT VERFÜGBAR</div>
					<h1>Kapitel konnte nicht geladen werden</h1>
					<p>{errorMsg}</p>
					<button type="button" class="faden-btn faden-btn-primary" onclick={() => void load(slug)}>
						<RefreshCw size={14} strokeWidth={1.8} aria-hidden="true" />
						Erneut versuchen
					</button>
				</div>
			</div>
		</div>
	{:else if chapter && studio}
		<div class="faden-layout">
			<div class="faden-main">
				<div class="faden-main-inner">
					{#if offlineBadge}
						<div class="faden-offline" role="status">
							Offline-Kopie geladen. Änderungen werden erst wieder mit Verbindung gespeichert.
						</div>
					{/if}

					<nav class="faden-crumb" aria-label="Breadcrumb">
						<a href="/faecher">Fächer</a>
						<span class="crumb-sep" aria-hidden="true">·</span>
						{#if subjectMeta}
							<a href={`/faecher/${subjectMeta.slug}`} class="crumb-strong">
								{etappeNumber ? `Etappe ${etappeNumber} · ` : ''}{subjectMeta.name}
							</a>
						{:else}
							<span class="crumb-strong">
								{etappeNumber ? `Etappe ${etappeNumber} · ` : ''}{subjectName}
							</span>
						{/if}
						<span class="crumb-sep" aria-hidden="true">·</span>
						<span>
							Kapitel {displayChapterPosition || chapterNumberLabel}{totalChapters
								? ` von ${totalChapters}`
								: ''}
						</span>
					</nav>

					<header class={`faden-header ${disciplineMeta.heroClass}`}>
						<div class="faden-kicker">
							<span>Kapitel {chapterNumberLabel} · {subjectName}</span>
							<span class="kicker-sep" aria-hidden="true">·</span>
							<span>{disciplineMeta.edition}</span>
						</div>
						<h1 class="faden-title">{cleanedTitle.title}</h1>
						<div class="faden-lede">
							<MarkdownView markdown={ledeMarkdown} inline variant="faden" />
						</div>
						<div class="faden-meta">
							<b>
								{conceptCount}
								{conceptCount === 1 ? 'Konzept' : 'Konzepte'}
							</b>
							<span class="meta-sep" aria-hidden="true">·</span>
							<span>{readingMinutes} Minuten</span>
							{#if totalExercises > 0}
								<span class="meta-sep" aria-hidden="true">·</span>
								<span>{totalExercises} {totalExercises === 1 ? 'Übung' : 'Übungen'}</span>
							{/if}
							{#if chapterDrillFamily}
								<span class="meta-sep" aria-hidden="true">·</span>
								<span>1 Drill</span>
							{/if}
							{#if studio.lab_ids.length > 0}
								<span class="meta-sep" aria-hidden="true">·</span>
								<span>
									{studio.lab_ids.length}
									{studio.lab_ids.length === 1 ? 'Labor' : 'Labore'}
								</span>
							{/if}
						</div>
						<div class="faden-tags">
							{#if chapter.bm_gap}
								<span class="faden-tag is-accent">{BM_GAP_LABELS[chapter.bm_gap]}</span>
							{/if}
							{#if chapter.estimated_hours}
								<span class="faden-tag">{chapter.estimated_hours} Std. Lernaufwand</span>
							{/if}
							{#if objectivesTotal > 0}
								<span class="faden-tag">
									{objectivesChecked} / {objectivesTotal} Lernziele
								</span>
							{/if}
							<span class="faden-tag">{disciplineMeta.motto}</span>
						</div>

						<div class="faden-bar">
							<div class="faden-status">
								<span class="faden-status-label" id="chapter-status-label">KAPITELSTATUS</span>
								<div
									class="faden-status-group"
									role="radiogroup"
									aria-labelledby="chapter-status-label"
								>
									{#each statusPills as pill (pill.key)}
										{@const active = chapter.progress.status === pill.key}
										<button
											type="button"
											role="radio"
											aria-checked={active}
											aria-label={pill.label}
											title={pill.label}
											class={`faden-status-btn ${active ? 'is-active' : ''} ${
												pill.key === 'gemeistert' ? 'is-mastered' : ''
											} ${lastPoppedStatus === pill.key ? 'feedback-pop' : ''}`}
											onclick={() => void updateStatus(pill.key)}
										>
											{#if pill.key === 'gemeistert'}
												<Check size={12} strokeWidth={2.2} aria-hidden="true" />
											{:else if pill.key === 'wiederholen'}
												<RotateCcw size={11} strokeWidth={2} aria-hidden="true" />
											{:else if pill.key === 'in_arbeit'}
												<Clock size={11} strokeWidth={2} aria-hidden="true" />
											{:else}
												<Circle size={9} strokeWidth={2} aria-hidden="true" />
											{/if}
											<span class="full">{pill.label}</span>
											<span class="short" aria-hidden="true">{pill.short}</span>
										</button>
									{/each}
								</div>
							</div>

							<div class="faden-tools">
								<div class="faden-tool-group" role="group" aria-label="Schriftgrösse">
									{#each ['s', 'm', 'l'] as const as sz (sz)}
										<button
											type="button"
											class={`faden-tool-btn ${uiStore.fontSize === sz ? 'is-active' : ''}`}
											onclick={() => uiStore.setFontSize(sz as ReadingFontSize)}
											aria-pressed={uiStore.fontSize === sz}
											aria-label={`Schriftgrösse ${sz.toUpperCase()}`}
											title={`Schriftgrösse ${sz.toUpperCase()}`}
										>
											{sz.toUpperCase()}
										</button>
									{/each}
								</div>

								<div class="faden-tool-timer">
									<FocusTimer align="right" />
								</div>

								<FundamentumDrawer />

								<button
									type="button"
									class={`faden-tool-btn is-text ${sketchDrawerOpen ? 'is-open' : ''}`}
									onclick={() => (sketchDrawerOpen = !sketchDrawerOpen)}
									aria-expanded={sketchDrawerOpen}
									title="Apple Pencil / Skizzenblock öffnen"
								>
									<PenTool size={13} strokeWidth={1.7} aria-hidden="true" />
									<span>Skizzenblock</span>
								</button>

								<button
									type="button"
									class="faden-tool-btn is-text"
									onclick={() => uiStore.toggleFocusMode()}
									aria-pressed={uiStore.focusMode}
									title="Lesemodus umschalten (Taste F)"
								>
									{#if uiStore.focusMode}
										<Minimize2 size={13} strokeWidth={1.7} aria-hidden="true" />
										<span>Fokus beenden</span>
									{:else}
										<Maximize2 size={13} strokeWidth={1.7} aria-hidden="true" />
										<span>Fokusmodus</span>
									{/if}
								</button>
							</div>
						</div>
					</header>

					{#if sketchDrawerOpen}
						<div class="faden-sketch-panel">
							<PencilCanvas
								scope="chapter"
								itemKey={chapter.slug}
								title={`Skizzenblock · ${cleanedTitle.title}`}
								height={340}
							/>
						</div>
					{/if}

					{#if podcasts.length > 0}
						<div class="faden-audio">
							<span class="faden-audio-label">AUDIO ZUM KAPITEL</span>
							{#each podcasts as p (p.episode_slug)}
								{@const ep = cleanPodcastTitle(p.episode_slug, p.title)}
								{@const playing = playerStore.track?.slug === p.episode_slug && playerStore.playing}
								<button
									type="button"
									class={`faden-audio-btn ${playing ? 'is-playing' : ''}`}
									onclick={() => togglePodcast(p.episode_slug, p.title)}
									aria-label={`${ep.code}: ${ep.title} ${playing ? 'pausieren' : 'abspielen'}`}
								>
									<span class="faden-audio-play" aria-hidden="true">
										{#if playing}
											<Pause size={11} strokeWidth={2.2} />
										{:else}
											<Play size={11} strokeWidth={2.2} />
										{/if}
									</span>
									<span class="faden-audio-code">{ep.code}</span>
									<span class="faden-audio-title">{ep.title}</span>
									<Headphones size={13} strokeWidth={1.7} aria-hidden="true" />
								</button>
							{/each}
						</div>
					{/if}

					{#if studio.gibb_context}
						<details class="faden-gibb">
							<summary>
								<span class="inline-flex items-center gap-2">
									<Sparkles size={13} strokeWidth={1.8} aria-hidden="true" />
									GIBB TALS EINORDNUNG
								</span>
								<span class="gibb-toggle gibb-open">Einblenden</span>
								<span class="gibb-toggle gibb-close">Ausblenden</span>
							</summary>
							<div class="faden-gibb-body">
								<MarkdownView markdown={studio.gibb_context} compact variant="faden" />
							</div>
						</details>
					{/if}

					{#if showSubjectVisualTop}
						<SubjectVisual
							subjectSlug={chapter.subject_slug}
							chapterSlug={chapter.slug}
							chapterTitle={cleanedTitle.title}
							headings={subjectHeadings}
							timelineItems={subjectTimelineItems}
						/>
					{/if}

					{#if heroFigure}
						{@const heroSrc = figureUrl(heroFigure.filename)}
						<figure class="faden-hero-figure">
							<button
								type="button"
								class="faden-hero-media"
								aria-label={`${heroTitle} vergrössern`}
								onclick={() => uiStore.openLightbox({ src: heroSrc, title: heroTitle })}
							>
								<img
									src={heroSrc}
									alt={heroTitle}
									loading="lazy"
									class={heroIsPhoto ? 'faden-photo-img' : 'faden-diagram-img'}
									onerror={() => {
										brokenFigures = { ...brokenFigures, [heroFigure.filename]: true };
									}}
								/>
							</button>
							<figcaption class="faden-hero-caption">
								<div class="plate-kicker">
									Grafik · {disciplineMeta.edition}
								</div>
								<h2>{heroTitle}</h2>
								<p>{heroDescription}</p>
								<button
									type="button"
									class="faden-btn faden-btn-sm"
									onclick={() => uiStore.openLightbox({ src: heroSrc, title: heroTitle })}
								>
									<ZoomIn size={13} strokeWidth={1.8} aria-hidden="true" />
									Vergrössern
								</button>
							</figcaption>
						</figure>
					{/if}

					{#if parsedSections.sections.length > 0}
						{#each parsedSections.sections as sec, idx (`${idx}-${sec.id}`)}
							<section id={`stage-${idx}`} data-stage={`stage-${idx}`} class="faden-stage">
								<div class="stage-kicker">
									<b>{String(idx + 1).padStart(2, '0')}</b> ·
									{idx === 0 ? 'EINSTIEG' : `KONZEPT ${idx}`}
								</div>
								<h2 class="stage-title">
									<MarkdownView markdown={sec.heading} inline variant="faden" />
								</h2>
								<BlockRenderer blocks={sec.blocks} />
							</section>

							{#if idx === 0}
								{#if !showSubjectVisualTop}
									<SubjectVisual
										subjectSlug={chapter.subject_slug}
										chapterSlug={chapter.slug}
										chapterTitle={cleanedTitle.title}
										headings={subjectHeadings}
										timelineItems={subjectTimelineItems}
									/>
								{/if}

								{#if extraFigures.length > 0}
									<div class="faden-figure-grid">
										{#each extraFigures as fig, fIdx (fig.filename)}
											<FigurePlateShowcase
												filename={fig.filename}
												caption={prettyFigureLabel(fig.caption, fig.filename)}
												figureNumber={parsedSections.usedFilenames.length + fIdx + 1}
												layout="grid"
											/>
										{/each}
									</div>
								{/if}

								{#if studio.lab_ids.length > 0}
									<InlineLabTeaser labId={studio.lab_ids[0]} onLaunch={launchLab} />
								{/if}
							{/if}
						{/each}
					{:else if hasFallbackSection}
						<section id="stage-0" data-stage="stage-0" class="faden-stage">
							<div class="stage-kicker"><b>01</b> · EINSTIEG</div>
							<h2 class="stage-title">Überblick</h2>
							<MarkdownView markdown={chapter.body_markdown} variant="faden" />
						</section>
						{#if extraFigures.length > 0}
							<div class="faden-figure-grid">
								{#each extraFigures as fig, fIdx (fig.filename)}
									<FigurePlateShowcase
										filename={fig.filename}
										caption={prettyFigureLabel(fig.caption, fig.filename)}
										figureNumber={fIdx + 1}
										layout="grid"
									/>
								{/each}
							</div>
						{/if}
					{/if}

					{#if studio.lab_ids.length > 0}
						<section id="stage-labor" data-stage="stage-labor" class="faden-stage">
							<div class="stage-kicker">
								<b>{stageNum('stage-labor')}</b> · LABOR
							</div>
							<h2 class="stage-title">Interaktiv erkunden</h2>
							<p class="stage-lede">
								Bewege das Modell, verändere Parameter und beobachte, wie sich die Zusammenhänge
								dieses Kapitels verhalten.
							</p>
							{#if studio.lab_ids.length > 1}
								<div class="mb-4 flex flex-wrap gap-2" role="group" aria-label="Labor wählen">
									{#each studio.lab_ids as id (id)}
										<button
											type="button"
											class={`faden-btn faden-btn-sm ${
												(selectedLabId || studio.lab_ids[0]) === id ? 'is-active' : ''
											}`}
											aria-pressed={(selectedLabId || studio.lab_ids[0]) === id}
											onclick={() => (selectedLabId = id)}
										>
											{getLabById(id)?.title ?? id}
										</button>
									{/each}
								</div>
							{/if}
							<LabEmbed labId={selectedLabId || studio.lab_ids[0]} />
						</section>
					{/if}

					<section id="stage-ueben" data-stage="stage-ueben" class="faden-stage">
						<div class="stage-kicker">
							<b>{stageNum('stage-ueben')}</b> · ÜBEN
						</div>
						<h2 class="stage-title">Jetzt anwenden</h2>
						<p class="stage-lede">
							Kurzer Drill auf Prüfungsniveau, danach die Aufgaben aus dem Kapitel mit Musterlösung
							und Fehlerprotokoll.
						</p>
						<div class="faden-drill">
							{#key chapter.slug}
								<ChapterDrill
									subjectSlug={chapter.subject_slug}
									chapterSlug={chapter.slug}
									chapterTitle={chapter.title}
								/>
							{/key}
						</div>

						{#if totalExercises > 0}
							<div class="faden-subhead">
								<h3>Übungsaufgaben</h3>
								<span class="faden-mono">{solvedCount} / {totalExercises} gelöst</span>
							</div>
							<div
								class="faden-progress-line rail-bar"
								role="progressbar"
								aria-label="Gelöste Übungen"
								aria-valuemin="0"
								aria-valuemax={totalExercises}
								aria-valuenow={solvedCount}
							>
								<span style={`transform: scaleX(${(solvedCount / totalExercises).toFixed(4)})`}
								></span>
							</div>
						{/if}

						{#if studio.exercises.length > 0}
							<div class="faden-exercises">
								{#each studio.exercises as ex, i (ex.id)}
									{@const revealed = Boolean(revealedExercises[ex.id])}
									{@const rating = ratedExercises[ex.id]}
									<article class="faden-exercise">
										<div class="faden-exercise-head">
											<h3 class="faden-exercise-title">
												<span class="faden-exercise-num">
													{String(i + 1).padStart(2, '0')}
												</span>
												<span>
													<MarkdownView
														markdown={ex.title || `Aufgabe ${i + 1}`}
														inline
														variant="faden"
													/>
												</span>
											</h3>
											{#if rating}
												<span
													class={`faden-rating-tag ${rating === 'nochmal' ? 'is-nochmal' : ''}`}
												>
													{rating === 'sicher' ? 'Sicher' : 'Nochmal üben'}
												</span>
											{/if}
										</div>

										<MarkdownView markdown={ex.prompt_md} variant="faden" />

										<div class="faden-exercise-actions">
											{#if ex.solution_md}
												<button
													type="button"
													class="faden-btn faden-btn-sm"
													aria-expanded={revealed}
													onclick={() =>
														(revealedExercises = {
															...revealedExercises,
															[ex.id]: !revealed
														})}
												>
													{#if revealed}
														<EyeOff size={14} strokeWidth={1.7} aria-hidden="true" />
														Musterlösung verbergen
													{:else}
														<Eye size={14} strokeWidth={1.7} aria-hidden="true" />
														Musterlösung anzeigen
													{/if}
												</button>
											{/if}

											<div class="push-right">
												<button
													type="button"
													class={`faden-btn faden-btn-sm ${rating === 'sicher' ? 'is-active' : ''}`}
													aria-pressed={rating === 'sicher'}
													onclick={() => {
														ratedExercises = {
															...ratedExercises,
															[ex.id]: 'sicher'
														};
														void gamificationStore.recordEvent('exercise', ex.id, 'Aufgabe gelöst');
													}}
												>
													Sicher
												</button>
												<button
													type="button"
													class={`faden-btn faden-btn-sm ${
														rating === 'nochmal' ? 'is-active' : ''
													}`}
													aria-pressed={rating === 'nochmal'}
													onclick={() =>
														(ratedExercises = {
															...ratedExercises,
															[ex.id]: 'nochmal'
														})}
												>
													Nochmal üben
												</button>
												<button
													type="button"
													class="faden-btn faden-btn-ghost faden-btn-sm"
													onclick={() => {
														quickErrorEx = ex;
														quickErrorWrong = '';
														quickErrorPrinciple = '';
													}}
												>
													<Plus size={13} strokeWidth={1.8} aria-hidden="true" />
													Fehlerprotokoll
												</button>
											</div>
										</div>

										{#if revealed && ex.solution_md}
											<div class="faden-solution">
												<div class="faden-solution-label">MUSTERLÖSUNG</div>
												<MarkdownView markdown={ex.solution_md} variant="faden" />
											</div>
										{/if}
									</article>
								{/each}
							</div>
						{:else}
							<p class="faden-note">
								Keine Übungsaufgaben in diesem Kapitel. Nutze den Drill oben oder starte einen <a
									class="faden-link"
									href="/probetests"
								>
									Probetest
								</a>.
							</p>
						{/if}

						{#if quickErrorEx}
							<form class="faden-form" onsubmit={submitQuickError}>
								<h3>
									Ins Fehlerprotokoll übernehmen:
									<MarkdownView markdown={quickErrorEx.title} inline variant="faden" />
								</h3>
								<div class="faden-field">
									<label for="qe-cat">Fehlerkategorie</label>
									<select id="qe-cat" bind:value={quickErrorCategory} class="faden-input">
										<option value="wissensluecke">Wissenslücke</option>
										<option value="fluechtigkeit">Flüchtigkeitsfehler</option>
										<option value="zeit">Zeitdruck</option>
										<option value="lesefehler">Lesefehler</option>
									</select>
								</div>
								<div class="faden-form-grid">
									<div class="faden-field">
										<label for="qe-wrong">Was ging schief?</label>
										<textarea
											id="qe-wrong"
											rows={2}
											bind:value={quickErrorWrong}
											class="faden-input"
											required></textarea>
									</div>
									<div class="faden-field">
										<label for="qe-right">Korrektes Prinzip</label>
										<textarea
											id="qe-right"
											rows={2}
											bind:value={quickErrorPrinciple}
											class="faden-input"
											required></textarea>
									</div>
								</div>
								<div class="faden-form-actions">
									<button
										type="submit"
										class="faden-btn faden-btn-primary faden-btn-sm"
										disabled={savingQuickError}
									>
										{savingQuickError ? 'Speichern…' : 'Fehler speichern'}
									</button>
									<button
										type="button"
										class="faden-btn faden-btn-ghost faden-btn-sm"
										onclick={() => (quickErrorEx = null)}
									>
										Abbrechen
									</button>
								</div>
							</form>
						{/if}
					</section>

					{#if studio.chapter_flashcards.length > 0}
						<section id="stage-karten" data-stage="stage-karten" class="faden-stage">
							<div class="stage-kicker">
								<b>{stageNum('stage-karten')}</b> · ACTIVE RECALL
							</div>
							<div class="faden-stage-head">
								<h2 class="stage-title">Kapitel-Karteikarten</h2>
								<span class="faden-stage-links">
									<a href="/werkzeuge?tab=karten" class="faden-link"> Zur SM-2 Wiederholung </a>
									<a
										href={`/werkzeuge?tab=karten&lernmodus=1${
											chapter.subject_slug
												? `&fach=${encodeURIComponent(chapter.subject_slug)}`
												: ''
										}`}
										class="faden-link"
									>
										Vollbild mit Skizzenblock
									</a>
								</span>
							</div>
							<p class="stage-hint">LEERTASTE DREHEN · TASTEN 1–4 NÄCHSTE KARTE</p>

							{#if activeFlashcard}
								<div class="faden-card-shell">
									<div class="faden-card-top">
										<span class="faden-card-counter">
											KARTE {activeCardIdx + 1} / {studio.chapter_flashcards.length}
										</span>
										<div class="faden-card-nav">
											<button
												type="button"
												class="faden-btn faden-btn-sm"
												aria-label="Vorherige Karte"
												onclick={prevCard}
											>
												<ChevronLeft size={15} strokeWidth={1.8} aria-hidden="true" />
											</button>
											<button
												type="button"
												class="faden-btn faden-btn-sm"
												aria-label="Nächste Karte"
												onclick={nextCard}
											>
												<ChevronRight size={15} strokeWidth={1.8} aria-hidden="true" />
											</button>
										</div>
									</div>

									<button
										type="button"
										class="faden-card-scene"
										onclick={() => (cardFlipped = !cardFlipped)}
										aria-label={cardFlipped ? 'Frage anzeigen' : 'Antwort aufdecken'}
										aria-pressed={cardFlipped}
									>
										<div class={`faden-card-inner ${cardFlipped ? 'is-flipped' : ''}`}>
											<div class="faden-card-face">
												<span class="card-kicker"> FRAGE · TIPPEN ZUM DREHEN </span>
												<MarkdownView markdown={activeFlashcard.question} variant="faden" />
												<span class="card-hint">Antwort anzeigen</span>
											</div>
											<div class="faden-card-face is-back">
												<span class="card-kicker">ANTWORT</span>
												<MarkdownView markdown={activeFlashcard.answer} variant="faden" />
												<span class="card-hint">Tippen für Frage</span>
											</div>
										</div>
									</button>
								</div>
							{/if}
						</section>
					{/if}

					<section id="stage-ziele" data-stage="stage-ziele" class="faden-stage">
						<div class="stage-kicker">
							<b>{stageNum('stage-ziele')}</b> · ZIELE &amp; NOTIZEN
						</div>
						<h2 class="stage-title">Lernziele und eigene Notizen</h2>
						<div class="faden-notes-grid">
							<div>
								<h3 class="faden-subtitle">SMK-Lernziele</h3>
								{#if chapter.objectives.length > 0}
									<ul class="faden-objectives">
										{#each chapter.objectives as obj (obj.id)}
											<li>
												<label
													class={`faden-objective ${
														obj.checked ? 'is-checked' : ''
													} ${lastPoppedObjId === obj.id ? 'feedback-pop' : ''}`}
												>
													<input
														type="checkbox"
														checked={obj.checked}
														onchange={() => void toggleObjective(obj)}
													/>
													<span class="objective-text">
														<MarkdownView markdown={obj.text} inline variant="faden" />
													</span>
												</label>
											</li>
										{/each}
									</ul>
								{:else if studio.lernziele.length > 0}
									<ul class="faden-goal-list">
										{#each studio.lernziele as lz (lz.id)}
											<li>
												<MarkdownView markdown={lz.text} inline variant="faden" />
											</li>
										{/each}
									</ul>
								{:else}
									<div class="faden-empty">
										Keine Lernziele hinterlegt. Halte deine Ziele in den persönlichen Notizen fest.
									</div>
								{/if}
							</div>

							<div>
								<label for="studio-note" class="faden-subtitle block"> Persönliche Notizen </label>
								<textarea
									id="studio-note"
									rows={9}
									bind:value={noteDraft}
									placeholder="Merksätze, offene Fragen, Eselsbrücken…"
									class="faden-input"></textarea>
								<div class="faden-note-actions">
									<button
										type="button"
										class="faden-btn faden-btn-primary"
										disabled={savingNote}
										onclick={() => void saveNote()}
									>
										<Save size={14} strokeWidth={1.7} aria-hidden="true" />
										{savingNote ? 'Speichern…' : 'Notiz speichern'}
									</button>
									<span class="faden-mono hidden sm:inline">{typingHint}</span>
								</div>
							</div>
						</div>
					</section>

					{#if backlinkItems.length > 0}
						<section class="faden-links-section" aria-labelledby="verknuepfungen-title">
							<div class="stage-kicker">VERKNÜPFUNGEN</div>
							<h2 id="verknuepfungen-title" class="faden-subtitle">Weiterlesen im Netz</h2>
							<ul class="faden-link-list">
								{#each backlinkItems as bl (bl.slug)}
									<li>
										<a href={bl.href}>
											<span>{bl.title}</span>
											<span class="arrow" aria-hidden="true">→</span>
										</a>
									</li>
								{/each}
							</ul>
						</section>
					{/if}

					<nav
						id="stage-weiter"
						data-stage="stage-weiter"
						class="faden-prevnext"
						aria-label="Kapitelnavigation"
					>
						{#if prevChapter}
							<a
								href={`/kapitel/${encodeURIComponent(prevChapter.slug)}`}
								class="faden-prevnext-link"
							>
								<ChevronLeft size={18} strokeWidth={1.7} aria-hidden="true" />
								<div>
									<span class="pn-label">VORHERIGES KAPITEL</span>
									<span class="pn-title">{prevChapter.title}</span>
								</div>
							</a>
						{:else}
							<div></div>
						{/if}

						{#if nextChapter}
							<a
								href={`/kapitel/${encodeURIComponent(nextChapter.slug)}`}
								class="faden-prevnext-link is-next"
							>
								<div>
									<span class="pn-label">NÄCHSTES KAPITEL</span>
									<span class="pn-title">{nextChapter.title}</span>
								</div>
								<ChevronRight size={18} strokeWidth={1.7} aria-hidden="true" />
							</a>
						{/if}
					</nav>
					<p class="faden-end-note">
						{typingHint} · Lesetempo und Fokus bleiben beim Wechsel erhalten
					</p>
				</div>
			</div>

			<div class="faden-rail-cell">
				<aside class="faden-rail" aria-label="Dein Kapitel">
					<div class="rail-progress">
						<div class="rail-label">DEIN KAPITEL</div>
						<div class="rail-pct">
							{readProgressPct}<small>%</small>
						</div>
						<div class="rail-meta">
							{conceptCount}
							{conceptCount === 1 ? 'Konzept' : 'Konzepte'} ·
							{readingMinutes} Minuten
						</div>
						{#if remainingXp > 0}
							<div class="rail-reward">
								Noch zu holen: <b>+ {remainingXp} XP</b>
							</div>
						{:else}
							<div class="rail-reward">Kapitel gesichert.</div>
						{/if}
						<div
							class="rail-bar"
							role="progressbar"
							aria-label="Lesefortschritt"
							aria-valuemin="0"
							aria-valuemax="100"
							aria-valuenow={readProgressPct}
						>
							<span style={`transform: scaleX(${(readProgressPct / 100).toFixed(3)})`}></span>
						</div>
					</div>

					<div class="rail-stages-head">
						<div class="rail-label">AUF DIESEM FADEN</div>
						{#if railStagesOverflow}
							<span class="rail-scroll-hint">scrollen ↓</span>
						{/if}
					</div>
					<nav class="rail-stages" aria-label="Auf diesem Faden" bind:this={railStagesEl}>
						<ol class="rail-stage-list">
							{#each stagesWithState as st (st.key)}
								<li>
									<a
										href={`#${st.anchor}`}
										class={`rail-stage is-${st.state}`}
										aria-current={st.state === 'now' ? 'location' : undefined}
										onclick={() => (activeStageKey = st.key)}
									>
										<span class="rail-num">{st.num}</span>
										<span class="rail-title">{st.label}</span>
										<span class="rail-state">{st.stateLabel}</span>
									</a>
								</li>
							{/each}
						</ol>
					</nav>

					<div class="rail-next">
						{#if nextChapter}
							<div class="rail-label">WEITER AUF DEM FADEN</div>
							<h2>
								{#if nextChapter.number}
									<span>{nextChapter.number}</span>
								{/if}
								{nextChapter.title}
							</h2>
							<p>
								KAPITEL {nextPosition || '—'}{totalChapters ? ` VON ${totalChapters}` : ''}{chapter
									.progress.status === 'gemeistert'
									? ''
									: ` · + ${LOCAL_XP_FALLBACK.chapter_mastered} XP`}
							</p>
							<a class="rail-next-btn" href={`/kapitel/${encodeURIComponent(nextChapter.slug)}`}>
								Nächstes Kapitel
								<span class="arrow" aria-hidden="true">→</span>
							</a>
						{:else}
							<div class="rail-label">WEITER AUF DEM FADEN</div>
							<h2>Etappe abgeschlossen</h2>
							<p>ALLE KAPITEL DIESES FACHES SIND DURCHGEARBEITET.</p>
							<a class="rail-next-btn" href="/faecher">
								Zur Fadenübersicht
								<span class="arrow" aria-hidden="true">→</span>
							</a>
						{/if}
					</div>

					<div class="rail-back">
						<a href="/">← Zurück zum Faden</a>
						<span>
							{etappeNumber ? `ETAPPE ${etappeNumber} · ` : ''}{displayChapterPosition || '—'} / {totalChapters ||
								'—'}
						</span>
					</div>
				</aside>
			</div>
		</div>
	{/if}
</div>
