import { describe, expect, it, vi } from 'vitest';
import {
	checkDrillAnswer,
	DRILL_DIFFICULTIES,
	DRILL_FAMILIES,
	generateDrillForRound,
	generateDrillRound,
	normalizeDrillPrompt,
	type DrillDifficulty,
	type DrillFamilyId,
	type DrillQuestion,
	type Rng
} from './index';
import { generateDistinctDrill, type DrillGenerator } from './dedupe';

function seededRng(seed: number): Rng {
	let s = seed >>> 0;
	return () => {
		s = (s * 1664525 + 1013904223) >>> 0;
		return s / 0x100000000;
	};
}

function validateQuestion(
	q: DrillQuestion,
	expectedFamily: DrillFamilyId,
	expectedDifficulty: DrillDifficulty | null,
	label: string,
	errors: string[]
): void {
	if (errors.length >= 20) return;
	if (!q.id || !q.promptMd.trim() || !q.title.trim()) {
		errors.push(`${label}: empty id/title/prompt`);
	}
	if (q.family !== expectedFamily) errors.push(`${label}: family ${q.family}`);
	if (expectedDifficulty && q.difficulty !== expectedDifficulty) {
		errors.push(`${label}: difficulty ${q.difficulty}`);
	}
	if (!DRILL_DIFFICULTIES.some((d) => d.id === q.difficulty)) {
		errors.push(`${label}: unknown difficulty ${q.difficulty}`);
	}
	if (!q.stepsMd.length || !q.solutionSummaryMd.trim()) {
		errors.push(`${label}: missing steps or summary`);
	}
	if (q.answerKind === 'numeric') {
		if (q.numericAnswer === undefined || !Number.isFinite(q.numericAnswer)) {
			errors.push(`${label}: invalid numeric answer`);
		} else if (!checkDrillAnswer(q, String(q.numericAnswer))) {
			errors.push(`${label}: exact numeric answer rejected`);
		}
	} else if (q.answerKind === 'choice') {
		const choices = q.choices ?? [];
		if (choices.length < 3 || new Set(choices).size !== choices.length) {
			errors.push(`${label}: invalid choices`);
		}
		if (!q.choiceAnswer || !choices.includes(q.choiceAnswer)) {
			errors.push(`${label}: missing choice answer`);
		} else if (!checkDrillAnswer(q, q.choiceAnswer)) {
			errors.push(`${label}: choice answer rejected`);
		}
	} else {
		errors.push(`${label}: unknown answer kind`);
	}
}

