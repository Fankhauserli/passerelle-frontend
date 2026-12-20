import { describe, expect, it } from 'vitest';
import {
	formatWeekRange,
	parseWeekRange,
	summarizePhaseWeeks,
	summarizeSchedule,
	weekRangeMatchesWeek
} from './schedule';
import type { ScheduleWeek } from '$lib/types';

function week(
	phase_number: number,
	phase_name: string,
	week_range_label: string,
	sort_order: number
): ScheduleWeek {
	return {
		id: `w${sort_order}`,
		phase_number,
		phase_name,
		week_range_label,
		sort_order,
		payload: { cells: [] }
	};
}

const liveShapeRows: ScheduleWeek[] = [
	week(1, 'Fundament', 'W1–W2 (Dez)', 1),
	week(1, 'Fundament', 'W3–W4 (Jan)', 2),
	week(1, 'Fundament', 'W5–W6 (Jan)', 3),
	week(1, 'Fundament', 'W7–W8 (Feb)', 4),
	week(1, 'Fundament', 'W9–W11 (Feb)', 5),
	week(2, 'Ausbau', 'W12–W13 (Mär)', 6),
	week(2, 'Ausbau', 'W14–W15 (Mär)', 7),
	week(2, 'Ausbau', 'W16–W17 (Apr)', 8),
	week(2, 'Ausbau', 'W18–W19 (Apr/Mai)', 9),
	week(2, 'Ausbau', 'W20–W22 (Mai)', 10),
	week(3, 'Vertiefung', 'W23–W24 (Mai/Jun)', 11),
	week(3, 'Vertiefung', 'W25–W26 (Jun)', 12),
	week(3, 'Vertiefung', 'W27 (Ende Jun)', 13),
	week(3, 'Vertiefung', 'W28 (Jul)', 14),
	week(3, 'Vertiefung', 'W29 (Jul)', 15),
	week(3, 'Vertiefung', 'W30 (Jul)', 16),
	week(3, 'Vertiefung', 'W31 (Jul)', 17),
	week(4, 'Finale', 'W32–W34 (19. Jul – 08. Aug)', 18),
	week(4, 'Finale', 'KW 32/33 (09. – 13. Aug 2027)', 19),
	week(4, 'Finale', '14. – 27. Aug 2027', 20),
	week(4, 'Finale', 'KW 34–36 (28. Aug – 04. Sept 2027)', 21),
	// The backend parser also stores the weekday rhythm table under the last phase.
	week(4, 'Finale', 'Montag', 22),
	week(4, 'Finale', 'Dienstag', 23),
	week(4, 'Finale', 'Mittwoch', 24),
	week(4, 'Finale', 'Donnerstag', 25),
	week(4, 'Finale', 'Freitag', 26),
	week(4, 'Finale', 'Samstag', 27),
	week(4, 'Finale', 'Sonntag', 28)
];

describe('Zeitplan week parsing and totals', () => {
	it('parses all week label variants from the Zeitplan table', () => {
		expect(parseWeekRange('W1–W2 (Dez)')).toEqual({ start: 1, end: 2 });
		expect(parseWeekRange('**W9–W11** (Feb)')).toEqual({ start: 9, end: 11 });
		expect(parseWeekRange('W27 (Ende Jun)')).toEqual({ start: 27, end: 27 });
		expect(parseWeekRange('KW 32/33 (09. – 13. Aug 2027)')).toEqual({ start: 32, end: 33 });
		expect(parseWeekRange('KW 34–36 (28. Aug – 04. Sept 2027)')).toEqual({ start: 34, end: 36 });
		expect(parseWeekRange('14. – 27. Aug 2027')).toBeNull();
		expect(parseWeekRange('Montag')).toBeNull();
		expect(parseWeekRange('')).toBeNull();
	});

	it('matches current weeks across ranges, singles and slash labels', () => {
		expect(weekRangeMatchesWeek('W1–W2', 1)).toBe(true);
		expect(weekRangeMatchesWeek('W1–W2', 3)).toBe(false);
		expect(weekRangeMatchesWeek('W27', 27)).toBe(true);
		expect(weekRangeMatchesWeek('KW 32/33', 33)).toBe(true);
		expect(weekRangeMatchesWeek('KW 34–36', 35)).toBe(true);
		expect(weekRangeMatchesWeek('14. – 27. Aug 2027', 35)).toBe(false);
	});

	it('derives total weeks from week ranges, not row count (live 28 rows -> 36 weeks)', () => {
		const overview = summarizeSchedule(liveShapeRows);
		expect(overview.entryCount).toBe(28);
		expect(overview.phaseCount).toBe(4);
		expect(overview.firstWeek).toBe(1);
		expect(overview.lastWeek).toBe(36);
		expect(overview.weekCount).toBe(36);
	});

	it('labels phase 1 (W1–W11) as 11 weeks across 5 rows and phase 4 as 5 weeks', () => {
		const phase1 = liveShapeRows.filter((w) => w.phase_number === 1);
		const phase4 = liveShapeRows.filter((w) => w.phase_number === 4);
		expect(summarizePhaseWeeks(phase1)).toEqual({
			start: 1,
			end: 11,
			weekCount: 11,
			entryCount: 5
		});
		expect(summarizePhaseWeeks(phase4)).toMatchObject({
			start: 32,
			end: 36,
			weekCount: 5,
			entryCount: 11
		});
		expect(formatWeekRange({ start: 1, end: 11 })).toBe('W1–W11');
		expect(formatWeekRange({ start: 27, end: 27 })).toBe('W27');
	});

	it('falls back to row count when no labels are parseable', () => {
		const rows = [week(1, 'Leer', 'Montag', 1), week(1, 'Leer', 'Dienstag', 2)];
		expect(summarizeSchedule(rows)).toEqual({
			entryCount: 2,
			phaseCount: 1,
			weekCount: 2,
			firstWeek: null,
			lastWeek: null
		});
		expect(summarizePhaseWeeks(rows)).toBeNull();
	});
});
