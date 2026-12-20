import {
	pick,
	randInt,
	roundTo,
	shuffle,
	type DrillDifficulty,
	type DrillQuestion,
	type Rng
} from './types';

function makeId(prefix: string, rng: Rng): string {
	return `${prefix}-${Math.floor(rng() * 1e6)}`;
}

function signedTerm(coef: number, body = ''): string {
	if (coef === 0) return '';
	return coef > 0 ? ` + ${coef}${body}` : ` - ${Math.abs(coef)}${body}`;
}

function linearFactor(root: number): string {
	if (root === 0) return 'x';
	return root > 0 ? `(x - ${root})` : `(x + ${-root})`;
}

function powerChoice(exponent: number): string {
	return exponent < 0 ? `x^(${exponent})` : `x^${exponent}`;
}

export function genAlgebra(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('alg', rng);

	if (diff === 'basis') {
		const variant = pick(rng, ['linear', 'quadratic', 'power'] as const);

		if (variant === 'linear') {
			const x0 = randInt(rng, -5, 7);
			const a = randInt(rng, 2, 6);
			const c = randInt(rng, 1, a - 1);
			const b = randInt(rng, -6, 6);
			const d = (a - c) * x0 + b;
			return {
				id,
				family: 'algebra',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Lineare Gleichung lösen',
				promptMd: `Löse die Gleichung $${a}x${signedTerm(b)} = ${c}x${signedTerm(d)}$ nach $x$ auf.`,
				answerKind: 'numeric',
				numericAnswer: x0,
				tolerance: 0.01,
				stepsMd: [
					`Alle $x$-Terme auf eine Seite und die Zahlen auf die andere bringen: $(${a} - ${c})x = ${d}${signedTerm(-b)}$.`,
					`Auflösen: $x = \\frac{${d - b}}{${a - c}} = ${x0}$.`
				],
				solutionSummaryMd: `$x = ${x0}$`
			};
		}

		if (variant === 'quadratic') {
			const r1 = randInt(rng, -5, 3);
			const r2 = r1 + randInt(rng, 1, 4);
			const b = -(r1 + r2);
			const c = r1 * r2;
			return {
				id,
				family: 'algebra',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Quadratische Gleichung: grössere Lösung',
				promptMd: `Bestimme die grössere Lösung der Gleichung $x^2${signedTerm(b, 'x')}${signedTerm(c)} = 0$.`,
				answerKind: 'numeric',
				numericAnswer: r2,
				tolerance: 0.01,
				stepsMd: [
					`Faktorisieren mit den Nullstellen: $${linearFactor(r1)}${linearFactor(r2)} = 0$.`,
					`Die beiden Lösungen sind $x_1 = ${r1}$ und $x_2 = ${r2}$.`,
					`Die grössere Lösung ist $x = ${r2}$.`
				],
				solutionSummaryMd: `$x = ${r2}$`
			};
		}

		const pairs: Array<[number, number]> = [
			[2, 4],
			[3, 4],
			[2, 5],
			[3, 5],
			[4, 5],
			[2, 6],
			[3, 6]
		];
		const [a, b] = pick(rng, pairs);
		const correct = powerChoice(a + b);
		const choices = shuffle(rng, [
			correct,
			powerChoice(a * b),
			powerChoice(a - b),
			powerChoice(a + b + 1)
		]);
		return {
			id,
			family: 'algebra',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Potenzgesetz anwenden',
			promptMd: `Vereinfache den Term $x^{${a}} \\cdot x^{${b}}$ mit dem Potenzgesetz.`,
			answerKind: 'choice',
			choices,
			choiceAnswer: correct,
			stepsMd: [
				`Bei gleicher Basis werden die Exponenten addiert: $x^{${a}} \\cdot x^{${b}} = x^{${a} + ${b}}$.`,
				`Damit ist das Ergebnis ${correct}.`
			],
			solutionSummaryMd: `Ergebnis: ${correct}`
		};
	}

	if (diff === 'pruefung') {
		const variant = pick(rng, ['rational', 'inequality', 'system'] as const);

		if (variant === 'rational') {
			const x0 = randInt(rng, 2, 6);
			const k = randInt(rng, 1, 5);
			const a = k * x0;
			const b = randInt(rng, 1, 6);
			const c = k + b;
			return {
				id,
				family: 'algebra',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Bruchgleichung lösen',
				promptMd: `Löse die Gleichung $\\frac{${a}}{x}${signedTerm(b)} = ${c}$ für $x \\neq 0$.`,
				answerKind: 'numeric',
				numericAnswer: x0,
				tolerance: 0.01,
				stepsMd: [
					`Subtrahiere ${b}: $\\frac{${a}}{x} = ${k}$.`,
					`Kehrwert bilden: $x = \\frac{${a}}{${k}} = ${x0}$.`,
					`Probe: $\\frac{${a}}{${x0}}${signedTerm(b)} = ${k}${signedTerm(b)} = ${c}$.`
				],
				solutionSummaryMd: `$x = ${x0}$`
			};
		}

		if (variant === 'inequality') {
			const a = randInt(rng, 2, 5);
			const t = randInt(rng, -3, 5);
			const b = randInt(rng, -5, 5);
			const c = a * t + b;
			const answer = t - 1;
			return {
				id,
				family: 'algebra',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Lineare Ungleichung: grösste ganze Zahl',
				promptMd: `Bestimme die grösste ganze Zahl $x$, welche die Ungleichung $${a}x${signedTerm(b)} < ${c}$ erfüllt.`,
				answerKind: 'numeric',
				numericAnswer: answer,
				tolerance: 0.01,
				stepsMd: [
					`Ungleichung umformen: $${a}x < ${c}${signedTerm(-b)} = ${a * t}$.`,
					`Division durch ${a} (positiv, Ungleichheitszeichen bleibt): $x < ${t}$.`,
					`Die grösste ganze Zahl kleiner als ${t} ist ${answer}.`
				],
				solutionSummaryMd: `$x_{\\text{max}} = ${answer}$`
			};
		}

		const x0 = randInt(rng, -4, 6);
		const y0 = randInt(rng, -4, 6);
		const s = x0 + y0;
		const d = x0 - y0;
		return {
			id,
			family: 'algebra',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Lineares Gleichungssystem lösen',
			promptMd: `Löse das Gleichungssystem $x + y = ${s}$ und $x - y = ${d}$ und gib den Wert von $x$ an.`,
			answerKind: 'numeric',
			numericAnswer: x0,
			tolerance: 0.01,
			stepsMd: [
				`Addiere beide Gleichungen: $2x = ${s}${signedTerm(d)} = ${2 * x0}$.`,
				`Dividieren durch 2: $x = ${x0}$.`,
				`Kontrolle: $y = ${s}${signedTerm(-x0)} = ${y0}$.`
			],
			solutionSummaryMd: `$x = ${x0}$`
		};
	}

	const variant = pick(rng, ['factor', 'sqrt', 'exp'] as const);

	if (variant === 'factor') {
		const sign = pick(rng, ['plus', 'minus'] as const);
		const a = randInt(rng, 2, 9);
		const s = sign === 'plus' ? '+' : '-';
		const opp = sign === 'plus' ? '-' : '+';
		const middle = sign === 'plus' ? 2 * a : -2 * a;
		const correct = `(x ${s} ${a})^2`;
		const choices = shuffle(rng, [
			correct,
			`(x ${s} ${a})(x ${opp} ${a})`,
			`(x ${opp} ${a})^2`,
			`(x ${s} ${a + 1})(x ${s} ${a - 1})`
		]);
		return {
			id,
			family: 'algebra',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Binomische Formel: faktorisieren',
			promptMd: `Faktorisiere den Term $x^2${signedTerm(middle, 'x')} + ${a * a}$ vollständig.`,
			answerKind: 'choice',
			choices,
			choiceAnswer: correct,
			stepsMd: [
				`Der mittlere Term ist ${middle > 0 ? 'positiv' : 'negativ'}; er entspricht dem doppelten Produkt aus $x$ und ${a}.`,
				`Damit passt die binomische Formel $(x ${s} ${a})^2$.`,
				`Kontrolle: $(x ${s} ${a})^2 = x^2${signedTerm(middle, 'x')} + ${a * a}$.`
			],
			solutionSummaryMd: `$${correct}$`
		};
	}

	if (variant === 'sqrt') {
		const b = randInt(rng, 3, 8);
		const a = randInt(rng, 1, b * b - 2);
		const x = b * b - a;
		return {
			id,
			family: 'algebra',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Wurzelgleichung lösen',
			promptMd: `Löse die Wurzelgleichung $\\sqrt{x + ${a}} = ${b}$.`,
			answerKind: 'numeric',
			numericAnswer: x,
			tolerance: 0.01,
			stepsMd: [
				`Quadrieren: $x + ${a} = ${b}^2 = ${b * b}$.`,
				`Auflösen: $x = ${b * b}${signedTerm(-a)} = ${x}$.`,
				`Probe: $\\sqrt{${x} + ${a}} = \\sqrt{${b * b}} = ${b}$.`
			],
			solutionSummaryMd: `$x = ${x}$`
		};
	}

	const base = pick(rng, [2, 3, 5]);
	const k = randInt(rng, 3, 5);
	const d = randInt(rng, 1, 2);
	const rhs = Math.pow(base, k);
	const x = k - d;
	return {
		id,
		family: 'algebra',
		subjectSlug: 'mathematik',
		difficulty: diff,
		title: 'Exponentialgleichung lösen',
		promptMd: `Löse die Exponentialgleichung $${base}^{x + ${d}} = ${rhs}$.`,
		answerKind: 'numeric',
		numericAnswer: x,
		tolerance: 0.01,
		stepsMd: [
			`Rechte Seite als Potenz derselben Basis schreiben: $${base}^{${k}} = ${rhs}$.`,
			`Bei gleicher Basis sind die Exponenten gleich: $x + ${d} = ${k}$.`,
			`Damit $x = ${k} - ${d} = ${x}$.`
		],
		solutionSummaryMd: `$x = ${x}$`
	};
}

