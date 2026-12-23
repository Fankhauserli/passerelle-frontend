import type { ContentBlock, Discipline } from './blocks/types';

export type ChapterStatus = 'offen' | 'in_arbeit' | 'wiederholen' | 'gemeistert';
export type BmGap = 'niedrig' | 'mittel' | 'hoch' | 'sehr hoch';
export type Pruefungsbereich =
	'mathematik' | 'naturwissenschaften' | 'geistes_sozial' | 'deutsch' | 'englisch';
export type ThemePreference = 'light' | 'dark' | 'system';
export type ErrorCategory = 'wissensluecke' | 'fluechtigkeit' | 'zeit' | 'lesefehler';
export type LektuereStatus = 'offen' | 'lesen' | 'fertig' | 'wiederholen';

export interface LegalConsentStatus {
	required_version: string;
	accepted: boolean;
	accepted_at: string | null;
}

export interface UserProfile {
	id: string;
	email: string | null;
	display_name: string | null;
	preferred_lang: 'de' | 'en';
	theme: ThemePreference;
	roles: string[];
	legal_consent?: LegalConsentStatus;
}

export interface ApiErrorBody {
	error: {
		code: string;
		message: string;
		details?: Record<string, unknown>;
		request_id?: string;
	};
}

export interface ExamDates {
	registration_open: string;
	registration_close: string;
	written_start: string;
	written_end: string;
	oral_start: string;
	oral_end: string;
	regional_geo_focus: string;
}

export interface DashboardSubject {
	slug: string;
	name: string;
	pruefungsbereich: Pruefungsbereich;
	accent_token: string;
	bm_gap_summary: string;
	tals_weight_pct: number;
	chapters_total: number;
	chapters_mastered: number;
	chapters_in_progress: number;
	hours_remaining: number;
	progress_pct: number;
}

export interface BestehensnormArea {
	area: Pruefungsbereich;
	label: string;
	grade: number;
}

export interface BestehensnormSummary {
	areas: BestehensnormArea[];
	sum: number;
	below_4_count: number;
	min_grade: number;
	passed: boolean;
}

export interface Milestone {
	id: string;
	milestone_key: string | null;
	title: string;
	target_label: string | null;
	due_date: string | null;
	completed: boolean;
	completed_at?: string | null;
	sort_order?: number;
}

export interface DashboardResponse {
	exam_dates: ExamDates;
	totals: {
		chapters_total: number;
		chapters_mastered: number;
		chapters_in_progress: number;
		chapters_review: number;
		hours_total: number;
		hours_remaining: number;
		objectives_checked: number;
		objectives_total: number;
		flashcards_due: number;
		open_errors: number;
		podcasts_completed: number;
		podcasts_total: number;
	};
	subjects: DashboardSubject[];
	bestehensnorm: BestehensnormSummary;
	continue_reading: {
		slug: string;
		title: string;
		subject_slug: string;
		scroll_pct: number;
	} | null;
	continue_listening: {
		slug: string;
		episode_code: string;
		title: string;
		position_seconds: number;
		duration_seconds: number | null;
	} | null;
	milestones: Milestone[];
}

export interface ChapterListItem {
	slug: string;
	chapter_number: number | null;
	title: string;
	bm_gap: BmGap | null;
	estimated_hours: number | null;
	status: ChapterStatus;
	objectives_checked: number;
	objectives_total: number;
}

export interface SubjectSummary {
	slug: string;
	folder_name: string;
	name: string;
	pruefungsbereich: Pruefungsbereich;
	sort_order: number;
	accent_token: string;
	bm_gap_summary: string;
	tals_weight_pct: number;
	target_grade_range: string | null;
	chapters: ChapterListItem[];
}

export interface SubjectDetail extends SubjectSummary {
	moc_markdown: string | null;
	podcasts: PodcastSummary[];
	diagrams: DiagramAsset[];
}

export interface TocItem {
	level: number;
	id: string;
	text: string;
}

export interface ChapterObjective {
	id: string;
	stable_key: string;
	section_heading: string;
	text: string;
	checked: boolean;
}

export interface MediaRef {
	filename: string;
	media_type: 'audio' | 'image';
	url: string;
}

export interface DocLinkRef {
	slug: string;
	title: string;
	doc_type: string;
}

export interface StructuredCallout {
	kind: string;
	title: string;
	body_md: string;
	collapsible: boolean;
}

export interface StructuredSection {
	id: string;
	heading: string;
	level: number;
	body_md: string;
	callouts: StructuredCallout[];
	blocks?: ContentBlock[];
}

