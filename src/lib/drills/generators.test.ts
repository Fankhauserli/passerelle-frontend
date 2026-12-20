import { describe, expect, it } from 'vitest';
import { checkDrillAnswer, DRILL_DIFFICULTIES, DRILL_FAMILIES, generateDrill } from './index';
import type { DrillQuestion } from './types';
import { renderAcademicMarkdown } from '$lib/markdown/renderer';

function seededRng(seed: number): () => number {
	let s = seed >>> 0;
	return () => {
		s = (s * 1664525 + 1013904223) >>> 0;
		return s / 0x100000000;
	};
}

function normalizePrompt(md: string): string {
	return md
		.replace(/\d+(?:[.,]\d+)?/g, '#')
		.replace(/\s+/g, ' ')
		.trim();
}

function expectValidQuestion(q: DrillQuestion, label: string) {
	expect(q.stepsMd.length, `${label} steps`).toBeGreaterThanOrEqual(1);
	expect(q.solutionSummaryMd.trim().length, `${label} summary`).toBeGreaterThan(0);

	if (q.answerKind === 'numeric') {
		expect(q.numericAnswer, `${label} numericAnswer`).toBeDefined();
		expect(Number.isFinite(q.numericAnswer!), `${label} finite`).toBe(true);
		expect(checkDrillAnswer(q, String(q.numericAnswer!)), `${label} exact`).toBe(true);
		expect(checkDrillAnswer(q, String(q.numericAnswer!).replace('.', ',')), `${label} comma`).toBe(
			true
		);
		expect(checkDrillAnswer(q, String(q.numericAnswer! + 999)), `${label} wrong`).toBe(false);
	} else {
		expect(q.choices, `${label} choices`).toBeDefined();
		expect(q.choices!.length, `${label} choice count`).toBeGreaterThanOrEqual(3);
		expect(new Set(q.choices).size, `${label} unique choices`).toBe(q.choices!.length);
		expect(q.choices).toContain(q.choiceAnswer);
		expect(checkDrillAnswer(q, q.choiceAnswer!), `${label} right choice`).toBe(true);
		const wrong = q.choices!.find((c) => c !== q.choiceAnswer)!;
		expect(checkDrillAnswer(q, wrong), `${label} wrong choice`).toBe(false);
	}

	if (q.pedigree) {
		expect(q.pedigree.nodes.length, `${label} pedigree nodes`).toBeGreaterThanOrEqual(4);
		expect(new Set(q.pedigree.nodes.map((n) => n.id)).size).toBe(q.pedigree.nodes.length);
	}
	if (q.iupac) {
		expect(q.iupac.carbons, `${label} iupac carbons`).toBeGreaterThanOrEqual(3);
	}
}

