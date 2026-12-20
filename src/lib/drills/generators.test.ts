import { describe, expect, it } from 'vitest';
import { checkDrillAnswer, DRILL_DIFFICULTIES, DRILL_FAMILIES, generateDrill } from './index';
import { DRILL_FAMILY_BY_ID } from './groups';
import type { DrillFamilyId, DrillQuestion } from './types';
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
	expect(q.id, `${label} id`).toMatch(/^[a-z]+-[a-z0-9-]+$/);
	expect(q.title.trim().length, `${label} title`).toBeGreaterThan(0);
	expect(q.promptMd.trim().length, `${label} prompt`).toBeGreaterThan(0);
	expect(q.stepsMd.length, `${label} steps`).toBeGreaterThanOrEqual(1);
	expect(q.solutionSummaryMd.trim().length, `${label} summary`).toBeGreaterThan(0);
	expect(DRILL_FAMILY_BY_ID[q.family]?.subjectSlug, `${label} subjectSlug`).toBe(q.subjectSlug);

	if (q.answerKind === 'numeric') {
		expect(q.numericAnswer, `${label} numericAnswer`).toBeDefined();
		expect(Number.isFinite(q.numericAnswer!), `${label} finite`).toBe(true);
		expect(checkDrillAnswer(q, String(q.numericAnswer!)), `${label} exact`).toBe(true);
		expect(checkDrillAnswer(q, String(q.numericAnswer!).replace('.', ',')), `${label} comma`).toBe(
			true
		);
		expect(checkDrillAnswer(q, String(q.numericAnswer! + 999)), `${label} wrong`).toBe(false);
		expect(checkDrillAnswer(q, ''), `${label} empty`).toBe(false);
	} else {
		expect(q.choices, `${label} choices`).toBeDefined();
		expect(q.choices!.length, `${label} choice count`).toBeGreaterThanOrEqual(3);
		expect(new Set(q.choices).size, `${label} unique choices`).toBe(q.choices!.length);
		expect(q.choices).toContain(q.choiceAnswer);
		expect(checkDrillAnswer(q, q.choiceAnswer!), `${label} right choice`).toBe(true);
		expect(checkDrillAnswer(q, q.choiceAnswer!.toUpperCase()), `${label} case-insensitive`).toBe(
			true
		);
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

function expectRenderedClean(q: DrillQuestion, label: string) {
	const prompt = renderAcademicMarkdown(q.promptMd);
	expect(prompt.mathErrors, `${label} prompt`).toEqual([]);
	expect(prompt.html, `${label} prompt raw $`).not.toContain('$');
	const summary = renderAcademicMarkdown(q.solutionSummaryMd);
	expect(summary.mathErrors, `${label} summary`).toEqual([]);
	expect(summary.html, `${label} summary raw $`).not.toContain('$');
	for (const step of q.stepsMd) {
		const rendered = renderAcademicMarkdown(step);
		expect(rendered.mathErrors, `${label} step`).toEqual([]);
		expect(rendered.html, `${label} step raw $`).not.toContain('$');
	}
}

describe('procedural drill generators (all families × 3 levels)', () => {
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
					expectRenderedClean(q, label);
				}
			}
		}
	});

	it('produces 50+ distinct normalized prompt templates per family and 10+ per difficulty', () => {
		const SEEDS_PER_DIFFICULTY = 150;
		for (const [familyIndex, family] of DRILL_FAMILIES.entries()) {
			const allTemplates = new Set<string>();
			for (const [diffIndex, diff] of DRILL_DIFFICULTIES.entries()) {
				const templates = new Set<string>();
				const rng = seededRng(11000 + familyIndex * 977 + diffIndex * 131);
				for (let i = 0; i < SEEDS_PER_DIFFICULTY; i++) {
					const q = generateDrill(family.id, diff.id, rng);
					expectValidQuestion(q, `${family.id}/${diff.id}#${i}`);
					const template = normalizePrompt(q.promptMd);
					templates.add(template);
					allTemplates.add(template);
				}
				expect(
					templates.size,
					`${family.id}/${diff.id} distinct prompt templates`
				).toBeGreaterThanOrEqual(10);
			}
			expect(
				allTemplates.size,
				`${family.id} total distinct normalized prompt templates`
			).toBeGreaterThanOrEqual(50);
		}
	}, 30000);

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

	it('recomputes numeric answers from prompts for new STEM families', () => {
		const roundTo = (n: number, d = 2) => {
			const f = Math.pow(10, d);
			return Math.round(n * f) / f;
		};
		const verify = (
			family: DrillFamilyId,
			diff: 'basis' | 'pruefung' | 'challenge',
			title: string,
			seed: number,
			check: (q: DrillQuestion) => void
		) => {
			let seen = 0;
			const rng = seededRng(seed);
			for (let i = 0; i < 120; i++) {
				const q = generateDrill(family, diff, rng);
				if (q.title !== title) continue;
				seen++;
				expect(q.answerKind, `${family}/${title}`).toBe('numeric');
				check(q);
			}
			expect(seen, `${family}/${title} samples`).toBeGreaterThan(0);
		};

		verify('algebra', 'pruefung', 'Bruchgleichung lösen', 501, (q) => {
			const m = /\\frac\{(\d+)\}\{x\} \+ (\d+) = (\d+)/.exec(q.promptMd);
			expect(m).not.toBeNull();
			const [, a, b, c] = m!.map(Number);
			expect(q.numericAnswer).toBeCloseTo(a / (c - b), 6);
		});
		verify('algebra', 'challenge', 'Wurzelgleichung lösen', 502, (q) => {
			const m = /\\sqrt\{x \+ (\d+)\} = (\d+)/.exec(q.promptMd);
			expect(m).not.toBeNull();
			const [, a, b] = m!.map(Number);
			expect(q.numericAnswer).toBe(b * b - a);
		});
		verify('algebra', 'challenge', 'Exponentialgleichung lösen', 503, (q) => {
			const m = /(\d+)\^\{x \+ (\d+)\} = (\d+)/.exec(q.promptMd);
			expect(m).not.toBeNull();
			const [, base, d, rhs] = m!.map(Number);
			expect(q.numericAnswer).toBeCloseTo(Math.log(rhs) / Math.log(base) - d, 6);
		});
		verify('funktionen', 'challenge', 'Umkehrfunktion berechnen', 504, (q) => {
			const m =
				/Bestimme \$f\^\{-1\}\((-?\d+)\)\$ für die Funktion \$f\(x\) = (\d+)x(?: \+ (\d+)| - (\d+))?\$/.exec(
					q.promptMd
				);
			expect(m).not.toBeNull();
			const y0 = Number(m![1]);
			const a = Number(m![2]);
			const b = m![3] ? Number(m![3]) : m![4] ? -Number(m![4]) : 0;
			expect(q.numericAnswer).toBeCloseTo((y0 - b) / a, 6);
		});
		verify('trigonometrie', 'basis', 'Sinus im rechtwinkligen Dreieck', 505, (q) => {
			const m = /a = (\d+).*c = (\d+)/.exec(q.promptMd);
			expect(m).not.toBeNull();
			const [, a, c] = m!.map(Number);
			expect(q.numericAnswer).toBeCloseTo(roundTo(a / c, 2), 6);
		});
		verify('trigonometrie', 'pruefung', 'Sinussatz: Seite berechnen', 506, (q) => {
			const m = /\$a = (\d+).*\$, \$\\alpha = (\d+).*\\beta = (\d+)/.exec(q.promptMd);
			expect(m).not.toBeNull();
			const [, a, alpha, beta] = m!.map(Number);
			const expected = (a * Math.sin((beta * Math.PI) / 180)) / Math.sin((alpha * Math.PI) / 180);
			expect(q.numericAnswer).toBeCloseTo(roundTo(expected, 2), 6);
		});
		verify('folgen', 'basis', 'Arithmetische Folge: n-tes Glied', 507, (q) => {
			const m = /\$a_1 = (-?\d+)\$.*\$d = (-?\d+)\$.*\$a_\{(\d+)\}\$/.exec(q.promptMd);
			expect(m).not.toBeNull();
			const [, a1, d, n] = m!.map(Number);
			expect(q.numericAnswer).toBe(a1 + (n - 1) * d);
		});
		verify('folgen', 'pruefung', 'Geometrische Reihe: Summe', 508, (q) => {
			const m = /ersten (\d+) Glieder.*\$a_1 = (\d+)\$.*\$q = (\d+)\$/.exec(q.promptMd);
			expect(m).not.toBeNull();
			const [, n, a1, qv] = m!.map(Number);
			expect(q.numericAnswer).toBe((a1 * (Math.pow(qv, n) - 1)) / (qv - 1));
		});
		verify('stereometrie', 'basis', 'Volumen eines Quaders', 509, (q) => {
			const m = /\$a = (\d+).*\$b = (\d+).*\$c = (\d+)/.exec(q.promptMd);
			expect(m).not.toBeNull();
			const [, a, b, c] = m!.map(Number);
			expect(q.numericAnswer).toBe(a * b * c);
		});
		verify('chemie-atom', 'basis', 'Neutronenzahl eines Isotops', 510, (q) => {
			const m = /\$A = (\d+)\$.*\$Z = (\d+)\$/.exec(q.promptMd);
			expect(m).not.toBeNull();
			const [, A, Z] = m!.map(Number);
			expect(q.numericAnswer).toBe(A - Z);
		});
		verify('chemie-gleichgewicht', 'basis', 'Mittlere Reaktionsgeschwindigkeit', 511, (q) => {
			const m = /\\Delta t = (\d+).*\\Delta c = ([\d.]+)/.exec(q.promptMd);
			expect(m).not.toBeNull();
			const [, dt, dc] = m!.map(Number);
			expect(q.numericAnswer).toBeCloseTo(roundTo(dc / dt, 3), 6);
		});
		verify('chemie-gleichgewicht', 'challenge', 'Halbwertszeit erster Ordnung', 512, (q) => {
			const m = /\$k = ([\d.]+)/.exec(q.promptMd);
			expect(m).not.toBeNull();
			const k = Number(m![1]);
			expect(q.numericAnswer).toBeCloseTo(roundTo(Math.LN2 / k, 1), 6);
		});
		verify('bio-zelle', 'basis', 'Mikroskop: Bildgrösse umrechnen', 513, (q) => {
			const m = /Länge von (\d+) µm.* (\d+)-fach/.exec(q.promptMd);
			expect(m).not.toBeNull();
			const [, size, mag] = m!.map(Number);
			expect(q.numericAnswer).toBeCloseTo(roundTo((size * mag) / 1000, 2), 6);
		});
		verify('bio-mensch', 'basis', 'Herzzeitvolumen berechnen', 514, (q) => {
			const m = /(\d+)-mal pro Minute.* (\d+) mL/.exec(q.promptMd);
			expect(m).not.toBeNull();
			const [, hf, sv] = m!.map(Number);
			expect(q.numericAnswer).toBeCloseTo(roundTo((hf * sv) / 1000, 2), 6);
		});
		verify('bio-oeko-evo', 'pruefung', 'Hardy-Weinberg: Heterozygote', 515, (q) => {
			const m = /Frequenz \$p = ([\d.]+)\$/.exec(q.promptMd);
			expect(m).not.toBeNull();
			const p = Number(m![1]);
			expect(q.numericAnswer).toBeCloseTo(roundTo(2 * p * (1 - p) * 100, 1), 6);
		});
	});
});