export interface StructuredExercise {
	id: string;
	title: string;
	prompt_md: string;
	solution_md: string;
}

export interface StructuredFlashcard {
	id: string;
	question: string;
	answer: string;
}

export interface StructuredChapter {
	display_title?: string;
	chapter_number?: number | null;
	discipline?: Discipline;
	gibb_context: string | null;
	linked_podcasts: Array<{ episode_slug: string; title: string }>;
	featured_figures: Array<{ filename: string; caption: string }>;
	sections: StructuredSection[];
	exercises: StructuredExercise[];
	lernziele: Array<{ id: string; text: string }>;
	chapter_flashcards: StructuredFlashcard[];
	lab_ids: string[];
}

export interface ChapterDetail {
	slug: string;
	doc_type: string;
	subject_slug: string | null;
	chapter_number: number | null;
	title: string;
	bm_gap: BmGap | null;
	estimated_hours: number | null;
	tags: string[];
	body_markdown: string;
	structured?: StructuredChapter | null;
	toc: TocItem[];
	objectives: ChapterObjective[];
	media_refs: MediaRef[];
	outgoing_links: DocLinkRef[];
	backlinks: DocLinkRef[];
	related_podcasts: Array<{ slug: string; episode_code: string; title: string }>;
	progress: {
		status: ChapterStatus;
		scroll_pct: number;
		last_opened_at: string | null;
		completed_at: string | null;
	};
	note: {
		body_markdown: string;
		updated_at: string | null;
	};
	prev_chapter: { slug: string; title: string } | null;
	next_chapter: { slug: string; title: string } | null;
}

export interface ProbetestSection {
	code: string;
	label: string;
	subject_slug?: string | null;
	max_points: number | null;
	minutes: number | null;
}

export interface ProbetestAttempt {
	id: string;
	document_slug?: string | null;
	started_at: string;
	completed_at: string | null;
	elapsed_seconds: number;
	section_scores: Record<string, number>;
	written_points: number | null;
	written_max_points: number | null;
	written_grade: number | null;
	oral_grade: number | null;
	final_grade: number | null;
	notes: string;
}

export interface ProbetestSummary {
	slug: string;
	title: string;
	pruefungsbereich: Pruefungsbereich;
	written_minutes: number;
	written_max_points: number | null;
	has_oral: boolean;
	oral_prep_minutes: number | null;
	oral_exam_minutes: number | null;
	sections: ProbetestSection[];
	allowed_aids: string[];
	/** Optional for older detail payloads; list_probetests always returns it. */
	sort_order?: number;
	latest_attempt?: ProbetestAttempt | null;
	best_grade: number | null;
	attempt_count: number;
}

export interface ProbetestDetail extends ProbetestSummary {
	body_markdown: string;
	attempts: ProbetestAttempt[];
}

export interface PodcastProgress {
	position_seconds: number;
	duration_seconds: number | null;
	playback_rate: number;
	completed: boolean;
	updated_at?: string | null;
}

export interface PodcastSummary {
	slug: string;
	episode_code: string;
	subject_slug: string | null;
	title: string;
	audio_filename: string;
	audio_url: string;
	turn_count: number;
	word_count: number;
	duration_seconds: number | null;
	covered_chapters: string[];
	progress: PodcastProgress | null;
}

export interface TranscriptTurn {
	speaker: 'LINA' | 'ALEX' | string;
	text: string;
}

export interface PodcastDetail extends PodcastSummary {
	body_markdown: string;
	transcript: TranscriptTurn[];
}

export interface DiagramAsset {
	filename: string;
	title: string | null;
	category: 'grafik' | 'foto' | string;
	subject_slug: string | null;
	width_px: number | null;
	height_px: number | null;
	byte_size?: number;
	url: string;
	linked_docs: string[];
}

export interface ScheduleWeekPayload {
	columns?: string[];
	cells?: string[];
	links?: Array<{ slug: string; label: string; status?: ChapterStatus }>;
	focus?: string;
	[key: string]: unknown;
}

export interface ScheduleWeek {
	id: string;
	phase_number: number;
	phase_name: string;
	week_range_label: string;
	sort_order: number;
	payload: ScheduleWeekPayload;
}

export interface ScheduleResponse {
	weeks: ScheduleWeek[];
	rhythm_markdown?: string | null;
	interdisciplinary_markdown?: string | null;
}

export interface SearchResult {
	kind: 'chapter' | 'probetest' | 'podcast' | 'transcript' | 'diagram' | 'note' | string;
	slug: string;
	title: string;
	subject_slug: string | null;
	snippet: string;
	rank: number;
	/** Collapsed transcript turns for this episode (backend-provided, optional). */
	group_count?: number;
}