describe('procedural drill generators (all 11 families × 3 levels)', () => {
	it('generates valid, checkable, error-free KaTeX questions for every family & difficulty', () => {
		let seed = 42;
		for (const family of DRILL_FAMILIES) {
			for (const diff of DRILL_DIFFICULTIES) {
				for (let sample = 0; sample < 5; sample++) {
					const q = generateDrill(family.id, diff.id, seededRng(++seed));
					const label = `${family.id}/${diff.id}#${sample}`;
					expect(q.family, label).toBe(family.id);
					expect(q.difficulty, label).toBe(diff.id);
					expectValidQuestion(q, label);

					const prompt = renderAcademicMarkdown(q.promptMd);
					expect(prompt.mathErrors, `${label} prompt`).toEqual([]);
					const summary = renderAcademicMarkdown(q.solutionSummaryMd);
					expect(summary.mathErrors, `${label} summary`).toEqual([]);
					for (const step of q.stepsMd) {
						expect(renderAcademicMarkdown(step).mathErrors, `${label} step`).toEqual([]);
					}
				}
			}
		}
	});

	it('produces multiple distinct problem archetypes per family and difficulty across many seeds', () => {
		for (const family of DRILL_FAMILIES) {
			const allTemplates = new Set<string>();
			for (const diff of DRILL_DIFFICULTIES) {
				const templates = new Set<string>();
				const rng = seededRng(6000 + family.id.length * 97 + diff.id.length * 13);
				for (let i = 0; i < 80; i++) {
					const q = generateDrill(family.id, diff.id, rng);
					expectValidQuestion(q, `${family.id}/${diff.id}#${i}`);
					const template = normalizePrompt(q.promptMd);
					templates.add(template);
					allTemplates.add(template);
				}
				expect(
					templates.size,
					`${family.id}/${diff.id} should vary the problem statement, not only numbers`
				).toBeGreaterThan(1);
			}
			expect(allTemplates.size, `${family.id} total archetypes`).toBeGreaterThanOrEqual(3);
		}
	});

	it('verifies exact mathematical formulas independently across variants', () => {
		// Ableitung basis: power rule, tangent slope word problem, rational function
		const seenAbl = new Set<string>();
		const ablRng = seededRng(1337);
		for (let i = 0; i < 80; i++) {
			const q = generateDrill('ableitung', 'basis', ablRng);
			seenAbl.add(q.title);
			if (q.title === 'Ableitung an einer Stelle') {
				const m = /f'\((\d+)\).*f\(x\) = (\d+)x\^\{(\d+)\} \+ (\d+)x/.exec(q.promptMd);
				expect(m).not.toBeNull();
				const [, x0, a, n, b] = m!.map(Number);
				expect(q.numericAnswer).toBe(a * n * Math.pow(x0, n - 1) + b);
			} else if (q.title === 'Steigung der Tangente') {
				const m = /f\(x\) = (\d+)x\^2(?: ([+-]) (\d+)x)?(?: ([+-]) (\d+))?.*x_0 = (-?\d+)/.exec(
					q.promptMd
				);
				expect(m).not.toBeNull();
				const a = Number(m![1]);
				const b = m![3] ? (m![2] === '-' ? -1 : 1) * Number(m![3]) : 0;
				const x0 = Number(m![6]);
				expect(q.numericAnswer).toBe(2 * a * x0 + b);
			} else if (q.title === 'Ableitung einer rationalen Funktion') {
				const m = /f'\((\d+)\).*\\frac\{(\d+)\}\{x\} \+ (\d+)x/.exec(q.promptMd);
				expect(m).not.toBeNull();
				const [, x0, a, b] = m!.map(Number);
				expect(q.numericAnswer).toBeCloseTo(b - a / (x0 * x0), 2);
			}
		}
		expect(seenAbl.size).toBe(3);

		// Integral basis: linear and cubic definite integrals
		const seenInt = new Set<string>();
		const intRng = seededRng(2024);
		for (let i = 0; i < 60; i++) {
			const q = generateDrill('integral', 'basis', intRng);
			seenInt.add(q.title);
			if (q.title === 'Bestimmtes Integral') {
				const m = /\\int_0\^\{(\d+)\} \((\d+)x \+ (\d+)\)/.exec(q.promptMd);
				expect(m).not.toBeNull();
				const [, u, a, b] = m!.map(Number);
				expect(q.numericAnswer).toBe((a / 2) * u * u + b * u);
			} else if (q.title === 'Bestimmtes Integral einer kubischen Funktion') {
				const m = /\\int_0\^\{(\d+)\} (\d+)x\^3/.exec(q.promptMd);
				expect(m).not.toBeNull();
				const [, u, a] = m!.map(Number);
				expect(q.numericAnswer).toBe((a / 4) * Math.pow(u, 4));
			}
		}
		expect(seenInt.size).toBe(2);

		// Physik Mechanik basis: F = ma, s = vt, F_G = mg
		const seenMech = new Set<string>();
		const mechRng = seededRng(77);
		for (let i = 0; i < 80; i++) {
			const q = generateDrill('physik-mech', 'basis', mechRng);
			seenMech.add(q.title);
			if (q.title === 'Newtonsches Grundgesetz') {
				const m = /m = (\d+).*a = (\d+)/.exec(q.promptMd);
				expect(m).not.toBeNull();
				expect(q.numericAnswer).toBe(Number(m![1]) * Number(m![2]));
			} else if (q.title === 'Gleichförmige Bewegung') {
				const m = /v = (\d+).*t = (\d+)/.exec(q.promptMd);
				expect(m).not.toBeNull();
				expect(q.numericAnswer).toBe(Number(m![1]) * Number(m![2]));
			} else if (q.title === 'Gewichtskraft') {
				const m = /m = (\d+)/.exec(q.promptMd);
				expect(m).not.toBeNull();
				expect(q.numericAnswer).toBeCloseTo(Number(m![1]) * 9.81, 2);
			}
		}
		expect(seenMech.size).toBe(3);

		// Chemie pH basis: strong acid, strong base, dilution
		const seenPh = new Set<string>();
		const phRng = seededRng(303);
		for (let i = 0; i < 80; i++) {
			const q = generateDrill('chemie-ph', 'basis', phRng);
			seenPh.add(q.title);
			if (q.title === 'pH einer starken Säure') {
				const m = /10\^\{-(\d+)\}/.exec(q.promptMd);
				expect(m).not.toBeNull();
				expect(q.numericAnswer).toBe(Number(m![1]));
			} else if (q.title === 'pH einer starken Base') {
				const m = /10\^\{-(\d+)\}/.exec(q.promptMd);
				expect(m).not.toBeNull();
				expect(q.numericAnswer).toBe(14 - Number(m![1]));
			} else if (q.title === 'pH nach Verdünnung') {
				const m = /pH-Wert von (\d+).*Faktor (\d+)/.exec(q.promptMd);
				expect(m).not.toBeNull();
				expect(q.numericAnswer).toBe(Number(m![1]) + Math.round(Math.log10(Number(m![2]))));
			}
		}
		expect(seenPh.size).toBe(3);

		// Stochastik basis: E(X), Var(X), P(X = 0)
		const seenSto = new Set<string>();
		const stoRng = seededRng(404);
		for (let i = 0; i < 80; i++) {
			const q = generateDrill('stochastik', 'basis', stoRng);
			seenSto.add(q.title);
			if (q.title === 'Erwartungswert Binomialverteilung') {
				const m = /B\((\d+);\\,([\d.]+)\)/.exec(q.promptMd);
				expect(m).not.toBeNull();
				expect(q.numericAnswer).toBeCloseTo(Number(m![1]) * Number(m![2]), 2);
			} else if (q.title === 'Varianz Binomialverteilung') {
				const m = /B\((\d+);\\,([\d.]+)\)/.exec(q.promptMd);
				expect(m).not.toBeNull();
				const n = Number(m![1]);
				const p = Number(m![2]);
				expect(q.numericAnswer).toBeCloseTo(Math.round(n * p * (1 - p) * 100) / 100, 5);
			} else if (q.title === 'Kein Treffer (Gegenereignis)') {
				const m = /p = ([\d.]+).* (\d+)-mal/.exec(q.promptMd);
				expect(m).not.toBeNull();
				expect(q.numericAnswer).toBeCloseTo(Math.pow(1 - Number(m![1]), Number(m![2])) * 100, 1);
			}
		}
		expect(seenSto.size).toBe(3);
	});
});
