import { inferLabIdsForChapter } from '$lib/markdown/studio-parser';
import type {
	AchievementItem,
	DashboardResponse,
	GamificationEventKind,
	GamificationState,
	GuidedStep,
	GuidedTodayResponse,
	HeatmapDay,
	StudyFocusMode,
	StudyPrefs
} from '$lib/types';

export interface LevelInfo {
	level: number;
	title: string;
	minXp: number;
	nextXp: number;
}

export const SWISS_LEVELS: LevelInfo[] = [
	{ level: 1, title: 'Lehrling', minXp: 0, nextXp: 200 },
	{ level: 2, title: 'Gymnasiast', minXp: 200, nextXp: 600 },
	{ level: 3, title: 'Kandidat', minXp: 600, nextXp: 1400 },
	{ level: 4, title: 'Maturand', minXp: 1400, nextXp: 2800 },
	{ level: 5, title: 'Passerelle-Profi', minXp: 2800, nextXp: 5000 },
	{ level: 6, title: 'ETH-Bereit', minXp: 5000, nextXp: 7000 }
];

// Matches passerelle-backend/src/study/gamification.rs::xp_for_event exactly
export const LOCAL_XP_FALLBACK: Record<GamificationEventKind, number> = {
	lernziel: 15,
	exercise: 25,
	flashcard: 5,
	lab: 30,
	podcast: 40,
	chapter_mastered: 100,
	probetest: 150,
	sketch: 10,
	daily_plan_complete: 60,
	focus_block: 35
};

export function levelForXp(xp: number): LevelInfo {
	const safe = Math.max(0, Math.floor(xp));
	let current = SWISS_LEVELS[0];
	for (const lvl of SWISS_LEVELS) {
		if (safe >= lvl.minXp) current = lvl;
	}
	return current;
}

export const DEFAULT_ACHIEVEMENTS: AchievementItem[] = [
	{
		id: 'first_step',
		title: 'Erster Schritt',
		description: 'Erste Lernaktion erfolgreich abgeschlossen.',
		icon: 'compass',
		unlocked: true,
		unlocked_at: null,
		progress: 1,
		target: 1
	},
	{
		id: 'streak_7',
		title: '7-Tage-Serie',
		description: 'Eine ganze Woche täglich gelernt.',
		icon: 'flame',
		unlocked: false,
		unlocked_at: null,
		progress: 0,
		target: 7
	},
	{
		id: 'tals_breaker',
		title: 'TALS-Lückenbrecher',
		description: '5 Kapitel mit hoher BM-Lücke bearbeitet.',
		icon: 'target',
		unlocked: false,
		unlocked_at: null,
		progress: 0,
		target: 5
	},
	{
		id: 'lab_explorer',
		title: '3D-Entdecker',
		description: '3 interaktive 3D- oder Simulations-Labore genutzt.',
		icon: 'box',
		unlocked: false,
		unlocked_at: null,
		progress: 0,
		target: 3
	},
	{
		id: 'podcast_listener',
		title: 'Podcast-Hörer',
		description: '5 Lernpodcasts angehört.',
		icon: 'headphones',
		unlocked: false,
		unlocked_at: null,
		progress: 0,
		target: 5
	},
	{
		id: 'error_hunter',
		title: 'Fehler-Jäger',
		description: '5 Einträge im Fehlerprotokoll reflektiert.',
		icon: 'shield',
		unlocked: false,
		unlocked_at: null,
		progress: 0,
		target: 5
	},
	{
		id: 'exam_ready',
		title: 'Prüfungsreif',
		description: 'Alle 5 Prüfungsbereiche simuliert.',
		icon: 'award',
		unlocked: false,
		unlocked_at: null,
		progress: 0,
		target: 5
	},
	{
		id: 'pencil_sketcher',
		title: 'Atelier-Skizzierer',
		description: 'Erste Herleitung oder Skizze auf dem Zeichenblock.',
		icon: 'pen',
		unlocked: false,
		unlocked_at: null,
		progress: 0,
		target: 1
	},
	{
		id: 'recall_master',
		title: 'Gedächtnis-Architekt',
		description: '50 Karteikarten mit SM-2 wiederholt.',
		icon: 'layers',
		unlocked: false,
		unlocked_at: null,
		progress: 0,
		target: 50
	},
	{
		id: 'focus_sprinter',
		title: 'Tiefer Fokus',
		description: '4 Fokus-Blöcke (25/5 oder 50/10) beendet.',
		icon: 'timer',
		unlocked: false,
		unlocked_at: null,
		progress: 0,
		target: 4
	},
	{
		id: 'master_10',
		title: 'Zehntelmeister',
		description: '10 Passerelle-Kapitel gemeistert.',
		icon: 'book',
		unlocked: false,
		unlocked_at: null,
		progress: 0,
		target: 10
	},
	{
		id: 'eth_horizon',
		title: 'ETH-Horizont',
		description: "Level 6 (ETH-Bereit) ab 5'000 XP durch konstante Arbeit erreicht.",
		icon: 'graduation',
		unlocked: false,
		unlocked_at: null,
		progress: 0,
		target: SWISS_LEVELS[SWISS_LEVELS.length - 1].minXp
	}
];

