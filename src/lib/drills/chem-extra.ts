import {
	pick,
	roundTo,
	shuffle,
	type DrillDifficulty,
	type DrillQuestion,
	type Rng
} from './types';

function makeId(prefix: string, rng: Rng): string {
	return `${prefix}-${Math.floor(rng() * 1e6)}`;
}

const ELECTRON_CONFIGS = [
	{
		name: 'Wasserstoff',
		Z: 1,
		config: '1s¹',
		wrong: ['1s²', '2s¹', '1p¹']
	},
	{
		name: 'Helium',
		Z: 2,
		config: '1s²',
		wrong: ['1s¹', '2s²', '1s² 2s¹']
	},
	{
		name: 'Lithium',
		Z: 3,
		config: '1s² 2s¹',
		wrong: ['1s² 2s²', '1s² 2p¹', '1s¹ 2s²']
	},
	{
		name: 'Kohlenstoff',
		Z: 6,
		config: '1s² 2s² 2p²',
		wrong: ['1s² 2s² 2p⁴', '1s² 2s² 2p³', '1s² 2p⁶']
	},
	{
		name: 'Stickstoff',
		Z: 7,
		config: '1s² 2s² 2p³',
		wrong: ['1s² 2s² 2p⁵', '1s² 2s² 2p²', '1s² 2s² 2p⁴']
	},
	{
		name: 'Sauerstoff',
		Z: 8,
		config: '1s² 2s² 2p⁴',
		wrong: ['1s² 2s² 2p⁶', '1s² 2s² 2p³', '1s² 2s² 2p⁵']
	},
	{
		name: 'Neon',
		Z: 10,
		config: '1s² 2s² 2p⁶',
		wrong: ['1s² 2s² 2p⁵', '1s² 2s² 2p⁶ 3s¹', '1s² 2s² 2p⁴']
	},
	{
		name: 'Natrium',
		Z: 11,
		config: '1s² 2s² 2p⁶ 3s¹',
		wrong: ['1s² 2s² 2p⁶ 3s²', '1s² 2s² 2p⁶ 3p¹', '1s² 2s² 2p⁵ 3s²']
	},
	{
		name: 'Magnesium',
		Z: 12,
		config: '1s² 2s² 2p⁶ 3s²',
		wrong: ['1s² 2s² 2p⁶ 3s¹ 3p¹', '1s² 2s² 2p⁶ 4s²', '1s² 2s² 2p⁶ 3p²']
	},
	{
		name: 'Chlor',
		Z: 17,
		config: '1s² 2s² 2p⁶ 3s² 3p⁵',
		wrong: ['1s² 2s² 2p⁶ 3s² 3p⁶', '1s² 2s² 2p⁶ 3s² 3p⁴', '1s² 2s² 2p⁶ 3s² 3p³']
	},
	{
		name: 'Calcium',
		Z: 20,
		config: '1s² 2s² 2p⁶ 3s² 3p⁶ 4s²',
		wrong: ['1s² 2s² 2p⁶ 3s² 3p⁶ 4s¹', '1s² 2s² 2p⁶ 3s² 3p⁶ 4p²', '1s² 2s² 2p⁶ 3s² 3p⁶ 3d²']
	}
];

