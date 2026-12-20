import type { ProbetestSummary } from '$lib/types';
import { formatCleanTitle } from './format';

/**
 * Mirrors `/probetests`: the latest attempt grade when available, otherwise a
 * defensive fallback to `best_grade` for older payloads that omit `latest_attempt`.
 */
export function probetestLatestGrade(exam: ProbetestSummary): number | null {
	const attempt = exam.latest_attempt;
	const attemptGrade = attempt?.final_grade ?? attempt?.written_grade ?? null;
	if (attemptGrade !== null) return attemptGrade;
	if ((exam.attempt_count ?? 0) > 0 && exam.best_grade != null) return exam.best_grade;
	return null;
}

export function isProbetestPassed(exam: ProbetestSummary): boolean {
	const grade = probetestLatestGrade(exam);
	return grade !== null && grade >= 4;
}

/** Stable sort by `sort_order`; missing sort orders keep their API order. */
export function sortProbetests(exams: ProbetestSummary[]): ProbetestSummary[] {
	return exams
		.map((exam, index) => ({ exam, index }))
		.sort((a, b) => {
			const aOrder = a.exam.sort_order ?? a.index + 1;
			const bOrder = b.exam.sort_order ?? b.index + 1;
			return aOrder - bOrder || a.index - b.index;
		})
		.map((entry) => entry.exam);
}

/**
 * Picks the first open/unpassed Prüfungsstein in `sort_order` order, using the
 * same pass logic as `/probetests`. Returns `null` when every stone is passed
 * (or the list is empty).
 */
export function selectNextProbetest(exams: ProbetestSummary[]): ProbetestSummary | null {
	return sortProbetests(exams).find((exam) => !isProbetestPassed(exam)) ?? null;
}

export function formatProbetestTitle(exam: Pick<ProbetestSummary, 'title' | 'slug'>): string {
	return formatCleanTitle(exam.title, exam.slug);
}

/** True when any probetest has been attempted (any attempt count or grade). */
export function probetestHasAttempts(exam: ProbetestSummary): boolean {
	return (exam.attempt_count ?? 0) > 0 || exam.latest_attempt != null || exam.best_grade != null;
}

export function hasAnyProbetestAttempts(exams: ProbetestSummary[]): boolean {
	return exams.some((exam) => probetestHasAttempts(exam));
}