const ETH_HORIZON_XP = SWISS_LEVELS[SWISS_LEVELS.length - 1].minXp;

export const FOCUS_MODE_LABELS: Record<StudyFocusMode, { label: string; hint: string }> = {
	tals_gaps: {
		label: 'TALS-Lücken',
		hint: 'Priorisiert Biologie, Geografie & Chemie mit grosser BM-Lücke'
	},
	balanced: {
		label: 'Ausgewogen',
		hint: 'Wechselt gleichmässig zwischen allen 5 Prüfungsbereichen'
	},
	exam_sprint: {
		label: 'Prüfungs-Sprint',
		hint: 'Fokus auf Probetests, Fehlerprotokoll & Active Recall'
	}
};

export function buildEmptyHeatmap(weeks = 12): HeatmapDay[] {
	const totalDays = weeks * 7;
	const today = new Date();
	const out: HeatmapDay[] = [];
	for (let i = totalDays - 1; i >= 0; i--) {
		const d = new Date(today);
		d.setDate(today.getDate() - i);
		const iso = d.toISOString().slice(0, 10);
		out.push({ date: iso, xp: 0, actions: 0 });
	}
	return out;
}

function buildPracticeStep(dash?: DashboardResponse | null, prefs?: StudyPrefs): GuidedStep {
	const openErrors = dash?.totals.open_errors ?? 0;
	const chapterSlug = dash?.continue_reading?.slug ?? '01_Zellbiologie_und_Biomembranen';
	const chapterLabId = inferLabIdsForChapter(chapterSlug)[0] ?? null;

	// Mirrors backend adaptive step 3 priority: open Fehler (sprint only) -> chapter lab -> podcast.
	if (prefs?.focus_mode === 'exam_sprint' && openErrors > 0) {
		return {
			id: 'step-errors',
			kind: 'fehlerprotokoll',
			title: `${openErrors} offene Fehler prüfen`,
			subtitle: 'Gezielt aus dem Fehlerprotokoll nachlernen',
			duration_min: 10,
			xp_reward: 25,
			href: '/werkzeuge?tab=fehler',
			completed: false,
			reason: 'Typische Prüfungsfehler vor dem nächsten Probetest schliessen'
		};
	}
	if (chapterLabId) {
		return {
			id: 'step-lab',
			kind: 'lab',
			title: 'Passendes 3D-/2D-Labor öffnen',
			subtitle: 'Konzept interaktiv erkunden',
			duration_min: 8,
			xp_reward: 30,
			href: `/labore?lab=${encodeURIComponent(chapterLabId)}`,
			completed: false,
			reason: 'Anschauliches Verstehen direkt nach der Theorie'
		};
	}
	if (dash?.continue_listening) {
		return {
			id: 'step-podcast',
			kind: 'podcast',
			title: 'Lernpodcast zur Wiederholung',
			subtitle: 'Auditiv vertiefen',
			duration_min: 14,
			xp_reward: 40,
			href: `/podcasts/${encodeURIComponent(dash.continue_listening.slug)}`,
			completed: false,
			reason: 'Spaced Repetition für unterwegs'
		};
	}
	return {
		id: 'step-podcast',
		kind: 'podcast',
		title: 'Podcast-Episode anhören',
		subtitle: 'Aktive Wiederholung für unterwegs',
		duration_min: 14,
		xp_reward: 40,
		href: '/podcasts',
		completed: false,
		reason: 'Auditives Lernen ergänzt deine Lesephase'
	};
}