export function genChemieAtom(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('cat', rng);

	if (diff === 'basis') {
		const variant = pick(rng, ['config', 'neutrons', 'en-trend'] as const);

		if (variant === 'config') {
			const el = pick(rng, ELECTRON_CONFIGS);
			const choices = shuffle(rng, [el.config, ...el.wrong]);
			return {
				id,
				family: 'chemie-atom',
				subjectSlug: 'chemie',
				difficulty: diff,
				title: 'Elektronenkonfiguration im Grundzustand',
				promptMd: `Wie lautet die Elektronenkonfiguration von ${el.name} ($Z = ${el.Z}$) im Grundzustand?`,
				answerKind: 'choice',
				choices,
				choiceAnswer: el.config,
				stepsMd: [
					`Die Ordnungszahl $Z = ${el.Z}$ bedeutet ${el.Z} Elektronen im neutralen Atom.`,
					'Die Elektronen werden nach dem Aufbauprinzip auf die Orbitale verteilt (1s, 2s, 2p, 3s, 3p, 4s).',
					`Damit ergibt sich: ${el.config}.`
				],
				solutionSummaryMd: `Elektronenkonfiguration: **${el.config}**`
			};
		}

		if (variant === 'neutrons') {
			const isotopes = [
				{ name: 'Natrium-23', A: 23, Z: 11 },
				{ name: 'Chlor-35', A: 35, Z: 17 },
				{ name: 'Chlor-37', A: 37, Z: 17 },
				{ name: 'Kohlenstoff-14', A: 14, Z: 6 },
				{ name: 'Sauerstoff-18', A: 18, Z: 8 },
				{ name: 'Kalium-40', A: 40, Z: 19 },
				{ name: 'Uran-235', A: 235, Z: 92 },
				{ name: 'Cäsium-137', A: 137, Z: 55 }
			];
			const iso = pick(rng, isotopes);
			const neutrons = iso.A - iso.Z;
			return {
				id,
				family: 'chemie-atom',
				subjectSlug: 'chemie',
				difficulty: diff,
				title: 'Neutronenzahl eines Isotops',
				promptMd: `Ein ${iso.name}-Isotop hat die Massenzahl $A = ${iso.A}$ und die Ordnungszahl $Z = ${iso.Z}$. Wie viele Neutronen enthält der Atomkern?`,
				answerKind: 'numeric',
				numericAnswer: neutrons,
				tolerance: 0.01,
				stepsMd: [
					`Im Atomkern gilt $A = Z + N$, also $N = A - Z$.`,
					`$N = ${iso.A} - ${iso.Z} = ${neutrons}$.`
				],
				solutionSummaryMd: `$N = ${neutrons}$`
			};
		}

		const enCases = [
			{ elems: ['Li', 'C', 'O', 'F'], correct: 'F' },
			{ elems: ['Na', 'Al', 'S', 'Cl'], correct: 'Cl' },
			{ elems: ['H', 'Li', 'Na', 'K'], correct: 'H' },
			{ elems: ['C', 'N', 'O', 'F'], correct: 'F' },
			{ elems: ['Be', 'Mg', 'Ca', 'Sr'], correct: 'Be' },
			{ elems: ['Si', 'P', 'S', 'Cl'], correct: 'Cl' },
			{ elems: ['B', 'C', 'N', 'O'], correct: 'O' }
		];
		const c = pick(rng, enCases);
		const choices = shuffle(rng, c.elems);
		return {
			id,
			family: 'chemie-atom',
			subjectSlug: 'chemie',
			difficulty: diff,
			title: 'Periodischer Trend: Elektronegativität',
			promptMd: 'Welches der folgenden Elemente besitzt die höchste Elektronegativität?',
			answerKind: 'choice',
			choices,
			choiceAnswer: c.correct,
			stepsMd: [
				'Innerhalb einer Periode nimmt die Elektronegativität von links nach rechts zu, innerhalb einer Gruppe von oben nach unten ab.',
				`Unter den gegebenen Elementen hat ${c.correct} den höchsten Wert (am weitesten oben rechts im Periodensystem).`
			],
			solutionSummaryMd: `Höchste Elektronegativität: **${c.correct}**`
		};
	}

	if (diff === 'pruefung') {
		const variant = pick(rng, ['quantum', 'lone-pairs', 'vsepr'] as const);

		if (variant === 'quantum') {
			const n = pick(rng, [2, 3, 4]);
			const l = pick(rng, [0, 1, 2]);
			const letters = ['s', 'p', 'd'];
			const letter = letters[l];
			const correct = `${n}${letter}`;
			const choices = shuffle(rng, [
				correct,
				`${n}${letters[(l + 1) % 3]}`,
				`${n}${letters[(l + 2) % 3]}`,
				`${n + 1}${letter}`
			]);
			return {
				id,
				family: 'chemie-atom',
				subjectSlug: 'chemie',
				difficulty: diff,
				title: 'Quantenzahlen und Orbital',
				promptMd: `Ein Elektron besitzt die Quantenzahlen $n = ${n}$ und $l = ${l}$. In welchem Orbital (welcher Unterschale) befindet es sich?`,
				answerKind: 'choice',
				choices,
				choiceAnswer: correct,
				stepsMd: [
					'Die Nebenquantenzahl $l$ bestimmt die Unterschale: $l = 0 \\rightarrow s$, $l = 1 \\rightarrow p$, $l = 2 \\rightarrow d$.',
					`Mit $n = ${n}$ und $l = ${l}$ ergibt sich das Orbital ${correct}.`
				],
				solutionSummaryMd: `Orbital: **${correct}**`
			};
		}

		if (variant === 'lone-pairs') {
			const cases = [
				{ name: 'Wasser', formula: '\\text{H}_2\\text{O}', bp: 2, lp: 2 },
				{ name: 'Ammoniak', formula: '\\text{NH}_3', bp: 3, lp: 1 },
				{ name: 'Methan', formula: '\\text{CH}_4', bp: 4, lp: 0 },
				{ name: 'Fluorwasserstoff', formula: '\\text{HF}', bp: 1, lp: 3 },
				{ name: 'Schwefelwasserstoff', formula: '\\text{H}_2\\text{S}', bp: 2, lp: 2 },
				{ name: 'Chlorwasserstoff', formula: '\\text{HCl}', bp: 1, lp: 3 },
				{ name: 'Phosphan', formula: '\\text{PH}_3', bp: 3, lp: 1 },
				{ name: 'Silan', formula: '\\text{SiH}_4', bp: 4, lp: 0 }
			];
			const c = pick(rng, cases);
			return {
				id,
				family: 'chemie-atom',
				subjectSlug: 'chemie',
				difficulty: diff,
				title: 'Lewis-Struktur: freie Elektronenpaare',
				promptMd: `Wie viele freie Elektronenpaare (einsame Paare) enthält die Lewis-Struktur von ${c.name} ($${c.formula}$) insgesamt?`,
				answerKind: 'numeric',
				numericAnswer: c.lp,
				tolerance: 0.01,
				stepsMd: [
					`Bestimme die Valenzelektronen und ergänze die Oktettregel für die beteiligten Atome.`,
					`Im Molekül ${c.name} gibt es ${c.bp} Bindungspaare; die übrigen Elektronen bilden ${c.lp} freie Elektronenpaare.`
				],
				solutionSummaryMd: `Freie Elektronenpaare: ${c.lp}`
			};
		}

		const cases = [
			{
				name: 'Wasser',
				formula: '\\text{H}_2\\text{O}',
				geom: 'gewinkelt',
				wrong: ['linear', 'tetraedrisch', 'trigonal-planar'],
				expl: 'Sauerstoff hat zwei Bindungspaare und zwei freie Paare → gewinkelte Geometrie.'
			},
			{
				name: 'Ammoniak',
				formula: '\\text{NH}_3',
				geom: 'trigonal-pyramidal',
				wrong: ['trigonal-planar', 'tetraedrisch', 'gewinkelt'],
				expl: 'Stickstoff hat drei Bindungspaare und ein freies Paar → trigonal-pyramidale Geometrie.'
			},
			{
				name: 'Methan',
				formula: '\\text{CH}_4',
				geom: 'tetraedrisch',
				wrong: ['quadratisch-planar', 'trigonal-pyramidal', 'gewinkelt'],
				expl: 'Kohlenstoff hat vier Bindungspaare und keine freien Paare → tetraedrische Geometrie.'
			},
			{
				name: 'Kohlenstoffdioxid',
				formula: '\\text{CO}_2',
				geom: 'linear',
				wrong: ['gewinkelt', 'trigonal-planar', 'tetraedrisch'],
				expl: 'Am zentralen Kohlenstoff sind zwei Doppelbindungen, keine freien Paare → lineare Geometrie.'
			},
			{
				name: 'Bortrifluorid',
				formula: '\\text{BF}_3',
				geom: 'trigonal-planar',
				wrong: ['trigonal-pyramidal', 'tetraedrisch', 'linear'],
				expl: 'Bor hat drei Bindungspaare und kein freies Paar → trigonal-planare Geometrie.'
			},
			{
				name: 'Schwefeltrioxid',
				formula: '\\text{SO}_3',
				geom: 'trigonal-planar',
				wrong: ['gewinkelt', 'trigonal-pyramidal', 'linear'],
				expl: 'Schwefel hat drei Bindungspaare (zu den Sauerstoffatomen) und kein freies Paar → trigonal-planar.'
			},
			{
				name: 'Phosphorpentachlorid',
				formula: '\\text{PCl}_5',
				geom: 'trigonal-bipyramidal',
				wrong: ['oktaedrisch', 'tetraedrisch', 'trigonal-planar'],
				expl: 'Fünf Bindungspaare um das Zentralatom → trigonal-bipyramidale Geometrie.'
			},
			{
				name: 'Schwefelhexafluorid',
				formula: '\\text{SF}_6',
				geom: 'oktaedrisch',
				wrong: ['trigonal-bipyramidal', 'quadratisch-planar', 'tetraedrisch'],
				expl: 'Sechs Bindungspaare um das Zentralatom → oktaedrische Geometrie.'
			}
		];
		const c = pick(rng, cases);
		const choices = shuffle(rng, [c.geom, ...c.wrong]);
		return {
			id,
			family: 'chemie-atom',
			subjectSlug: 'chemie',
			difficulty: diff,
			title: 'VSEPR: Molekülgeometrie',
			promptMd: `Welche Molekülgeometrie erwartet man nach dem VSEPR-Modell für ${c.name} ($${c.formula}$)?`,
			answerKind: 'choice',
			choices,
			choiceAnswer: c.geom,
			stepsMd: [
				'Freie Elektronenpaare stossen stärker ab als Bindungspaare und bestimmen die räumliche Anordnung.',
				c.expl
			],
			solutionSummaryMd: `Molekülgeometrie: **${c.geom}**`
		};
	}

	const variant = pick(rng, ['polarity', 'ionic-formula', 'avg-mass'] as const);

	if (variant === 'polarity') {
		const cases = [
			{
				mols: ['CO₂', 'CH₄', 'H₂O', 'CCl₄'],
				correct: 'H₂O',
				note: 'H₂O ist gewinkelt und hat ein permanentes Dipolmoment; CO₂, CH₄ und CCl₄ sind symmetrisch und unpolar.'
			},
			{
				mols: ['NH₃', 'CH₄', 'CO₂', 'BF₃'],
				correct: 'NH₃',
				note: 'NH₃ ist trigonal-pyramidal und polar; CH₄, CO₂ und BF₃ sind symmetrisch und unpolar.'
			},
			{
				mols: ['HCl', 'CCl₄', 'CO₂', 'CH₄'],
				correct: 'HCl',
				note: 'HCl hat eine polare H–Cl-Bindung ohne Symmetrieausgleich; die anderen Moleküle sind unpolar.'
			},
			{
				mols: ['H₂S', 'CO₂', 'BF₃', 'CCl₄'],
				correct: 'H₂S',
				note: 'H₂S ist wie H₂O gewinkelt und polar; CO₂, BF₃ und CCl₄ sind unpolare Moleküle.'
			},
			{
				mols: ['CHCl₃', 'CCl₄', 'CO₂', 'CH₄'],
				correct: 'CHCl₃',
				note: 'In CHCl₃ heben sich die Dipole wegen der ungleichen Atome nicht auf; CCl₄, CO₂ und CH₄ sind unpolar.'
			}
		];
		const c = pick(rng, cases);
		const choices = shuffle(rng, c.mols);
		return {
			id,
			family: 'chemie-atom',
			subjectSlug: 'chemie',
			difficulty: diff,
			title: 'Polarität von Molekülen',
			promptMd:
				'Welches der folgenden Moleküle ist aufgrund seiner räumlichen Struktur und der Elektronegativitätsunterschiede polar?',
			answerKind: 'choice',
			choices,
			choiceAnswer: c.correct,
			stepsMd: [
				'Polarität entsteht, wenn polare Bindungen vorliegen und sich die Dipolmomente nicht durch die Symmetrie aufheben.',
				c.note
			],
			solutionSummaryMd: `Polar: **${c.correct}**`
		};
	}

	if (variant === 'ionic-formula') {
		const cases = [
			{
				cation: 'Na⁺',
				anion: 'O²⁻',
				correct: 'Na₂O',
				wrong: ['NaO', 'Na₂O₂', 'NaO₂'],
				expl: '2 Na⁺ auf 1 O²⁻: 2·(+1) + (−2) = 0'
			},
			{
				cation: 'Mg²⁺',
				anion: 'Cl⁻',
				correct: 'MgCl₂',
				wrong: ['MgCl', 'Mg₂Cl', 'MgCl₃'],
				expl: '1 Mg²⁺ auf 2 Cl⁻: (+2) + 2·(−1) = 0'
			},
			{
				cation: 'Al³⁺',
				anion: 'O²⁻',
				correct: 'Al₂O₃',
				wrong: ['AlO', 'Al₃O₂', 'Al₂O'],
				expl: '2 Al³⁺ auf 3 O²⁻: 2·(+3) + 3·(−2) = 0'
			},
			{
				cation: 'Ca²⁺',
				anion: 'N³⁻',
				correct: 'Ca₃N₂',
				wrong: ['CaN', 'Ca₂N₃', 'CaN₂'],
				expl: '3 Ca²⁺ auf 2 N³⁻: 3·(+2) + 2·(−3) = 0'
			},
			{
				cation: 'Fe³⁺',
				anion: 'O²⁻',
				correct: 'Fe₂O₃',
				wrong: ['FeO', 'Fe₃O₂', 'FeO₂'],
				expl: '2 Fe³⁺ auf 3 O²⁻: 2·(+3) + 3·(−2) = 0'
			},
			{
				cation: 'Al³⁺',
				anion: 'Cl⁻',
				correct: 'AlCl₃',
				wrong: ['AlCl', 'Al₃Cl', 'AlCl₂'],
				expl: '1 Al³⁺ auf 3 Cl⁻: (+3) + 3·(−1) = 0'
			},
			{
				cation: 'K⁺',
				anion: 'S²⁻',
				correct: 'K₂S',
				wrong: ['KS', 'K₂S₂', 'KS₂'],
				expl: '2 K⁺ auf 1 S²⁻: 2·(+1) + (−2) = 0'
			}
		];
		const c = pick(rng, cases);
		const choices = shuffle(rng, [c.correct, ...c.wrong]);
		return {
			id,
			family: 'chemie-atom',
			subjectSlug: 'chemie',
			difficulty: diff,
			title: 'Ionenverbindung: Verhältnisformel',
			promptMd: `Welche Verhältnisformel hat das Salz aus ${c.cation} und ${c.anion}?`,
			answerKind: 'choice',
			choices,
			choiceAnswer: c.correct,
			stepsMd: [
				'Bei Ionenbindungen muss die Summe der Ionenladungen null ergeben (Ladungsausgleich).',
				`Ladungsausgleich: ${c.expl}.`,
				`Damit lautet die Verhältnisformel ${c.correct}.`
			],
			solutionSummaryMd: `Verhältnisformel: **${c.correct}**`
		};
	}

	const cases = [
		{ pct: 75, m1: 35, m2: 37 },
		{ pct: 80, m1: 16, m2: 18 },
		{ pct: 90, m1: 20, m2: 22 },
		{ pct: 60, m1: 10, m2: 12 },
		{ pct: 50, m1: 6, m2: 8 },
		{ pct: 70, m1: 63, m2: 65 },
		{ pct: 25, m1: 35, m2: 37 },
		{ pct: 95, m1: 12, m2: 13 }
	];
	const c = pick(rng, cases);
	const p1 = roundTo(c.pct / 100, 2);
	const p2 = roundTo(1 - c.pct / 100, 2);
	const ans = roundTo(p1 * c.m1 + p2 * c.m2, 2);
	return {
		id,
		family: 'chemie-atom',
		subjectSlug: 'chemie',
		difficulty: diff,
		title: 'Mittlere Atommasse aus Isotopen',
		promptMd: `Ein Element besteht zu ${c.pct} % aus dem Isotop mit der Masse ${c.m1} u und zu ${100 - c.pct} % aus dem Isotop mit der Masse ${c.m2} u. Berechne die mittlere Atommasse in u (2 Dezimalstellen).`,
		answerKind: 'numeric',
		unit: 'u',
		numericAnswer: ans,
		tolerance: 0.05,
		stepsMd: [
			`Mittlere Atommasse: $M = \\frac{${c.pct}}{100} \\cdot ${c.m1} + \\frac{${100 - c.pct}}{100} \\cdot ${c.m2}$.`,
			`$M = ${p1} \\cdot ${c.m1} + ${p2} \\cdot ${c.m2} = ${ans}$.`
		],
		solutionSummaryMd: `$M \\approx ${ans}\\,\\text{u}$`
	};
}

