import { apiRequest } from './client';
import type {
	ChapterDetail,
	ChapterStatus,
	DashboardResponse,
	DiagramAsset,
	ErrorCategory,
	FehlerprotokollEntry,
	FlashcardItem,
	FlashcardsDueResponse,
	GamificationEventKind,
	GamificationEventResponse,
	GuidedTodayResponse,
	LektuereBook,
	Milestone,
	PodcastDetail,
	PodcastSummary,
	ProbetestAttempt,
	ProbetestDetail,
	ProbetestSummary,
	ScheduleResponse,
	SearchResponse,
	SketchPayload,
	SketchScope,
	StudyPrefs,
	SubjectDetail,
	SubjectSummary,
	ThemePreference,
	UserProfile,
	WochenreviewEntry
} from '$lib/types';
import type { Sm2Rating } from '$lib/domain/sm2';

export const api = {
	me: () => apiRequest<UserProfile>('/api/me'),
	updateMe: (payload: { preferred_lang?: 'de' | 'en'; theme?: ThemePreference }) =>
		apiRequest<UserProfile>('/api/me', { method: 'PATCH', body: payload }),
	logout: () =>
		apiRequest<{ ok: boolean; logout_url?: string }>('/auth/logout', { method: 'POST' }),

	dashboard: () => apiRequest<DashboardResponse>('/api/dashboard'),

	subjects: () => apiRequest<SubjectSummary[]>('/api/subjects'),
	subject: (slug: string) => apiRequest<SubjectDetail>(`/api/subjects/${encodeURIComponent(slug)}`),
	chapter: (slug: string) => apiRequest<ChapterDetail>(`/api/chapters/${encodeURIComponent(slug)}`),

	schedule: () => apiRequest<ScheduleResponse>('/api/schedule'),

	probetests: () => apiRequest<ProbetestSummary[]>('/api/probetests'),
	probetest: (slug: string) =>
		apiRequest<ProbetestDetail>(`/api/probetests/${encodeURIComponent(slug)}`),
	createAttempt: (
		slug: string,
		payload: {
			started_at: string;
			completed_at: string | null;
			elapsed_seconds: number;
			section_scores: Record<string, number>;
			written_points: number | null;
			written_max_points: number | null;
			written_grade: number | null;
			oral_grade: number | null;
			notes: string;
		}
	) =>
		apiRequest<ProbetestAttempt>(`/api/probetests/${encodeURIComponent(slug)}/attempts`, {
			method: 'POST',
			body: payload
		}),
	deleteAttempt: (slug: string, attemptId: string) =>
		apiRequest<void>(
			`/api/probetests/${encodeURIComponent(slug)}/attempts/${encodeURIComponent(attemptId)}`,
			{ method: 'DELETE' }
		),

	podcasts: () => apiRequest<PodcastSummary[]>('/api/podcasts'),
	podcast: (slug: string) => apiRequest<PodcastDetail>(`/api/podcasts/${encodeURIComponent(slug)}`),
	savePodcastProgress: (
		slug: string,
		payload: {
			position_seconds: number;
			duration_seconds?: number | null;
			playback_rate: number;
			completed: boolean;
		}
	) =>
		apiRequest<void>(`/api/podcasts/${encodeURIComponent(slug)}/progress`, {
			method: 'PUT',
			body: payload
		}),

	diagrams: (params?: { subject?: string; category?: string; q?: string }) => {
		const sp = new URLSearchParams();
		if (params?.subject) sp.set('subject', params.subject);
		if (params?.category) sp.set('category', params.category);
		if (params?.q) sp.set('q', params.q);
		const qs = sp.toString();
		return apiRequest<DiagramAsset[]>(`/api/diagrams${qs ? `?${qs}` : ''}`);
	},

	search: (params: { q: string; type?: string; subject?: string; limit?: number }) => {
		const sp = new URLSearchParams({ q: params.q });
		if (params.type) sp.set('type', params.type);
		if (params.subject) sp.set('subject', params.subject);
		if (params.limit) sp.set('limit', String(params.limit));
		return apiRequest<SearchResponse>(`/api/search?${sp.toString()}`);
	},

	// Study progress & objectives
	setProgress: (slug: string, payload: { status?: ChapterStatus; scroll_pct?: number }) =>
		apiRequest<void>(`/api/study/progress/${encodeURIComponent(slug)}`, {
			method: 'PUT',
			body: payload
		}),
	setObjectiveChecked: (objectiveId: string, checked: boolean) =>
		apiRequest<{ objective_id: string; checked: boolean }>(
			`/api/study/objectives/${encodeURIComponent(objectiveId)}`,
			{ method: 'PUT', body: { checked } }
		),
	saveNote: (slug: string, body_markdown: string) =>
		apiRequest<{ document_slug: string; body_markdown: string; updated_at: string }>(
			`/api/study/notes/${encodeURIComponent(slug)}`,
			{ method: 'PUT', body: { body_markdown } }
		),

	// Milestones
	milestones: () => apiRequest<Milestone[]>('/api/study/milestones'),
	createMilestone: (payload: { title: string; target_label?: string; due_date?: string }) =>
		apiRequest<Milestone>('/api/study/milestones', { method: 'POST', body: payload }),
	updateMilestone: (
		id: string,
		payload: { title?: string; target_label?: string; due_date?: string; completed?: boolean }
	) =>
		apiRequest<Milestone>(`/api/study/milestones/${encodeURIComponent(id)}`, {
			method: 'PATCH',
			body: payload
		}),
	deleteMilestone: (id: string) =>
		apiRequest<void>(`/api/study/milestones/${encodeURIComponent(id)}`, { method: 'DELETE' }),

	// Flashcards SM-2
	flashcardsDue: (params?: { subject?: string; limit?: number }) => {
		const sp = new URLSearchParams();
		if (params?.subject) sp.set('subject', params.subject);
		if (params?.limit) sp.set('limit', String(params.limit));
		const qs = sp.toString();
		return apiRequest<FlashcardsDueResponse>(`/api/study/flashcards/due${qs ? `?${qs}` : ''}`);
	},
	flashcards: (params?: { subject?: string; q?: string }) => {
		const sp = new URLSearchParams();
		if (params?.subject) sp.set('subject', params.subject);
		if (params?.q) sp.set('q', params.q);
		const qs = sp.toString();
		return apiRequest<FlashcardItem[]>(`/api/study/flashcards${qs ? `?${qs}` : ''}`);
	},
	createFlashcard: (payload: {
		subject_slug: string;
		document_slug?: string | null;
		front_markdown: string;
		back_markdown: string;
	}) => apiRequest<FlashcardItem>('/api/study/flashcards', { method: 'POST', body: payload }),
	deleteFlashcard: (id: string) =>
		apiRequest<void>(`/api/study/flashcards/${encodeURIComponent(id)}`, { method: 'DELETE' }),
	reviewFlashcard: (card: FlashcardItem, rating: Sm2Rating) => {
		const path =
			card.is_vault &&
			card.vault_flashcard_id &&
			!card.last_reviewed_at &&
			card.id === card.vault_flashcard_id
				? `/api/study/flashcards/review-vault/${encodeURIComponent(card.vault_flashcard_id)}`
				: `/api/study/flashcards/${encodeURIComponent(card.id)}/review`;
		return apiRequest<FlashcardItem>(path, { method: 'POST', body: { rating } });
	},

	// Fehlerprotokoll
	fehlerprotokoll: (params?: { subject?: string; resolved?: boolean }) => {
		const sp = new URLSearchParams();
		if (params?.subject) sp.set('subject', params.subject);
		if (params?.resolved !== undefined) sp.set('resolved', String(params.resolved));
		const qs = sp.toString();
		return apiRequest<FehlerprotokollEntry[]>(`/api/study/fehlerprotokoll${qs ? `?${qs}` : ''}`);
	},
	createFehler: (payload: {
		occurred_on: string;
		subject_slug: string;
		document_slug?: string | null;
		probetest_attempt_id?: string | null;
		task_ref: string;
		error_category: ErrorCategory;
		what_went_wrong: string;
		correct_principle: string;
	}) =>
		apiRequest<FehlerprotokollEntry>('/api/study/fehlerprotokoll', {
			method: 'POST',
			body: payload
		}),
	updateFehler: (id: string, payload: Partial<FehlerprotokollEntry>) =>
		apiRequest<FehlerprotokollEntry>(`/api/study/fehlerprotokoll/${encodeURIComponent(id)}`, {
			method: 'PATCH',
			body: payload
		}),
	deleteFehler: (id: string) =>
		apiRequest<void>(`/api/study/fehlerprotokoll/${encodeURIComponent(id)}`, { method: 'DELETE' }),

	// Lektüre
	lektuere: (params?: { subject?: string; status?: string }) => {
		const sp = new URLSearchParams();
		if (params?.subject) sp.set('subject', params.subject);
		if (params?.status) sp.set('status', params.status);
		const qs = sp.toString();
		return apiRequest<LektuereBook[]>(`/api/study/lektuere${qs ? `?${qs}` : ''}`);
	},
	createLektuere: (payload: Omit<LektuereBook, 'id'>) =>
		apiRequest<LektuereBook>('/api/study/lektuere', { method: 'POST', body: payload }),
	updateLektuere: (id: string, payload: Partial<LektuereBook>) =>
		apiRequest<LektuereBook>(`/api/study/lektuere/${encodeURIComponent(id)}`, {
			method: 'PATCH',
			body: payload
		}),
	deleteLektuere: (id: string) =>
		apiRequest<void>(`/api/study/lektuere/${encodeURIComponent(id)}`, { method: 'DELETE' }),

	// Wochenreviews
	wochenreviews: () => apiRequest<WochenreviewEntry[]>('/api/study/wochenreviews'),
	upsertWochenreview: (isoYear: number, isoWeek: number, payload: Partial<WochenreviewEntry>) =>
		apiRequest<WochenreviewEntry>(`/api/study/wochenreviews/${isoYear}/${isoWeek}`, {
			method: 'PUT',
			body: payload
		}),
	deleteWochenreview: (isoYear: number, isoWeek: number) =>
		apiRequest<void>(`/api/study/wochenreviews/${isoYear}/${isoWeek}`, { method: 'DELETE' }),

	// Apple Pencil Sketches (#57 / #58)
	getSketch: (scope: SketchScope, key: string) =>
		apiRequest<SketchPayload>(
			`/api/study/sketches/${encodeURIComponent(scope)}/${encodeURIComponent(key)}`
		),
	saveSketch: (scope: SketchScope, key: string, payload: SketchPayload) =>
		apiRequest<SketchPayload>(
			`/api/study/sketches/${encodeURIComponent(scope)}/${encodeURIComponent(key)}`,
			{ method: 'PUT', body: payload }
		),
	deleteSketch: (scope: SketchScope, key: string) =>
		apiRequest<void>(
			`/api/study/sketches/${encodeURIComponent(scope)}/${encodeURIComponent(key)}`,
			{ method: 'DELETE' }
		),

	// Hand-Holding Guided Coach & Server-Authoritative Gamification (#57 / #58)
	guidedToday: () => apiRequest<GuidedTodayResponse>('/api/study/guided-today'),
	updateStudyPrefs: (prefs: Partial<StudyPrefs>) =>
		apiRequest<StudyPrefs>('/api/study/prefs', { method: 'PUT', body: prefs }),
	recordGamificationEvent: (event_type: GamificationEventKind, ref_id?: string) =>
		apiRequest<GamificationEventResponse>('/api/study/gamification/event', {
			method: 'POST',
			body: { event_type, ref_id }
		})
};