export function buildLocalGuidedFallback(
	dash?: DashboardResponse | null,
	prefs?: StudyPrefs
): GuidedTodayResponse {
	const mastered = dash?.totals.chapters_mastered ?? 0;
	const totalXp = Math.max(0, mastered * 100 + (dash?.totals.objectives_checked ?? 0) * 5);
	const lvl = levelForXp(totalXp);
	const due = dash?.totals.flashcards_due ?? 0;

	const steps: GuidedStep[] = [
		{
			id: 'step-recall',
			kind: 'flashcards',
			title:
				due > 0 ? `${Math.min(10, due)} fällige Karteikarten` : '5 Karteikarten zur Auffrischung',
			subtitle: 'Kurzes Active-Recall-Aufwärmen vor dem tiefen Lernen',
			duration_min: 5,
			xp_reward: 25,
			href: '/werkzeuge?tab=karten',
			completed: false,
			reason: 'SM-2 Wiederholung'
		},
		{
			id: 'step-chapter',
			kind: 'chapter',
			title: dash?.continue_reading
				? dash.continue_reading.title.replace(/^\d+[\s_-]+/, '')
				: 'Zellbiologie und Biomembranen',
			subtitle:
				prefs?.focus_mode === 'exam_sprint'
					? 'Gezielte Wiederholung & Prüfungsaufgaben'
					: 'Lernmodul durcharbeiten + zentrale Formeln/Begriffe sichern',
			duration_min: 25,
			xp_reward: 45,
			href: dash?.continue_reading
				? `/kapitel/${encodeURIComponent(dash.continue_reading.slug)}`
				: '/kapitel/01_Zellbiologie_und_Biomembranen',
			completed: false,
			reason: prefs?.focus_mode === 'exam_sprint' ? 'Sprint-Fokus' : 'TALS-Lücke'
		},
		buildPracticeStep(dash, prefs)
	];

	const achievements = DEFAULT_ACHIEVEMENTS.map((a) => {
		if (a.id === 'master_10') {
			return { ...a, progress: mastered, unlocked: mastered >= 10 };
		}
		if (a.id === 'podcast_listener') {
			const pc = dash?.totals.podcasts_completed ?? 0;
			return { ...a, progress: pc, unlocked: pc >= 5 };
		}
		if (a.id === 'eth_horizon') {
			return { ...a, progress: totalXp, unlocked: totalXp >= ETH_HORIZON_XP };
		}
		return a;
	});

	const gamification: GamificationState = {
		total_xp: totalXp,
		level: lvl.level,
		level_title: lvl.title,
		next_level_xp: lvl.nextXp,
		current_streak: totalXp > 0 ? 1 : 0,
		longest_streak: totalXp > 0 ? 1 : 0,
		today_xp: 0,
		daily_xp_goal: prefs?.daily_xp_goal ?? 200,
		heatmap: buildEmptyHeatmap(12),
		achievements
	};

	return {
		onboarding_completed: prefs?.onboarding_completed ?? false,
		prefs: prefs ?? {
			weekly_hours_goal: 22,
			focus_mode: 'tals_gaps',
			daily_xp_goal: 200,
			onboarding_completed: false
		},
		steps,
		gamification
	};
}