export function genChemieGleichgewicht(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('cgl', rng);

	if (diff === 'basis') {
		const variant = pick(rng, ['rate', 'catalyst', 'exo-endotherm'] as const);

		if (variant === 'rate') {
			const cases = [
				{ dc: 0.2, dt: 10 },
				{ dc: 0.4, dt: 20 },
				{ dc: 0.1, dt: 5 },
				{ dc: 0.3, dt: 10 },
				{ dc: 0.5, dt: 10 },
				{ dc: 0.6, dt: 20 },
				{ dc: 0.5, dt: 25 },
				{ dc: 0.4, dt: 5 },
				{ dc: 0.6, dt: 10 }
			];
			const c = pick(rng, cases);
			const ans = roundTo(c.dc / c.dt, 3);
			return {
				id,
				family: 'chemie-gleichgewicht',
				subjectSlug: 'chemie',
				difficulty: diff,
				title: 'Mittlere Reaktionsgeschwindigkeit',
				promptMd: `Bei einer Reaktion sinkt die Konzentration eines Edukts in $\\Delta t = ${c.dt}\\,\\text{s}$ um $\\Delta c = ${c.dc}\\,\\text{mol/L}$. Berechne die mittlere Reaktionsgeschwindigkeit $v$ in mol/(L·s).`,
				answerKind: 'numeric',
				unit: 'mol/(L·s)',
				numericAnswer: ans,
				tolerance: 0.005,
				stepsMd: [
					`$v = \\frac{\\Delta c}{\\Delta t} = \\frac{${c.dc}}{${c.dt}} = ${ans}\\,\\text{mol/(L}\\cdot\\text{s)}$.`
				],
				solutionSummaryMd: `$v = ${ans}\\,\\text{mol/(L}\\cdot\\text{s)}$`
			};
		}

		if (variant === 'catalyst') {
			const correct =
				'Er senkt die Aktivierungsenergie und beschleunigt die Reaktion, ohne die Lage des Gleichgewichts zu verändern.';
			const choices = shuffle(rng, [
				correct,
				'Er erhöht die Aktivierungsenergie und verlangsamt die Reaktion.',
				'Er verschiebt das Gleichgewicht vollständig auf die Produktseite.',
				'Er erhöht die Reaktionsenthalpie ΔH der Reaktion.'
			]);
			return {
				id,
				family: 'chemie-gleichgewicht',
				subjectSlug: 'chemie',
				difficulty: diff,
				title: 'Wirkung eines Katalysators',
				promptMd: 'Wie wirkt ein Katalysator auf eine chemische Reaktion?',
				answerKind: 'choice',
				choices,
				choiceAnswer: correct,
				stepsMd: [
					'Ein Katalysator ermöglicht einen Reaktionsweg mit niedrigerer Aktivierungsenergie.',
					'Er wird bei der Reaktion nicht verbraucht und verändert weder ΔH noch die Gleichgewichtskonstante.'
				],
				solutionSummaryMd:
					'Katalysator: senkt die Aktivierungsenergie, verschiebt das Gleichgewicht nicht.'
			};
		}

		const cases = [
			{
				reaction: 'Verbrennung von Methan',
				dh: -890,
				type: 'exotherm',
				note: 'Eine negative Reaktionsenthalpie bedeutet, dass Energie an die Umgebung abgegeben wird.'
			},
			{
				reaction: 'Photosynthese',
				dh: 2870,
				type: 'endotherm',
				note: 'Eine positive Reaktionsenthalpie bedeutet, dass Energie aufgenommen wird.'
			},
			{
				reaction: 'Neutralisation einer starken Säure mit einer starken Base',
				dh: -57,
				type: 'exotherm',
				note: 'Die frei werdende Neutralisationswärme zeigt eine exotherme Reaktion an.'
			},
			{
				reaction: 'Zersetzung von Calciumcarbonat (Kalkbrennen)',
				dh: 178,
				type: 'endotherm',
				note: 'Kalkbrennen benötigt eine kontinuierliche Energiezufuhr und ist daher endotherm.'
			},
			{
				reaction: 'Kondensation von Wasserdampf zu Wasser',
				dh: -44,
				type: 'exotherm',
				note: 'Beim Kondensieren wird Energie als Wärme an die Umgebung abgegeben.'
			},
			{
				reaction: 'Schmelzen von Eis',
				dh: 6,
				type: 'endotherm',
				note: 'Zum Schmelzen von Eis muss Energie zugeführt werden.'
			}
		];
		const c = pick(rng, cases);
		const choices = shuffle(rng, [
			'Exotherm: Energie wird an die Umgebung abgegeben',
			'Endotherm: Energie wird aus der Umgebung aufgenommen',
			'Exotherm, weil ΔH positiv ist',
			'Endotherm, weil ΔH negativ ist'
		]);
		const correct =
			c.type === 'exotherm'
				? 'Exotherm: Energie wird an die Umgebung abgegeben'
				: 'Endotherm: Energie wird aus der Umgebung aufgenommen';
		return {
			id,
			family: 'chemie-gleichgewicht',
			subjectSlug: 'chemie',
			difficulty: diff,
			title: 'Exotherm oder endotherm?',
			promptMd: `Bei der ${c.reaction} gilt $\\Delta H = ${c.dh}\\,\\text{kJ/mol}$. Ist die Reaktion exotherm oder endotherm?`,
			answerKind: 'choice',
			choices,
			choiceAnswer: correct,
			stepsMd: [
				c.note,
				`Da ΔH ${c.dh < 0 ? 'negativ' : 'positiv'} ist, ist die Reaktion ${c.type}.`
			],
			solutionSummaryMd: `Reaktionstyp: **${c.type}**`
		};
	}

	if (diff === 'pruefung') {
		const variant = pick(rng, ['kc', 'le-chatelier', 'kc-missing'] as const);

		if (variant === 'kc') {
			const cases = [
				{ a: 0.2, b: 0.5, c: 0.1 },
				{ a: 0.1, b: 0.4, c: 0.2 },
				{ a: 0.25, b: 0.4, c: 0.3 },
				{ a: 0.5, b: 0.2, c: 0.4 },
				{ a: 0.1, b: 0.5, c: 0.25 },
				{ a: 0.2, b: 0.25, c: 0.15 },
				{ a: 0.4, b: 0.5, c: 0.2 }
			];
			const c = pick(rng, cases);
			const ans = roundTo(c.c / (c.a * c.b), 2);
			return {
				id,
				family: 'chemie-gleichgewicht',
				subjectSlug: 'chemie',
				difficulty: diff,
				title: 'Gleichgewichtskonstante Kc berechnen',
				promptMd: `Für die Reaktion $\\text{A} + \\text{B} \\rightleftharpoons \\text{C}$ sind im Gleichgewicht $[\\text{A}] = ${c.a}\\,\\text{mol/L}$, $[\\text{B}] = ${c.b}\\,\\text{mol/L}$ und $[\\text{C}] = ${c.c}\\,\\text{mol/L}$. Berechne $K_c$.`,
				answerKind: 'numeric',
				numericAnswer: ans,
				tolerance: 0.02,
				stepsMd: [
					'Massenwirkungsgesetz: $K_c = \\frac{[\\text{C}]}{[\\text{A}] \\cdot [\\text{B}]}$.',
					`$K_c = \\frac{${c.c}}{${c.a} \\cdot ${c.b}} = ${ans}$.`
				],
				solutionSummaryMd: `$K_c = ${ans}$`
			};
		}

		if (variant === 'le-chatelier') {
			const cases = [
				{
					reaction: '\\text{N}_2 + 3\\,\\text{H}_2 \\rightleftharpoons 2\\,\\text{NH}_3',
					dh: 'ΔH < 0 (exotherm)',
					disturbance: 'die Temperatur erhöht wird',
					dir: 'Nach links (Richtung Edukte)',
					note: 'Bei Temperaturerhöhung wird die endotherme Rückreaktion begünstigt.'
				},
				{
					reaction: '\\text{N}_2 + 3\\,\\text{H}_2 \\rightleftharpoons 2\\,\\text{NH}_3',
					dh: 'ΔH < 0 (exotherm)',
					disturbance: 'der Druck erhöht wird',
					dir: 'Nach rechts (Richtung Produkte)',
					note: 'Druckerhöhung begünstigt die Seite mit weniger Gasmolekülen (4 → 2).'
				},
				{
					reaction: '\\text{N}_2 + 3\\,\\text{H}_2 \\rightleftharpoons 2\\,\\text{NH}_3',
					dh: 'ΔH < 0 (exotherm)',
					disturbance: 'NH₃ entfernt wird',
					dir: 'Nach rechts (Richtung Produkte)',
					note: 'Das Entfernen eines Produkts verschiebt das Gleichgewicht zur Produktseite.'
				},
				{
					reaction: '2\\,\\text{NO}_2 \\rightleftharpoons \\text{N}_2\\text{O}_4',
					dh: 'ΔH < 0 (exotherm)',
					disturbance: 'die Temperatur erhöht wird',
					dir: 'Nach links (Richtung Edukte)',
					note: 'Die Rückreaktion zu NO₂ ist endotherm und wird bei Erwärmung begünstigt.'
				},
				{
					reaction: '2\\,\\text{NO}_2 \\rightleftharpoons \\text{N}_2\\text{O}_4',
					dh: 'ΔH < 0 (exotherm)',
					disturbance: 'der Druck erhöht wird',
					dir: 'Nach rechts (Richtung Produkte)',
					note: 'Druckerhöhung begünstigt die Seite mit weniger Gasmolekülen (2 → 1).'
				},
				{
					reaction:
						'\\text{CaCO}_3\\text{(s)} \\rightleftharpoons \\text{CaO}\\text{(s)} + \\text{CO}_2\\text{(g)}',
					dh: 'ΔH > 0 (endotherm)',
					disturbance: 'die Temperatur erhöht wird',
					dir: 'Nach rechts (Richtung Produkte)',
					note: 'Die endotherme Hinreaktion wird durch Temperaturerhöhung begünstigt.'
				},
				{
					reaction:
						'\\text{CaCO}_3\\text{(s)} \\rightleftharpoons \\text{CaO}\\text{(s)} + \\text{CO}_2\\text{(g)}',
					dh: 'ΔH > 0 (endotherm)',
					disturbance: 'CO₂ zugefügt wird',
					dir: 'Nach links (Richtung Edukte)',
					note: 'Zugefügtes CO₂ verschiebt das Gleichgewicht in die Rückrichtung.'
				},
				{
					reaction: '\\text{N}_2\\text{O}_4 \\rightleftharpoons 2\\,\\text{NO}_2',
					dh: 'ΔH > 0 (endotherm)',
					disturbance: 'die Temperatur gesenkt wird',
					dir: 'Nach links (Richtung Edukte)',
					note: 'Temperatursenkung begünstigt die exotherme Rückreaktion zu N₂O₄.'
				},
				{
					reaction: '\\text{N}_2\\text{O}_4 \\rightleftharpoons 2\\,\\text{NO}_2',
					dh: 'ΔH > 0 (endotherm)',
					disturbance: 'der Druck erhöht wird',
					dir: 'Nach links (Richtung Edukte)',
					note: 'Druckerhöhung begünstigt die Seite mit weniger Gasmolekülen (1 → 2, also links).'
				}
			];
			const c = pick(rng, cases);
			const choices = shuffle(rng, [
				'Nach rechts (Richtung Produkte)',
				'Nach links (Richtung Edukte)',
				'Keine Verschiebung',
				'Die Reaktion kommt zum Stillstand'
			]);
			return {
				id,
				family: 'chemie-gleichgewicht',
				subjectSlug: 'chemie',
				difficulty: diff,
				title: 'Le Chatelier: Gleichgewichtsverschiebung',
				promptMd: `Betrachte das Gleichgewicht $${c.reaction}$ (${c.dh}). Wie verschiebt sich das Gleichgewicht, wenn ${c.disturbance}?`,
				answerKind: 'choice',
				choices,
				choiceAnswer: c.dir,
				stepsMd: [
					'Prinzip von Le Chatelier: Das System reagiert auf eine Störung, indem es ihr entgegenwirkt.',
					c.note
				],
				solutionSummaryMd: `Verschiebung: **${c.dir}**`
			};
		}

		const cases = [
			{ K: 4, a: 0.5, b: 0.2 },
			{ K: 5, a: 0.2, b: 0.3 },
			{ K: 2, a: 0.4, b: 0.25 },
			{ K: 10, a: 0.1, b: 0.2 },
			{ K: 2.5, a: 0.2, b: 0.4 },
			{ K: 6, a: 0.25, b: 0.2 },
			{ K: 5, a: 0.1, b: 0.4 }
		];
		const c = pick(rng, cases);
		const ans = roundTo(c.K * c.a * c.b, 2);
		return {
			id,
			family: 'chemie-gleichgewicht',
			subjectSlug: 'chemie',
			difficulty: diff,
			title: 'Gleichgewichtskonstante: fehlende Konzentration',
			promptMd: `Für die Reaktion $\\text{A} + \\text{B} \\rightleftharpoons \\text{C}$ hat die Gleichgewichtskonstante den Wert $K_c = ${c.K}$. Im Gleichgewicht sind $[\\text{A}] = ${c.a}\\,\\text{mol/L}$ und $[\\text{B}] = ${c.b}\\,\\text{mol/L}$. Berechne $[\\text{C}]$ in mol/L.`,
			answerKind: 'numeric',
			unit: 'mol/L',
			numericAnswer: ans,
			tolerance: 0.02,
			stepsMd: [
				'Massenwirkungsgesetz: $K_c = \\frac{[\\text{C}]}{[\\text{A}] \\cdot [\\text{B}]} \\implies [\\text{C}] = K_c \\cdot [\\text{A}] \\cdot [\\text{B}]$.',
				`$[\\text{C}] = ${c.K} \\cdot ${c.a} \\cdot ${c.b} = ${ans}\\,\\text{mol/L}$.`
			],
			solutionSummaryMd: `$[\\text{C}] = ${ans}\\,\\text{mol/L}$`
		};
	}

	const variant = pick(rng, ['half-life', 'enthalpy-profile', 'ice-kc'] as const);

	if (variant === 'half-life') {
		const k = pick(rng, [0.01, 0.02, 0.05, 0.1, 0.2]);
		const ans = roundTo(Math.LN2 / k, 1);
		return {
			id,
			family: 'chemie-gleichgewicht',
			subjectSlug: 'chemie',
			difficulty: diff,
			title: 'Halbwertszeit erster Ordnung',
			promptMd: `Eine Reaktion erster Ordnung hat die Geschwindigkeitskonstante $k = ${k}\\,\\text{s}^{-1}$. Berechne die Halbwertszeit $t_{1/2} = \\frac{\\ln 2}{k}$ in s (1 Dezimalstelle).`,
			answerKind: 'numeric',
			unit: 's',
			numericAnswer: ans,
			tolerance: 0.2,
			stepsMd: [`$t_{1/2} = \\frac{\\ln 2}{k} = \\frac{0.693}{${k}} \\approx ${ans}\\,\\text{s}$.`],
			solutionSummaryMd: `$t_{1/2} \\approx ${ans}\\,\\text{s}$`
		};
	}

	if (variant === 'enthalpy-profile') {
		const cases = [
			{ hin: 80, rueck: 30 },
			{ hin: 120, rueck: 45 },
			{ hin: 60, rueck: 85 },
			{ hin: 95, rueck: 140 },
			{ hin: 150, rueck: 60 },
			{ hin: 75, rueck: 110 },
			{ hin: 45, rueck: 20 },
			{ hin: 100, rueck: 160 }
		];
		const c = pick(rng, cases);
		const ans = c.hin - c.rueck;
		return {
			id,
			family: 'chemie-gleichgewicht',
			subjectSlug: 'chemie',
			difficulty: diff,
			title: 'Reaktionsenthalpie aus Aktivierungsenergien',
			promptMd: `Bei einer Reaktion beträgt die Aktivierungsenergie der Hinreaktion $E_{a,\\text{hin}} = ${c.hin}\\,\\text{kJ/mol}$ und die der Rückreaktion $E_{a,\\text{rück}} = ${c.rueck}\\,\\text{kJ/mol}$. Berechne die Reaktionsenthalpie $\\Delta H = E_{a,\\text{hin}} - E_{a,\\text{rück}}$ in kJ/mol (mit Vorzeichen).`,
			answerKind: 'numeric',
			unit: 'kJ/mol',
			numericAnswer: ans,
			tolerance: 0.01,
			stepsMd: [
				`$\\Delta H = E_{a,\\text{hin}} - E_{a,\\text{rück}} = ${c.hin} - ${c.rueck} = ${ans}\\,\\text{kJ/mol}$.`,
				`Das Vorzeichen zeigt: Die Reaktion ist ${ans < 0 ? 'exotherm' : 'endotherm'}.`
			],
			solutionSummaryMd: `$\\Delta H = ${ans}\\,\\text{kJ/mol}$`
		};
	}

	const cases = [
		{ c0: 1.0, aeq: 0.8 },
		{ c0: 2.0, aeq: 1.6 },
		{ c0: 1.0, aeq: 0.5 },
		{ c0: 0.5, aeq: 0.4 },
		{ c0: 1.0, aeq: 0.6 },
		{ c0: 2.0, aeq: 1.5 },
		{ c0: 0.8, aeq: 0.4 },
		{ c0: 1.5, aeq: 1.0 }
	];
	const c = pick(rng, cases);
	const b = roundTo(c.c0 - c.aeq, 2);
	const ans = roundTo(b / c.aeq, 2);
	return {
		id,
		family: 'chemie-gleichgewicht',
		subjectSlug: 'chemie',
		difficulty: diff,
		title: 'Gleichgewichtskonstante mit ICE-Schema',
		promptMd: `Für die Reaktion $\\text{A} \\rightleftharpoons \\text{B}$ startet man mit $[\\text{A}]_0 = ${c.c0}\\,\\text{mol/L}$ und ohne B. Im Gleichgewicht beträgt $[\\text{A}] = ${c.aeq}\\,\\text{mol/L}$. Berechne $K_c = \\frac{[\\text{B}]}{[\\text{A}]}$ (2 Dezimalstellen).`,
		answerKind: 'numeric',
		numericAnswer: ans,
		tolerance: 0.03,
		stepsMd: [
			`Im Gleichgewicht gilt $[\\text{B}] = [\\text{A}]_0 - [\\text{A}] = ${c.c0} - ${c.aeq} = ${b}\\,\\text{mol/L}$.`,
			`$K_c = \\frac{${b}}{${c.aeq}} \\approx ${ans}$.`
		],
		solutionSummaryMd: `$K_c \\approx ${ans}$`
	};
}