describe('drill round dedupe', () => {
	it('normalizes digits, punctuation, case and whitespace for duplicate detection', () => {
		expect(normalizeDrillPrompt('Berechne 12,5 % von 200!')).toBe(
			normalizeDrillPrompt('  berechne   12.5\n% von 300? ')
		);
		expect(normalizeDrillPrompt('f(x) = 3x^2 + 2x')).toBe(
			normalizeDrillPrompt('f ( x ) = 7x^2 + 4x')
		);
		expect(normalizeDrillPrompt('Erkläre die Photosynthese.')).not.toBe(
			normalizeDrillPrompt('Erkläre die Zellatmung.')
		);
	});

	it('yields five distinct normalized prompts per round for all families and levels (200 rounds each)', () => {
		const errors: string[] = [];
		const duplicateRounds: string[] = [];
		let totalRounds = 0;

		for (const [familyIndex, family] of DRILL_FAMILIES.entries()) {
			for (const [diffIndex, diff] of DRILL_DIFFICULTIES.entries()) {
				const rng = seededRng(20271220 + familyIndex * 977 + diffIndex * 131);
				for (let round = 0; round < 200; round++) {
					const label = `${family.id}/${diff.id}/round-${round}`;
					const questions = generateDrillRound(family.id, diff.id, 5, rng);
					if (questions.length !== 5) {
						errors.push(`${label}: expected 5 questions, got ${questions.length}`);
						continue;
					}
					const keys = questions.map((q) => normalizeDrillPrompt(q.promptMd));
					if (new Set(keys).size !== 5) {
						if (duplicateRounds.length < 20) {
							duplicateRounds.push(`${label}: ${keys.length} keys, ${new Set(keys).size} distinct`);
						}
						continue;
					}
					for (const [index, q] of questions.entries()) {
						validateQuestion(q, family.id, diff.id, `${label}/q${index + 1}`, errors);
					}
					totalRounds++;
				}
			}
		}

		expect(
			duplicateRounds,
			`duplicate prompts within round:\n${duplicateRounds.join('\n')}`
		).toEqual([]);
		expect(errors, `invalid round questions:\n${errors.join('\n')}`).toEqual([]);
		expect(totalRounds).toBe(DRILL_FAMILIES.length * DRILL_DIFFICULTIES.length * 200);
	}, 30_000);

	it('still yields five distinct prompts with a degenerate constant RNG (bounded deterministic fallback)', () => {
		const failures: string[] = [];
		for (const family of DRILL_FAMILIES) {
			for (const diff of DRILL_DIFFICULTIES) {
				const questions = generateDrillRound(family.id, diff.id, 5, () => 0.5);
				const keys = questions.map((q) => normalizeDrillPrompt(q.promptMd));
				if (new Set(keys).size !== 5) {
					failures.push(`${family.id}/${diff.id}: ${new Set(keys).size} distinct`);
				}
				for (const [index, q] of questions.entries()) {
					validateQuestion(q, family.id, diff.id, `${family.id}/${diff.id}#${index}`, failures);
				}
			}
		}
		expect(failures, failures.join('\n')).toEqual([]);
	}, 15_000);

	it('falls back to another difficulty on collision and stops after bounded attempts', () => {
		let calls = 0;
		const seenDifficulties: DrillDifficulty[] = [];
		const fakeGenerator: DrillGenerator = (family, diff) => {
			calls++;
			seenDifficulties.push(diff);
			const promptMd =
				diff === 'pruefung' ? 'Immer derselbe Prompt 42.' : `${diff} Variante ${calls}`;
			return {
				id: `${family}-${diff}-${calls}`,
				family,
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Fake',
				promptMd,
				answerKind: 'numeric',
				numericAnswer: 1,
				stepsMd: ['Schritt'],
				solutionSummaryMd: '1'
			};
		};

		const q = generateDistinctDrill(
			fakeGenerator,
			'algebra',
			'pruefung',
			[normalizeDrillPrompt('Immer derselbe Prompt 7.')],
			() => 0.5,
			{ maxAttempts: 3, fallbackAttempts: 2, deterministicAttempts: 0 }
		);
		expect(q.difficulty).toBe('basis');
		expect(normalizeDrillPrompt(q.promptMd)).not.toBe(
			normalizeDrillPrompt('Immer derselbe Prompt 99.')
		);
		expect(seenDifficulties).toEqual(['pruefung', 'pruefung', 'pruefung', 'basis']);
		expect(calls).toBe(4);

		// If every difficulty collides, the helper still terminates after the retry budget.
		const blockedDifficulties: DrillDifficulty[] = [];
		calls = 0;
		const blocked: DrillGenerator = (family, diff) => {
			calls++;
			blockedDifficulties.push(diff);
			return {
				id: `${family}-${diff}-${calls}`,
				family,
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Blocked',
				promptMd: 'Identischer Prompt 123.',
				answerKind: 'numeric',
				numericAnswer: 1,
				stepsMd: ['Schritt'],
				solutionSummaryMd: '1'
			};
		};
		const fallback = generateDistinctDrill(
			blocked,
			'algebra',
			'pruefung',
			[normalizeDrillPrompt('Identischer Prompt, 456')],
			() => 0.5,
			{ maxAttempts: 2, fallbackAttempts: 2, deterministicAttempts: 0 }
		);
		expect(fallback.promptMd).toBe('Identischer Prompt 123.');
		expect(calls).toBe(6);
		expect(blockedDifficulties).toEqual([
			'pruefung',
			'pruefung',
			'basis',
			'basis',
			'challenge',
			'challenge'
		]);
	});

	it('is deterministic with a seeded RNG and honours a stubbed Math.random', () => {
		const a = generateDrillRound('geschichte', 'pruefung', 5, seededRng(4242));
		const b = generateDrillRound('geschichte', 'pruefung', 5, seededRng(4242));
		expect(a.map((q) => [q.promptMd, q.solutionSummaryMd, q.choiceAnswer, q.stepsMd])).toEqual(
			b.map((q) => [q.promptMd, q.solutionSummaryMd, q.choiceAnswer, q.stepsMd])
		);

		const spy = vi.spyOn(Math, 'random');
		try {
			let s = 20271207;
			spy.mockImplementation(() => {
				s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
				return s / 4294967296;
			});
			const viaGlobal = generateDrillRound('geografie', 'basis', 5).map((q) => q.promptMd);
			const viaSeeded = generateDrillRound('geografie', 'basis', 5, seededRng(20271207)).map(
				(q) => q.promptMd
			);
			expect(viaGlobal).toEqual(viaSeeded);
		} finally {
			spy.mockRestore();
		}
	});

	it('does not mutate the caller-provided used prompt set', () => {
		const used = new Set<string>([normalizeDrillPrompt('Bestehender Prompt 1.')]);
		const q = generateDrillForRound('geografie', 'basis', used, seededRng(77));
		expect(used.size).toBe(1);
		expect(used.has(normalizeDrillPrompt(q.promptMd))).toBe(false);
	});
});
