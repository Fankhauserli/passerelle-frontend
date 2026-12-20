import {
	pick,
	randInt,
	roundTo,
	type DrillDifficulty,
	type DrillQuestion,
	type Rng
} from './types';

function makeId(prefix: string, rng: Rng): string {
	return `${prefix}-${Math.floor(rng() * 1e6)}`;
}

export function genChemieStoech(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('cst', rng);
	if (diff === 'basis') {
		const sub = pick(rng, [
			{ name: 'NaCl', M: 58.44 },
			{ name: 'H₂O', M: 18.02 },
			{ name: 'CO₂', M: 44.01 },
			{ name: 'CaCO₃', M: 100.09 }
		]);
		const n = pick(rng, [0.5, 1.5, 2, 2.5]);
		const m = roundTo(n * sub.M, 2);
		return {
			id,
			family: 'chemie-stoech',
			subjectSlug: 'chemie',
			difficulty: diff,
			title: 'Stoffmenge berechnen',
			promptMd: `Wie viele Mol $n$ entsprechen $m = ${m}\\,\\text{g}$ ${sub.name} ($M = ${sub.M}\\,\\text{g/mol}$)?`,
			answerKind: 'numeric',
			unit: 'mol',
			numericAnswer: n,
			tolerance: 0.02,
			stepsMd: [`$n = \\frac{m}{M} = \\frac{${m}}{${sub.M}} = ${n}\\,\\text{mol}$.`],
			solutionSummaryMd: `$$n = ${n}\\,\\text{mol}$$`
		};
	}

	if (diff === 'pruefung') {
		const n = pick(rng, [0.25, 0.5, 1.2]);
		const vL = pick(rng, [0.5, 2, 2.5]);
		const c = roundTo(n / vL, 2);
		return {
			id,
			family: 'chemie-stoech',
			subjectSlug: 'chemie',
			difficulty: diff,
			title: 'Stoffmengenkonzentration',
			promptMd: `Es werden $n = ${n}\\,\\text{mol}$ eines Salzes in $V = ${vL}\\,\\text{L}$ Lösung gelöst. Berechne $c$ in mol/L.`,
			answerKind: 'numeric',
			unit: 'mol/L',
			numericAnswer: c,
			tolerance: 0.02,
			stepsMd: [`$c = \\frac{n}{V} = \\frac{${n}}{${vL}} = ${c}\\,\\text{mol/L}$.`],
			solutionSummaryMd: `$$c = ${c}\\,\\text{mol/L}$$`
		};
	}

	// challenge: ideal gas law pV = nRT (compute V in L)
	const R = 8.314;
	const n = pick(rng, [0.5, 1, 2]);
	const T = pick(rng, [298, 300, 320]);
	const pKpa = pick(rng, [100, 200]);
	const vL = roundTo((n * R * T) / pKpa, 2); // kPa * L = J
	return {
		id,
		family: 'chemie-stoech',
		subjectSlug: 'chemie',
		difficulty: diff,
		title: 'Ideales Gasgesetz (pV = nRT)',
		promptMd: `Berechne das Volumen $V$ (in L) von $n = ${n}\\,\\text{mol}$ idealem Gas bei $T = ${T}\\,\\text{K}$ und $p = ${pKpa}\\,\\text{kPa}$ ($R = 8.314\\,\\text{J/(mol}\\cdot\\text{K)}$).`,
		answerKind: 'numeric',
		unit: 'L',
		numericAnswer: vL,
		tolerance: 0.2,
		stepsMd: [
			`Umstellen: $V = \\frac{nRT}{p}$ (Achtung: $1\\,\\text{kPa}\\cdot\\text{L} = 1\\,\\text{J}$).`,
			`$V = \\frac{${n} \\cdot 8.314 \\cdot ${T}}{${pKpa}} \\approx ${vL}\\,\\text{L}$.`
		],
		solutionSummaryMd: `$$V \\approx ${vL}\\,\\text{L}$$`
	};
}

