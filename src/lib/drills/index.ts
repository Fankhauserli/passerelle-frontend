import {
	genAbleitung,
	genIntegral,
	genKurve,
	genPhysikMech,
	genPhysikWellen,
	genStochastik,
	genVektor
} from './math-phys';
import { genBioStammbaum, genChemieIupac, genChemiePh, genChemieStoech } from './chem-bio';
import type { DrillDifficulty, DrillFamilyId, DrillQuestion, Rng } from './types';

export * from './types';

export function generateDrill(
	family: DrillFamilyId,
	difficulty: DrillDifficulty,
	rng: Rng = Math.random
): DrillQuestion {
	switch (family) {
		case 'ableitung':
			return genAbleitung(difficulty, rng);
		case 'kurve':
			return genKurve(difficulty, rng);
		case 'integral':
			return genIntegral(difficulty, rng);
		case 'vektor':
			return genVektor(difficulty, rng);
		case 'stochastik':
			return genStochastik(difficulty, rng);
		case 'physik-mech':
			return genPhysikMech(difficulty, rng);
		case 'physik-wellen':
			return genPhysikWellen(difficulty, rng);
		case 'chemie-stoech':
			return genChemieStoech(difficulty, rng);
		case 'chemie-ph':
			return genChemiePh(difficulty, rng);
		case 'bio-stammbaum':
			return genBioStammbaum(difficulty, rng);
		case 'chemie-iupac':
			return genChemieIupac(difficulty, rng);
	}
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
