import { describe, expect, it } from 'vitest';
import {
	combineHumanities,
	combineNaturalSciences,
	combineWrittenAndOral,
	evaluateBestehensnorm,
	gradeFromPoints,
	roundToHalf
} from './grades';
import { computeNextSm2 } from './sm2';
import { daysUntil, formatDateCh, formatDuration } from './countdown';

describe('Swiss grading & SBFI Bestehensnorm', () => {
	it('rounds grades to nearest half-point clamped to [1.0, 6.0]', () => {
		expect(roundToHalf(4.24)).toBe(4.0);
		expect(roundToHalf(4.25)).toBe(4.5);
		expect(roundToHalf(0.2)).toBe(1.0);
		expect(roundToHalf(6.9)).toBe(6.0);
	});

	it('computes written grade from points using linear SBFI formula', () => {
		expect(gradeFromPoints(0, 60)).toBe(1.0);
		expect(gradeFromPoints(36, 60)).toBe(4.0);
		expect(gradeFromPoints(60, 60)).toBe(6.0);
		expect(gradeFromPoints(45, 60)).toBe(5.0);
	});

	it('combines sub-subjects correctly', () => {
		expect(combineWrittenAndOral(5.0, 4.0)).toBe(4.5);
		expect(combineNaturalSciences(4.0, 5.0, 5.5)).toBe(5.0);
		expect(combineHumanities(3.5, 4.5)).toBe(4.0);
	});

	it('passes Bestehensnorm when all 3 SBFI criteria hold', () => {
		const res = evaluateBestehensnorm([
			{ area: 'mathematik', label: 'Mathematik', grade: 5.0 },
			{ area: 'naturwissenschaften', label: 'NW', grade: 4.5 },
			{ area: 'geistes_sozial', label: 'GS/GG', grade: 3.5 },
			{ area: 'deutsch', label: 'Deutsch', grade: 3.5 },
			{ area: 'englisch', label: 'Englisch', grade: 4.0 }
		]);
		expect(res.sum).toBe(20.5);
		expect(res.below_4_count).toBe(2);
		expect(res.min_grade).toBe(3.5);
		expect(res.passed).toBe(true);
	});

	it('fails when more than 2 grades are below 4.0', () => {
		const res = evaluateBestehensnorm([
			{ area: 'mathematik', label: 'MA', grade: 5.5 },
			{ area: 'naturwissenschaften', label: 'NW', grade: 5.5 },
			{ area: 'geistes_sozial', label: 'GS/GG', grade: 3.5 },
			{ area: 'deutsch', label: 'DE', grade: 3.5 },
			{ area: 'englisch', label: 'EN', grade: 3.5 }
		]);
		expect(res.passed).toBe(false);
		expect(res.below_4_count).toBe(3);
	});

	it('fails when any grade is below 2.0 even if sum >= 20', () => {
		const res = evaluateBestehensnorm([
			{ area: 'mathematik', label: 'MA', grade: 6.0 },
			{ area: 'naturwissenschaften', label: 'NW', grade: 6.0 },
			{ area: 'geistes_sozial', label: 'GS/GG', grade: 6.0 },
			{ area: 'deutsch', label: 'DE', grade: 5.5 },
			{ area: 'englisch', label: 'EN', grade: 1.5 }
		]);
		expect(res.passed).toBe(false);
		expect(res.min_grade).toBe(1.5);
	});
});

describe('SM-2 spaced repetition helper', () => {
	const fresh = { repetitions: 0, interval_days: 0, ease_factor: 2.5, lapses: 0 };

	it('schedules Good on fresh card to 1 day, then 6 days', () => {
		const r1 = computeNextSm2(fresh, 4);
		expect(r1.interval_days).toBe(1);
		expect(r1.repetitions).toBe(1);
		const r2 = computeNextSm2(r1, 4);
		expect(r2.interval_days).toBe(6);
		expect(r2.repetitions).toBe(2);
	});

	it('resets repetitions and increments lapses on Again', () => {
		const r = computeNextSm2({ repetitions: 4, interval_days: 20, ease_factor: 1.4, lapses: 1 }, 1);
		expect(r.repetitions).toBe(0);
		expect(r.interval_days).toBe(1);
		expect(r.lapses).toBe(2);
		expect(r.ease_factor).toBe(1.3); // clamped floor
	});

	it('schedules Easy on fresh card to 4 days', () => {
		const r = computeNextSm2(fresh, 5);
		expect(r.interval_days).toBe(4);
	});
});

describe('Countdown & formatting helpers', () => {
	it('computes UTC days until target date', () => {
		const now = new Date('2027-08-01T12:00:00Z');
		expect(daysUntil('2027-08-09', now)).toBe(8);
	});

	it('formats Swiss dates and audio durations', () => {
		expect(formatDateCh('2027-08-09')).toBe('09.08.2027');
		expect(formatDuration(845)).toBe('14:05');
		expect(formatDuration(3661)).toBe('1:01:01');
	});
});