export function genChemiePh(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('cph', rng);
	if (diff === 'basis') {
		const exp = randInt(rng, 1, 5);
		return {
			id,
			family: 'chemie-ph',
			subjectSlug: 'chemie',
			difficulty: diff,
			title: 'pH einer starken Säure',
			promptMd: `Berechne den pH-Wert einer starken Säure mit $[\\text{H}_3\\text{O}^+] = 10^{-${exp}}\\,\\text{mol/L}$.`,
			answerKind: 'numeric',
			numericAnswer: exp,
			tolerance: 0.01,
			stepsMd: [`$\\text{pH} = -\\log_{10}(10^{-${exp}}) = ${exp}$.`],
			solutionSummaryMd: `$$\\text{pH} = ${exp}$$`
		};
	}

	if (diff === 'pruefung') {
		const pKs = pick(rng, [4.76, 3.75, 9.25]);
		const ratio = pick(rng, [1, 10, 0.1]);
		const ph = roundTo(pKs + Math.log10(ratio), 2);
		return {
			id,
			family: 'chemie-ph',
			subjectSlug: 'chemie',
			difficulty: diff,
			title: 'Henderson-Hasselbalch Puffer',
			promptMd: `Ein Puffer ($\\text{p}K_S = ${pKs}$) hat das Verhältnis $\\frac{[\\text{A}^-]}{[\\text{HA}]} = ${ratio}$. Berechne den pH-Wert.`,
			answerKind: 'numeric',
			numericAnswer: ph,
			tolerance: 0.02,
			stepsMd: [
				`Henderson-Hasselbalch: $\\text{pH} = \\text{p}K_S + \\log_{10}\\frac{[\\text{A}^-]}{[\\text{HA}]}$.`,
				`$\\text{pH} = ${pKs} + \\log_{10}(${ratio}) = ${ph}$.`
			],
			solutionSummaryMd: `$$\\text{pH} = ${ph}$$`
		};
	}

	// challenge: Nernst equation at 298 K (z=2)
	const e0 = pick(rng, [0.34, -0.76, 0.8]);
	const exp = pick(rng, [-2, -4]);
	const e = roundTo(e0 + (0.059 / 2) * exp, 3);
	return {
		id,
		family: 'chemie-ph',
		subjectSlug: 'chemie',
		difficulty: diff,
		title: 'Nernst-Gleichung (298 K, z = 2)',
		promptMd: `Für ein Redoxpaar ($E^0 = ${e0}\\,\\text{V}$, $z = 2$) ist $\\log_{10}(\\frac{[\\text{Ox}]}{[\\text{Red}]}) = ${exp}$. Berechne $E$ in V (3 Dezimalstellen, nutze $0.059/z$).`,
		answerKind: 'numeric',
		unit: 'V',
		numericAnswer: e,
		tolerance: 0.008,
		stepsMd: [
			`$E = E^0 + \\frac{0.059}{z}\\log_{10}\\frac{[\\text{Ox}]}{[\\text{Red}]}$.`,
			`$E = ${e0} + \\frac{0.059}{2}\\cdot (${exp}) = ${e}\\,\\text{V}$.`
		],
		solutionSummaryMd: `$$E = ${e}\\,\\text{V}$$`
	};
}

