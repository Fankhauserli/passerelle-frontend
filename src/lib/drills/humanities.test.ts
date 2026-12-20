import { describe, expect, it } from 'vitest';
import { checkDrillAnswer, generateDrill } from './index';
import { genDeutsch, genEnglisch, genGeografie, genGeschichte } from './humanities';
import { DRILL_DIFFICULTIES, type DrillDifficulty, type DrillQuestion, type Rng } from './types';

function seededRng(seed: number): Rng {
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

const FAMILIES = [
	{
		family: 'geschichte' as const,
		subjectSlug: 'geschichte',
		prefix: 'ges',
		gen: genGeschichte
	},
	{
		family: 'geografie' as const,
		subjectSlug: 'geografie',
		prefix: 'geo',
		gen: genGeografie
	},
	{
		family: 'deutsch' as const,
		subjectSlug: 'deutsch',
		prefix: 'deu',
		gen: genDeutsch
	},
	{
		family: 'englisch' as const,
		subjectSlug: 'englisch',
		prefix: 'eng',
		gen: genEnglisch
	}
] as const;

type FamilySpec = (typeof FAMILIES)[number];
type ExpectedQuestion = FamilySpec & { diff: DrillDifficulty };

/** 200 seeds × 3 difficulties = 600 sampled questions per family. */
const SEEDS_PER_DIFFICULTY = 200;
const MIN_TEMPLATES_PER_FAMILY = 50;
const MIN_TEMPLATES_PER_DIFFICULTY = 15;

function validateQuestion(q: DrillQuestion, label: string, expected: ExpectedQuestion): string[] {
	const errors: string[] = [];
	const fail = (message: string) => {
		if (errors.length < 25) errors.push(`${label}: ${message}`);
	};

	if (!q.id || !q.id.startsWith(`${expected.prefix}-`)) fail(`bad id «${q.id}»`);
	if (q.family !== expected.family) fail(`family ${q.family}`);
	if (q.subjectSlug !== expected.subjectSlug) fail(`subjectSlug ${q.subjectSlug}`);
	if (q.difficulty !== expected.diff) fail(`difficulty ${q.difficulty}`);
	if (!q.title || !q.title.trim()) fail('empty title');
	if (!q.promptMd || !q.promptMd.trim()) fail('empty promptMd');
	if (!q.solutionSummaryMd || !q.solutionSummaryMd.trim()) fail('empty solutionSummaryMd');
	if (!Array.isArray(q.stepsMd) || q.stepsMd.length < 2) {
		fail(`stepsMd < 2 (${q.stepsMd?.length ?? 0})`);
	} else {
		for (const step of q.stepsMd) {
			if (!step || !step.trim()) fail('empty step');
		}
	}

	if (q.answerKind === 'choice') {
		const choices = q.choices ?? [];
		if (choices.length < 3) fail(`choices < 3 (${choices.length})`);
		if (new Set(choices).size !== choices.length) fail('duplicate choices');
		if (choices.some((choice) => !choice || !choice.trim())) fail('empty choice');
		if (typeof q.choiceAnswer !== 'string' || !q.choiceAnswer.trim()) {
			fail('missing choiceAnswer');
		} else {
			if (!choices.includes(q.choiceAnswer)) fail('choiceAnswer not in choices');
			if (!checkDrillAnswer(q, q.choiceAnswer)) fail('choiceAnswer rejected by checker');
			const wrong = choices.find((choice) => choice !== q.choiceAnswer);
			if (!wrong) fail('no wrong choice available');
			else if (checkDrillAnswer(q, wrong)) fail('wrong choice accepted by checker');
		}
	} else if (q.answerKind === 'numeric') {
		if (q.numericAnswer === undefined || !Number.isFinite(q.numericAnswer)) {
			fail('missing/invalid numericAnswer');
		} else {
			if (!checkDrillAnswer(q, String(q.numericAnswer))) fail('numeric answer rejected');
			if (!checkDrillAnswer(q, String(q.numericAnswer).replace('.', ','))) {
				fail('comma numeric answer rejected');
			}
			if (checkDrillAnswer(q, String(q.numericAnswer + 999))) fail('wrong numeric accepted');
		}
		if (q.choices !== undefined) fail('numeric question must not have choices');
	} else {
		fail(`unknown answerKind ${String(q.answerKind)}`);
	}

	const textFields: Array<[string, string]> = [
		['title', q.title],
		['promptMd', q.promptMd],
		['solutionSummaryMd', q.solutionSummaryMd],
		['choiceAnswer', q.choiceAnswer ?? ''],
		['unit', q.unit ?? ''],
		...q.stepsMd.map((step, index): [string, string] => [`stepsMd[${index}]`, step]),
		...(q.choices ?? []).map((choice, index): [string, string] => [`choices[${index}]`, choice])
	];
	for (const [name, value] of textFields) {
		if (typeof value !== 'string') {
			fail(`${name} is not a string`);
			continue;
		}
		if (value.includes('\u00df')) fail(`${name} contains sharp s (ß)`);
		if (value.includes('$')) fail(`${name} contains raw $`);
	}

	return errors;
}

describe('humanities drill generators (4 families × 3 levels × 200 seeds)', () => {
	it('generates valid questions and ≥50 distinct normalized templates per family (≥15 per difficulty)', () => {
		const errors: string[] = [];
		const allIds = new Set<string>();

		for (const entry of FAMILIES) {
			const allTemplates = new Set<string>();
			const familyIds = new Set<string>();

			for (const diff of DRILL_DIFFICULTIES) {
				const templates = new Set<string>();
				const meta = { ...entry, diff: diff.id };

				for (let seed = 1; seed <= SEEDS_PER_DIFFICULTY; seed++) {
					const rng = seededRng(seed * 7919 + entry.family.length * 31 + diff.id.length * 13);
					const label = `${entry.family}/${diff.id}/seed-${seed}`;
					const q = entry.gen(diff.id, rng);
					errors.push(...validateQuestion(q, label, meta));

					if (allIds.has(q.id)) errors.push(`${label}: duplicate global id ${q.id}`);
					if (familyIds.has(q.id)) errors.push(`${label}: duplicate family id ${q.id}`);
					allIds.add(q.id);
					familyIds.add(q.id);

					const template = normalizePrompt(q.promptMd);
					templates.add(template);
					allTemplates.add(template);
				}

				expect(
					templates.size,
					`${entry.family}/${diff.id} needs ≥${MIN_TEMPLATES_PER_DIFFICULTY} distinct normalized templates`
				).toBeGreaterThanOrEqual(MIN_TEMPLATES_PER_DIFFICULTY);
			}

			expect(
				allTemplates.size,
				`${entry.family} needs ≥${MIN_TEMPLATES_PER_FAMILY} distinct normalized templates`
			).toBeGreaterThanOrEqual(MIN_TEMPLATES_PER_FAMILY);
		}

		expect(errors, `validation errors:\n${errors.slice(0, 40).join('\n')}`).toEqual([]);
	}, 30_000);

	it('is wired into the shared generateDrill dispatcher for all four humanities families', () => {
		const errors: string[] = [];
		for (const entry of FAMILIES) {
			for (const diff of DRILL_DIFFICULTIES) {
				const q = generateDrill(entry.family, diff.id, seededRng(4242 + diff.id.length));
				errors.push(
					...validateQuestion(q, `generateDrill ${entry.family}/${diff.id}`, {
						...entry,
						diff: diff.id
					})
				);
			}
		}
		expect(errors, errors.join('\n')).toEqual([]);
	});

	it('computes numeric templates (history years, population density, map scale, literary forms) correctly', () => {
		let checkedYears = 0;
		let checkedDensity = 0;
		let checkedScale = 0;
		let checkedForms = 0;

		for (let seed = 1; seed <= 400; seed++) {
			const rng = seededRng(9000 + seed);

			// Geschichte: numeric year questions can be checked against the independently known event list.
			const historyQ = genGeschichte('basis', rng);
			if (historyQ.answerKind === 'numeric') {
				checkedYears++;
				const prompt = historyQ.promptMd;
				if (prompt.includes('Helvetische Republik')) expect(historyQ.numericAnswer).toBe(1798);
				else if (prompt.includes('Mediationsakte')) expect(historyQ.numericAnswer).toBe(1803);
				else if (prompt.includes('Sonderbundskrieg')) expect(historyQ.numericAnswer).toBe(1847);
				else if (prompt.includes('Bundesverfassung')) expect(historyQ.numericAnswer).toBe(1848);
				else if (prompt.includes('EWR-Beitritt')) expect(historyQ.numericAnswer).toBe(1992);
				else if (prompt.includes('Frauenstimmrecht')) expect(historyQ.numericAnswer).toBe(1971);
				else if (prompt.includes('Kanton Jura')) expect(historyQ.numericAnswer).toBe(1979);
				else if (prompt.includes('UNO')) expect(historyQ.numericAnswer).toBe(2002);
				else if (prompt.includes('Bundesvertrag')) expect(historyQ.numericAnswer).toBe(1815);
				else throw new Error(`unexpected history numeric prompt: ${prompt}`);
			}

			// Geografie: population density and map scale are recomputed independently from prompt data.
			const geoQ = genGeografie('basis', rng);
			if (geoQ.answerKind === 'numeric') {
				if (geoQ.title === 'Bevölkerungsdichte berechnen') {
					checkedDensity++;
					const match =
						/leben (\d+(?:\.\d+)?) Millionen Menschen auf einer Fläche von (\d+) km²/.exec(
							geoQ.promptMd
						);
					expect(match, geoQ.promptMd).not.toBeNull();
					const popMio = Number(match![1]);
					const area = Number(match![2]);
					expect(geoQ.numericAnswer).toBeCloseTo((popMio * 1_000_000) / area, 5);
				} else if (geoQ.title === 'Massstab berechnen') {
					checkedScale++;
					const match = /Massstab 1:(\d+) entsprechen (\d+) cm/.exec(geoQ.promptMd);
					expect(match, geoQ.promptMd).not.toBeNull();
					const scale = Number(match![1]);
					const cm = Number(match![2]);
					expect(geoQ.numericAnswer).toBeCloseTo((cm * scale) / 100_000, 5);
				}
			}

			// Deutsch: form knowledge answers are unambiguous integers from a fixed set.
			const deutschQ = genDeutsch('basis', rng);
			if (deutschQ.answerKind === 'numeric') {
				checkedForms++;
				if (deutschQ.promptMd.includes('Sonett')) {
					if (deutschQ.promptMd.includes('Strophen')) expect(deutschQ.numericAnswer).toBe(4);
					else if (deutschQ.promptMd.includes('Quartette')) expect(deutschQ.numericAnswer).toBe(2);
					else if (deutschQ.promptMd.includes('Terzette')) expect(deutschQ.numericAnswer).toBe(2);
					else expect(deutschQ.numericAnswer).toBe(14);
				} else if (deutschQ.promptMd.includes('Freytag')) {
					expect(deutschQ.numericAnswer).toBe(5);
				} else if (deutschQ.promptMd.includes('Fünftakter')) {
					expect(deutschQ.numericAnswer).toBe(5);
				} else if (deutschQ.promptMd.includes('Terzine')) {
					expect(deutschQ.numericAnswer).toBe(3);
				} else {
					throw new Error(`unexpected Deutsch numeric prompt: ${deutschQ.promptMd}`);
				}
			}
		}

		expect(checkedYears, 'history numeric samples').toBeGreaterThan(0);
		expect(checkedDensity, 'density numeric samples').toBeGreaterThan(0);
		expect(checkedScale, 'scale numeric samples').toBeGreaterThan(0);
		expect(checkedForms, 'form numeric samples').toBeGreaterThan(0);
	}, 20_000);
});