export function genChemieOrganik(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('cor', rng);

	if (diff === 'basis') {
		const variant = pick(rng, ['functional-group', 'isomer-pair', 'reaction-type'] as const);

		if (variant === 'functional-group') {
			const cases = [
				{
					desc: 'die Hydroxylgruppe –OH',
					answer: 'Alkohol',
					wrong: ['Aldehyd', 'Keton', 'Carbonsäure']
				},
				{
					desc: 'die Carboxylgruppe –COOH',
					answer: 'Carbonsäure',
					wrong: ['Alkohol', 'Ester', 'Amin']
				},
				{
					desc: 'die endständige Carbonylgruppe –CHO',
					answer: 'Aldehyd',
					wrong: ['Keton', 'Carbonsäure', 'Alkohol']
				},
				{
					desc: 'die Carbonylgruppe C=O im Inneren der Kette',
					answer: 'Keton',
					wrong: ['Aldehyd', 'Carbonsäure', 'Alkohol']
				},
				{
					desc: 'die Estergruppe –COO–',
					answer: 'Ester',
					wrong: ['Carbonsäure', 'Alkohol', 'Amin']
				},
				{
					desc: 'die Aminogruppe –NH₂',
					answer: 'Amin',
					wrong: ['Carbonsäure', 'Alkohol', 'Ester']
				},
				{
					desc: 'eine C=C-Doppelbindung',
					answer: 'Alken',
					wrong: ['Alkan', 'Alkin', 'Alkohol']
				},
				{
					desc: 'eine C≡C-Dreifachbindung',
					answer: 'Alkin',
					wrong: ['Alken', 'Alkan', 'Aromat']
				}
			];
			const c = pick(rng, cases);
			const choices = shuffle(rng, [c.answer, ...c.wrong]);
			return {
				id,
				family: 'chemie-organik',
				subjectSlug: 'chemie',
				difficulty: diff,
				title: 'Funktionelle Gruppe und Stoffklasse',
				promptMd: `Welche Stoffklasse ist durch ${c.desc} gekennzeichnet?`,
				answerKind: 'choice',
				choices,
				choiceAnswer: c.answer,
				stepsMd: [
					'Die funktionelle Gruppe bestimmt die Stoffklasse und die typischen Reaktionen einer Verbindung.',
					`Für ${c.desc} ist die passende Klasse: ${c.answer}.`
				],
				solutionSummaryMd: `Stoffklasse: **${c.answer}**`
			};
		}

		if (variant === 'isomer-pair') {
			const cases = [
				{
					pair: 'Ethanol (C₂H₆O) und Dimethylether (C₂H₆O)',
					correct: 'Konstitutionsisomere'
				},
				{ pair: 'Butan und 2-Methylpropan (beide C₄H₁₀)', correct: 'Konstitutionsisomere' },
				{ pair: 'Glucose und Fructose (beide C₆H₁₂O₆)', correct: 'Konstitutionsisomere' },
				{ pair: '1-Buten und 2-Buten', correct: 'Konstitutionsisomere' },
				{ pair: 'Methan (CH₄) und Ethan (C₂H₆)', correct: 'Homologe Verbindungen' },
				{ pair: 'Ethen (C₂H₄) und Propen (C₃H₆)', correct: 'Homologe Verbindungen' },
				{ pair: 'cis-2-Buten und trans-2-Buten', correct: 'Cis-trans-Isomere' }
			];
			const c = pick(rng, cases);
			const choices = shuffle(rng, [
				'Konstitutionsisomere',
				'Homologe Verbindungen',
				'Cis-trans-Isomere',
				'Identische Verbindungen'
			]);
			return {
				id,
				family: 'chemie-organik',
				subjectSlug: 'chemie',
				difficulty: diff,
				title: 'Isomerie einordnen',
				promptMd: `Wie bezeichnet man das Verhältnis zwischen ${c.pair}?`,
				answerKind: 'choice',
				choices,
				choiceAnswer: c.correct,
				stepsMd: [
					'Isomere haben dieselbe Summenformel, aber unterschiedliche Struktur bzw. räumliche Anordnung.',
					`Bei ${c.pair} liegt vor: ${c.correct}.`
				],
				solutionSummaryMd: `Beziehung: **${c.correct}**`
			};
		}

		const cases = [
			{
				reaction: 'Ethen + Wasser → Ethanol',
				correct: 'Addition',
				note: 'Eine Doppelbindung wird geöffnet; Wasser lagert sich an.'
			},
			{
				reaction: 'Ethen + Br₂ → 1,2-Dibromethan',
				correct: 'Addition',
				note: 'Eine Doppelbindung wird geöffnet; Brom wird an beiden Kohlenstoffen gebunden.'
			},
			{
				reaction: 'Ethen + HCl → Chlorethan',
				correct: 'Addition',
				note: 'HCl addiert sich an die C=C-Doppelbindung.'
			},
			{
				reaction: 'Methan + Cl₂ → Chlormethan + HCl',
				correct: 'Substitution',
				note: 'Ein Wasserstoffatom wird durch ein Chloratom ersetzt.'
			},
			{
				reaction: 'Bromethan + NaOH → Ethanol + NaBr',
				correct: 'Substitution',
				note: 'Die Hydroxidgruppe ersetzt das Bromidion.'
			},
			{
				reaction: 'Ethanol → Ethen + Wasser',
				correct: 'Eliminierung',
				note: 'Wasser wird abgespalten und es entsteht eine Doppelbindung.'
			},
			{
				reaction: '1,2-Dibromethan → Ethen + Br₂',
				correct: 'Eliminierung',
				note: 'Brom wird abgespalten und es entsteht eine C=C-Doppelbindung.'
			},
			{
				reaction: 'Ethansäure + Ethanol → Ethylethanoat + Wasser',
				correct: 'Veresterung',
				note: 'Carbonsäure und Alkohol reagieren unter Wasserabspaltung zu einem Ester.'
			},
			{
				reaction: 'Propansäure + Methanol → Methylpropanoat + Wasser',
				correct: 'Veresterung',
				note: 'Carbonsäure und Alkohol bilden unter Wasserabspaltung einen Ester.'
			}
		];
		const c = pick(rng, cases);
		const choices = shuffle(rng, ['Addition', 'Substitution', 'Eliminierung', 'Veresterung']);
		return {
			id,
			family: 'chemie-organik',
			subjectSlug: 'chemie',
			difficulty: diff,
			title: 'Organische Reaktionstypen',
			promptMd: `Welcher Reaktionstyp liegt bei folgender Umsetzung vor: ${c.reaction}?`,
			answerKind: 'choice',
			choices,
			choiceAnswer: c.correct,
			stepsMd: [c.note, `Damit handelt es sich um eine ${c.correct}.`],
			solutionSummaryMd: `Reaktionstyp: **${c.correct}**`
		};
	}

	if (diff === 'pruefung') {
		const variant = pick(rng, ['ester', 'markovnikov', 'polymer'] as const);

		if (variant === 'ester') {
			const acids = [
				{ name: 'Ethansäure', alkanoat: 'ethanoat' },
				{ name: 'Propansäure', alkanoat: 'propanoat' },
				{ name: 'Butansäure', alkanoat: 'butanoat' },
				{ name: 'Methansäure', alkanoat: 'methanoat' }
			];
			const alcohols = [
				{ name: 'Methanol', alkyl: 'Methyl' },
				{ name: 'Ethanol', alkyl: 'Ethyl' },
				{ name: 'Propan-1-ol', alkyl: 'Propyl' }
			];
			const acid = pick(rng, acids);
			const alcohol = pick(rng, alcohols);
			const correct = `${alcohol.alkyl}${acid.alkanoat}`;
			const wrongAcid = pick(
				rng,
				acids.filter((a) => a.alkanoat !== acid.alkanoat)
			);
			const wrongAlcohol = pick(
				rng,
				alcohols.filter((a) => a.alkyl !== alcohol.alkyl)
			);
			const wrongAcid2 = pick(
				rng,
				acids.filter((a) => a.alkanoat !== acid.alkanoat && a.alkanoat !== wrongAcid.alkanoat)
			);
			const choices = shuffle(rng, [
				correct,
				`${alcohol.alkyl}${wrongAcid.alkanoat}`,
				`${wrongAlcohol.alkyl}${acid.alkanoat}`,
				`${wrongAlcohol.alkyl}${wrongAcid2.alkanoat}`
			]);
			return {
				id,
				family: 'chemie-organik',
				subjectSlug: 'chemie',
				difficulty: diff,
				title: 'Veresterung: Ester benennen',
				promptMd: `Bei der Veresterung von ${acid.name} mit ${alcohol.name} entsteht welcher Ester (systematischer Name)?`,
				answerKind: 'choice',
				choices,
				choiceAnswer: correct,
				stepsMd: [
					'Carbonsäure + Alkohol → Ester + Wasser.',
					`Der Alkohol liefert den Alkylrest (${alcohol.alkyl}-), die Säure das Alkanoat (${acid.alkanoat}) → ${correct}.`
				],
				solutionSummaryMd: `Ester: **${correct}**`
			};
		}

		if (variant === 'markovnikov') {
			const cases = [
				{
					alkene: 'Propen',
					reagent: 'HCl',
					correct: '2-Chlorpropan',
					wrong: ['1-Chlorpropan', '1,2-Dichlorpropan', 'Propan-2-ol'],
					note: 'HCl addiert sich nach der Markownikow-Regel: H an das C-Atom mit mehr H-Atomen, Cl an das innere C-Atom.'
				},
				{
					alkene: 'Propen',
					reagent: 'H₂O (sauer katalysiert)',
					correct: 'Propan-2-ol',
					wrong: ['Propan-1-ol', 'Propanal', 'Propanon'],
					note: 'Bei der säurekatalysierten Hydratisierung entsteht überwiegend das sekundäre Alkoholprodukt am mittleren C-Atom.'
				},
				{
					alkene: '1-Buten',
					reagent: 'HCl',
					correct: '2-Chlorbutan',
					wrong: ['1-Chlorbutan', 'Butan', '2-Buten'],
					note: 'Das Chloridion bindet nach der Markownikow-Regel am stärker substituierten C-Atom (C2).'
				},
				{
					alkene: '1-Buten',
					reagent: 'H₂O (sauer katalysiert)',
					correct: 'Butan-2-ol',
					wrong: ['Butan-1-ol', 'Butanal', 'Butanon'],
					note: 'Die OH-Gruppe gelangt an das innere C-Atom; es entsteht Butan-2-ol.'
				},
				{
					alkene: '2-Methylpropen',
					reagent: 'H₂O (sauer katalysiert)',
					correct: '2-Methylpropan-2-ol',
					wrong: ['2-Methylpropan-1-ol', '2-Methylpropanal', '2-Methylpropan'],
					note: 'Das Carbokation am tertiären C-Atom ist besonders stabil; das Hauptprodukt ist der tertiäre Alkohol.'
				},
				{
					alkene: 'Ethen',
					reagent: 'H₂O (sauer katalysiert)',
					correct: 'Ethanol',
					wrong: ['Ethenol', 'Ethanal', 'Essigsäure'],
					note: 'Ethen ist symmetrisch; die Wasseraddition führt eindeutig zu Ethanol.'
				}
			];
			const c = pick(rng, cases);
			const choices = shuffle(rng, [c.correct, ...c.wrong]);
			return {
				id,
				family: 'chemie-organik',
				subjectSlug: 'chemie',
				difficulty: diff,
				title: 'Addition an Alkene (Markownikow)',
				promptMd: `Bei der Addition von ${c.reagent} an ${c.alkene} entsteht nach der Markownikow-Regel überwiegend welches Produkt?`,
				answerKind: 'choice',
				choices,
				choiceAnswer: c.correct,
				stepsMd: [c.note, `Hauptprodukt: ${c.correct}.`],
				solutionSummaryMd: `Hauptprodukt: **${c.correct}**`
			};
		}

		const cases = [
			{
				polymer: 'Polyethylen (PE)',
				correct: 'Ethen',
				wrong: ['Propen', 'Ethenol', 'Ethansäure']
			},
			{
				polymer: 'Polypropylen (PP)',
				correct: 'Propen',
				wrong: ['Ethen', 'Propan', 'Propansäure']
			},
			{
				polymer: 'Polyvinylchlorid (PVC)',
				correct: 'Chlorethen (Vinylchlorid)',
				wrong: ['Chlorethan', 'Ethen', '1,2-Dichlorethan']
			},
			{
				polymer: 'Polystyrol (PS)',
				correct: 'Styrol',
				wrong: ['Benzol', 'Ethen', 'Phenol']
			}
		];
		const c = pick(rng, cases);
		const choices = shuffle(rng, [c.correct, ...c.wrong]);
		return {
			id,
			family: 'chemie-organik',
			subjectSlug: 'chemie',
			difficulty: diff,
			title: 'Kunststoffe: Monomer erkennen',
			promptMd: `Aus welchem Monomer wird ${c.polymer} durch Additionspolymerisation hergestellt?`,
			answerKind: 'choice',
			choices,
			choiceAnswer: c.correct,
			stepsMd: [
				'Bei der Additionspolymerisation werden C=C-Doppelbindungen geöffnet und die Monomere zu langen Ketten verknüpft.',
				`Für ${c.polymer} ist das Monomer ${c.correct}.`
			],
			solutionSummaryMd: `Monomer: **${c.correct}**`
		};
	}

	const variant = pick(rng, ['biomolecule', 'peptide', 'saponification'] as const);

	if (variant === 'biomolecule') {
		const cases = [
			{
				q: 'Proteine',
				answer: 'Aminosäuren',
				wrong: ['Monosaccharide', 'Fettsäuren und Glycerin', 'Nukleotide'],
				note: 'Proteine sind Ketten aus Aminosäuren, die durch Peptidbindungen verknüpft sind.'
			},
			{
				q: 'Stärke',
				answer: 'Glucose (α-D-Glucose)',
				wrong: ['Aminosäuren', 'Fettsäuren und Glycerin', 'Nukleotide'],
				note: 'Stärke ist ein Polysaccharid aus α-D-Glucose-Einheiten.'
			},
			{
				q: 'Cellulose',
				answer: 'Glucose (β-D-Glucose)',
				wrong: ['Aminosäuren', 'Fettsäuren und Glycerin', 'Nukleotide'],
				note: 'Cellulose besteht aus β-D-Glucose-Einheiten, die lineare Faserketten bilden.'
			},
			{
				q: 'Fette (Triglyceride)',
				answer: 'Glycerin und Fettsäuren',
				wrong: ['Aminosäuren', 'Monosaccharide', 'Nukleotide'],
				note: 'Ein Triglycerid ist ein Triester aus Glycerin und drei Fettsäuren.'
			},
			{
				q: 'DNA',
				answer: 'Nukleotide (Desoxyribonukleotide)',
				wrong: ['Aminosäuren', 'Monosaccharide', 'Fettsäuren'],
				note: 'DNA ist ein Polymer aus Desoxyribonukleotiden mit den Basen A, T, G und C.'
			},
			{
				q: 'Saccharose (Rohrzucker)',
				answer: 'Glucose und Fructose',
				wrong: ['Aminosäuren', 'Fettsäuren und Glycerin', 'Nukleotide'],
				note: 'Saccharose ist ein Disaccharid aus Glucose und Fructose.'
			}
		];
		const c = pick(rng, cases);
		const choices = shuffle(rng, [c.answer, ...c.wrong]);
		return {
			id,
			family: 'chemie-organik',
			subjectSlug: 'chemie',
			difficulty: diff,
			title: 'Biomoleküle: Bausteine',
			promptMd: `Aus welchen Bausteinen sind ${c.q} aufgebaut?`,
			answerKind: 'choice',
			choices,
			choiceAnswer: c.answer,
			stepsMd: [c.note, `Passende Bausteine: ${c.answer}.`],
			solutionSummaryMd: `Bausteine: **${c.answer}**`
		};
	}

	if (variant === 'peptide') {
		const n = pick(rng, [3, 4, 5, 6, 8, 10, 12]);
		const ans = n - 1;
		return {
			id,
			family: 'chemie-organik',
			subjectSlug: 'chemie',
			difficulty: diff,
			title: 'Peptidbindungen bei der Kondensation',
			promptMd: `Bei der Kondensation von ${n} Aminosäuren zu einer linearen Peptidkette entstehen wie viele Peptidbindungen (und wie viele Wassermoleküle)?`,
			answerKind: 'numeric',
			numericAnswer: ans,
			tolerance: 0.01,
			stepsMd: [
				'Jede Verknüpfung zwischen zwei Aminosäuren bildet eine Peptidbindung unter Abspaltung eines Wassermoleküls.',
				`Für ${n} Aminosäuren gibt es $n - 1 = ${ans}$ Verknüpfungen.`
			],
			solutionSummaryMd: `Peptidbindungen: ${ans}`
		};
	}

	const correct = 'Glycerin und Natriumsalze der Fettsäuren (Seifen)';
	const choices = shuffle(rng, [
		correct,
		'Glycerin und freie Fettsäuren',
		'Fettsäuren und Natriumhydroxid',
		'Aminosäuren und Glucose'
	]);
	return {
		id,
		family: 'chemie-organik',
		subjectSlug: 'chemie',
		difficulty: diff,
		title: 'Verseifung von Fetten',
		promptMd:
			'Welche Produkte entstehen bei der alkalischen Verseifung eines Fetts (Triglycerids) mit Natronlauge?',
		answerKind: 'choice',
		choices,
		choiceAnswer: correct,
		stepsMd: [
			'Verseifung ist die alkalische Hydrolyse von Estern.',
			'Ein Triglycerid wird in Glycerin und drei Fettsäuren gespalten; die Fettsäuren reagieren mit NaOH sofort zu Fettsäuresalzen (Seifen).'
		],
		solutionSummaryMd: `Produkte: **${correct}**`
	};
}