export function genFunktionen(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('fun', rng);

	if (diff === 'basis') {
		const variant = pick(rng, ['defbereich', 'funktionswert', 'klasse'] as const);

		if (variant === 'defbereich') {
			const a = randInt(rng, 2, 9);
			const forward = pick(rng, [true, false]);
			const correct = forward ? `x ≥ ${a}` : `x ≤ ${a}`;
			const correctTex = forward ? `x \\ge ${a}` : `x \\le ${a}`;
			const choices = shuffle(rng, [
				correct,
				forward ? `x ≤ ${a}` : `x ≥ ${a}`,
				`x > ${a}`,
				`x < ${a}`
			]);
			return {
				id,
				family: 'funktionen',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Definitionsbereich einer Wurzelfunktion',
				promptMd: forward
					? `Bestimme den Definitionsbereich der Funktion $f(x) = \\sqrt{x - ${a}}$.`
					: `Bestimme den Definitionsbereich der Funktion $f(x) = \\sqrt{${a} - x}$.`,
				answerKind: 'choice',
				choices,
				choiceAnswer: correct,
				stepsMd: [
					forward
						? `Der Radikand muss nichtnegativ sein: $x - ${a} \\ge 0$, also $x \\ge ${a}$.`
						: `Der Radikand ${a} - x muss nichtnegativ sein: $x \\le ${a}$.`,
					`Definitionsbereich: $D_f = \\{x \\in \\mathbb{R} \\mid ${correctTex}\\}$.`
				],
				solutionSummaryMd: `Definitionsbereich: **${correct}**`
			};
		}

		if (variant === 'funktionswert') {
			const kind = pick(rng, ['linear', 'quadratisch', 'exponentiell'] as const);
			if (kind === 'linear') {
				const a = randInt(rng, 2, 6);
				const b = randInt(rng, -5, 6);
				const x0 = randInt(rng, -3, 4);
				const ans = a * x0 + b;
				return {
					id,
					family: 'funktionen',
					subjectSlug: 'mathematik',
					difficulty: diff,
					title: 'Funktionswert einer linearen Funktion',
					promptMd: `Bestimme den Funktionswert $f(${x0})$ für $f(x) = ${a}x${signedTerm(b)}$.`,
					answerKind: 'numeric',
					numericAnswer: ans,
					tolerance: 0.01,
					stepsMd: [`Einsetzen: $f(${x0}) = ${a} \\cdot (${x0})${signedTerm(b)} = ${ans}$.`],
					solutionSummaryMd: `$f(${x0}) = ${ans}$`
				};
			}
			if (kind === 'quadratisch') {
				const a = randInt(rng, 1, 4);
				const b = randInt(rng, -4, 4);
				const c = randInt(rng, -5, 5);
				const x0 = randInt(rng, -3, 3);
				const ans = a * x0 * x0 + b * x0 + c;
				return {
					id,
					family: 'funktionen',
					subjectSlug: 'mathematik',
					difficulty: diff,
					title: 'Funktionswert einer quadratischen Funktion',
					promptMd: `Bestimme den Funktionswert $f(${x0})$ für $f(x) = ${a}x^2${signedTerm(b, 'x')}${signedTerm(c)}$.`,
					answerKind: 'numeric',
					numericAnswer: ans,
					tolerance: 0.01,
					stepsMd: [
						`Einsetzen: $f(${x0}) = ${a} \\cdot (${x0})^2${signedTerm(b, ` \\cdot (${x0})`)}${signedTerm(c)} = ${ans}$.`
					],
					solutionSummaryMd: `$f(${x0}) = ${ans}$`
				};
			}
			const a = randInt(rng, 2, 5);
			const x0 = randInt(rng, 0, 4);
			const ans = a * Math.pow(2, x0);
			return {
				id,
				family: 'funktionen',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Funktionswert einer Exponentialfunktion',
				promptMd: `Bestimme den Funktionswert $f(${x0})$ für $f(x) = ${a} \\cdot 2^{x}$.`,
				answerKind: 'numeric',
				numericAnswer: ans,
				tolerance: 0.01,
				stepsMd: [`Einsetzen: $f(${x0}) = ${a} \\cdot 2^{${x0}} = ${ans}$.`],
				solutionSummaryMd: `$f(${x0}) = ${ans}$`
			};
		}

		const cases = [
			{
				formula: `${randInt(rng, 2, 6)}x${signedTerm(randInt(rng, -5, 5))}`,
				answer: 'Lineare Funktion',
				reason: 'Die Variable $x$ kommt nur in der ersten Potenz vor.'
			},
			{
				formula: `${randInt(rng, 1, 4)}x^2${signedTerm(randInt(rng, -4, 4), 'x')}${signedTerm(randInt(rng, -3, 3))}`,
				answer: 'Quadratische Funktion',
				reason: 'Die Variable $x$ kommt in der zweiten Potenz vor.'
			},
			{
				formula: `${randInt(rng, 2, 5)} \\cdot 2^{x}`,
				answer: 'Exponentialfunktion',
				reason: 'Die Variable $x$ steht im Exponenten.'
			},
			{
				formula: `${randInt(rng, 2, 5)}\\ln(x) + ${randInt(rng, 1, 4)}`,
				answer: 'Logarithmusfunktion',
				reason: 'Die Variable $x$ steht im Argument des Logarithmus.'
			}
		];
		const c = pick(rng, cases);
		const choices = shuffle(rng, [
			'Lineare Funktion',
			'Quadratische Funktion',
			'Exponentialfunktion',
			'Logarithmusfunktion'
		]);
		return {
			id,
			family: 'funktionen',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Funktionsklasse erkennen',
			promptMd: `Ordne die Funktion $f(x) = ${c.formula}$ der richtigen Funktionsklasse zu.`,
			answerKind: 'choice',
			choices,
			choiceAnswer: c.answer,
			stepsMd: [`${c.reason}`, `Es handelt sich um eine ${c.answer}.`],
			solutionSummaryMd: `Funktionsklasse: **${c.answer}**`
		};
	}

	if (diff === 'pruefung') {
		const variant = pick(rng, ['nullstelle', 'logdomain', 'vertex'] as const);

		if (variant === 'nullstelle') {
			const a = randInt(rng, 2, 6);
			const x0 = randInt(rng, -4, 6);
			const b = -a * x0;
			return {
				id,
				family: 'funktionen',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Nullstelle einer linearen Funktion',
				promptMd: `Berechne die Nullstelle der linearen Funktion $f(x) = ${a}x${signedTerm(b)}$.`,
				answerKind: 'numeric',
				numericAnswer: x0,
				tolerance: 0.01,
				stepsMd: [
					`Nullsetzen: $${a}x${signedTerm(b)} = 0 \\implies ${a}x = ${-b}$.`,
					`Auflösen: $x = ${x0}$.`
				],
				solutionSummaryMd: `$x_0 = ${x0}$`
			};
		}

		if (variant === 'logdomain') {
			const a = randInt(rng, 2, 5);
			const x0 = randInt(rng, 1, 6);
			const b = a * x0;
			return {
				id,
				family: 'funktionen',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Definitionsbereich eines Logarithmus',
				promptMd: `Für die Funktion $f(x) = \\ln(${a}x - ${b})$ gilt $D_f = \\{x \\in \\mathbb{R} \\mid x > x_0\\}$. Bestimme $x_0$.`,
				answerKind: 'numeric',
				numericAnswer: x0,
				tolerance: 0.01,
				stepsMd: [
					`Das Argument des Logarithmus muss positiv sein: $${a}x - ${b} > 0$.`,
					`$${a}x > ${b} \\implies x > ${x0}$.`
				],
				solutionSummaryMd: `$x_0 = ${x0}$`
			};
		}

		const d = randInt(rng, 1, 5);
		const e = pick(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
		const correct = `(${d} | ${e})`;
		const choices = shuffle(rng, [correct, `(${-d} | ${e})`, `(${d} | ${-e})`, `(${-d} | ${-e})`]);
		return {
			id,
			family: 'funktionen',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Scheitelpunkt einer verschobenen Parabel',
			promptMd: `Gib den Scheitelpunkt der verschobenen Parabel $f(x) = (x - ${d})^2${signedTerm(e)}$ an.`,
			answerKind: 'choice',
			choices,
			choiceAnswer: correct,
			stepsMd: [
				`Der Term $(x - ${d})^2$ verschiebt die Normalparabel um ${d} nach rechts.`,
				`Der Summand ${e} verschiebt sie um ${Math.abs(e)} nach ${e > 0 ? 'oben' : 'unten'}.`,
				`Scheitelpunkt: $S(${d} \\mid ${e})$.`
			],
			solutionSummaryMd: `$S(${d} \\mid ${e})$`
		};
	}

	const variant = pick(rng, ['komposition', 'inverse', 'growth'] as const);

	if (variant === 'komposition') {
		const a = randInt(rng, 2, 4);
		const b = randInt(rng, -4, 4);
		const c = randInt(rng, 2, 4);
		const d = randInt(rng, -4, 4);
		const x0 = randInt(rng, -2, 3);
		const gv = c * x0 + d;
		const ans = a * gv + b;
		return {
			id,
			family: 'funktionen',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Verkettete Funktionen auswerten',
			promptMd: `Gegeben sind $f(x) = ${a}x${signedTerm(b)}$ und $g(x) = ${c}x${signedTerm(d)}$. Berechne $(f \\circ g)(${x0})$.`,
			answerKind: 'numeric',
			numericAnswer: ans,
			tolerance: 0.01,
			stepsMd: [
				`Zuerst die innere Funktion: $g(${x0}) = ${c} \\cdot (${x0})${signedTerm(d)} = ${gv}$.`,
				`Dann einsetzen: $f(${gv}) = ${a} \\cdot (${gv})${signedTerm(b)} = ${ans}$.`
			],
			solutionSummaryMd: `$(f \\circ g)(${x0}) = ${ans}$`
		};
	}

	if (variant === 'inverse') {
		const a = randInt(rng, 2, 5);
		const b = randInt(rng, -5, 5);
		const x0 = randInt(rng, -4, 5);
		const y0 = a * x0 + b;
		return {
			id,
			family: 'funktionen',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Umkehrfunktion berechnen',
			promptMd: `Bestimme $f^{-1}(${y0})$ für die Funktion $f(x) = ${a}x${signedTerm(b)}$.`,
			answerKind: 'numeric',
			numericAnswer: x0,
			tolerance: 0.01,
			stepsMd: [
				`Ansatz: $y = ${a}x${signedTerm(b)}$, also $x = \\frac{y${signedTerm(-b)}}{${a}}$.`,
				`Einsetzen von $y = ${y0}$: $x = \\frac{${y0}${signedTerm(-b)}}{${a}} = ${x0}$.`
			],
			solutionSummaryMd: `$f^{-1}(${y0}) = ${x0}$`
		};
	}

	const n0 = pick(rng, [100, 200, 500]);
	const doublingHours = pick(rng, [2, 4, 6]);
	const doublings = pick(rng, [1, 2, 3]);
	const hours = doublingHours * doublings;
	const ans = n0 * Math.pow(2, doublings);
	return {
		id,
		family: 'funktionen',
		subjectSlug: 'mathematik',
		difficulty: diff,
		title: 'Exponentielles Wachstum: Bakterienkultur',
		promptMd: `Eine Bakterienkultur startet mit ${n0} Bakterien und verdoppelt sich alle ${doublingHours} Stunden. Wie viele Bakterien sind nach ${hours} Stunden vorhanden?`,
		answerKind: 'numeric',
		numericAnswer: ans,
		tolerance: 0.5,
		stepsMd: [
			`Anzahl Verdopplungen: $n = \\frac{${hours}}{${doublingHours}} = ${doublings}$.`,
			`$N = ${n0} \\cdot 2^{${doublings}} = ${ans}$.`
		],
		solutionSummaryMd: `$N = ${ans}$`
	};
}

export function genTrigonometrie(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('trg', rng);

	if (diff === 'basis') {
		const variant = pick(rng, ['sin-ratio', 'radian', 'special'] as const);

		if (variant === 'sin-ratio') {
			const triples = [
				{ a: 3, c: 5 },
				{ a: 6, c: 10 },
				{ a: 5, c: 13 },
				{ a: 8, c: 17 },
				{ a: 9, c: 15 },
				{ a: 7, c: 25 },
				{ a: 12, c: 13 },
				{ a: 15, c: 17 }
			];
			const t = pick(rng, triples);
			const ans = roundTo(t.a / t.c, 2);
			return {
				id,
				family: 'trigonometrie',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Sinus im rechtwinkligen Dreieck',
				promptMd: `In einem rechtwinkligen Dreieck hat die Gegenkathete von $\\alpha$ die Länge $a = ${t.a}$ und die Hypotenuse die Länge $c = ${t.c}$. Berechne $\\sin(\\alpha)$ (2 Dezimalstellen).`,
				answerKind: 'numeric',
				numericAnswer: ans,
				tolerance: 0.02,
				stepsMd: [
					`$\\sin(\\alpha) = \\frac{\\text{Gegenkathete}}{\\text{Hypotenuse}} = \\frac{${t.a}}{${t.c}} \\approx ${ans}$.`
				],
				solutionSummaryMd: `$\\sin(\\alpha) \\approx ${ans}$`
			};
		}

		if (variant === 'radian') {
			const angles = [
				{ deg: 30, tex: '\\frac{\\pi}{6}' },
				{ deg: 45, tex: '\\frac{\\pi}{4}' },
				{ deg: 60, tex: '\\frac{\\pi}{3}' },
				{ deg: 90, tex: '\\frac{\\pi}{2}' },
				{ deg: 120, tex: '\\frac{2\\pi}{3}' },
				{ deg: 135, tex: '\\frac{3\\pi}{4}' },
				{ deg: 150, tex: '\\frac{5\\pi}{6}' },
				{ deg: 180, tex: '\\pi' },
				{ deg: 270, tex: '\\frac{3\\pi}{2}' },
				{ deg: 360, tex: '2\\pi' }
			];
			const c = pick(rng, angles);
			return {
				id,
				family: 'trigonometrie',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Bogenmass in Grad umrechnen',
				promptMd: `Rechne den Winkel $${c.tex}$ in Grad um.`,
				answerKind: 'numeric',
				unit: '°',
				numericAnswer: c.deg,
				tolerance: 0.01,
				stepsMd: [
					`Im Bogenmass entspricht $180^\\circ$ dem Wert $\\pi$.`,
					`Damit ist $${c.tex} = ${c.deg}^\\circ$.`
				],
				solutionSummaryMd: `$${c.deg}^\\circ$`
			};
		}

		const values = ['0', '1/2', '√2/2', '√3/2', '1'];
		const cases = [
			{ expr: '\\sin(30^\\circ)', answer: '1/2', tex: '\\frac{1}{2}' },
			{ expr: '\\sin(45^\\circ)', answer: '√2/2', tex: '\\frac{\\sqrt{2}}{2}' },
			{ expr: '\\sin(60^\\circ)', answer: '√3/2', tex: '\\frac{\\sqrt{3}}{2}' },
			{ expr: '\\sin(90^\\circ)', answer: '1', tex: '1' },
			{ expr: '\\cos(30^\\circ)', answer: '√3/2', tex: '\\frac{\\sqrt{3}}{2}' },
			{ expr: '\\cos(45^\\circ)', answer: '√2/2', tex: '\\frac{\\sqrt{2}}{2}' },
			{ expr: '\\cos(60^\\circ)', answer: '1/2', tex: '\\frac{1}{2}' },
			{ expr: '\\cos(90^\\circ)', answer: '0', tex: '0' },
			{ expr: '\\tan(45^\\circ)', answer: '1', tex: '1' },
			{ expr: '\\sin(0^\\circ)', answer: '0', tex: '0' },
			{ expr: '\\cos(0^\\circ)', answer: '1', tex: '1' }
		];
		const c = pick(rng, cases);
		const wrong = shuffle(
			rng,
			values.filter((v) => v !== c.answer)
		).slice(0, 3);
		const choices = shuffle(rng, [c.answer, ...wrong]);
		return {
			id,
			family: 'trigonometrie',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Trigonometrischer Wert besonderer Winkel',
			promptMd: `Welchen Wert hat $${c.expr}$?`,
			answerKind: 'choice',
			choices,
			choiceAnswer: c.answer,
			stepsMd: [
				`Die Werte folgen aus dem Einheitskreis bzw. den rechtwinkligen Dreiecken mit $30^\\circ$, $45^\\circ$ und $60^\\circ$.`,
				`Am Einheitskreis gilt $${c.expr} = ${c.tex}$.`
			],
			solutionSummaryMd: `$${c.expr} = ${c.tex}$`
		};
	}

	if (diff === 'pruefung') {
		const variant = pick(rng, ['tan-angle', 'sine-rule', 'cosine-rule'] as const);

		if (variant === 'tan-angle') {
			const pairs = [
				{ a: 3, b: 4 },
				{ a: 4, b: 3 },
				{ a: 5, b: 12 },
				{ a: 12, b: 5 },
				{ a: 8, b: 15 },
				{ a: 15, b: 8 },
				{ a: 7, b: 24 },
				{ a: 24, b: 7 }
			];
			const p = pick(rng, pairs);
			const ratio = roundTo(p.a / p.b, 4);
			const ans = roundTo((Math.atan(p.a / p.b) * 180) / Math.PI, 2);
			return {
				id,
				family: 'trigonometrie',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Winkel mit Tangens berechnen',
				promptMd: `In einem rechtwinkligen Dreieck sind die Gegenkathete $a = ${p.a}\\,\\text{cm}$ und die Ankathete $b = ${p.b}\\,\\text{cm}$. Berechne den Winkel $\\alpha$ in Grad (2 Dezimalstellen).`,
				answerKind: 'numeric',
				unit: '°',
				numericAnswer: ans,
				tolerance: 0.08,
				stepsMd: [
					`$\\tan(\\alpha) = \\frac{a}{b} = \\frac{${p.a}}{${p.b}} \\approx ${ratio}$.`,
					`$\\alpha = \\arctan(${ratio}) \\approx ${ans}^\\circ$.`
				],
				solutionSummaryMd: `$\\alpha \\approx ${ans}^\\circ$`
			};
		}

		if (variant === 'sine-rule') {
			const cases = [
				{ a: 10, alpha: 30, beta: 45 },
				{ a: 12, alpha: 45, beta: 60 },
				{ a: 8, alpha: 30, beta: 90 },
				{ a: 10, alpha: 60, beta: 45 },
				{ a: 12, alpha: 30, beta: 120 },
				{ a: 15, alpha: 45, beta: 30 }
			];
			const c = pick(rng, cases);
			const ans = roundTo(
				(c.a * Math.sin((c.beta * Math.PI) / 180)) / Math.sin((c.alpha * Math.PI) / 180),
				2
			);
			return {
				id,
				family: 'trigonometrie',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Sinussatz: Seite berechnen',
				promptMd: `In einem Dreieck sind $a = ${c.a}\\,\\text{cm}$, $\\alpha = ${c.alpha}^\\circ$ und $\\beta = ${c.beta}^\\circ$ gegeben. Berechne die Seite $b$ mit dem Sinussatz (2 Dezimalstellen).`,
				answerKind: 'numeric',
				unit: 'cm',
				numericAnswer: ans,
				tolerance: 0.06,
				stepsMd: [
					`Sinussatz: $\\frac{a}{\\sin(\\alpha)} = \\frac{b}{\\sin(\\beta)}$.`,
					`$b = \\frac{a \\cdot \\sin(\\beta)}{\\sin(\\alpha)} = \\frac{${c.a} \\cdot \\sin(${c.beta}^\\circ)}{\\sin(${c.alpha}^\\circ)} \\approx ${ans}$.`
				],
				solutionSummaryMd: `$b \\approx ${ans}\\,\\text{cm}$`
			};
		}

		const cases = [
			{ b: 5, c: 8, alpha: 60 },
			{ b: 7, c: 8, alpha: 60 },
			{ b: 3, c: 5, alpha: 120 },
			{ b: 6, c: 10, alpha: 60 },
			{ b: 4, c: 6, alpha: 90 },
			{ b: 8, c: 10, alpha: 120 }
		];
		const c = pick(rng, cases);
		const aSquared = c.b * c.b + c.c * c.c - 2 * c.b * c.c * Math.cos((c.alpha * Math.PI) / 180);
		const ans = roundTo(Math.sqrt(aSquared), 2);
		return {
			id,
			family: 'trigonometrie',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Kosinussatz: Seite berechnen',
			promptMd: `In einem Dreieck sind $b = ${c.b}\\,\\text{cm}$, $c = ${c.c}\\,\\text{cm}$ und der eingeschlossene Winkel $\\alpha = ${c.alpha}^\\circ$ gegeben. Berechne die Seite $a$ mit dem Kosinussatz (2 Dezimalstellen).`,
			answerKind: 'numeric',
			unit: 'cm',
			numericAnswer: ans,
			tolerance: 0.06,
			stepsMd: [
				`Kosinussatz: $a^2 = b^2 + c^2 - 2bc\\cos(\\alpha)$.`,
				`$a^2 = ${c.b}^2 + ${c.c}^2 - 2 \\cdot ${c.b} \\cdot ${c.c} \\cdot \\cos(${c.alpha}^\\circ) = ${roundTo(aSquared, 2)}$.`,
				`$a = \\sqrt{${roundTo(aSquared, 2)}} \\approx ${ans}$.`
			],
			solutionSummaryMd: `$a \\approx ${ans}\\,\\text{cm}$`
		};
	}

	const variant = pick(rng, ['trig-eq', 'cos-from-sin', 'area-sin'] as const);

	if (variant === 'trig-eq') {
		const cases = [
			{
				eq: '\\sin(x) = \\frac{1}{2}',
				deg: 30,
				expl: `$\\sin^{-1}(\\frac{1}{2}) = 30^\\circ$; im I. Quadranten positiv, kleinste positive Lösung $30^\\circ$.`
			},
			{
				eq: '\\cos(x) = \\frac{1}{2}',
				deg: 60,
				expl: `$\\cos^{-1}(\\frac{1}{2}) = 60^\\circ$; im I. Quadranten positiv, kleinste positive Lösung $60^\\circ$.`
			},
			{
				eq: '\\tan(x) = 1',
				deg: 45,
				expl: `$\\tan^{-1}(1) = 45^\\circ$; im I. Quadranten positiv, kleinste positive Lösung $45^\\circ$.`
			},
			{
				eq: '\\sin(x) = \\frac{\\sqrt{2}}{2}',
				deg: 45,
				expl: `Grundwinkel $45^\\circ$; im I. Quadranten positiv, kleinste Lösung $45^\\circ$.`
			},
			{
				eq: '\\cos(x) = \\frac{\\sqrt{3}}{2}',
				deg: 30,
				expl: `Grundwinkel $30^\\circ$; im I. Quadranten positiv, kleinste Lösung $30^\\circ$.`
			},
			{
				eq: '\\sin(x) = \\frac{\\sqrt{3}}{2}',
				deg: 60,
				expl: `Grundwinkel $60^\\circ$; im I. Quadranten positiv, kleinste Lösung $60^\\circ$.`
			},
			{
				eq: '\\sin(x) = -\\frac{1}{2}',
				deg: 210,
				expl: `Grundwinkel $30^\\circ$; negativ im III. und IV. Quadranten, kleinste positive Lösung $180^\\circ + 30^\\circ = 210^\\circ$.`
			},
			{
				eq: '\\cos(x) = -\\frac{1}{2}',
				deg: 120,
				expl: `Grundwinkel $60^\\circ$; negativ im II. und III. Quadranten, kleinste positive Lösung $180^\\circ - 60^\\circ = 120^\\circ$.`
			},
			{
				eq: '\\tan(x) = -1',
				deg: 135,
				expl: `Grundwinkel $45^\\circ$; negativ im II. und IV. Quadranten, kleinste positive Lösung $180^\\circ - 45^\\circ = 135^\\circ$.`
			},
			{
				eq: '\\cos(x) = -\\frac{\\sqrt{2}}{2}',
				deg: 135,
				expl: `Grundwinkel $45^\\circ$; negativ im II. Quadranten, kleinste positive Lösung $180^\\circ - 45^\\circ = 135^\\circ$.`
			},
			{
				eq: '\\sin(x) = -\\frac{\\sqrt{2}}{2}',
				deg: 225,
				expl: `Grundwinkel $45^\\circ$; negativ im III. Quadranten, kleinste positive Lösung $180^\\circ + 45^\\circ = 225^\\circ$.`
			}
		];
		const c = pick(rng, cases);
		return {
			id,
			family: 'trigonometrie',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Trigonometrische Gleichung lösen',
			promptMd: `Bestimme die kleinste positive Lösung $x \\in (0^\\circ; 360^\\circ)$ der Gleichung $${c.eq}$.`,
			answerKind: 'numeric',
			unit: '°',
			numericAnswer: c.deg,
			tolerance: 0.1,
			stepsMd: [`${c.expl}`],
			solutionSummaryMd: `$x_{\\min} = ${c.deg}^\\circ$`
		};
	}

	if (variant === 'cos-from-sin') {
		const sinValue = pick(rng, [0.6, 0.8, 0.28, 0.5, 0.3, 0.96]);
		const ans = roundTo(Math.sqrt(1 - sinValue * sinValue), 2);
		return {
			id,
			family: 'trigonometrie',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Kosinus aus Sinus bestimmen',
			promptMd: `Für einen spitzen Winkel $\\alpha$ gilt $\\sin(\\alpha) = ${sinValue}$. Berechne $\\cos(\\alpha)$ (2 Dezimalstellen).`,
			answerKind: 'numeric',
			numericAnswer: ans,
			tolerance: 0.03,
			stepsMd: [
				`Trigonometrischer Pythagoras: $\\sin^2(\\alpha) + \\cos^2(\\alpha) = 1$.`,
				`$\\cos(\\alpha) = \\sqrt{1 - ${sinValue}^2} = \\sqrt{${roundTo(1 - sinValue * sinValue, 4)}} \\approx ${ans}$.`
			],
			solutionSummaryMd: `$\\cos(\\alpha) \\approx ${ans}$`
		};
	}

	const cases = [
		{ b: 6, c: 8, alpha: 30 },
		{ b: 8, c: 10, alpha: 45 },
		{ b: 6, c: 10, alpha: 60 },
		{ b: 5, c: 8, alpha: 30 },
		{ b: 10, c: 12, alpha: 30 },
		{ b: 8, c: 12, alpha: 60 },
		{ b: 7, c: 10, alpha: 45 },
		{ b: 10, c: 10, alpha: 120 }
	];
	const c = pick(rng, cases);
	const ans = roundTo(0.5 * c.b * c.c * Math.sin((c.alpha * Math.PI) / 180), 2);
	return {
		id,
		family: 'trigonometrie',
		subjectSlug: 'mathematik',
		difficulty: diff,
		title: 'Fläche eines Dreiecks mit Sinus',
		promptMd: `Berechne den Flächeninhalt eines Dreiecks mit $b = ${c.b}\\,\\text{cm}$, $c = ${c.c}\\,\\text{cm}$ und dem eingeschlossenen Winkel $\\alpha = ${c.alpha}^\\circ$ (2 Dezimalstellen).`,
		answerKind: 'numeric',
		unit: 'cm²',
		numericAnswer: ans,
		tolerance: 0.06,
		stepsMd: [
			`Formel: $A = \\frac{1}{2} \\cdot b \\cdot c \\cdot \\sin(\\alpha)$.`,
			`$A = \\frac{1}{2} \\cdot ${c.b} \\cdot ${c.c} \\cdot \\sin(${c.alpha}^\\circ) \\approx ${ans}$.`
		],
		solutionSummaryMd: `$A \\approx ${ans}\\,\\text{cm}^2$`
	};
}

export function genFolgen(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('fol', rng);

	if (diff === 'basis') {
		const variant = pick(rng, ['arith-n', 'geom-n', 'recurrence'] as const);

		if (variant === 'arith-n') {
			const a1 = randInt(rng, -3, 6);
			const d = pick(rng, [2, 3, 4, 5, -2, -3]);
			const n = randInt(rng, 5, 10);
			const ans = a1 + (n - 1) * d;
			return {
				id,
				family: 'folgen',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Arithmetische Folge: n-tes Glied',
				promptMd: `Eine arithmetische Folge hat $a_1 = ${a1}$ und die Differenz $d = ${d}$. Berechne das Glied $a_{${n}}$.`,
				answerKind: 'numeric',
				numericAnswer: ans,
				tolerance: 0.01,
				stepsMd: [
					`$a_n = a_1 + (n - 1)d$.`,
					`$a_{${n}} = ${a1} + ${n - 1} \\cdot (${d}) = ${ans}$.`
				],
				solutionSummaryMd: `$a_{${n}} = ${ans}$`
			};
		}

		if (variant === 'geom-n') {
			const b1 = randInt(rng, 1, 5);
			const q = randInt(rng, 2, 4);
			const n = randInt(rng, 3, 6);
			const ans = b1 * Math.pow(q, n - 1);
			return {
				id,
				family: 'folgen',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Geometrische Folge: n-tes Glied',
				promptMd: `Eine geometrische Folge hat $b_1 = ${b1}$ und den Quotienten $q = ${q}$. Berechne das Glied $b_{${n}}$.`,
				answerKind: 'numeric',
				numericAnswer: ans,
				tolerance: 0.01,
				stepsMd: [
					`$b_n = b_1 \\cdot q^{n - 1}$.`,
					`$b_{${n}} = ${b1} \\cdot ${q}^{${n - 1}} = ${ans}$.`
				],
				solutionSummaryMd: `$b_{${n}} = ${ans}$`
			};
		}

		const a1 = randInt(rng, 1, 4);
		const k = randInt(rng, 2, 3);
		const c = randInt(rng, 1, 4);
		const a2 = k * a1 + c;
		const a3 = k * a2 + c;
		const a4 = k * a3 + c;
		return {
			id,
			family: 'folgen',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Rekursive Folge: viertes Glied',
			promptMd: `Eine Folge ist rekursiv definiert durch $a_1 = ${a1}$ und $a_{n+1} = ${k}a_n + ${c}$. Bestimme $a_4$.`,
			answerKind: 'numeric',
			numericAnswer: a4,
			tolerance: 0.01,
			stepsMd: [
				`$a_2 = ${k} \\cdot ${a1} + ${c} = ${a2}$.`,
				`$a_3 = ${k} \\cdot ${a2} + ${c} = ${a3}$.`,
				`$a_4 = ${k} \\cdot ${a3} + ${c} = ${a4}$.`
			],
			solutionSummaryMd: `$a_4 = ${a4}$`
		};
	}

	if (diff === 'pruefung') {
		const variant = pick(rng, ['arith-sum', 'geom-sum', 'compound'] as const);

		if (variant === 'arith-sum') {
			const a1 = randInt(rng, 1, 6);
			const d = randInt(rng, 2, 5);
			const n = randInt(rng, 5, 10);
			const sum = (n / 2) * (2 * a1 + (n - 1) * d);
			return {
				id,
				family: 'folgen',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Arithmetische Reihe: Summe',
				promptMd: `Berechne die Summe der ersten ${n} Glieder der arithmetischen Folge mit $a_1 = ${a1}$ und $d = ${d}$.`,
				answerKind: 'numeric',
				numericAnswer: sum,
				tolerance: 0.01,
				stepsMd: [
					`$S_n = \\frac{n}{2}(2a_1 + (n - 1)d)$.`,
					`$S_{${n}} = \\frac{${n}}{2} \\cdot (2 \\cdot ${a1} + ${n - 1} \\cdot ${d}) = ${sum}$.`
				],
				solutionSummaryMd: `$S_{${n}} = ${sum}$`
			};
		}

		if (variant === 'geom-sum') {
			const a1 = randInt(rng, 1, 4);
			const q = randInt(rng, 2, 3);
			const n = randInt(rng, 3, 6);
			const sum = (a1 * (Math.pow(q, n) - 1)) / (q - 1);
			return {
				id,
				family: 'folgen',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Geometrische Reihe: Summe',
				promptMd: `Berechne die Summe der ersten ${n} Glieder der geometrischen Folge mit $a_1 = ${a1}$ und $q = ${q}$.`,
				answerKind: 'numeric',
				numericAnswer: sum,
				tolerance: 0.01,
				stepsMd: [
					`$S_n = a_1 \\cdot \\frac{q^n - 1}{q - 1}$.`,
					`$S_{${n}} = ${a1} \\cdot \\frac{${q}^{${n}} - 1}{${q} - 1} = ${sum}$.`
				],
				solutionSummaryMd: `$S_{${n}} = ${sum}$`
			};
		}

		const k0 = pick(rng, [1000, 2000, 2500, 5000, 10000]);
		const p = pick(rng, [2, 3, 4, 5]);
		const n = pick(rng, [2, 3, 4]);
		const ans = roundTo(k0 * Math.pow(1 + p / 100, n), 2);
		return {
			id,
			family: 'folgen',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Zinseszins berechnen',
			promptMd: `Ein Kapital von ${k0} Franken wird mit ${p} % jährlich verzinst (Zinseszins). Wie hoch ist das Kapital nach ${n} Jahren (2 Dezimalstellen)?`,
			answerKind: 'numeric',
			unit: 'Franken',
			numericAnswer: ans,
			tolerance: 0.05,
			stepsMd: [
				`Formel: $K_n = K_0 \\cdot (1 + \\frac{p}{100})^n$.`,
				`$K_{${n}} = ${k0} \\cdot (1 + \\frac{${p}}{100})^{${n}} \\approx ${ans}$.`
			],
			solutionSummaryMd: `$K \\approx ${ans}$ Franken`
		};
	}

	const variant = pick(rng, ['limit', 'infinite-geo', 'decay'] as const);

	if (variant === 'limit') {
		const pairs = [
			{ a: 6, c: 3 },
			{ a: 8, c: 2 },
			{ a: 9, c: 3 },
			{ a: 12, c: 4 },
			{ a: 5, c: 2 },
			{ a: 7, c: 2 },
			{ a: 4, c: 5 },
			{ a: 10, c: 4 },
			{ a: 6, c: 4 }
		];
		const p = pick(rng, pairs);
		const b = randInt(rng, 1, 9);
		const d = randInt(rng, 1, 9);
		const ans = roundTo(p.a / p.c, 2);
		return {
			id,
			family: 'folgen',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Grenzwert einer rationalen Folge',
			promptMd: `Bestimme den Grenzwert $\\lim_{n \\to \\infty} \\frac{${p.a}n + ${b}}{${p.c}n + ${d}}$.`,
			answerKind: 'numeric',
			numericAnswer: ans,
			tolerance: 0.02,
			stepsMd: [
				`Zähler und Nenner durch $n$ teilen.`,
				`$\\frac{${p.a} + ${b}/n}{${p.c} + ${d}/n} \\to \\frac{${p.a}}{${p.c}} = ${ans}$ für $n \\to \\infty$.`
			],
			solutionSummaryMd: `$\\lim_{n \\to \\infty} a_n = ${ans}$`
		};
	}

	if (variant === 'infinite-geo') {
		const cases = [
			{ a1: 4, q: 0.5, qTex: '\\frac{1}{2}' },
			{ a1: 6, q: 0.5, qTex: '\\frac{1}{2}' },
			{ a1: 9, q: 1 / 3, qTex: '\\frac{1}{3}' },
			{ a1: 12, q: 2 / 3, qTex: '\\frac{2}{3}' },
			{ a1: 8, q: 0.25, qTex: '\\frac{1}{4}' },
			{ a1: 5, q: 0.5, qTex: '\\frac{1}{2}' },
			{ a1: 10, q: 0.75, qTex: '\\frac{3}{4}' }
		];
		const c = pick(rng, cases);
		const ans = roundTo(c.a1 / (1 - c.q), 2);
		return {
			id,
			family: 'folgen',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Unendliche geometrische Reihe',
			promptMd: `Berechne den Wert der unendlichen geometrischen Reihe $\\sum_{k=0}^{\\infty} ${c.a1} \\cdot \\left(${c.qTex}\\right)^k$.`,
			answerKind: 'numeric',
			numericAnswer: ans,
			tolerance: 0.03,
			stepsMd: [
				`Für $|q| < 1$ gilt $\\sum_{k=0}^{\\infty} a_1 q^k = \\frac{a_1}{1 - q}$.`,
				`$S = \\frac{${c.a1}}{1 - ${c.qTex}} = ${ans}$.`
			],
			solutionSummaryMd: `$S = ${ans}$`
		};
	}

	const b0 = pick(rng, [1000, 2000, 5000, 8000]);
	const p = pick(rng, [10, 20, 25, 50]);
	const t = pick(rng, [2, 3, 4]);
	const factor = roundTo(1 - p / 100, 2);
	const ans = roundTo(b0 * Math.pow(factor, t), 2);
	return {
		id,
		family: 'folgen',
		subjectSlug: 'mathematik',
		difficulty: diff,
		title: 'Prozentuale Abnahme',
		promptMd: `Ein Bestand von ${b0} Einheiten nimmt jährlich um ${p} % ab. Wie viele Einheiten sind nach ${t} Jahren vorhanden (2 Dezimalstellen)?`,
		answerKind: 'numeric',
		numericAnswer: ans,
		tolerance: 0.05,
		stepsMd: [
			`Abnahmefaktor pro Jahr: $q = 1 - \\frac{${p}}{100} = ${factor}$.`,
			`$B(t) = ${b0} \\cdot q^{${t}} = ${b0} \\cdot ${factor}^{${t}} \\approx ${ans}$.`
		],
		solutionSummaryMd: `$B(${t}) \\approx ${ans}$`
	};
}

export function genStereometrie(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('ste', rng);

	if (diff === 'basis') {
		const variant = pick(rng, ['quader', 'kreis', 'pythagoras'] as const);

		if (variant === 'quader') {
			const a = randInt(rng, 2, 10);
			const b = randInt(rng, 2, 10);
			const c = randInt(rng, 2, 10);
			const v = a * b * c;
			return {
				id,
				family: 'stereometrie',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Volumen eines Quaders',
				promptMd: `Ein Quader hat die Kantenlängen $a = ${a}\\,\\text{cm}$, $b = ${b}\\,\\text{cm}$ und $c = ${c}\\,\\text{cm}$. Berechne sein Volumen $V$ in $\\text{cm}^3$.`,
				answerKind: 'numeric',
				unit: 'cm³',
				numericAnswer: v,
				tolerance: 0.01,
				stepsMd: [
					`$V = a \\cdot b \\cdot c = ${a} \\cdot ${b} \\cdot ${c} = ${v}\\,\\text{cm}^3$.`
				],
				solutionSummaryMd: `$V = ${v}\\,\\text{cm}^3$`
			};
		}

		if (variant === 'kreis') {
			const r = randInt(rng, 2, 10);
			const ans = roundTo(Math.PI * r * r, 2);
			return {
				id,
				family: 'stereometrie',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Fläche eines Kreises',
				promptMd: `Berechne den Flächeninhalt eines Kreises mit Radius $r = ${r}\\,\\text{cm}$ (2 Dezimalstellen).`,
				answerKind: 'numeric',
				unit: 'cm²',
				numericAnswer: ans,
				tolerance: 0.05,
				stepsMd: [`$A = \\pi r^2 = \\pi \\cdot ${r}^2 \\approx ${ans}\\,\\text{cm}^2$.`],
				solutionSummaryMd: `$A \\approx ${ans}\\,\\text{cm}^2$`
			};
		}

		const triples = [
			{ a: 3, b: 4, c: 5 },
			{ a: 6, b: 8, c: 10 },
			{ a: 5, b: 12, c: 13 },
			{ a: 9, b: 12, c: 15 },
			{ a: 8, b: 15, c: 17 },
			{ a: 7, b: 24, c: 25 },
			{ a: 12, b: 16, c: 20 },
			{ a: 10, b: 24, c: 26 }
		];
		const t = pick(rng, triples);
		const swap = pick(rng, [true, false]);
		const a = swap ? t.b : t.a;
		const b = swap ? t.a : t.b;
		return {
			id,
			family: 'stereometrie',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Pythagoras: Hypotenuse',
			promptMd: `Ein rechtwinkliges Dreieck hat die Katheten $a = ${a}\\,\\text{cm}$ und $b = ${b}\\,\\text{cm}$. Berechne die Hypotenuse $c$ in cm.`,
			answerKind: 'numeric',
			unit: 'cm',
			numericAnswer: t.c,
			tolerance: 0.01,
			stepsMd: [
				`$c^2 = a^2 + b^2 = ${a}^2 + ${b}^2 = ${t.c * t.c}$.`,
				`$c = \\sqrt{${t.c * t.c}} = ${t.c}$.`
			],
			solutionSummaryMd: `$c = ${t.c}\\,\\text{cm}$`
		};
	}

	if (diff === 'pruefung') {
		const variant = pick(rng, ['pyramide', 'zylinder', 'kugel'] as const);

		if (variant === 'pyramide') {
			const a = pick(rng, [3, 4, 5, 6, 8, 9]);
			const h = pick(rng, [3, 6, 9, 12]);
			const v = (a * a * h) / 3;
			return {
				id,
				family: 'stereometrie',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Volumen einer Pyramide',
				promptMd: `Eine quadratische Pyramide hat die Grundkante $a = ${a}\\,\\text{cm}$ und die Höhe $h = ${h}\\,\\text{cm}$. Berechne ihr Volumen in $\\text{cm}^3$.`,
				answerKind: 'numeric',
				unit: 'cm³',
				numericAnswer: v,
				tolerance: 0.01,
				stepsMd: [
					`$V = \\frac{1}{3} \\cdot a^2 \\cdot h = \\frac{1}{3} \\cdot ${a}^2 \\cdot ${h} = ${v}\\,\\text{cm}^3$.`
				],
				solutionSummaryMd: `$V = ${v}\\,\\text{cm}^3$`
			};
		}

		if (variant === 'zylinder') {
			const r = randInt(rng, 2, 6);
			const h = pick(rng, [3, 5, 7, 8, 10, 12]);
			const ans = roundTo(2 * Math.PI * r * (r + h), 2);
			return {
				id,
				family: 'stereometrie',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Oberfläche eines Zylinders',
				promptMd: `Ein Zylinder hat den Radius $r = ${r}\\,\\text{cm}$ und die Höhe $h = ${h}\\,\\text{cm}$. Berechne seine Oberfläche in $\\text{cm}^2$ (2 Dezimalstellen).`,
				answerKind: 'numeric',
				unit: 'cm²',
				numericAnswer: ans,
				tolerance: 0.05,
				stepsMd: [
					`$O = 2\\pi r^2 + 2\\pi r h = 2\\pi r(r + h)$.`,
					`$O = 2\\pi \\cdot ${r} \\cdot (${r} + ${h}) \\approx ${ans}$.`
				],
				solutionSummaryMd: `$O \\approx ${ans}\\,\\text{cm}^2$`
			};
		}

		const r = pick(rng, [2, 3, 4, 5, 6, 8]);
		const ans = roundTo((4 / 3) * Math.PI * r * r * r, 2);
		return {
			id,
			family: 'stereometrie',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Volumen einer Kugel',
			promptMd: `Eine Kugel hat den Radius $r = ${r}\\,\\text{cm}$. Berechne ihr Volumen in $\\text{cm}^3$ (2 Dezimalstellen).`,
			answerKind: 'numeric',
			unit: 'cm³',
			numericAnswer: ans,
			tolerance: 0.05,
			stepsMd: [`$V = \\frac{4}{3}\\pi r^3 = \\frac{4}{3}\\pi \\cdot ${r}^3 \\approx ${ans}$.`],
			solutionSummaryMd: `$V \\approx ${ans}\\,\\text{cm}^3$`
		};
	}

	const variant = pick(rng, ['scale', 'triangle-type', 'kegel'] as const);

	if (variant === 'scale') {
		const k = pick(rng, [10, 20, 25, 50, 100]);
		const a0 = pick(rng, [100, 200, 400, 1000, 2500]);
		const ans = roundTo(a0 / (k * k), 2);
		return {
			id,
			family: 'stereometrie',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Massstab: Flächenverhältnis',
			promptMd: `Ein Modell wird im Massstab 1:${k} hergestellt. Die Oberfläche des Originals beträgt $A_0 = ${a0}\\,\\text{m}^2$. Berechne die Oberfläche des Modells in $\\text{m}^2$ (2 Dezimalstellen).`,
			answerKind: 'numeric',
			unit: 'm²',
			numericAnswer: ans,
			tolerance: 0.05,
			stepsMd: [
				`Längen schrumpfen um den Faktor ${k}, Flächen um den Faktor ${k}^2 = ${k * k}.`,
				`$A_{\\text{Modell}} = \\frac{${a0}}{${k * k}} = ${ans}\\,\\text{m}^2$.`
			],
			solutionSummaryMd: `$A_{\\text{Modell}} = ${ans}\\,\\text{m}^2$`
		};
	}

	if (variant === 'triangle-type') {
		const cases = [
			{ a: 6, b: 8, c: 10, type: 'Rechtwinklig' },
			{ a: 5, b: 12, c: 13, type: 'Rechtwinklig' },
			{ a: 9, b: 40, c: 41, type: 'Rechtwinklig' },
			{ a: 4, b: 5, c: 7, type: 'Stumpfwinklig' },
			{ a: 5, b: 6, c: 8, type: 'Stumpfwinklig' },
			{ a: 3, b: 4, c: 6, type: 'Stumpfwinklig' },
			{ a: 2, b: 3, c: 4, type: 'Stumpfwinklig' },
			{ a: 5, b: 6, c: 7, type: 'Spitzwinklig' },
			{ a: 6, b: 7, c: 8, type: 'Spitzwinklig' },
			{ a: 8, b: 9, c: 12, type: 'Spitzwinklig' }
		];
		const c = pick(rng, cases);
		const choices = shuffle(rng, [
			'Rechtwinklig',
			'Spitzwinklig',
			'Stumpfwinklig',
			'Nicht konstruierbar'
		]);
		const relation = c.type === 'Rechtwinklig' ? '=' : c.type === 'Spitzwinklig' ? '<' : '>';
		return {
			id,
			family: 'stereometrie',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Kehrsatz des Pythagoras: Dreiecksart',
			promptMd: `Ein Dreieck hat die Seitenlängen $a = ${c.a}$, $b = ${c.b}$ und $c = ${c.c}$ (dabei ist $c$ die längste Seite). Welche Aussage ist richtig?`,
			answerKind: 'choice',
			choices,
			choiceAnswer: c.type,
			stepsMd: [
				`Vergleiche $c^2$ mit $a^2 + b^2$: $${c.c}^2 = ${c.c * c.c}$ und $${c.a}^2 + ${c.b}^2 = ${c.a * c.a + c.b * c.b}$.`,
				c.type === 'Rechtwinklig'
					? 'Da $c^2 = a^2 + b^2$ gilt, ist das Dreieck rechtwinklig (Kehrsatz des Pythagoras).'
					: c.type === 'Spitzwinklig'
						? 'Da $c^2 < a^2 + b^2$ gilt, ist das Dreieck spitzwinklig.'
						: 'Da $c^2 > a^2 + b^2$ gilt, ist das Dreieck stumpfwinklig.'
			],
			solutionSummaryMd: `Dreiecksart: **${c.type}** (Vergleich: $c^2 ${relation} a^2 + b^2$).`
		};
	}

	const r = randInt(rng, 2, 6);
	const h = pick(rng, [3, 6, 9, 12]);
	const ans = roundTo((1 / 3) * Math.PI * r * r * h, 2);
	return {
		id,
		family: 'stereometrie',
		subjectSlug: 'mathematik',
		difficulty: diff,
		title: 'Volumen eines Kegels',
		promptMd: `Ein Kegel hat den Radius $r = ${r}\\,\\text{cm}$ und die Höhe $h = ${h}\\,\\text{cm}$. Berechne sein Volumen in $\\text{cm}^3$ (2 Dezimalstellen).`,
		answerKind: 'numeric',
		unit: 'cm³',
		numericAnswer: ans,
		tolerance: 0.05,
		stepsMd: [
			`$V = \\frac{1}{3}\\pi r^2 h = \\frac{1}{3}\\pi \\cdot ${r}^2 \\cdot ${h} \\approx ${ans}$.`
		],
		solutionSummaryMd: `$V \\approx ${ans}\\,\\text{cm}^3$`
	};
}
