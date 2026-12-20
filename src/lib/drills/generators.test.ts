import { describe, expect, it } from 'vitest';
import { checkDrillAnswer, DRILL_DIFFICULTIES, DRILL_FAMILIES, generateDrill } from './index';
import { renderAcademicMarkdown } from '$lib/markdown/renderer';

function seededRng(seed: number): () => number {
	let s = seed >>> 0;
	return () => {
		s = (s * 1664525 + 1013904223) >>> 0;
		return s / 0x100000000;
	};
}

describe('procedural drill generators (all 11 families × 3 levels)', () => {
	it('generates valid, checkable, error-free KaTeX questions for every family & difficulty', () => {
		let seed = 42;
		for (const family of DRILL_FAMILIES) {
			for (const diff of DRILL_DIFFICULTIES) {
				const q = generateDrill(family.id, diff.id, seededRng(++seed));
				expect(q.family).toBe(family.id);
				expect(q.difficulty).toBe(diff.id);
				expect(q.stepsMd.length).toBeGreaterThanOrEqual(1);

				// Check self-consistency of answer checking
				if (q.answerKind === 'numeric') {
					expect(q.numericAnswer).toBeDefined();
					expect(Number.isFinite(q.numericAnswer!)).toBe(true);
					expect(checkDrillAnswer(q, String(q.numericAnswer!))).toBe(true);
					expect(checkDrillAnswer(q, String(q.numericAnswer!).replace('.', ','))).toBe(true);
					expect(checkDrillAnswer(q, String(q.numericAnswer! + 999))).toBe(false);
				} else {
					expect(q.choices && q.choices.length).toBeGreaterThanOrEqual(3);
					expect(q.choices).toContain(q.choiceAnswer);
					expect(checkDrillAnswer(q, q.choiceAnswer!)).toBe(true);
					const wrong = q.choices!.find((c) => c !== q.choiceAnswer)!;
					expect(checkDrillAnswer(q, wrong)).toBe(false);
				}

				// Ensure zero KaTeX parse errors in prompt, steps & summary
				const prompt = renderAcademicMarkdown(q.promptMd);
				expect(prompt.mathErrors, `${family.id}/${diff.id} prompt`).toEqual([]);
				const summary = renderAcademicMarkdown(q.solutionSummaryMd);
				expect(summary.mathErrors, `${family.id}/${diff.id} summary`).toEqual([]);
				for (const step of q.stepsMd) {
					expect(renderAcademicMarkdown(step).mathErrors, `${family.id}/${diff.id} step`).toEqual(
						[]
					);
				}

				if (family.id === 'bio-stammbaum') {
					expect(q.pedigree?.nodes.length).toBeGreaterThanOrEqual(4);
				}
				if (family.id === 'chemie-iupac') {
					expect(q.iupac?.carbons).toBeGreaterThanOrEqual(3);
				}
			}
		}
	});

	it('verifies exact mathematical formulas independently across multiple samples', () => {
		const rng = seededRng(1337);

		// Derivative basis: f(x) = a*x^n + b*x - 4 -> f'(x0) = a*n*x0^(n-1) + b
		for (let i = 0; i < 10; i++) {
			const q = generateDrill('ableitung', 'basis', rng);
			const m = /f'\((\d+)\).*f\(x\) = (\d+)x\^\{(\d+)\} \+ (\d+)x/.exec(q.promptMd);
			expect(m).not.toBeNull();
			const [, x0, a, n, b] = m!.map(Number);
			expect(q.numericAnswer).toBe(a * n * Math.pow(x0, n - 1) + b);
		}

		// Integral basis: int_0^U (a*x + b) dx = (a/2)*U^2 + b*U
		for (let i = 0; i < 10; i++) {
			const q = generateDrill('integral', 'basis', rng);
			const m = /\\int_0\^\{(\d+)\} \((\d+)x \+ (\d+)\)/.exec(q.promptMd);
			expect(m).not.toBeNull();
			const [, u, a, b] = m!.map(Number);
			expect(q.numericAnswer).toBe((a / 2) * u * u + b * u);
		}

		// Physics F = m * a
		for (let i = 0; i < 10; i++) {
			const q = generateDrill('physik-mech', 'basis', rng);
			const m = /m = (\d+).*a = (\d+)/.exec(q.promptMd);
			expect(m).not.toBeNull();
			expect(q.numericAnswer).toBe(Number(m![1]) * Number(m![2]));
		}

		// Chemistry pH = -log10(10^-exp) = exp
		for (let i = 0; i < 10; i++) {
			const q = generateDrill('chemie-ph', 'basis', rng);
			const m = /10\^\{-(\d+)\}/.exec(q.promptMd);
			expect(m).not.toBeNull();
			expect(q.numericAnswer).toBe(Number(m![1]));
		}
	});
});