export function genBioStammbaum(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('bio', rng);
	const scenarios = [
		{
			mode: 'Autosomal-rezessiv',
			hint: 'Zwei gesunde Eltern bekommen ein betroffenes Kind (Generationen übersprungen).',
			nodes: [
				{ id: 'I-1', sex: 'M' as const, affected: false, gen: 1 as const, col: 1, partner: 'I-2' },
				{ id: 'I-2', sex: 'F' as const, affected: false, gen: 1 as const, col: 2 },
				{
					id: 'II-1',
					sex: 'F' as const,
					affected: true,
					gen: 2 as const,
					col: 0.8,
					parents: ['I-1', 'I-2'] as [string, string]
				},
				{
					id: 'II-2',
					sex: 'M' as const,
					affected: false,
					gen: 2 as const,
					col: 1.6,
					parents: ['I-1', 'I-2'] as [string, string]
				},
				{
					id: 'II-3',
					sex: 'M' as const,
					affected: true,
					gen: 2 as const,
					col: 2.4,
					parents: ['I-1', 'I-2'] as [string, string]
				}
			],
			steps: [
				'Ausschluss dominant: Betroffene Kinder (II-1, II-3) haben **zwei gesunde Eltern** (I-1, I-2) → Eltern müssen Konduktoren (*Aa*) sein.',
				'Ausschluss X-rezessiv: Eine **betroffene Tochter** (II-1) hat einen **gesunden Vater** (I-1). Bei X-rezessiv müsste der Vater ebenfalls betroffen sein.',
				'Fazit: **Autosomal-rezessiver** Erbgang.'
			]
		},
		{
			mode: 'Autosomal-dominant',
			hint: 'Merkmal tritt in jeder Generation auf; betroffener Vater vererbt an Sohn.',
			nodes: [
				{ id: 'I-1', sex: 'M' as const, affected: true, gen: 1 as const, col: 1, partner: 'I-2' },
				{ id: 'I-2', sex: 'F' as const, affected: false, gen: 1 as const, col: 2 },
				{
					id: 'II-1',
					sex: 'M' as const,
					affected: true,
					gen: 2 as const,
					col: 0.8,
					parents: ['I-1', 'I-2'] as [string, string]
				},
				{
					id: 'II-2',
					sex: 'F' as const,
					affected: false,
					gen: 2 as const,
					col: 1.6,
					parents: ['I-1', 'I-2'] as [string, string]
				},
				{
					id: 'II-3',
					sex: 'F' as const,
					affected: true,
					gen: 2 as const,
					col: 2.4,
					parents: ['I-1', 'I-2'] as [string, string]
				}
			],
			steps: [
				'Das Merkmal tritt **ohne Generationensprung** auf (I-1 → II-1, II-3).',
				'Ausschluss X-dominant: Ein betroffener Vater (I-1) hat eine **gesunde Tochter** (II-2) und einen **betroffenen Sohn** (II-1).',
				'Fazit: **Autosomal-dominanter** Erbgang (Vater-zu-Sohn-Vererbung bestätigt Autosom).'
			]
		},
		{
			mode: 'X-chromosomal-rezessiv',
			hint: 'Ausschliesslich Männer betroffen; gesunde Tochter als Konduktorin überträgt auf Enkel.',
			nodes: [
				{ id: 'I-1', sex: 'M' as const, affected: true, gen: 1 as const, col: 1, partner: 'I-2' },
				{ id: 'I-2', sex: 'F' as const, affected: false, gen: 1 as const, col: 2 },
				{
					id: 'II-1',
					sex: 'F' as const,
					affected: false,
					gen: 2 as const,
					col: 1,
					parents: ['I-1', 'I-2'] as [string, string],
					partner: 'II-2'
				},
				{ id: 'II-2', sex: 'M' as const, affected: false, gen: 2 as const, col: 2 },
				{
					id: 'III-1',
					sex: 'M' as const,
					affected: true,
					gen: 3 as const,
					col: 1.5,
					parents: ['II-1', 'II-2'] as [string, string]
				}
			],
			steps: [
				'Generationensprung (I-1 → gesunde II-1 → III-1) spricht für **rezessiv**.',
				'Typische Krisenüberkreuzung: Betroffener Grossvater vererbt das defekte X-Chromosom an seine **gesunde Tochter** (II-1, Konduktorin), die es an ihren **Sohn** (III-1) weitergibt.',
				'Fazit: **X-chromosomal-rezessiver** Erbgang.'
			]
		}
	];

	const chosen = pick(rng, scenarios);
	return {
		id,
		family: 'bio-stammbaum',
		subjectSlug: 'biologie',
		difficulty: diff,
		title: 'Erbgang am Stammbaum bestimmen',
		promptMd:
			'Analysiere den abgebildeten Stammbaum (Quadrat = männlich, Kreis = weiblich, ausgefüllt = Merkmalsträger). Welcher Erbgang trifft am sichersten zu?',
		answerKind: 'choice',
		choices: [
			'Autosomal-rezessiv',
			'Autosomal-dominant',
			'X-chromosomal-rezessiv',
			'X-chromosomal-dominant'
		],
		choiceAnswer: chosen.mode,
		stepsMd: chosen.steps,
		solutionSummaryMd: `Richtiger Erbgang: **${chosen.mode}**`,
		pedigree: {
			nodes: chosen.nodes,
			hint: chosen.hint
		}
	};
}

const CHAIN_NAMES: Record<number, string> = {
	3: 'Prop',
	4: 'But',
	5: 'Pent',
	6: 'Hex'
};