export interface SearchFacets {
	/** Raw match counts per kind, ignoring the active kind filter but respecting subject. */
	kinds?: Record<string, number>;
	/** Raw match counts per subject slug for the current query. */
	subjects?: Record<string, number>;
}

export interface SearchResponse {
	query: string;
	total: number;
	engine?: 'opensearch' | 'postgres' | string;
	facets?: SearchFacets;
	results: SearchResult[];
}

export interface FlashcardItem {
	id: string;
	vault_flashcard_id: string | null;
	is_vault: boolean;
	is_custom: boolean;
	subject_slug: string | null;
	document_slug: string | null;
	front_markdown: string;
	back_markdown: string;
	repetitions: number;
	interval_days: number;
	ease_factor: number;
	lapses: number;
	due_at: string | null;
	last_reviewed_at: string | null;
}

export interface FlashcardsDueResponse {
	due_total: number;
	new_total: number;
	cards: FlashcardItem[];
}

export interface FehlerprotokollEntry {
	id: string;
	occurred_on: string;
	subject_slug: string;
	document_slug: string | null;
	probetest_attempt_id: string | null;
	task_ref: string;
	error_category: ErrorCategory;
	what_went_wrong: string;
	correct_principle: string;
	resolved: boolean;
	resolved_at: string | null;
}

export interface LektuereBook {
	id: string;
	subject_slug: 'deutsch' | 'englisch';
	title: string;
	author: string;
	year: string | null;
	epoch: string | null;
	genre: string | null;
	status: LektuereStatus;
	pages_read: number;
	pages_total: number | null;
	historical_context: string;
	summary_markdown: string;
	characters_markdown: string;
	themes_markdown: string;
	style_markdown: string;
	quotes_json: Array<{ quote: string; page?: string; meaning?: string }>;
	oral_questions_json: Array<{ question: string; done?: boolean }>;
}

export interface WochenreviewEntry {
	id?: string;
	iso_year: number;
	iso_week: number;
	hours_logged: number;
	hours_target: number;
	pages_read: number;
	completed_chapters: string[];
	went_well: string;
	hurdles: string;
	priorities_json: { prio1?: string; prio2?: string; prio3?: string };
	updated_at?: string;
}

/* Apple Pencil Sketches, Guided Study Coach & Gamification (#57 / #58) */
export type SketchScope = 'chapter' | 'probetest' | 'scratch';
export type PaperStyle = 'blank' | 'dot' | 'grid' | 'lined';

export interface SketchPoint {
	x: number;
	y: number;
	p: number;
}

export interface SketchStroke {
	tool: 'pen' | 'highlighter' | 'eraser';
	color: string;
	size: number;
	points: SketchPoint[];
}

export interface SketchPayload {
	paper_style: PaperStyle;
	strokes: SketchStroke[];
	updated_at?: string;
}

export type StudyFocusMode = 'tals_gaps' | 'balanced' | 'exam_sprint';

export interface StudyPrefs {
	weekly_hours_goal: number;
	focus_mode: StudyFocusMode;
	daily_xp_goal: number;
	onboarding_completed: boolean;
}

export interface GuidedStep {
	id: string;
	kind: string;
	title: string;
	subtitle: string;
	duration_min: number;
	xp_reward: number;
	href: string;
	completed: boolean;
	reason: string;
}

export interface HeatmapDay {
	date: string;
	xp: number;
	actions: number;
}

export interface AchievementItem {
	id: string;
	title: string;
	description: string;
	icon: string;
	unlocked: boolean;
	unlocked_at: string | null;
	progress: number;
	target: number;
}

export interface GamificationState {
	total_xp: number;
	level: number;
	level_title: string;
	current_level_xp?: number;
	next_level_xp: number;
	current_streak: number;
	longest_streak: number;
	today_xp: number;
	daily_xp_goal: number;
	heatmap: HeatmapDay[];
	achievements: AchievementItem[];
}

export interface GuidedTodayResponse {
	onboarding_completed: boolean;
	prefs: StudyPrefs;
	steps: GuidedStep[];
	gamification: GamificationState;
}

export type GamificationEventKind =
	| 'lernziel'
	| 'exercise'
	| 'flashcard'
	| 'lab'
	| 'podcast'
	| 'chapter_mastered'
	| 'probetest'
	| 'sketch'
	| 'daily_plan_complete'
	| 'focus_block';

export interface GamificationEventResponse {
	xp_awarded: number;
	unlocked_achievements?: AchievementItem[];
	gamification: GamificationState;
}
