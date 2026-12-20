import {
	pick,
	randInt,
	roundTo,
	shuffle,
	type DrillDifficulty,
	type DrillQuestion,
	type PedigreeNode,
	type Rng
} from './types';

function makeId(prefix: string, rng: Rng): string {
	return `${prefix}-${Math.floor(rng() * 1e6)}`;
}

const SUBSTANCES = [
	{ name: 'NaCl', M: 58.44 },
	{ name: 'H₂O', M: 18.02 },
	{ name: 'CO₂', M: 44.01 },
	{ name: 'CaCO₃', M: 100.09 }
];

export function genChemieStoech(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('cst', rng);

	if (diff === 'basis') {
		const variant = pick(rng, ['mol-aus-masse', 'masse-aus-mol', 'molare-masse'] as const);

		if (variant === 'mol-aus-masse') {
			const sub = pick(rng, SUBSTANCES);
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

		if (variant === 'masse-aus-mol') {
			const sub = pick(rng, SUBSTANCES);
			const n = pick(rng, [0.25, 0.5, 1, 2]);
			const m = roundTo(n * sub.M, 2);
			return {
				id,
				family: 'chemie-stoech',
				subjectSlug: 'chemie',
				difficulty: diff,
				title: 'Masse aus Stoffmenge',
				promptMd: `Welche Masse $m$ (in g) haben $n = ${n}\\,\\text{mol}$ ${sub.name} ($M = ${sub.M}\\,\\text{g/mol}$, 2 Dezimalstellen)?`,
				answerKind: 'numeric',
				unit: 'g',
				numericAnswer: m,
				tolerance: 0.2,
				stepsMd: [`$m = n \\cdot M = ${n} \\cdot ${sub.M} = ${m}\\,\\text{g}$.`],
				solutionSummaryMd: `$$m = ${m}\\,\\text{g}$$`
			};
		}

		const sub = pick(rng, SUBSTANCES);
		const n = pick(rng, [0.25, 0.5, 1, 2]);
		const m = roundTo(n * sub.M, 2);
		return {
			id,
			family: 'chemie-stoech',
			subjectSlug: 'chemie',
			difficulty: diff,
			title: 'Molare Masse bestimmen',
			promptMd: `Eine Stoffportion der Masse $m = ${m}\\,\\text{g}$ enthält $n = ${n}\\,\\text{mol}$. Berechne die molare Masse $M$ in g/mol.`,
			answerKind: 'numeric',
			unit: 'g/mol',
			numericAnswer: sub.M,
			tolerance: 0.2,
			stepsMd: [`$M = \\frac{m}{n} = \\frac{${m}}{${n}} = ${sub.M}\\,\\text{g/mol}$.`],
			solutionSummaryMd: `$$M = ${sub.M}\\,\\text{g/mol}$$`
		};
	}

	if (diff === 'pruefung') {
		const variant = pick(rng, ['konzentration', 'verduennung', 'gasvolumen'] as const);

		if (variant === 'konzentration') {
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

		if (variant === 'verduennung') {
			const combo = pick(rng, [
				{ c1: 0.5, v1: 100, v2: 500 },
				{ c1: 1.0, v1: 50, v2: 250 },
				{ c1: 2.0, v1: 100, v2: 400 },
				{ c1: 0.2, v1: 250, v2: 1000 },
				{ c1: 0.5, v1: 200, v2: 1000 },
				{ c1: 1.0, v1: 100, v2: 500 }
			]);
			const c2 = roundTo((combo.c1 * combo.v1) / combo.v2, 2);
			return {
				id,
				family: 'chemie-stoech',
				subjectSlug: 'chemie',
				difficulty: diff,
				title: 'Verdünnung einer Lösung',
				promptMd: `Es werden $V_1 = ${combo.v1}\\,\\text{mL}$ einer Lösung mit $c_1 = ${combo.c1}\\,\\text{mol/L}$ mit Wasser auf $V_2 = ${combo.v2}\\,\\text{mL}$ verdünnt. Berechne die neue Konzentration $c_2$ in mol/L.`,
				answerKind: 'numeric',
				unit: 'mol/L',
				numericAnswer: c2,
				tolerance: 0.02,
				stepsMd: [
					`Stoffmenge bleibt gleich: $c_1 V_1 = c_2 V_2$.`,
					`$c_2 = \\frac{${combo.c1} \\cdot ${combo.v1}}{${combo.v2}} = ${c2}\\,\\text{mol/L}$.`
				],
				solutionSummaryMd: `$$c_2 = ${c2}\\,\\text{mol/L}$$`
			};
		}

		const n = pick(rng, [0.5, 1, 2, 3]);
		const V = roundTo(n * 22.4, 1);
		return {
			id,
			family: 'chemie-stoech',
			subjectSlug: 'chemie',
			difficulty: diff,
			title: 'Molvolumen bei Normbedingungen',
			promptMd: `Welches Volumen $V$ (in L) nehmen $n = ${n}\\,\\text{mol}$ eines idealen Gases unter Normbedingungen ein ($V_m = 22.4\\,\\text{L/mol}$, 1 Dezimalstelle)?`,
			answerKind: 'numeric',
			unit: 'L',
			numericAnswer: V,
			tolerance: 0.15,
			stepsMd: [`$V = n \\cdot V_m = ${n} \\cdot 22.4 = ${V}\\,\\text{L}$.`],
			solutionSummaryMd: `$$V = ${V}\\,\\text{L}$$`
		};
	}

	const variant = pick(rng, ['gasgesetz', 'ausbeute', 'reaktion'] as const);

	if (variant === 'gasgesetz') {
		const R = 8.314;
		const n = pick(rng, [0.5, 1, 2]);
		const T = pick(rng, [298, 300, 320]);
		const pKpa = pick(rng, [100, 200]);
		const vL = roundTo((n * R * T) / pKpa, 2);
		return {
			id,
			family: 'chemie-stoech',
			subjectSlug: 'chemie',
			difficulty: diff,
			title: 'Ideales Gasgesetz (pV = nRT)',
			promptMd: `Berechne das Volumen $V$ (in L) von $n = ${n}\\,\\text{mol}$ idealem Gas bei $T = ${T}\\,\\text{K}$ und $p = ${pKpa}\\,\\text{kPa}$ ($R = 8.314\\,\\text{J/(mol}\\cdot\\text{K)}$, 2 Dezimalstellen).`,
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

	if (variant === 'ausbeute') {
		const mTh = pick(rng, [20, 25, 40, 50, 80]);
		const pct = pick(rng, [75, 80, 85, 90]);
		const mAct = roundTo((mTh * pct) / 100, 2);
		return {
			id,
			family: 'chemie-stoech',
			subjectSlug: 'chemie',
			difficulty: diff,
			title: 'Ausbeute einer Reaktion',
			promptMd: `Bei einer Reaktion werden theoretisch $m_{\\text{th}} = ${mTh}\\,\\text{g}$ Produkt erwartet, tatsächlich entstehen $m_{\\text{act}} = ${mAct}\\,\\text{g}$. Berechne die Ausbeute in Prozent.`,
			answerKind: 'numeric',
			unit: '%',
			numericAnswer: pct,
			tolerance: 0.3,
			stepsMd: [
				`$\\text{Ausbeute} = \\frac{m_{\\text{act}}}{m_{\\text{th}}} \\cdot 100\\,\\% = \\frac{${mAct}}{${mTh}} \\cdot 100\\,\\% = ${pct}\\,\\%$.`
			],
			solutionSummaryMd: `$$\\text{Ausbeute} = ${pct}\\,\\%$$`
		};
	}

	const nN2 = pick(rng, [2, 3, 4, 5]);
	const askH2 = pick(rng, [true, false]);
	const answer = askH2 ? 3 * nN2 : 2 * nN2;
	return {
		id,
		family: 'chemie-stoech',
		subjectSlug: 'chemie',
		difficulty: diff,
		title: 'Stöchiometrie der Ammoniaksynthese',
		promptMd: askH2
			? `Für die Ammoniaksynthese $\\text{N}_2 + 3\\,\\text{H}_2 \\to 2\\,\\text{NH}_3$ werden $n = ${nN2}\\,\\text{mol}$ $\\text{N}_2$ eingesetzt. Wie viele Mol $\\text{H}_2$ werden für den vollständigen Umsatz benötigt?`
			: `Für die Ammoniaksynthese $\\text{N}_2 + 3\\,\\text{H}_2 \\to 2\\,\\text{NH}_3$ werden $n = ${nN2}\\,\\text{mol}$ $\\text{N}_2$ eingesetzt. Wie viele Mol $\\text{NH}_3$ entstehen bei vollständigem Umsatz?`,
		answerKind: 'numeric',
		unit: 'mol',
		numericAnswer: answer,
		tolerance: 0.01,
		stepsMd: [
			`Stoffmengenverhältnis aus der Reaktionsgleichung: $\\text{N}_2 : \\text{H}_2 : \\text{NH}_3 = 1 : 3 : 2$.`,
			askH2
				? `$n(\\text{H}_2) = 3 \\cdot n(\\text{N}_2) = 3 \\cdot ${nN2} = ${answer}\\,\\text{mol}$.`
				: `$n(\\text{NH}_3) = 2 \\cdot n(\\text{N}_2) = 2 \\cdot ${nN2} = ${answer}\\,\\text{mol}$.`
		],
		solutionSummaryMd: `$$n = ${answer}\\,\\text{mol}$$`
	};
}

export function genChemiePh(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('cph', rng);

	if (diff === 'basis') {
		const variant = pick(rng, ['starke-saeure', 'starke-base', 'verduennung'] as const);

		if (variant === 'starke-saeure') {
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

		if (variant === 'starke-base') {
			const exp = randInt(rng, 2, 5);
			const ph = 14 - exp;
			return {
				id,
				family: 'chemie-ph',
				subjectSlug: 'chemie',
				difficulty: diff,
				title: 'pH einer starken Base',
				promptMd: `Berechne den pH-Wert einer starken Base mit $[\\text{OH}^-] = 10^{-${exp}}\\,\\text{mol/L}$ ($K_W = 10^{-14}$).`,
				answerKind: 'numeric',
				numericAnswer: ph,
				tolerance: 0.01,
				stepsMd: [
					`$\\text{pOH} = -\\log_{10}(10^{-${exp}}) = ${exp}$.`,
					`$\\text{pH} = 14 - \\text{pOH} = 14 - ${exp} = ${ph}$.`
				],
				solutionSummaryMd: `$$\\text{pH} = ${ph}$$`
			};
		}

		const startPh = pick(rng, [2, 3]);
		const factor = pick(rng, [10, 100, 1000]);
		const delta = Math.round(Math.log10(factor));
		const newPh = startPh + delta;
		return {
			id,
			family: 'chemie-ph',
			subjectSlug: 'chemie',
			difficulty: diff,
			title: 'pH nach Verdünnung',
			promptMd: `Eine starke Säure hat einen pH-Wert von ${startPh}. Sie wird mit Wasser um den Faktor ${factor} verdünnt. Wie gross ist der neue pH-Wert?`,
			answerKind: 'numeric',
			numericAnswer: newPh,
			tolerance: 0.01,
			stepsMd: [
				`Verdünnung um den Faktor ${factor} senkt $[\\text{H}_3\\text{O}^+]$ um den Faktor ${factor}.`,
				`Der pH-Wert steigt um $\\log_{10}(${factor}) = ${delta}$: neuer pH $= ${startPh} + ${delta} = ${newPh}$.`
			],
			solutionSummaryMd: `$$\\text{pH}_{\\text{neu}} = ${newPh}$$`
		};
	}

	if (diff === 'pruefung') {
		const variant = pick(rng, ['puffer', 'schwache-saeure', 'loeslichkeit'] as const);

		if (variant === 'puffer') {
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

		if (variant === 'schwache-saeure') {
			const pKs = pick(rng, [4.76, 4.88, 6.35, 9.25]);
			const c = pick(rng, [0.1, 0.01]);
			const logC = roundTo(Math.log10(c), 2);
			const ph = roundTo(0.5 * (pKs - Math.log10(c)), 2);
			return {
				id,
				family: 'chemie-ph',
				subjectSlug: 'chemie',
				difficulty: diff,
				title: 'pH einer schwachen Säure',
				promptMd: `Eine schwache Säure ($\\text{p}K_S = ${pKs}$) hat die Konzentration $c = ${c}\\,\\text{mol/L}$. Berechne den pH-Wert mit der Näherung $\\text{pH} \\approx \\frac{1}{2}(\\text{p}K_S - \\log_{10} c)$ (2 Dezimalstellen).`,
				answerKind: 'numeric',
				numericAnswer: ph,
				tolerance: 0.03,
				stepsMd: [
					`$\\log_{10}(${c}) = ${logC}$.`,
					`$\\text{pH} \\approx \\frac{1}{2}(${pKs} - (${logC})) = ${ph}$.`
				],
				solutionSummaryMd: `$$\\text{pH} \\approx ${ph}$$`
			};
		}

		const cases = [
			{ s: 10, Ltex: '1.0\\cdot 10^{-10}', sqrtL: '1.0\\cdot 10^{-5}' },
			{ s: 20, Ltex: '4.0\\cdot 10^{-10}', sqrtL: '2.0\\cdot 10^{-5}' },
			{ s: 25, Ltex: '6.25\\cdot 10^{-10}', sqrtL: '2.5\\cdot 10^{-5}' },
			{ s: 30, Ltex: '9.0\\cdot 10^{-10}', sqrtL: '3.0\\cdot 10^{-5}' },
			{ s: 40, Ltex: '1.6\\cdot 10^{-9}', sqrtL: '4.0\\cdot 10^{-5}' }
		];
		const c = pick(rng, cases);
		return {
			id,
			family: 'chemie-ph',
			subjectSlug: 'chemie',
			difficulty: diff,
			title: 'Löslichkeit aus dem Löslichkeitsprodukt',
			promptMd: `Das Löslichkeitsprodukt von AB ist $L = ${c.Ltex}\\,(\\text{mol/L})^2$. Berechne die molare Löslichkeit $s$ in $\\mu\\text{mol/L}$ (für AB gilt $s = \\sqrt{L}$).`,
			answerKind: 'numeric',
			unit: 'µmol/L',
			numericAnswer: c.s,
			tolerance: 0.2,
			stepsMd: [
				`$s = \\sqrt{L} = ${c.sqrtL}\\,\\text{mol/L}$.`,
				`Umgerechnet: $s = ${c.s}\\,\\mu\\text{mol/L}$.`
			],
			solutionSummaryMd: `$$s = ${c.s}\\,\\mu\\text{mol/L}$$`
		};
	}

	const variant = pick(rng, ['redox', 'nernst', 'loeslichkeitsprodukt', 'neutralisation'] as const);

	if (variant === 'redox') {
		const cells = [
			{
				cathode: '\\text{Cu}^{2+}/\\text{Cu}',
				eCat: 0.34,
				anode: '\\text{Zn}^{2+}/\\text{Zn}',
				eAn: -0.76
			},
			{
				cathode: '\\text{Ag}^{+}/\\text{Ag}',
				eCat: 0.8,
				anode: '\\text{Zn}^{2+}/\\text{Zn}',
				eAn: -0.76
			},
			{
				cathode: '\\text{Cu}^{2+}/\\text{Cu}',
				eCat: 0.34,
				anode: '\\text{Mg}^{2+}/\\text{Mg}',
				eAn: -2.37
			},
			{
				cathode: '\\text{Ag}^{+}/\\text{Ag}',
				eCat: 0.8,
				anode: '\\text{Cu}^{2+}/\\text{Cu}',
				eAn: 0.34
			},
			{
				cathode: '\\text{Fe}^{3+}/\\text{Fe}^{2+}',
				eCat: 0.77,
				anode: '\\text{Zn}^{2+}/\\text{Zn}',
				eAn: -0.76
			},
			{
				cathode: '\\text{Sn}^{2+}/\\text{Sn}',
				eCat: -0.14,
				anode: '\\text{Zn}^{2+}/\\text{Zn}',
				eAn: -0.76
			}
		];
		const c = pick(rng, cells);
		const ans = roundTo(c.eCat - c.eAn, 2);
		return {
			id,
			family: 'chemie-ph',
			subjectSlug: 'chemie',
			difficulty: diff,
			title: 'Redox: Zellspannung berechnen',
			promptMd: `In einer galvanischen Zelle wird an der Kathode das Redoxpaar $${c.cathode}$ ($E^0 = ${c.eCat}\\,\\text{V}$) und an der Anode $${c.anode}$ ($E^0 = ${c.eAn}\\,\\text{V}$) eingesetzt. Berechne die Zellspannung $E_{\\text{Zelle}}^0$ in V (2 Dezimalstellen).`,
			answerKind: 'numeric',
			unit: 'V',
			numericAnswer: ans,
			tolerance: 0.02,
			stepsMd: [
				'$E_{\\text{Zelle}}^0 = E_{\\text{Kathode}}^0 - E_{\\text{Anode}}^0$.',
				`$E_{\\text{Zelle}}^0 = ${c.eCat} - (${c.eAn}) = ${ans}\\,\\text{V}$.`
			],
			solutionSummaryMd: `$E_{\\text{Zelle}}^0 = ${ans}\\,\\text{V}$`
		};
	}

	if (variant === 'nernst') {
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

	if (variant === 'loeslichkeitsprodukt') {
		const s = pick(rng, [10, 20, 30, 40]);
		const ans = (s * s) / 100;
		return {
			id,
			family: 'chemie-ph',
			subjectSlug: 'chemie',
			difficulty: diff,
			title: 'Löslichkeitsprodukt berechnen',
			promptMd: `In einer gesättigten Lösung eines 1:1-Salzes AB gilt $[\\text{A}^+] = [\\text{B}^-] = ${s}\\,\\mu\\text{mol/L}$. Berechne das Löslichkeitsprodukt $L$ in Einheiten von $10^{-10}\\,(\\text{mol/L})^2$.`,
			answerKind: 'numeric',
			numericAnswer: ans,
			tolerance: 0.05,
			stepsMd: [
				`$s = ${s}\\,\\mu\\text{mol/L} = ${s}\\cdot 10^{-6}\\,\\text{mol/L}$.`,
				`$L = s^2 = ${s * s}\\cdot 10^{-12}\\,(\\text{mol/L})^2 = ${ans}\\cdot 10^{-10}\\,(\\text{mol/L})^2$.`
			],
			solutionSummaryMd: `$$L = ${ans}\\cdot 10^{-10}\\,(\\text{mol/L})^2$$`
		};
	}

	const pair = pick(rng, [
		{ ca: 0.1, cb: 0.04 },
		{ ca: 0.2, cb: 0.1 },
		{ ca: 0.5, cb: 0.3 },
		{ ca: 0.1, cb: 0.06 },
		{ ca: 0.2, cb: 0.16 }
	]);
	const excess = roundTo((pair.ca - pair.cb) / 2, 4);
	const ph = roundTo(-Math.log10(excess), 2);
	return {
		id,
		family: 'chemie-ph',
		subjectSlug: 'chemie',
		difficulty: diff,
		title: 'Neutralisation: pH der Mischung',
		promptMd: `Gleiche Volumina einer starken Säure ($c = ${pair.ca}\\,\\text{mol/L}$) und einer starken Base ($c = ${pair.cb}\\,\\text{mol/L}$) werden gemischt. Berechne den pH-Wert der Mischung (2 Dezimalstellen).`,
		answerKind: 'numeric',
		numericAnswer: ph,
		tolerance: 0.05,
		stepsMd: [
			`Überschuss an Säure nach Verdünnung durch das Mischvolumen: $c_{\\text{H}^+} = \\frac{${pair.ca} - ${pair.cb}}{2} = ${excess}\\,\\text{mol/L}$.`,
			`$\\text{pH} = -\\log_{10}(${excess}) = ${ph}$.`
		],
		solutionSummaryMd: `$$\\text{pH} = ${ph}$$`
	};
}

const PED_AR: PedigreeNode[] = [
	{ id: 'I-1', sex: 'M', affected: false, gen: 1, col: 1, partner: 'I-2' },
	{ id: 'I-2', sex: 'F', affected: false, gen: 1, col: 2 },
	{ id: 'II-1', sex: 'F', affected: true, gen: 2, col: 0.8, parents: ['I-1', 'I-2'] },
	{ id: 'II-2', sex: 'M', affected: false, gen: 2, col: 1.6, parents: ['I-1', 'I-2'] },
	{ id: 'II-3', sex: 'M', affected: true, gen: 2, col: 2.4, parents: ['I-1', 'I-2'] }
];

const PED_AD: PedigreeNode[] = [
	{ id: 'I-1', sex: 'M', affected: true, gen: 1, col: 1, partner: 'I-2' },
	{ id: 'I-2', sex: 'F', affected: false, gen: 1, col: 2 },
	{ id: 'II-1', sex: 'M', affected: true, gen: 2, col: 0.8, parents: ['I-1', 'I-2'] },
	{ id: 'II-2', sex: 'F', affected: false, gen: 2, col: 1.6, parents: ['I-1', 'I-2'] },
	{ id: 'II-3', sex: 'F', affected: true, gen: 2, col: 2.4, parents: ['I-1', 'I-2'] }
];

const PED_XR: PedigreeNode[] = [
	{ id: 'I-1', sex: 'M', affected: true, gen: 1, col: 1, partner: 'I-2' },
	{ id: 'I-2', sex: 'F', affected: false, gen: 1, col: 2 },
	{
		id: 'II-1',
		sex: 'F',
		affected: false,
		gen: 2,
		col: 1,
		parents: ['I-1', 'I-2'],
		partner: 'II-2'
	},
	{ id: 'II-2', sex: 'M', affected: false, gen: 2, col: 2 },
	{ id: 'III-1', sex: 'M', affected: true, gen: 3, col: 1.5, parents: ['II-1', 'II-2'] }
];

const PED_XD: PedigreeNode[] = [
	{ id: 'I-1', sex: 'M', affected: true, gen: 1, col: 1, partner: 'I-2' },
	{ id: 'I-2', sex: 'F', affected: false, gen: 1, col: 2 },
	{ id: 'II-1', sex: 'F', affected: true, gen: 2, col: 0.8, parents: ['I-1', 'I-2'] },
	{ id: 'II-2', sex: 'M', affected: false, gen: 2, col: 1.6, parents: ['I-1', 'I-2'] },
	{ id: 'II-3', sex: 'F', affected: true, gen: 2, col: 2.4, parents: ['I-1', 'I-2'] }
];

const ERBGANG_CHOICES = [
	'Autosomal-rezessiv',
	'Autosomal-dominant',
	'X-chromosomal-rezessiv',
	'X-chromosomal-dominant'
];

export function genBioStammbaum(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('bio', rng);

	if (diff === 'basis') {
		const variant = pick(rng, ['ar-erbgang', 'ad-erbgang', 'ar-genotyp'] as const);

		if (variant === 'ar-erbgang') {
			return {
				id,
				family: 'bio-stammbaum',
				subjectSlug: 'biologie',
				difficulty: diff,
				title: 'Erbgang am Stammbaum bestimmen',
				promptMd:
					'Analysiere den abgebildeten Stammbaum (Quadrat = männlich, Kreis = weiblich, ausgefüllt = Merkmalsträger). Welcher Erbgang trifft am sichersten zu?',
				answerKind: 'choice',
				choices: shuffle(rng, ERBGANG_CHOICES),
				choiceAnswer: 'Autosomal-rezessiv',
				stepsMd: [
					'Ausschluss dominant: Betroffene Kinder (II-1, II-3) haben **zwei gesunde Eltern** (I-1, I-2) → Eltern müssen Konduktoren (*Aa*) sein.',
					'Ausschluss X-rezessiv: Eine **betroffene Tochter** (II-1) hat einen **gesunden Vater** (I-1). Bei X-rezessiv müsste der Vater ebenfalls betroffen sein.',
					'Fazit: **Autosomal-rezessiver** Erbgang.'
				],
				solutionSummaryMd: 'Richtiger Erbgang: **Autosomal-rezessiv**',
				pedigree: {
					nodes: PED_AR,
					hint: 'Zwei gesunde Eltern bekommen betroffene Kinder (Generationensprung).'
				}
			};
		}

		if (variant === 'ad-erbgang') {
			return {
				id,
				family: 'bio-stammbaum',
				subjectSlug: 'biologie',
				difficulty: diff,
				title: 'Erbgang am Stammbaum bestimmen',
				promptMd:
					'Bestimme anhand des abgebildeten Stammbaums den wahrscheinlichsten Erbgang (Quadrat = männlich, Kreis = weiblich, ausgefüllt = Merkmalsträger).',
				answerKind: 'choice',
				choices: shuffle(rng, ERBGANG_CHOICES),
				choiceAnswer: 'Autosomal-dominant',
				stepsMd: [
					'Das Merkmal tritt **ohne Generationensprung** auf (I-1 → II-1, II-3).',
					'Ausschluss X-dominant: Ein betroffener Vater (I-1) hat eine **gesunde Tochter** (II-2) und einen **betroffenen Sohn** (II-1).',
					'Fazit: **Autosomal-dominanter** Erbgang (Vater-zu-Sohn-Vererbung bestätigt Autosom).'
				],
				solutionSummaryMd: 'Richtiger Erbgang: **Autosomal-dominant**',
				pedigree: {
					nodes: PED_AD,
					hint: 'Merkmal tritt in jeder Generation auf; betroffener Vater vererbt an Sohn.'
				}
			};
		}

		return {
			id,
			family: 'bio-stammbaum',
			subjectSlug: 'biologie',
			difficulty: diff,
			title: 'Genotypen der Eltern bestimmen',
			promptMd:
				'Zwei gesunde Eltern (I-1, I-2) haben zwei betroffene Kinder (II-1, II-3). Welche Genotypen tragen die Eltern für diesen autosomal-rezessiven Erbgang?',
			answerKind: 'choice',
			choices: shuffle(rng, [
				'Aa × Aa (beide Konduktoren)',
				'AA × AA (beide reinerbig gesund)',
				'aa × aa (beide betroffen)',
				'AA × Aa (ein Elternteil reinerbig)'
			]),
			choiceAnswer: 'Aa × Aa (beide Konduktoren)',
			stepsMd: [
				'Betroffene Kinder sind reinerbig rezessiv (**aa**).',
				'Jedes Kind erhält ein **a** von Mutter und Vater; beide Eltern sind gesund, müssen also zusätzlich **A** tragen.',
				'Fazit: Beide Eltern sind heterozygote Konduktoren: **Aa × Aa**.'
			],
			solutionSummaryMd: 'Eltern: **Aa × Aa** (beide Konduktoren)',
			pedigree: {
				nodes: PED_AR,
				hint: 'Gesunde Eltern, betroffene Kinder: rezessiver Erbgang.'
			}
		};
	}

	if (diff === 'pruefung') {
		const variant = pick(rng, ['xr-erbgang', 'xr-konduktorin', 'ar-risiko'] as const);

		if (variant === 'xr-erbgang') {
			return {
				id,
				family: 'bio-stammbaum',
				subjectSlug: 'biologie',
				difficulty: diff,
				title: 'Erbgang über drei Generationen',
				promptMd:
					'Der abgebildete Stammbaum zeigt eine Erkrankung über drei Generationen. Welcher Erbgang ist am wahrscheinlichsten?',
				answerKind: 'choice',
				choices: shuffle(rng, ERBGANG_CHOICES),
				choiceAnswer: 'X-chromosomal-rezessiv',
				stepsMd: [
					'Generationensprung (I-1 → gesunde II-1 → III-1) spricht für **rezessiv**.',
					'Typische Krisenüberkreuzung: Betroffener Grossvater vererbt das defekte X-Chromosom an seine **gesunde Tochter** (II-1, Konduktorin), die es an ihren **Sohn** (III-1) weitergibt.',
					'Fazit: **X-chromosomal-rezessiver** Erbgang.'
				],
				solutionSummaryMd: 'Richtiger Erbgang: **X-chromosomal-rezessiv**',
				pedigree: {
					nodes: PED_XR,
					hint: 'Ausschliesslich Männer betroffen; gesunde Tochter als Konduktorin überträgt auf Enkel.'
				}
			};
		}

		if (variant === 'xr-konduktorin') {
			return {
				id,
				family: 'bio-stammbaum',
				subjectSlug: 'biologie',
				difficulty: diff,
				title: 'Konduktorin im Stammbaum erkennen',
				promptMd:
					'Im Stammbaum ist I-1 ein betroffener Mann und II-1 seine gesunde Tochter. Welche Person ist mit Sicherheit Konduktorin (Überträgerin)?',
				answerKind: 'choice',
				choices: shuffle(rng, ['II-1', 'I-2', 'II-2', 'III-1']),
				choiceAnswer: 'II-1',
				stepsMd: [
					'I-1 ist betroffen (**XᵃY**) und vererbt sein einziges X-Chromosom an jede Tochter.',
					'II-1 ist phänotypisch gesund, muss aber das defekte **Xᵃ** von I-1 und ein gesundes **Xᴬ** von I-2 tragen → **XᴬXᵃ**.',
					'I-2, II-2 und III-1 sind nicht sicher Konduktoren: I-2 könnte **XᴬXᴬ** sein, II-2 ist gesunder Mann (**XᴬY**), III-1 ist betroffener Mann (**XᵃY**).'
				],
				solutionSummaryMd: 'Sichere Konduktorin: **II-1**',
				pedigree: {
					nodes: PED_XR,
					hint: 'Betroffener Grossvater, gesunde Tochter, betroffener Enkel.'
				}
			};
		}

		return {
			id,
			family: 'bio-stammbaum',
			subjectSlug: 'biologie',
			difficulty: diff,
			title: 'Risiko bei autosomal-rezessivem Erbgang',
			promptMd:
				'Zwei gesunde Eltern (I-1, I-2) haben bereits zwei betroffene Kinder (II-1, II-3). Wie hoch ist die Wahrscheinlichkeit in Prozent, dass ein weiteres Kind betroffen ist?',
			answerKind: 'numeric',
			unit: '%',
			numericAnswer: 25,
			tolerance: 0.1,
			stepsMd: [
				'Beide Eltern sind Konduktoren: **Aa × Aa**.',
				'Kreuzungsschema: AA, Aa, Aa, aa → nur **aa** ist betroffen.',
				'$P(\\text{betroffen}) = \\frac{1}{4} = 25\\,\\%$.'
			],
			solutionSummaryMd: '$P = 25\\,\\%$',
			pedigree: {
				nodes: PED_AR,
				hint: 'Zwei gesunde Eltern, zwei betroffene Kinder.'
			}
		};
	}

	const variant = pick(rng, ['xd-erbgang', 'xr-sohn-risiko', 'ad-risiko'] as const);

	if (variant === 'xd-erbgang') {
		return {
			id,
			family: 'bio-stammbaum',
			subjectSlug: 'biologie',
			difficulty: diff,
			title: 'Erbgang des abgebildeten Stammbaums',
			promptMd:
				'Bestimme den Erbgang des abgebildeten Stammbaums (I-1 ist betroffen, alle Töchter sind betroffen, der Sohn ist gesund).',
			answerKind: 'choice',
			choices: shuffle(rng, ERBGANG_CHOICES),
			choiceAnswer: 'X-chromosomal-dominant',
			stepsMd: [
				'Bei X-chromosomal-dominant vererbt ein betroffener Vater (**XᴰY**) sein **Xᴰ** an alle Töchter; alle Söhne erhalten sein Y und bleiben gesund.',
				'Genau das zeigt der Stammbaum: II-1 und II-3 (Töchter) sind betroffen, II-2 (Sohn) ist gesund.',
				'Fazit: **X-chromosomal-dominanter** Erbgang.'
			],
			solutionSummaryMd: 'Richtiger Erbgang: **X-chromosomal-dominant**',
			pedigree: {
				nodes: PED_XD,
				hint: 'Betroffener Vater: alle Töchter betroffen, kein Sohn betroffen.'
			}
		};
	}

	if (variant === 'xr-sohn-risiko') {
		return {
			id,
			family: 'bio-stammbaum',
			subjectSlug: 'biologie',
			difficulty: diff,
			title: 'Risiko für einen Sohn bei X-chromosomalem Erbgang',
			promptMd:
				'II-1 ist Konduktorin, II-2 ein gesunder Mann. Wie hoch ist die Wahrscheinlichkeit in Prozent, dass ein gemeinsamer Sohn betroffen ist?',
			answerKind: 'numeric',
			unit: '%',
			numericAnswer: 50,
			tolerance: 0.1,
			stepsMd: [
				'II-1 ist Konduktorin (**XᴬXᵃ**), II-2 ist gesunder Mann (**XᴬY**).',
				'Ein Sohn erhält das Y-Chromosom vom Vater und eines der beiden X-Chromosomen von II-1.',
				'Mit Wahrscheinlichkeit $\\frac{1}{2}$ erhält er **Xᵃ** und ist betroffen: $P = 50\\,\\%$.'
			],
			solutionSummaryMd: '$P = 50\\,\\%$',
			pedigree: {
				nodes: PED_XR,
				hint: 'Gesunde Konduktorin II-1 und gesunder Mann II-2.'
			}
		};
	}

	return {
		id,
		family: 'bio-stammbaum',
		subjectSlug: 'biologie',
		difficulty: diff,
		title: 'Risiko bei autosomal-dominantem Erbgang',
		promptMd:
			'Ein betroffener Elternteil (I-1, heterozygot) und ein gesundes Elternteil (I-2) erwarten ein weiteres Kind. Wie hoch ist die Wahrscheinlichkeit in Prozent, dass es betroffen ist?',
		answerKind: 'numeric',
		unit: '%',
		numericAnswer: 50,
		tolerance: 0.1,
		stepsMd: [
			'I-1 ist heterozygot (**Aa**), I-2 ist gesund reinerbig (**aa**).',
			'Kreuzung Aa × aa: 50 % **Aa** (betroffen), 50 % **aa** (gesund).',
			'$P(\\text{betroffen}) = 50\\,\\%$.'
		],
		solutionSummaryMd: '$P = 50\\,\\%$',
		pedigree: {
			nodes: PED_AD,
			hint: 'Betroffener Vater, gesunde Mutter, betroffener Sohn und betroffene Tochter.'
		}
	};
}

const CHAIN_NAMES: Record<number, string> = {
	3: 'Prop',
	4: 'But',
	5: 'Pent',
	6: 'Hex'
};

function alkaneFormula(n: number): string {
	return `C${n}H${2 * n + 2}`;
}
function alkeneFormula(n: number): string {
	return `C${n}H${2 * n}`;
}
function alcoholFormula(n: number): string {
	return `C${n}H${2 * n + 2}O`;
}
function ketoneFormula(n: number): string {
	return `C${n}H${2 * n}O`;
}

export function genChemieIupac(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('iup', rng);

	if (diff === 'basis') {
		const variant = pick(rng, ['name-from-structure', 'formula-from-name'] as const);

		if (variant === 'name-from-structure') {
			const carbons = pick(rng, [3, 4]);
			const prefix = CHAIN_NAMES[carbons] || 'But';
			const fg = pick(rng, ['alkan', 'alkohol'] as const);
			const name = fg === 'alkan' ? `${prefix}an` : `${prefix}an-1-ol`;
			const choices =
				fg === 'alkan'
					? [
							name,
							`${prefix}en`,
							`${prefix}anol`,
							`${CHAIN_NAMES[carbons === 3 ? 4 : carbons - 1]}an`
						]
					: [name, `${prefix}anal`, `${prefix}ansäure`, `${prefix}en-1-ol`];
			return {
				id,
				family: 'chemie-iupac',
				subjectSlug: 'chemie',
				difficulty: diff,
				title: 'IUPAC-Name bestimmen',
				promptMd: 'Wie lautet der systematische IUPAC-Name der dargestellten Verbindung?',
				answerKind: 'choice',
				choices: shuffle(rng, choices),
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

		const carbons = pick(rng, [3, 4]);
		const prefix = CHAIN_NAMES[carbons] || 'But';
		const fg = pick(rng, ['alkan', 'alkohol'] as const);
		const name = fg === 'alkan' ? `${prefix}an` : `${prefix}an-1-ol`;
		const correct = fg === 'alkan' ? alkaneFormula(carbons) : alcoholFormula(carbons);
		const choices =
			fg === 'alkan'
				? [correct, alkeneFormula(carbons), alcoholFormula(carbons), alkaneFormula(carbons + 1)]
				: [
						correct,
						ketoneFormula(carbons),
						alkaneFormula(carbons),
						`C${carbons}H${2 * carbons + 4}O`
					];
		return {
			id,
			family: 'chemie-iupac',
			subjectSlug: 'chemie',
			difficulty: diff,
			title: 'Summenformel aus dem Namen',
			promptMd: `Wie lautet die Summenformel von ${name}?`,
			answerKind: 'choice',
			choices: shuffle(rng, choices),
			choiceAnswer: correct,
			stepsMd: [
				`${name} enthält ${carbons} Kohlenstoffatome.`,
				fg === 'alkan'
					? `Gesättigter Alkane mit ${carbons} C: $\\text{C}_{${carbons}}\\text{H}_{${2 * carbons + 2}}$ → **${correct}**.`
					: `Gesättigter Alkohol mit ${carbons} C und einer OH-Gruppe: $\\text{C}_{${carbons}}\\text{H}_{${2 * carbons + 2}}\\text{O}$ → **${correct}**.`
			],
			solutionSummaryMd: `Summenformel: **${correct}**`
		};
	}

	if (diff === 'pruefung') {
		const variant = pick(rng, [
			'name-from-structure',
			'formula-from-name',
			'formula-from-structure'
		] as const);

		if (variant === 'name-from-structure') {
			const carbons = pick(rng, [4, 5, 6]);
			const prefix = CHAIN_NAMES[carbons] || 'But';
			const fg = pick(rng, ['alken', 'keton'] as const);
			const name = fg === 'alken' ? `${prefix}-2-en` : `${prefix}an-2-on`;
			const choices = [
				name,
				fg === 'alken' ? `${prefix}-1-en` : `${prefix}an-1-ol`,
				fg === 'alken' ? `${prefix}an` : `${prefix}anal`,
				`${prefix}-3-${fg === 'alken' ? 'en' : 'on'}`
			];
			return {
				id,
				family: 'chemie-iupac',
				subjectSlug: 'chemie',
				difficulty: diff,
				title: 'IUPAC mit Positionsnummer',
				promptMd: 'Bestimme den korrekten IUPAC-Namen inklusive kleinstmöglicher Positionsnummer.',
				answerKind: 'choice',
				choices: shuffle(rng, choices),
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

		const carbons = pick(rng, [4, 5, 6]);
		const prefix = CHAIN_NAMES[carbons] || 'But';
		const fg = pick(rng, ['alken', 'keton'] as const);
		const name = fg === 'alken' ? `${prefix}-2-en` : `${prefix}an-2-on`;
		const correct = fg === 'alken' ? alkeneFormula(carbons) : ketoneFormula(carbons);
		const choices =
			fg === 'alken'
				? [
						correct,
						alkaneFormula(carbons),
						alcoholFormula(carbons),
						`C${carbons}H${2 * carbons - 2}`
					]
				: [
						correct,
						alcoholFormula(carbons),
						alkeneFormula(carbons),
						`C${carbons}H${2 * carbons - 2}O`
					];

		if (variant === 'formula-from-name') {
			return {
				id,
				family: 'chemie-iupac',
				subjectSlug: 'chemie',
				difficulty: diff,
				title: 'Summenformel mit funktioneller Gruppe',
				promptMd: `Wie lautet die Summenformel von ${name}?`,
				answerKind: 'choice',
				choices: shuffle(rng, choices),
				choiceAnswer: correct,
				stepsMd: [
					`${name} hat eine Hauptkette mit ${carbons} C-Atomen.`,
					fg === 'alken'
						? `Eine C=C-Doppelbindung reduziert die Wasserstoffzahl um 2: $\\text{C}_{${carbons}}\\text{H}_{${2 * carbons}}$ → **${correct}**.`
						: `Eine Carbonylgruppe (C=O) ersetzt zwei H-Atome: $\\text{C}_{${carbons}}\\text{H}_{${2 * carbons}}\\text{O}$ → **${correct}**.`
				],
				solutionSummaryMd: `Summenformel: **${correct}**`
			};
		}

		return {
			id,
			family: 'chemie-iupac',
			subjectSlug: 'chemie',
			difficulty: diff,
			title: 'Summenformel aus der Struktur',
			promptMd: 'Wie lautet die Summenformel der dargestellten Verbindung?',
			answerKind: 'choice',
			choices: shuffle(rng, choices),
			choiceAnswer: correct,
			stepsMd: [
				`Die Hauptkette hat ${carbons} C-Atome.`,
				fg === 'alken'
					? `Mit einer Doppelbindung: $\\text{C}_{${carbons}}\\text{H}_{${2 * carbons}}$ → **${correct}**.`
					: `Mit einer Carbonylgruppe: $\\text{C}_{${carbons}}\\text{H}_{${2 * carbons}}\\text{O}$ → **${correct}**.`
			],
			solutionSummaryMd: `Summenformel: **${correct}**`,
			iupac: { carbons, functionalGroup: fg, fgPos: 2 }
		};
	}

	const variant = pick(rng, ['acid-name', 'acid-formula', 'alcohol-name'] as const);

	if (variant === 'acid-name') {
		const carbons = pick(rng, [4, 5, 6]);
		const prefix = CHAIN_NAMES[carbons] || 'But';
		const name = `2-Methyl${prefix.toLowerCase()}ansäure`;
		const choices = [
			name,
			`3-Methyl${prefix.toLowerCase()}ansäure`,
			`${prefix}ansäure`,
			`2-Methyl${prefix.toLowerCase()}anal`
		];
		return {
			id,
			family: 'chemie-iupac',
			subjectSlug: 'chemie',
			difficulty: diff,
			title: 'Verzweigte Carbonsäure benennen',
			promptMd: 'Benenne die verzweigte Verbindung (Carboxylgruppe hat höchste Priorität = C1).',
			answerKind: 'choice',
			choices: shuffle(rng, choices),
			choiceAnswer: name,
			stepsMd: [
				'Carboxylgruppe (-COOH) bestimmt C1 und höchste Priorität → Endung **-ansäure**.',
				`Längste Kette ab C1: **${carbons} C-Atome** → **${prefix.toLowerCase()}ansäure**.`,
				`Methyl-Seitenkette an **C2** → **${name}**.`
			],
			solutionSummaryMd: `Systematischer Name: **${name}**`,
			iupac: { carbons, branchPos: 2, functionalGroup: 'carbonsaeure', fgPos: 1 }
		};
	}

	if (variant === 'acid-formula') {
		const carbons = pick(rng, [4, 5, 6]);
		const prefix = CHAIN_NAMES[carbons] || 'But';
		const name = `2-Methyl${prefix.toLowerCase()}ansäure`;
		const totalC = carbons + 1;
		const correct = `C${totalC}H${2 * totalC}O2`;
		const choices = [
			correct,
			`C${totalC}H${2 * totalC + 2}O2`,
			`C${totalC}H${2 * totalC}O`,
			`C${totalC - 1}H${2 * (totalC - 1)}O2`
		];
		return {
			id,
			family: 'chemie-iupac',
			subjectSlug: 'chemie',
			difficulty: diff,
			title: 'Summenformel einer verzweigten Carbonsäure',
			promptMd: `Wie lautet die Summenformel von ${name}?`,
			answerKind: 'choice',
			choices: shuffle(rng, choices),
			choiceAnswer: correct,
			stepsMd: [
				`Hauptkette: ${carbons} C-Atome plus eine Methylgruppe → insgesamt **${totalC} C-Atome**.`,
				`Carbonsäure mit ${totalC} C: $\\text{C}_{${totalC}}\\text{H}_{${2 * totalC}}\\text{O}_2$ → **${correct}**.`
			],
			solutionSummaryMd: `Summenformel: **${correct}**`
		};
	}

	const carbons = pick(rng, [4, 5]);
	const prefix = CHAIN_NAMES[carbons] || 'But';
	const name = `2-Methyl${prefix.toLowerCase()}an-1-ol`;
	const choices = [
		name,
		`3-Methyl${prefix.toLowerCase()}an-1-ol`,
		`${prefix}an-1-ol`,
		`2-Methyl${prefix.toLowerCase()}anal`
	];
	return {
		id,
		family: 'chemie-iupac',
		subjectSlug: 'chemie',
		difficulty: diff,
		title: 'Verzweigten Alkohol benennen',
		promptMd: 'Benenne die dargestellte verzweigte Verbindung (Hydroxylgruppe hat Vorrang).',
		answerKind: 'choice',
		choices: shuffle(rng, choices),
		choiceAnswer: name,
		stepsMd: [
			'Hydroxylgruppe (-OH) an C1 → Endung **-an-1-ol**.',
			`Längste Kette mit OH-Gruppe: **${carbons} C-Atome** → **${prefix.toLowerCase()}an-1-ol**.`,
			`Methyl-Seitenkette an **C2** → **${name}**.`
		],
		solutionSummaryMd: `Systematischer Name: **${name}**`,
		iupac: { carbons, branchPos: 2, functionalGroup: 'alkohol', fgPos: 1 }
	};
}
