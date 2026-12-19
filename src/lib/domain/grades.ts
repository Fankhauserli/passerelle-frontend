import type { BestehensnormArea, BestehensnormSummary } from '$lib/types';

export function roundToHalf(value: number): number {
	const clamped = Math.max(1.0, Math.min(6.0, value));
	return Math.round(clamped * 2) / 2;
}

export function gradeFromPoints(earned: number, maxPoints: number): number {
	if (!Number.isFinite(earned) || !Number.isFinite(maxPoints) || maxPoints <= 0) {
		return 1.0;
	}
	const ratio = Math.max(0, Math.min(1, earned / maxPoints));
	return roundToHalf(1 + 5 * ratio);
}

export function combineWrittenAndOral(written: number, oral: number): number {
	return roundToHalf((written + oral) / 2);
}

export function combineNaturalSciences(bio: number, chemie: number, physik: number): number {
	return roundToHalf((bio + chemie + physik) / 3);
}

export function combineHumanities(geschichte: number, geografie: number): number {
	return roundToHalf((geschichte + geografie) / 2);
}

/**
 * Official SBFI / SMK Bestehensnorm:
 * 1) sum of the 5 Prüfungsbereiche >= 20.0
 * 2) at most 2 grades < 4.0
 * 3) no grade < 2.0
 */
export function evaluateBestehensnorm(areas: BestehensnormArea[]): BestehensnormSummary {
	const normalized = areas.map((a) => ({ ...a, grade: roundToHalf(a.grade) }));
	const sum = Math.round(normalized.reduce((acc, a) => acc + a.grade, 0) * 10) / 10;
	const below4Count = normalized.filter((a) => a.grade < 4.0).length;
	const minGrade = normalized.length ? Math.min(...normalized.map((a) => a.grade)) : 1.0;
	const passed = normalized.length === 5 && sum >= 20.0 && below4Count <= 2 && minGrade >= 2.0;

	return {
		areas: normalized,
		sum,
		below_4_count: below4Count,
		min_grade: minGrade,
		passed
	};
}

export function formatGrade(grade: number | null | undefined): string {
	if (grade === null || grade === undefined || !Number.isFinite(grade)) return '–';
	return grade.toFixed(1);
}
