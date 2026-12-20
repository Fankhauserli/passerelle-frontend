import { describe, expect, it } from 'vitest';
import {
	formatProbetestTitle,
	hasAnyProbetestAttempts,
	isProbetestPassed,
	probetestLatestGrade,
	selectNextProbetest,
	sortProbetests
} from './probetests';
import type { ProbetestSummary } from '$lib/types';

function exam(overrides: Partial<ProbetestSummary> & { slug: string }): ProbetestSummary {
	return {
		title: overrides.slug,
		pruefungsbereich: 'mathematik',
		written_minutes: 180,
		written_max_points: 60,
		has_oral: false,
		oral_prep_minutes: null,
		oral_exam_minutes: null,
		sections: [],
		allowed_aids: [],
		best_grade: null,
		attempt_count: 0,
		latest_attempt: null,
		...overrides
	};
}

function attempt(grade: number | null, writtenGrade: number | null = null) {
	return {
		id: `attempt-${grade}`,
		started_at: '2027-07-01T08:00:00Z',
		completed_at: '2027-07-01T11:00:00Z',
		elapsed_seconds: 10800,
		section_scores: {},
		written_points: null,
		written_max_points: null,
		written_grade: writtenGrade,
		oral_grade: null,
		final_grade: grade,
		notes: ''
	};
}

describe('probetest selection helpers (home Prüfungsstein)', () => {
	it('sorts by sort_order and keeps API order for missing sort_order', () => {
		const list = [
			exam({ slug: 'b', sort_order: 2 }),
			exam({ slug: 'a', sort_order: 1 }),
			exam({ slug: 'c' })
		];
		expect(sortProbetests(list).map((e) => e.slug)).toEqual(['a', 'b', 'c']);
	});

	it('uses latest_attempt grade, with best_grade fallback for old payloads', () => {
		expect(
			probetestLatestGrade(
				exam({
					slug: 'x',
					latest_attempt: attempt(3.5),
					best_grade: 5.5,
					attempt_count: 2
				})
			)
		).toBe(3.5);
		expect(
			probetestLatestGrade(
				exam({
					slug: 'x',
					latest_attempt: attempt(null, 4.5),
					best_grade: null,
					attempt_count: 1
				})
			)
		).toBe(4.5);
		expect(
			probetestLatestGrade(
				exam({ slug: 'x', latest_attempt: null, best_grade: 5, attempt_count: 1 })
			)
		).toBe(5);
		expect(probetestLatestGrade(exam({ slug: 'x' }))).toBeNull();
	});

	it('passes only at completed grade >= 4.0', () => {
		expect(isProbetestPassed(exam({ slug: 'p', latest_attempt: attempt(4) }))).toBe(true);
		expect(isProbetestPassed(exam({ slug: 'f', latest_attempt: attempt(3.5) }))).toBe(false);
		expect(isProbetestPassed(exam({ slug: 'o' }))).toBe(false);
	});

	it('selects the first open/unpassed stone by sort_order', () => {
		const list = [
			exam({
				slug: '02_stone',
				title: '02 Probetest Naturwissenschaften',
				sort_order: 2,
				latest_attempt: attempt(4.5),
				attempt_count: 1
			}),
			exam({
				slug: '01_stone',
				title: '01 Probetest Mathematik Schriftlich und Mündlich',
				sort_order: 1,
				latest_attempt: attempt(5),
				attempt_count: 1
			}),
			exam({
				slug: '03_stone',
				title: '03 Probetest Geistes- und Sozialwissenschaften',
				sort_order: 3,
				best_grade: 4.0,
				attempt_count: 1
			}),
			exam({
				slug: '04_stone',
				title: '04 Probetest Deutsch Schriftlich und Mündlich',
				sort_order: 4,
				latest_attempt: attempt(3.5),
				attempt_count: 1
			})
		];
		const next = selectNextProbetest(list);
		expect(next?.slug).toBe('04_stone');
		expect(formatProbetestTitle(next!)).toBe('Probetest Deutsch Schriftlich und Mündlich');
	});

	it('returns null when all stones are passed or the list is empty', () => {
		const passed = [
			exam({ slug: 'a', sort_order: 1, latest_attempt: attempt(5), attempt_count: 1 })
		];
		expect(selectNextProbetest(passed)).toBeNull();
		expect(selectNextProbetest([])).toBeNull();
	});

	it('detects any real attempt for the Bestehensnorm default state', () => {
		expect(hasAnyProbetestAttempts([exam({ slug: 'a' }), exam({ slug: 'b' })])).toBe(false);
		expect(
			hasAnyProbetestAttempts([
				exam({ slug: 'a' }),
				exam({ slug: 'b', latest_attempt: attempt(4.5), attempt_count: 1 })
			])
		).toBe(true);
		expect(hasAnyProbetestAttempts([exam({ slug: 'c', best_grade: 5, attempt_count: 1 })])).toBe(
			true
		);
	});
});
