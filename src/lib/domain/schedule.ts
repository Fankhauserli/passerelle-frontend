import type { ScheduleWeek } from '$lib/types';

export interface WeekBounds {
	start: number;
	end: number;
}

export interface PhaseWeekSummary {
	start: number;
	end: number;
	weekCount: number;
	/** Number of schedule rows (Phasenabschnitte) represented by this span. */
	entryCount: number;
}

export interface ScheduleOverview {
	entryCount: number;
	phaseCount: number;
	/** Total weeks covered by the schedule rows (max week minus min week + 1). */
	weekCount: number;
	firstWeek: number | null;
	lastWeek: number | null;
}

function stripMarkdown(raw: string | null | undefined): string {
	return (raw || '')
		.replace(/\*\*/g, '')
		.replace(/\*/g, '')
		.replace(/_/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}

/**
 * Parses week labels from the Zeitplan table into an inclusive week span.
 * Supports `W1–W2`, `W9–W11`, `W27`, `KW 32/33`, `KW 34–36`, `W1 - W11`
 * and returns `null` for date-only labels such as `14. – 27. Aug 2027`.
 */
export function parseWeekRange(label: string | null | undefined): WeekBounds | null {
	const text = stripMarkdown(label);
	if (!text) return null;

	// Range: W1–W2, W32–W34, KW 34–36, W1 - W11, W1 bis W11
	const range =
		/(?:KW|W)\s*(\d+)\s*(?:[–—-]|bis)\s*(?:KW|W)?\s*(\d+)/i.exec(text) ??
		// Slash shorthand: KW 32/33, W32/33
		/(?:KW|W)\s*(\d+)\s*\/\s*(?:KW|W)?\s*(\d+)/i.exec(text);
	if (range) {
		const a = Number(range[1]);
		const b = Number(range[2]);
		if (Number.isFinite(a) && Number.isFinite(b) && a > 0 && b > 0) {
			return { start: Math.min(a, b), end: Math.max(a, b) };
		}
	}

	// Single week: W27, KW 36
	const single = /(?:KW|W)\s*(\d+)/i.exec(text);
	if (single) {
		const week = Number(single[1]);
		if (Number.isFinite(week) && week > 0) return { start: week, end: week };
	}

	return null;
}

/** Formats week bounds in UI copy, e.g. `W1–W36` or `W27`. */
export function formatWeekRange(bounds: WeekBounds | null | undefined): string {
	if (!bounds) return '';
	if (bounds.start === bounds.end) return `W${bounds.start}`;
	return `W${bounds.start}–W${bounds.end}`;
}

export function weekRangeMatchesWeek(label: string | null | undefined, studyWeek: number): boolean {
	const bounds = parseWeekRange(label);
	if (!bounds) return false;
	return studyWeek >= bounds.start && studyWeek <= bounds.end;
}

/**
 * Derives the real calendar span of a phase from its rows. A phase with five
 * table rows covering W1–W11 is 11 weeks across 5 entries, not "5 Wochen".
 */
export function summarizePhaseWeeks(weeks: ScheduleWeek[]): PhaseWeekSummary | null {
	if (weeks.length === 0) return null;
	const bounds = weeks
		.map((week) => parseWeekRange(week.week_range_label))
		.filter((value): value is WeekBounds => value !== null);
	if (bounds.length === 0) return null;
	const start = Math.min(...bounds.map((b) => b.start));
	const end = Math.max(...bounds.map((b) => b.end));
	return { start, end, weekCount: end - start + 1, entryCount: weeks.length };
}

/**
 * Summarizes `/api/schedule` rows. Week counts come from the parsed week labels
 * (max − min + 1), while `entryCount` is the number of table rows
 * (Phasenabschnitte). Falls back to the row count if no label is parseable.
 */
export function summarizeSchedule(weeks: ScheduleWeek[]): ScheduleOverview {
	const phaseCount = new Set(weeks.map((week) => week.phase_number)).size;
	const bounds = weeks
		.map((week) => parseWeekRange(week.week_range_label))
		.filter((value): value is WeekBounds => value !== null);
	if (bounds.length === 0) {
		return {
			entryCount: weeks.length,
			phaseCount,
			weekCount: weeks.length,
			firstWeek: null,
			lastWeek: null
		};
	}
	const firstWeek = Math.min(...bounds.map((b) => b.start));
	const lastWeek = Math.max(...bounds.map((b) => b.end));
	return {
		entryCount: weeks.length,
		phaseCount,
		weekCount: lastWeek - firstWeek + 1,
		firstWeek,
		lastWeek
	};
}
