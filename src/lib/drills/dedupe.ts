import {
	DRILL_DIFFICULTIES,
	type DrillDifficulty,
	type DrillFamilyId,
	type DrillQuestion,
	type Rng
} from './types';

export type DrillGenerator = (
	family: DrillFamilyId,
	difficulty: DrillDifficulty,
	rng: Rng
) => DrillQuestion;

export interface DistinctDrillOptions {
	/** Attempts with the requested difficulty and supplied RNG before falling back. */
	maxAttempts?: number;
	/** Attempts per fallback difficulty when the requested difficulty keeps colliding. */
	fallbackAttempts?: number;
	/**
	 * Attempts with a deterministic fallback RNG derived from the used prompts,
	 * used when the supplied RNG keeps colliding (e.g. a degenerate constant stub).
	 */
	deterministicAttempts?: number;
}

const DEFAULT_MAX_ATTEMPTS = 24;
const DEFAULT_FALLBACK_ATTEMPTS = 16;
const DEFAULT_DETERMINISTIC_ATTEMPTS = 48;

/**
 * Normalize a prompt for duplicate detection within a round.
 *
 * Digits, punctuation, case and whitespace are folded so only the textual
 * template/archetype remains. Two prompts with the same normalized key count
 * as the same question for round variety purposes, even if their numbers or
 * formatting differ.
 */
export function normalizeDrillPrompt(promptMd: string): string {
	return promptMd
		.normalize('NFKC')
		.toLowerCase()
		.replace(/\p{Nd}+(?:[.,]\p{Nd}+)?/gu, '#')
		.replace(/[^\p{L}#]+/gu, ' ')
		.trim();
}

function hashString(value: string): number {
	let hash = 2166136261;
	for (let i = 0; i < value.length; i++) {
		hash ^= value.charCodeAt(i);
		hash = Math.imul(hash, 16777619);
	}
	return hash >>> 0;
}

function deterministicRng(seed: number): Rng {
	let state = seed >>> 0 || 0x9e3779b9;
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let t = state;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/**
 * Draw a question whose normalized prompt is not present in `usedPrompts`.
 *
 * The supplied RNG is consumed normally so seeded runs stay deterministic.
 * Collisions trigger bounded retries with the requested difficulty, then a
 * bounded deterministic re-roll at the same difficulty (for degenerate RNG
 * stubs), then bounded fallback attempts on the other difficulties of the
 * same family. A question is always returned: the last generated candidate is
 * the worst-case fallback, so callers can never loop forever.
 */
export function generateDistinctDrill(
	generator: DrillGenerator,
	family: DrillFamilyId,
	difficulty: DrillDifficulty,
	usedPrompts: Iterable<string>,
	rng: Rng = Math.random,
	options: DistinctDrillOptions = {}
): DrillQuestion {
	const used = new Set(usedPrompts);
	const maxAttempts = Math.max(1, Math.floor(options.maxAttempts ?? DEFAULT_MAX_ATTEMPTS));
	const fallbackAttempts = Math.max(
		1,
		Math.floor(options.fallbackAttempts ?? DEFAULT_FALLBACK_ATTEMPTS)
	);
	const deterministicAttempts = Math.max(
		0,
		Math.floor(options.deterministicAttempts ?? DEFAULT_DETERMINISTIC_ATTEMPTS)
	);

	const fallbackDifficulties: DrillDifficulty[] = [];
	for (const entry of DRILL_DIFFICULTIES) {
		if (entry.id !== difficulty) fallbackDifficulties.push(entry.id);
	}

	let lastQuestion: DrillQuestion | null = null;
	const tryGenerate = (
		diff: DrillDifficulty,
		source: Rng,
		attempts: number
	): DrillQuestion | null => {
		for (let attempt = 0; attempt < attempts; attempt++) {
			const candidate = generator(family, diff, source);
			lastQuestion = candidate;
			if (!used.has(normalizeDrillPrompt(candidate.promptMd))) return candidate;
		}
		return null;
	};

	const primary = tryGenerate(difficulty, rng, maxAttempts);
	if (primary) return primary;

	let deterministicSource: Rng | null = null;
	if (deterministicAttempts > 0) {
		const seed = hashString(`${family}|${difficulty}|${[...used].sort().join('|')}`);
		deterministicSource = deterministicRng(seed);
		const sameDifficulty = tryGenerate(difficulty, deterministicSource, deterministicAttempts);
		if (sameDifficulty) return sameDifficulty;
	}

	for (const fallbackDifficulty of fallbackDifficulties) {
		const fallback = tryGenerate(fallbackDifficulty, rng, fallbackAttempts);
		if (fallback) return fallback;
	}

	if (deterministicSource) {
		for (const fallbackDifficulty of fallbackDifficulties) {
			const fallback = tryGenerate(fallbackDifficulty, deterministicSource, deterministicAttempts);
			if (fallback) return fallback;
		}
	}

	if (lastQuestion) return lastQuestion;
	return generator(family, difficulty, rng);
}

/**
 * Generate `count` questions for a round, guaranteeing that every normalized
 * prompt is distinct whenever the family exposes enough variants.
 */
export function generateDistinctDrillSequence(
	generator: DrillGenerator,
	family: DrillFamilyId,
	difficulty: DrillDifficulty,
	count: number,
	rng: Rng = Math.random,
	options: DistinctDrillOptions = {}
): DrillQuestion[] {
	const used = new Set<string>();
	const questions: DrillQuestion[] = [];
	const total = Math.max(0, Math.floor(count));
	for (let index = 0; index < total; index++) {
		const question = generateDistinctDrill(generator, family, difficulty, used, rng, options);
		used.add(normalizeDrillPrompt(question.promptMd));
		questions.push(question);
	}
	return questions;
}
