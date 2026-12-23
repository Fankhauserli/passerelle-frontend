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

/**
 * Unwraps backend list envelopes (`{ [key]: T[] }`) safely while also accepting bare arrays
 * for resilience against proxy/mock variations.
 */
export function unwrapList<T>(res: unknown, key: string): T[] {
	if (Array.isArray(res)) return res as T[];
	if (res && typeof res === 'object') {
		const candidate = (res as Record<string, unknown>)[key];
		if (Array.isArray(candidate)) return candidate as T[];
	}
	return [];
}

export const api = {
	me: () => apiRequest<UserProfile>('/api/me'),
	updateMe: (payload: { preferred_lang?: 'de' | 'en'; theme?: ThemePreference }) =>
		apiRequest<UserProfile>('/api/me', { method: 'PATCH', body: payload }),
	acceptLegalConsent: () =>
		apiRequest<UserProfile>('/api/me/consent', {
			method: 'POST',
			body: { age_confirmed: true }
		}),
	exportMe: () => apiRequest<Record<string, unknown>>('/api/me/export'),
	deleteMe: () =>
		apiRequest<{ ok: boolean; deleted: boolean; logout_url?: string }>('/api/me', {
			method: 'DELETE'
		}),
	logout: () =>
		apiRequest<{ ok: boolean; logout_url?: string }>('/auth/logout', { method: 'POST' }),

	dashboard: () => apiRequest<DashboardResponse>('/api/dashboard'),

	subjects: async (): Promise<SubjectSummary[]> =>
		unwrapList<SubjectSummary>(await apiRequest<unknown>('/api/subjects'), 'subjects'),
	subject: async (slug: string): Promise<SubjectDetail> => {
		const raw = await apiRequest<SubjectDetail & { moc?: { body_markdown?: string } | null }>(
			`/api/subjects/${encodeURIComponent(slug)}`
		);
		return {
			...raw,
			moc_markdown: raw.moc_markdown ?? raw.moc?.body_markdown ?? null,
			chapters: Array.isArray(raw.chapters) ? raw.chapters : [],
			podcasts: Array.isArray(raw.podcasts) ? raw.podcasts : [],
			diagrams: Array.isArray(raw.diagrams) ? raw.diagrams : []
		};
	},
	chapter: (slug: string) => apiRequest<ChapterDetail>(`/api/chapters/${encodeURIComponent(slug)}`),

	schedule: async (): Promise<ScheduleResponse> => {
		const raw = await apiRequest<
			ScheduleResponse & {
				schedule_document?: { body_markdown?: string } | null;
				connections_document?: { body_markdown?: string } | null;
			}
		>('/api/schedule');
		return {
			...raw,
			weeks: Array.isArray(raw.weeks) ? raw.weeks : [],
			rhythm_markdown: raw.rhythm_markdown ?? raw.schedule_document?.body_markdown ?? null,
			interdisciplinary_markdown:
				raw.interdisciplinary_markdown ?? raw.connections_document?.body_markdown ?? null
		};
	},

	probetests: async (): Promise<ProbetestSummary[]> =>
		unwrapList<ProbetestSummary>(await apiRequest<unknown>('/api/probetests'), 'probetests'),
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

	podcasts: async (): Promise<PodcastSummary[]> =>
		unwrapList<PodcastSummary>(await apiRequest<unknown>('/api/podcasts'), 'episodes'),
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

	diagrams: async (params?: {
		subject?: string;
		category?: string;
		q?: string;
	}): Promise<DiagramAsset[]> => {
		const sp = new URLSearchParams();
		if (params?.subject) sp.set('subject', params.subject);
		if (params?.category) sp.set('category', params.category);
		if (params?.q) sp.set('q', params.q);
		const qs = sp.toString();
		return unwrapList<DiagramAsset>(
			await apiRequest<unknown>(`/api/diagrams${qs ? `?${qs}` : ''}`),
			'diagrams'
		);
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
	milestones: async (): Promise<Milestone[]> =>
		unwrapList<Milestone>(await apiRequest<unknown>('/api/study/milestones'), 'milestones'),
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
	flashcards: async (params?: { subject?: string; q?: string }): Promise<FlashcardItem[]> => {
		const sp = new URLSearchParams();
		if (params?.subject) sp.set('subject', params.subject);
		if (params?.q) sp.set('q', params.q);
		const qs = sp.toString();
		return unwrapList<FlashcardItem>(
			await apiRequest<unknown>(`/api/study/flashcards${qs ? `?${qs}` : ''}`),
			'cards'
		);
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
	fehlerprotokoll: async (params?: {
		subject?: string;
		resolved?: boolean;
	}): Promise<FehlerprotokollEntry[]> => {
		const sp = new URLSearchParams();
		if (params?.subject) sp.set('subject', params.subject);
		if (params?.resolved !== undefined) sp.set('resolved', String(params.resolved));
		const qs = sp.toString();
		return unwrapList<FehlerprotokollEntry>(
			await apiRequest<unknown>(`/api/study/fehlerprotokoll${qs ? `?${qs}` : ''}`),
			'entries'
		);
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
	lektuere: async (params?: { subject?: string; status?: string }): Promise<LektuereBook[]> => {
		const sp = new URLSearchParams();
		if (params?.subject) sp.set('subject', params.subject);
		if (params?.status) sp.set('status', params.status);
		const qs = sp.toString();
		return unwrapList<LektuereBook>(
			await apiRequest<unknown>(`/api/study/lektuere${qs ? `?${qs}` : ''}`),
			'books'
		);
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
	wochenreviews: async (): Promise<WochenreviewEntry[]> =>
		unwrapList<WochenreviewEntry>(await apiRequest<unknown>('/api/study/wochenreviews'), 'reviews'),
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
