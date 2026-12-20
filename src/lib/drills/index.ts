import {
	genAbleitung,
	genIntegral,
	genKurve,
	genPhysikMech,
	genPhysikWellen,
	genStochastik,
	genVektor
} from './math-phys';
import {
	genAlgebra,
	genFolgen,
	genFunktionen,
	genStereometrie,
	genTrigonometrie
} from './math-extra';
import { genBioStammbaum, genChemieIupac, genChemiePh, genChemieStoech } from './chem-bio';
import { genChemieAtom, genChemieGleichgewicht, genChemieOrganik } from './chem-extra';
import { genBioMensch, genBioOekoEvo, genBioStoffwechsel, genBioZelle } from './bio-extra';
import { genDeutsch, genEnglisch, genGeografie, genGeschichte } from './humanities';
import { applyPromptVariety } from './variety';
import { generateDistinctDrill, generateDistinctDrillSequence } from './dedupe';
import type { DistinctDrillOptions } from './dedupe';
import type { DrillDifficulty, DrillFamilyId, DrillQuestion, Rng } from './types';

export * from './types';
export { normalizeDrillPrompt, type DistinctDrillOptions } from './dedupe';

function generateCoreDrill(
	family: DrillFamilyId,
	difficulty: DrillDifficulty,
	rng: Rng
): DrillQuestion {
	switch (family) {
		case 'algebra':
			return genAlgebra(difficulty, rng);
		case 'funktionen':
			return genFunktionen(difficulty, rng);
		case 'ableitung':
			return genAbleitung(difficulty, rng);
		case 'kurve':
			return genKurve(difficulty, rng);
		case 'integral':
			return genIntegral(difficulty, rng);
		case 'vektor':
			return genVektor(difficulty, rng);
		case 'trigonometrie':
			return genTrigonometrie(difficulty, rng);
		case 'folgen':
			return genFolgen(difficulty, rng);
		case 'stochastik':
			return genStochastik(difficulty, rng);
		case 'stereometrie':
			return genStereometrie(difficulty, rng);
		case 'physik-mech':
			return genPhysikMech(difficulty, rng);
		case 'physik-wellen':
			return genPhysikWellen(difficulty, rng);
		case 'chemie-atom':
			return genChemieAtom(difficulty, rng);
		case 'chemie-stoech':
			return genChemieStoech(difficulty, rng);
		case 'chemie-gleichgewicht':
			return genChemieGleichgewicht(difficulty, rng);
		case 'chemie-ph':
			return genChemiePh(difficulty, rng);
		case 'chemie-organik':
			return genChemieOrganik(difficulty, rng);
		case 'chemie-iupac':
			return genChemieIupac(difficulty, rng);
		case 'bio-zelle':
			return genBioZelle(difficulty, rng);
		case 'bio-stoffwechsel':
			return genBioStoffwechsel(difficulty, rng);
		case 'bio-stammbaum':
			return genBioStammbaum(difficulty, rng);
		case 'bio-mensch':
			return genBioMensch(difficulty, rng);
		case 'bio-oeko-evo':
			return genBioOekoEvo(difficulty, rng);
		case 'geschichte':
			return genGeschichte(difficulty, rng);
		case 'geografie':
			return genGeografie(difficulty, rng);
		case 'deutsch':
			return genDeutsch(difficulty, rng);
		case 'englisch':
			return genEnglisch(difficulty, rng);
	}
}

export function generateDrill(
	family: DrillFamilyId,
	difficulty: DrillDifficulty,
	rng: Rng = Math.random
): DrillQuestion {
	return applyPromptVariety(generateCoreDrill(family, difficulty, rng), rng);
}

/**
 * Generate one question for a round, avoiding prompts already shown in that
 * round. `usedPrompts` holds normalized prompt keys (see `normalizeDrillPrompt`).
 */
export function generateDrillForRound(
	family: DrillFamilyId,
	difficulty: DrillDifficulty,
	usedPrompts: Iterable<string>,
	rng: Rng = Math.random,
	options: DistinctDrillOptions = {}
): DrillQuestion {
	return generateDistinctDrill(generateDrill, family, difficulty, usedPrompts, rng, options);
}

/** Generate a complete round of distinct-prompt questions. */
export function generateDrillRound(
	family: DrillFamilyId,
	difficulty: DrillDifficulty,
	count = 5,
	rng: Rng = Math.random,
	options: DistinctDrillOptions = {}
): DrillQuestion[] {
	return generateDistinctDrillSequence(generateDrill, family, difficulty, count, rng, options);
}

export function checkDrillAnswer(q: DrillQuestion, rawInput: string): boolean {
	if (q.answerKind === 'choice') {
		return rawInput.trim().toLowerCase() === (q.choiceAnswer ?? '').trim().toLowerCase();
	}
	const cleaned = rawInput
		.trim()
		.replace(',', '.')
		.replace(/[^\d./eE+-]/g, '');
	if (!cleaned) return false;
	let num: number;
	const fracMatch = /^([+-]?\d+(?:\.\d+)?)\s*\/\s*([+-]?\d+(?:\.\d+)?)$/.exec(cleaned);
	if (fracMatch) {
		const denom = Number(fracMatch[2]);
		if (denom === 0 || !Number.isFinite(denom)) return false;
		num = Number(fracMatch[1]) / denom;
	} else {
		num = Number(cleaned);
	}
	if (!Number.isFinite(num) || q.numericAnswer === undefined) return false;
	const tol = q.tolerance ?? 0.02;
	return Math.abs(num - q.numericAnswer) <= tol;
}