export function genChemieIupac(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('iup', rng);
	const carbons = diff === 'basis' ? pick(rng, [3, 4]) : pick(rng, [4, 5, 6]);
	const prefix = CHAIN_NAMES[carbons] || 'But';

	if (diff === 'basis') {
		const fg = pick(rng, ['alkan', 'alkohol'] as const);
		const name = fg === 'alkan' ? `${prefix}an` : `${prefix}an-1-ol`;
		return {
			id,
			family: 'chemie-iupac',
			subjectSlug: 'chemie',
			difficulty: diff,
			title: 'IUPAC-Name bestimmen',
			promptMd: 'Wie lautet der systematische IUPAC-Name der dargestellten Verbindung?',
			answerKind: 'choice',
			choices: [
				name,
				fg === 'alkan' ? `${prefix}en` : `${prefix}anal`,
				fg === 'alkan' ? `${prefix}anol` : `${prefix}ansäure`,
				`${CHAIN_NAMES[carbons === 3 ? 4 : carbons - 1]}an`
			],
			choiceAnswer: name,
			stepsMd: [
				`Längste Kohlenstoffkette zählen: **${carbons} C-Atome** → Stamm **${prefix}-**.`,
				fg === 'alkan'
					? 'Nur Einfachbindungen, keine funktionelle Gruppe → Endung **-an**.'
					: 'Endständige Hydroxylgruppe (-OH) an C1 → Endung **-an-1-ol**.'
			],
			solutionSummaryMd: `Systematischer Name: **${name}**`,
			iupac: { carbons, functionalGroup: fg, fgPos: 1 }
		};
	}

	if (diff === 'pruefung') {
		const fg = pick(rng, ['alken', 'keton'] as const);
		const name = fg === 'alken' ? `${prefix}-2-en` : `${prefix}an-2-on`;
		return {
			id,
			family: 'chemie-iupac',
			subjectSlug: 'chemie',
			difficulty: diff,
			title: 'IUPAC mit Positionsnummer',
			promptMd: 'Bestimme den korrekten IUPAC-Namen inklusive kleinstmöglicher Positionsnummer.',
			answerKind: 'choice',
			choices: [
				name,
				fg === 'alken' ? `${prefix}-1-en` : `${prefix}an-1-ol`,
				fg === 'alken' ? `${prefix}an` : `${prefix}anal`,
				`${prefix}-3-${fg === 'alken' ? 'en' : 'on'}`
			],
			choiceAnswer: name,
			stepsMd: [
				`Hauptkette: **${carbons} C-Atome** → **${prefix}-**.`,
				fg === 'alken'
					? 'Doppelbindung beginnt an C2 (niedrigste Nummerierung) → **-2-en**.'
					: 'Carbonylgruppe (C=O) im Inneren an C2 → Keton **-an-2-on**.'
			],
			solutionSummaryMd: `Systematischer Name: **${name}**`,
			iupac: { carbons, functionalGroup: fg, fgPos: 2 }
		};
	}

	// challenge: branched carboxylic acid
	const branchPos = 2;
	const name = `${branchPos}-Methyl${prefix.toLowerCase()}ansäure`;
	return {
		id,
		family: 'chemie-iupac',
		subjectSlug: 'chemie',
		difficulty: diff,
		title: 'Verzweigte Carbonsäure benennen',
		promptMd: 'Benenne die verzweigte Verbindung (Carboxylgruppe hat höchste Priorität = C1).',
		answerKind: 'choice',
		choices: [
			name,
			`${branchPos + 1}-Methyl${prefix.toLowerCase()}ansäure`,
			`${prefix}ansäure`,
			`${branchPos}-Methyl${prefix.toLowerCase()}anal`
		],
		choiceAnswer: name,
		stepsMd: [
			'Carboxylgruppe (-COOH) bestimmt C1 und höchste Priorität → Endung **-ansäure**.',
			`Längste Kette ab C1: **${carbons} C-Atome** → **${prefix.toLowerCase()}ansäure**.`,
			`Methyl-Seitenkette an **C${branchPos}** → **${name}**.`
		],
		solutionSummaryMd: `Systematischer Name: **${name}**`,
		iupac: { carbons, branchPos, functionalGroup: 'carbonsaeure', fgPos: 1 }
	};
}
