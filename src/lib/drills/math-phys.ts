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

function nCk(n: number, k: number): number {
	if (k < 0 || k > n) return 0;
	let res = 1;
	for (let i = 1; i <= k; i++) {
		res = (res * (n - k + i)) / i;
	}
	return res;
}

/** Formats ` + 3x` / ` - 2x` / `` for a signed coefficient. */
function signedTerm(coef: number, body = ''): string {
	if (coef === 0) return '';
	return coef > 0 ? ` + ${coef}${body}` : ` - ${Math.abs(coef)}${body}`;
}

function vec3(x: number | string, y: number | string, z: number | string): string {
	return `\\begin{pmatrix}${x}\\\\${y}\\\\${z}\\end{pmatrix}`;
}

function vec2(x: number | string, y: number | string): string {
	return `\\begin{pmatrix}${x}\\\\${y}\\end{pmatrix}`;
}

export function genAbleitung(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('abl', rng);

	if (diff === 'basis') {
		const variant = pick(rng, ['potenz', 'tangentensteigung', 'rational'] as const);

		if (variant === 'potenz') {
			const a = randInt(rng, 2, 6);
			const n = randInt(rng, 2, 4);
			const b = randInt(rng, 1, 7);
			const x0 = randInt(rng, 1, 3);
			const ans = a * n * Math.pow(x0, n - 1) + b;
			return {
				id,
				family: 'ableitung',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Ableitung an einer Stelle',
				promptMd: `Berechne $f'(${x0})$ für die Funktion $f(x) = ${a}x^{${n}} + ${b}x - 4$.`,
				answerKind: 'numeric',
				numericAnswer: ans,
				tolerance: 0.01,
				stepsMd: [
					`Potenzregel anwenden: $f'(x) = ${a * n}x^{${n - 1}} + ${b}$.`,
					`$x = ${x0}$ einsetzen: $f'(${x0}) = ${a * n} \\cdot ${x0}^{${n - 1}} + ${b} = ${ans}$.`
				],
				solutionSummaryMd: `$$f'(${x0}) = ${ans}$$`
			};
		}

		if (variant === 'tangentensteigung') {
			const a = randInt(rng, 1, 5);
			const b = randInt(rng, -4, 6);
			const c = randInt(rng, -5, 5);
			const x0 = randInt(rng, -2, 3);
			const ans = 2 * a * x0 + b;
			return {
				id,
				family: 'ableitung',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Steigung der Tangente',
				promptMd: `Wie gross ist die Steigung der Tangente an $f(x) = ${a}x^2${signedTerm(b, 'x')}${signedTerm(c)}$ an der Stelle $x_0 = ${x0}$?`,
				answerKind: 'numeric',
				numericAnswer: ans,
				tolerance: 0.01,
				stepsMd: [
					`Erste Ableitung: $f'(x) = ${2 * a}x${signedTerm(b)}$.`,
					`Tangentensteigung ist $f'(${x0}) = ${2 * a} \\cdot (${x0})${signedTerm(b)} = ${ans}$.`
				],
				solutionSummaryMd: `$m = f'(${x0}) = ${ans}$`
			};
		}

		const a = randInt(rng, 1, 4);
		const b = randInt(rng, 1, 5);
		const x0 = randInt(rng, 1, 3);
		const ans = roundTo(b - a / (x0 * x0), 2);
		return {
			id,
			family: 'ableitung',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Ableitung einer rationalen Funktion',
			promptMd: `Berechne $f'(${x0})$ für $f(x) = \\frac{${a}}{x} + ${b}x$.`,
			answerKind: 'numeric',
			numericAnswer: ans,
			tolerance: 0.02,
			stepsMd: [
				`Schreibe $\\frac{${a}}{x} = ${a}x^{-1}$ und leite ab: $f'(x) = -\\frac{${a}}{x^2} + ${b}$.`,
				`Einsetzen: $f'(${x0}) = -\\frac{${a}}{${x0 * x0}} + ${b} = ${ans}$ (gerundet).`
			],
			solutionSummaryMd: `$f'(${x0}) \\approx ${ans}$`
		};
	}

	if (diff === 'pruefung') {
		const variant = pick(rng, ['ketten-e', 'produkt', 'ln-kette'] as const);

		if (variant === 'ketten-e') {
			const k = randInt(rng, 2, 4);
			const a = randInt(rng, 1, 5);
			const x0 = 0;
			const ans = a * k;
			return {
				id,
				family: 'ableitung',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Kettenregel mit e-Funktion',
				promptMd: `Bestimme $f'(${x0})$ für $f(x) = ${a}e^{${k}x}$.`,
				answerKind: 'numeric',
				numericAnswer: ans,
				tolerance: 0.01,
				stepsMd: [
					`Kettenregel: äussere Ableitung $e^{${k}x}$ mal innere Ableitung $${k}$.`,
					`$f'(x) = ${a * k}e^{${k}x}$.`,
					`Einsetzen von $x=${x0}$: $f'(0) = ${a * k} \\cdot e^0 = ${ans}$.`
				],
				solutionSummaryMd: `$f'(0) = ${ans}$`
			};
		}

		if (variant === 'produkt') {
			const a = randInt(rng, 1, 4);
			const b = randInt(rng, 1, 5);
			const c = randInt(rng, 1, 3);
			const d = randInt(rng, 1, 4);
			const x0 = randInt(rng, 1, 2);
			const u = a * x0 + b;
			const v = c * x0 * x0 + d;
			const ans = a * v + u * (2 * c * x0);
			return {
				id,
				family: 'ableitung',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Produktregel an einer Stelle',
				promptMd: `Berechne $f'(${x0})$ für $f(x) = (${a}x + ${b})(${c}x^2 + ${d})$ mit der Produktregel.`,
				answerKind: 'numeric',
				numericAnswer: ans,
				tolerance: 0.01,
				stepsMd: [
					`Produktregel: $(uv)' = u'v + uv'$ mit $u = ${a}x + ${b}$ ($u' = ${a}$) und $v = ${c}x^2 + ${d}$ ($v' = ${2 * c}x$).`,
					`$f'(x) = ${a}(${c}x^2 + ${d}) + (${a}x + ${b}) \\cdot ${2 * c}x$.`,
					`Einsetzen von $x = ${x0}$: $f'(${x0}) = ${a} \\cdot ${v} + ${u} \\cdot ${2 * c * x0} = ${ans}$.`
				],
				solutionSummaryMd: `$f'(${x0}) = ${ans}$`
			};
		}

		const a = randInt(rng, 1, 4);
		const b = randInt(rng, 1, 3);
		const c = randInt(rng, 1, 4);
		const x0 = randInt(rng, 0, 2);
		const ans = roundTo((a * b) / (b * x0 + c), 3);
		return {
			id,
			family: 'ableitung',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Kettenregel mit natürlichem Logarithmus',
			promptMd: `Bestimme $f'(${x0})$ für $f(x) = ${a}\\ln(${b}x + ${c})$.`,
			answerKind: 'numeric',
			numericAnswer: ans,
			tolerance: 0.02,
			stepsMd: [
				`Kettenregel: äussere Ableitung $\\frac{${a}}{${b}x + ${c}}$, innere Ableitung $${b}$.`,
				`$f'(x) = \\frac{${a * b}}{${b}x + ${c}}$.`,
				`Einsetzen von $x = ${x0}$: $f'(${x0}) = \\frac{${a * b}}{${b * x0 + c}} \\approx ${ans}$.`
			],
			solutionSummaryMd: `$f'(${x0}) \\approx ${ans}$`
		};
	}

	const variant = pick(rng, ['produkt-kette', 'quotient', 'trig'] as const);

	if (variant === 'produkt-kette') {
		const a = randInt(rng, 2, 5);
		const b = randInt(rng, 1, 4);
		const c = randInt(rng, 1, 3);
		const ans = a + b * c;
		return {
			id,
			family: 'ableitung',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Produkt- und Kettenregel',
			promptMd: `Berechne $f'(0)$ für $f(x) = (${a}x + ${b}) \\cdot e^{${c}x}$.`,
			answerKind: 'numeric',
			numericAnswer: ans,
			tolerance: 0.01,
			stepsMd: [
				`Produktregel $(uv)' = u'v + uv'$ mit $u = ${a}x+${b}$ ($u'=${a}$) und $v = e^{${c}x}$ ($v'=${c}e^{${c}x}$).`,
				`$f'(x) = ${a}e^{${c}x} + (${a}x+${b})\\cdot ${c}e^{${c}x}$.`,
				`Bei $x=0$: $f'(0) = ${a} + ${b}\\cdot ${c} = ${ans}$.`
			],
			solutionSummaryMd: `$f'(0) = ${ans}$`
		};
	}

	if (variant === 'quotient') {
		const x0 = randInt(rng, 1, 3);
		const m = x0 + 1;
		const k = randInt(rng, 1, 4);
		const b = randInt(rng, 1, 5);
		const a = b + k * m * m;
		return {
			id,
			family: 'ableitung',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Quotientenregel an einer Stelle',
			promptMd: `Berechne die Steigung von $f(x) = \\frac{${a}x + ${b}}{x + 1}$ an der Stelle $x_0 = ${x0}$.`,
			answerKind: 'numeric',
			numericAnswer: k,
			tolerance: 0.01,
			stepsMd: [
				`Quotientenregel: $f'(x) = \\frac{${a}(x + 1) - (${a}x + ${b}) \\cdot 1}{(x + 1)^2} = \\frac{${a - b}}{(x + 1)^2}$.`,
				`Einsetzen von $x_0 = ${x0}$: $f'(${x0}) = \\frac{${a - b}}{${m}^2} = ${k}$.`
			],
			solutionSummaryMd: `$f'(${x0}) = ${k}$`
		};
	}

	const a = randInt(rng, 1, 4);
	const b = randInt(rng, 1, 4);
	const c = randInt(rng, 1, 4);
	const ans = a * b;
	return {
		id,
		family: 'ableitung',
		subjectSlug: 'mathematik',
		difficulty: diff,
		title: 'Kettenregel mit trigonometrischen Funktionen',
		promptMd: `Berechne $f'(0)$ für $f(x) = ${a}\\sin(${b}x) + ${c}\\cos(x)$.`,
		answerKind: 'numeric',
		numericAnswer: ans,
		tolerance: 0.01,
		stepsMd: [
			`Kettenregel: $(\\sin(${b}x))' = ${b}\\cos(${b}x)$ und $(\\cos x)' = -\\sin x$.`,
			`$f'(x) = ${a * b}\\cos(${b}x) - ${c}\\sin(x)$.`,
			`Bei $x = 0$: $f'(0) = ${a * b} \\cdot 1 - ${c} \\cdot 0 = ${ans}$.`
		],
		solutionSummaryMd: `$f'(0) = ${ans}$`
	};
}

export function genKurve(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('kur', rng);

	if (diff === 'basis') {
		const variant = pick(rng, ['extrem', 'steigung', 'scheitel'] as const);

		if (variant === 'extrem') {
			const xV = randInt(rng, -4, 4);
			const b = -2 * xV;
			const c = randInt(rng, -5, 5);
			return {
				id,
				family: 'kurve',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Extremstelle einer Parabel',
				promptMd: `An welcher Stelle $x_E$ liegt das Minimum von $f(x) = x^2${signedTerm(b, 'x')}${signedTerm(c)}$?`,
				answerKind: 'numeric',
				numericAnswer: xV,
				tolerance: 0.01,
				stepsMd: [
					`Erste Ableitung nullsetzen: $f'(x) = 2x${signedTerm(b)} = 0$.`,
					`Auflösen ergibt $x_E = ${xV}$.`,
					`Da $f''(x) = 2 > 0$, handelt es sich um ein lokales Minimum.`
				],
				solutionSummaryMd: `$$x_E = ${xV}$$`
			};
		}

		if (variant === 'steigung') {
			const a = randInt(rng, 1, 4);
			const x0 = randInt(rng, -3, 3);
			const b = randInt(rng, -5, 5);
			const c = randInt(rng, -5, 5);
			const m = 2 * a * x0 + b;
			return {
				id,
				family: 'kurve',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Stelle mit vorgegebener Steigung',
				promptMd: `An welcher Stelle $x$ hat der Graph von $f(x) = ${a}x^2${signedTerm(b, 'x')}${signedTerm(c)}$ die Steigung $m = ${m}$?`,
				answerKind: 'numeric',
				numericAnswer: x0,
				tolerance: 0.01,
				stepsMd: [
					`$f'(x) = ${2 * a}x${signedTerm(b)}$.`,
					`Gleichsetzen: $${2 * a}x${signedTerm(b)} = ${m} \\implies ${2 * a}x = ${m - b} \\implies x = ${x0}$.`
				],
				solutionSummaryMd: `$x = ${x0}$`
			};
		}

		const a = randInt(rng, 1, 3);
		const xV = randInt(rng, -3, 3);
		const b = -2 * a * xV;
		const c = randInt(rng, -4, 5);
		const yV = a * xV * xV + b * xV + c;
		return {
			id,
			family: 'kurve',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Scheitelpunkt einer Parabel',
			promptMd: `Welche $y$-Koordinate hat der Scheitelpunkt von $f(x) = ${a}x^2${signedTerm(b, 'x')}${signedTerm(c)}$?`,
			answerKind: 'numeric',
			numericAnswer: yV,
			tolerance: 0.01,
			stepsMd: [
				`Scheitelstelle: $x_S = -\\frac{b}{2a} = ${xV}$.`,
				`Einsetzen: $y_S = f(${xV}) = ${a} \\cdot (${xV})^2${signedTerm(b, ` \\cdot (${xV})`)}${signedTerm(c)} = ${yV}$.`
			],
			solutionSummaryMd: `$S(${xV} \\mid ${yV})$`
		};
	}

	if (diff === 'pruefung') {
		const variant = pick(rng, ['tangenten-q', 'normale', 'kubisch-extrem'] as const);

		if (variant === 'tangenten-q') {
			const x0 = randInt(rng, 1, 3);
			const y0 = x0 * x0;
			const m = 2 * x0;
			const q = y0 - m * x0;
			return {
				id,
				family: 'kurve',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'y-Achsenabschnitt der Tangente',
				promptMd: `Bestimme den $y$-Achsenabschnitt $q$ der Tangente $t(x)=mx+q$ an $f(x)=x^2$ bei $x_0 = ${x0}$.`,
				answerKind: 'numeric',
				numericAnswer: q,
				tolerance: 0.01,
				stepsMd: [
					`Berührpunkt: $P(${x0}\\mid ${y0})$.`,
					`Steigung: $m = f'(${x0}) = 2 \\cdot ${x0} = ${m}$.`,
					`$q = y_0 - m x_0 = ${y0} - ${m}\\cdot ${x0} = ${q}$.`
				],
				solutionSummaryMd: `$t(x) = ${m}x${signedTerm(q)} \\implies q = ${q}$`
			};
		}

		if (variant === 'normale') {
			const x0 = pick(rng, [1, 2]);
			const m = roundTo(-1 / (2 * x0), 3);
			return {
				id,
				family: 'kurve',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Steigung der Normalen',
				promptMd: `Bestimme die Steigung der Normalen an $f(x) = x^2$ im Punkt $P(${x0}\\mid ${x0 * x0})$.`,
				answerKind: 'numeric',
				numericAnswer: m,
				tolerance: 0.01,
				stepsMd: [
					`Tangentensteigung: $m_t = f'(${x0}) = 2 \\cdot ${x0} = ${2 * x0}$.`,
					`Normalensteigung: $m_n = -\\frac{1}{m_t} = -\\frac{1}{${2 * x0}} = ${m}$.`
				],
				solutionSummaryMd: `$m_n = ${m}$`
			};
		}

		const root = pick(rng, [1, 2, 3]);
		const a = root * root;
		return {
			id,
			family: 'kurve',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Extremstelle einer kubischen Funktion',
			promptMd: `Bestimme die positive Extremstelle von $f(x) = x^3 - ${3 * a}x$.`,
			answerKind: 'numeric',
			numericAnswer: root,
			tolerance: 0.01,
			stepsMd: [
				`$f'(x) = 3x^2 - ${3 * a} = 0 \\implies x^2 = ${a} \\implies x = \\pm ${root}$.`,
				`$f''(x) = 6x$; für $x = ${root} > 0$ ist $f''(${root}) = ${6 * root} > 0$, also ein lokales Minimum.`
			],
			solutionSummaryMd: `$x_E = ${root}$`
		};
	}

	const variant = pick(rng, ['wendestelle', 'wendetangente', 'kubisch-max'] as const);

	if (variant === 'wendestelle') {
		const a = randInt(rng, 1, 4);
		return {
			id,
			family: 'kurve',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Wendestelle bestimmen',
			promptMd: `An welcher Stelle $x_W$ besitzt $f(x) = x^3 - ${3 * a}x^2 + 2$ einen Wendepunkt?`,
			answerKind: 'numeric',
			numericAnswer: a,
			tolerance: 0.01,
			stepsMd: [
				`$f'(x) = 3x^2 - ${6 * a}x$, $f''(x) = 6x - ${6 * a}$.`,
				`Notwendige Bedingung $f''(x) = 0 \\implies 6x = ${6 * a} \\implies x_W = ${a}$.`,
				`Da $f'''(x) = 6 \\neq 0$, liegt sicher ein Wendepunkt vor.`
			],
			solutionSummaryMd: `$$x_W = ${a}$$`
		};
	}

	if (variant === 'wendetangente') {
		const a = randInt(rng, 1, 3);
		const b = randInt(rng, -3, 3);
		const c = randInt(rng, 1, 5);
		const ans = a * a * a + c;
		const yW = -2 * a * a * a + a * b + c;
		const m = b - 3 * a * a;
		return {
			id,
			family: 'kurve',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'y-Achsenabschnitt der Wendetangente',
			promptMd: `Bestimme den $y$-Achsenabschnitt $q$ der Wendetangente an $f(x) = x^3 - ${3 * a}x^2${signedTerm(b, 'x')}${signedTerm(c)}$.`,
			answerKind: 'numeric',
			numericAnswer: ans,
			tolerance: 0.01,
			stepsMd: [
				`$f'(x) = 3x^2 - ${6 * a}x${signedTerm(b)}$, $f''(x) = 6x - ${6 * a}$.`,
				`$f''(x) = 0 \\implies x_W = ${a}$.`,
				`Steigung: $m = f'(${a}) = ${m}$; Berührpunkt: $f(${a}) = ${yW}$.`,
				`$q = f(${a}) - m \\cdot ${a} = ${yW} - (${m}) \\cdot ${a} = ${ans}$.`
			],
			solutionSummaryMd: `$q = ${ans}$`
		};
	}

	const r = pick(rng, [1, 2, 3]);
	const a = r * r;
	return {
		id,
		family: 'kurve',
		subjectSlug: 'mathematik',
		difficulty: diff,
		title: 'Lokales Maximum einer kubischen Funktion',
		promptMd: `An welcher Stelle liegt das lokale Maximum von $f(x) = x^3 - ${3 * a}x$?`,
		answerKind: 'numeric',
		numericAnswer: -r,
		tolerance: 0.01,
		stepsMd: [
			`$f'(x) = 3x^2 - ${3 * a} = 0 \\implies x^2 = ${a} \\implies x = \\pm ${r}$.`,
			`$f''(x) = 6x$; bei $x = -${r}$ ist $f''(-${r}) = -${6 * r} < 0$, also ein lokales Maximum.`
		],
		solutionSummaryMd: `$x_{\\text{max}} = -${r}$`
	};
}

export function genIntegral(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('int', rng);

	if (diff === 'basis') {
		const variant = pick(rng, ['linear', 'kubisch'] as const);

		if (variant === 'linear') {
			const a = pick(rng, [2, 4, 6]);
			const b = randInt(rng, 1, 4);
			const upper = randInt(rng, 2, 4);
			const ans = (a / 2) * upper * upper + b * upper;
			return {
				id,
				family: 'integral',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Bestimmtes Integral',
				promptMd: `Berechne das bestimmte Integral $\\int_0^{${upper}} (${a}x + ${b})\\,dx$.`,
				answerKind: 'numeric',
				numericAnswer: ans,
				tolerance: 0.01,
				stepsMd: [
					`Stammfunktion: $F(x) = ${a / 2}x^2 + ${b}x$.`,
					`Hauptsatz: $F(${upper}) - F(0) = ${a / 2}\\cdot ${upper}^2 + ${b}\\cdot ${upper} - 0 = ${ans}$.`
				],
				solutionSummaryMd: `$$\\int_0^{${upper}} (${a}x + ${b})\\,dx = ${ans}$$`
			};
		}

		const a = pick(rng, [4, 8]);
		const upper = pick(rng, [1, 2]);
		const ans = (a / 4) * Math.pow(upper, 4);
		return {
			id,
			family: 'integral',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Bestimmtes Integral einer kubischen Funktion',
			promptMd: `Berechne das bestimmte Integral $\\int_0^{${upper}} ${a}x^3\\,dx$.`,
			answerKind: 'numeric',
			numericAnswer: ans,
			tolerance: 0.01,
			stepsMd: [
				`Stammfunktion: $F(x) = ${a / 4}x^4$.`,
				`Hauptsatz: $F(${upper}) - F(0) = ${a / 4} \\cdot ${upper}^4 = ${ans}$.`
			],
			solutionSummaryMd: `$$\\int_0^{${upper}} ${a}x^3\\,dx = ${ans}$$`
		};
	}

	if (diff === 'pruefung') {
		const variant = pick(rng, ['quadrat', 'weg', 'mittelwert'] as const);

		if (variant === 'quadrat') {
			const k = randInt(rng, 1, 3);
			const upper = randInt(rng, 1, 3);
			const ans = k * upper * upper * upper;
			return {
				id,
				family: 'integral',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Quadratisches Integral',
				promptMd: `Berechne $\\int_0^{${upper}} ${3 * k}x^2\\,dx$.`,
				answerKind: 'numeric',
				numericAnswer: ans,
				tolerance: 0.01,
				stepsMd: [
					`Stammfunktion: $F(x) = ${k}x^3$.`,
					`Einsetzen: $F(${upper}) - F(0) = ${k} \\cdot ${upper}^3 = ${ans}$.`
				],
				solutionSummaryMd: `$$\\int_0^{${upper}} ${3 * k}x^2\\,dx = ${ans}$$`
			};
		}

		if (variant === 'weg') {
			const a = pick(rng, [2, 4]);
			const b = randInt(rng, 1, 5);
			const T = randInt(rng, 2, 5);
			const ans = (a / 2) * T * T + b * T;
			return {
				id,
				family: 'integral',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Weg aus Geschwindigkeit',
				promptMd: `Ein Körper bewegt sich mit der Geschwindigkeit $v(t) = ${a}t + ${b}$ (in m/s). Welchen Weg $s$ (in m) legt er zwischen $t = 0$ und $t = ${T}$ Sekunden zurück?`,
				answerKind: 'numeric',
				unit: 'm',
				numericAnswer: ans,
				tolerance: 0.01,
				stepsMd: [
					`Der Weg ist das Integral der Geschwindigkeit: $s = \\int_0^{${T}} (${a}t + ${b})\\,dt$.`,
					`$s = \\left[\\frac{${a}}{2}t^2 + ${b}t\\right]_0^{${T}} = ${a / 2} \\cdot ${T}^2 + ${b} \\cdot ${T} = ${ans}$.`
				],
				solutionSummaryMd: `$s = ${ans}\\,\\text{m}$`
			};
		}

		const a = pick(rng, [2, 4, 6]);
		const b = randInt(rng, 0, 5);
		const U = randInt(rng, 2, 5);
		const ans = (a / 2) * U + b;
		const integral = (a / 2) * U * U + b * U;
		return {
			id,
			family: 'integral',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Mittelwert einer linearen Funktion',
			promptMd: `Berechne den Mittelwert von $f(x) = ${a}x${signedTerm(b)}$ auf dem Intervall $[0; ${U}]$.`,
			answerKind: 'numeric',
			numericAnswer: ans,
			tolerance: 0.01,
			stepsMd: [
				`Mittelwert: $\\bar f = \\frac{1}{${U}}\\int_0^{${U}} (${a}x${signedTerm(b)})\\,dx$.`,
				`$\\int_0^{${U}} (${a}x${signedTerm(b)})\\,dx = ${integral}$; Division durch ${U} ergibt $${ans}$.`
			],
			solutionSummaryMd: `$\\bar f = ${ans}$`
		};
	}

	const variant = pick(rng, ['flaeche', 'e-funktion', 'mittelwert-quadrat'] as const);

	if (variant === 'flaeche') {
		const c = pick(rng, [3, 6]);
		const ans = roundTo(Math.pow(c, 3) / 6, 2);
		return {
			id,
			family: 'integral',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Fläche zwischen zwei Graphen',
			promptMd: `Berechne die eingeschlossene Fläche zwischen $f(x) = ${c}x$ und $g(x) = x^2$ (auf 2 Dezimalstellen).`,
			answerKind: 'numeric',
			numericAnswer: ans,
			tolerance: 0.05,
			stepsMd: [
				`Schnittpunkte: $x^2 = ${c}x \\implies x_1 = 0, x_2 = ${c}$.`,
				`$A = \\int_0^{${c}} (${c}x - x^2)\\,dx = \\left[\\frac{${c}}{2}x^2 - \\frac{1}{3}x^3\\right]_0^{${c}}$.`,
				`$A = \\frac{${c}^3}{6} = ${ans}$.`
			],
			solutionSummaryMd: `$$A = ${ans}$$`
		};
	}

	if (variant === 'e-funktion') {
		const a = pick(rng, [2, 3, 4]);
		const ans = roundTo(a * (Math.E - 1), 2);
		return {
			id,
			family: 'integral',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Integral der Exponentialfunktion',
			promptMd: `Berechne $\\int_0^1 ${a}e^x\\,dx$ auf 2 Dezimalstellen.`,
			answerKind: 'numeric',
			numericAnswer: ans,
			tolerance: 0.05,
			stepsMd: [`Stammfunktion: $F(x) = ${a}e^x$.`, `$F(1) - F(0) = ${a}(e - 1) \\approx ${ans}$.`],
			solutionSummaryMd: `$$\\int_0^1 ${a}e^x\\,dx \\approx ${ans}$$`
		};
	}

	const k = randInt(rng, 1, 3);
	const c = 3 * k;
	const b = randInt(rng, 0, 4);
	const U = randInt(rng, 2, 4);
	const ans = k * U * U + b;
	const integral = k * U * U * U + b * U;
	return {
		id,
		family: 'integral',
		subjectSlug: 'mathematik',
		difficulty: diff,
		title: 'Mittelwert einer quadratischen Funktion',
		promptMd: `Berechne den Mittelwert von $f(x) = ${c}x^2${signedTerm(b)}$ auf dem Intervall $[0; ${U}]$.`,
		answerKind: 'numeric',
		numericAnswer: ans,
		tolerance: 0.01,
		stepsMd: [
			`Mittelwert: $\\bar f = \\frac{1}{${U}}\\int_0^{${U}} (${c}x^2${signedTerm(b)})\\,dx$.`,
			`$\\int_0^{${U}} (${c}x^2${signedTerm(b)})\\,dx = ${integral}$; Division durch ${U} ergibt $${ans}$.`
		],
		solutionSummaryMd: `$\\bar f = ${ans}$`
	};
}

export function genVektor(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('vec', rng);

	if (diff === 'basis') {
		const variant = pick(rng, ['skalar', 'betrag2d', 'orth-param'] as const);

		if (variant === 'skalar') {
			const a1 = randInt(rng, -3, 4);
			const a2 = randInt(rng, -3, 4);
			const a3 = randInt(rng, -2, 3);
			const b1 = randInt(rng, -3, 4);
			const b2 = randInt(rng, -3, 4);
			const b3 = randInt(rng, -2, 3);
			const ans = a1 * b1 + a2 * b2 + a3 * b3;
			return {
				id,
				family: 'vektor',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Skalarprodukt im Raum',
				promptMd: `Berechne $\\vec{a} \\cdot \\vec{b}$ für $\\vec{a}=${vec3(a1, a2, a3)}$ und $\\vec{b}=${vec3(b1, b2, b3)}$.`,
				answerKind: 'numeric',
				numericAnswer: ans,
				tolerance: 0.01,
				stepsMd: [
					`Komponentenweise multiplizieren und addieren:`,
					`$(${a1})(${b1}) + (${a2})(${b2}) + (${a3})(${b3}) = ${a1 * b1} + (${a2 * b2}) + (${a3 * b3}) = ${ans}$.`
				],
				solutionSummaryMd: `$$\\vec{a}\\cdot\\vec{b} = ${ans}$$`
			};
		}

		if (variant === 'betrag2d') {
			const tri = pick(rng, [
				{ x: 3, y: 4, len: 5 },
				{ x: 6, y: 8, len: 10 },
				{ x: 5, y: 12, len: 13 },
				{ x: 9, y: 12, len: 15 }
			]);
			const sx = pick(rng, [1, -1]);
			const sy = pick(rng, [1, -1]);
			const x = sx * tri.x;
			const y = sy * tri.y;
			return {
				id,
				family: 'vektor',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Betrag eines Vektors in der Ebene',
				promptMd: `Berechne die Länge $|\\vec{a}|$ von $\\vec{a}=${vec2(x, y)}$.`,
				answerKind: 'numeric',
				numericAnswer: tri.len,
				tolerance: 0.01,
				stepsMd: [
					`$|\\vec{a}| = \\sqrt{(${x})^2 + (${y})^2} = \\sqrt{${x * x + y * y}} = ${tri.len}$.`
				],
				solutionSummaryMd: `$|\\vec{a}| = ${tri.len}$`
			};
		}

		const b1 = randInt(rng, -4, 4);
		const b2 = randInt(rng, -4, 4) || 2;
		const b3 = pick(rng, [-1, 1]);
		const a1 = randInt(rng, -4, 4);
		const a2 = randInt(rng, -4, 4);
		const dot2 = a1 * b1 + a2 * b2;
		const a3 = -dot2 / b3;
		return {
			id,
			family: 'vektor',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Orthogonalität mit Parameter',
			promptMd: `Für $\\vec{a}=${vec3(a1, a2, 'a_3')}$ und $\\vec{b}=${vec3(b1, b2, b3)}$ gilt $\\vec{a} \\perp \\vec{b}$. Bestimme $a_3$.`,
			answerKind: 'numeric',
			numericAnswer: a3,
			tolerance: 0.01,
			stepsMd: [
				`Orthogonalität: $\\vec{a} \\cdot \\vec{b} = 0$.`,
				`$(${a1})(${b1}) + (${a2})(${b2}) + a_3 \\cdot (${b3}) = 0 \\implies ${dot2} + (${b3})a_3 = 0 \\implies a_3 = ${a3}$.`
			],
			solutionSummaryMd: `$a_3 = ${a3}$`
		};
	}

	if (diff === 'pruefung') {
		const variant = pick(rng, ['betrag3d', 'winkel', 'punktprobe'] as const);

		if (variant === 'betrag3d') {
			let a1 = randInt(rng, -3, 4);
			const a2 = randInt(rng, -3, 4);
			const a3 = randInt(rng, -2, 3);
			if (a1 === 0 && a2 === 0 && a3 === 0) a1 = 3;
			const mag = roundTo(Math.sqrt(a1 * a1 + a2 * a2 + a3 * a3), 2);
			return {
				id,
				family: 'vektor',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Betrag eines Vektors',
				promptMd: `Berechne die Länge $|\\vec{a}|$ von $\\vec{a}=${vec3(a1, a2, a3)}$ (auf 2 Dezimalstellen).`,
				answerKind: 'numeric',
				numericAnswer: mag,
				tolerance: 0.05,
				stepsMd: [
					`$|\\vec{a}| = \\sqrt{a_x^2 + a_y^2 + a_z^2} = \\sqrt{${a1 * a1} + ${a2 * a2} + ${a3 * a3}}$.`,
					`$|\\vec{a}| = \\sqrt{${a1 * a1 + a2 * a2 + a3 * a3}} \\approx ${mag}$.`
				],
				solutionSummaryMd: `$$|\\vec{a}| \\approx ${mag}$$`
			};
		}

		if (variant === 'winkel') {
			const cases = [
				{
					a: vec2('1', '0'),
					b: vec2('1', '1'),
					lenA: '1',
					lenB: '\\sqrt{2}',
					cos: '\\frac{1}{\\sqrt{2}}',
					deg: 45
				},
				{
					a: vec2('1', '0'),
					b: vec2('1', '\\sqrt{3}'),
					lenA: '1',
					lenB: '2',
					cos: '\\frac{1}{2}',
					deg: 60
				},
				{
					a: vec2('1', '0'),
					b: vec2('-1', '1'),
					lenA: '1',
					lenB: '\\sqrt{2}',
					cos: '-\\frac{1}{\\sqrt{2}}',
					deg: 135
				},
				{
					a: vec2('1', '1'),
					b: vec2('1', '-1'),
					lenA: '\\sqrt{2}',
					lenB: '\\sqrt{2}',
					cos: '0',
					deg: 90
				},
				{
					a: vec2('2', '0'),
					b: vec2('0', '3'),
					lenA: '2',
					lenB: '3',
					cos: '0',
					deg: 90
				}
			];
			const c = pick(rng, cases);
			return {
				id,
				family: 'vektor',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Winkel zwischen zwei Vektoren',
				promptMd: `Berechne den Winkel $\\varphi$ zwischen $\\vec{a}=${c.a}$ und $\\vec{b}=${c.b}$ in Grad (auf ganze Grad gerundet).`,
				answerKind: 'numeric',
				numericAnswer: c.deg,
				tolerance: 0.2,
				stepsMd: [
					`$\\cos\\varphi = \\frac{\\vec{a}\\cdot\\vec{b}}{|\\vec{a}||\\vec{b}|} = \\frac{1}{${c.lenA} \\cdot ${c.lenB}} \\cdot (\\vec{a}\\cdot\\vec{b}) = ${c.cos}$.`,
					`$\\varphi = ${c.deg}^\\circ$.`
				],
				solutionSummaryMd: `$\\varphi = ${c.deg}^\\circ$`
			};
		}

		const ax = randInt(rng, -2, 3);
		const ay = randInt(rng, -2, 3);
		const az = randInt(rng, -2, 3);
		const dx = pick(rng, [2, -2, 1, -1]);
		const dy = randInt(rng, -3, 3);
		const dz = randInt(rng, -3, 3);
		const t = pick(rng, [2, 3]);
		const px = ax + t * dx;
		const py = ay + t * dy;
		const pz = az + t * dz;
		return {
			id,
			family: 'vektor',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Punktprobe an einer Geraden',
			promptMd: `Die Gerade $g$ verläuft durch $A(${ax}\\mid ${ay}\\mid ${az})$ mit Richtungsvektor $\\vec{d}=${vec3(dx, dy, dz)}$. Für welchen Parameter $t$ liegt $P(${px}\\mid ${py}\\mid ${pz})$ auf $g$?`,
			answerKind: 'numeric',
			numericAnswer: t,
			tolerance: 0.01,
			stepsMd: [
				`Geradengleichung: $\\vec{x} = \\vec{OA} + t\\vec{d}$, also $${ax} + t \\cdot (${dx}) = ${px}$.`,
				`Auflösen: $t = \\frac{${px} - (${ax})}{${dx}} = ${t}$.`,
				`Kontrolle mit $y$ und $z$: $${ay} + ${t} \\cdot (${dy}) = ${py}$ und $${az} + ${t} \\cdot (${dz}) = ${pz}$.`
			],
			solutionSummaryMd: `$t = ${t}$`
		};
	}

	const variant = pick(rng, ['kreuz-z', 'parallelogramm', 'orth-param'] as const);

	if (variant === 'kreuz-z') {
		const a1 = randInt(rng, -3, 4);
		const a2 = randInt(rng, -3, 4);
		const a3 = randInt(rng, -2, 3);
		const b1 = randInt(rng, -3, 4);
		const b2 = randInt(rng, -3, 4);
		const b3 = randInt(rng, -2, 3);
		const cz = a1 * b2 - a2 * b1;
		return {
			id,
			family: 'vektor',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'z-Komponente des Kreuzprodukts',
			promptMd: `Bestimme die $z$-Komponente von $\\vec{a} \\times \\vec{b}$ für $\\vec{a}=${vec3(a1, a2, a3)}$ und $\\vec{b}=${vec3(b1, b2, b3)}$.`,
			answerKind: 'numeric',
			numericAnswer: cz,
			tolerance: 0.01,
			stepsMd: [
				`Formel: $(\\vec{a}\\times\\vec{b})_z = a_x b_y - a_y b_x$.`,
				`Einsetzen: $(${a1})(${b2}) - (${a2})(${b1}) = ${a1 * b2} - (${a2 * b1}) = ${cz}$.`
			],
			solutionSummaryMd: `$$(\\vec{a}\\times\\vec{b})_z = ${cz}$$`
		};
	}

	if (variant === 'parallelogramm') {
		let a1 = randInt(rng, 1, 4);
		let a2 = randInt(rng, 0, 3);
		let b1 = randInt(rng, 0, 3);
		let b2 = randInt(rng, 1, 4);
		let det = a1 * b2 - a2 * b1;
		let guard = 0;
		while (det === 0 && guard < 8) {
			a1 = randInt(rng, 1, 4);
			a2 = randInt(rng, 0, 3);
			b1 = randInt(rng, 0, 3);
			b2 = randInt(rng, 1, 4);
			det = a1 * b2 - a2 * b1;
			guard++;
		}
		if (det === 0) {
			a1 = 1;
			a2 = 0;
			b1 = 0;
			b2 = 2;
			det = 2;
		}
		const area = Math.abs(det);
		return {
			id,
			family: 'vektor',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Fläche eines Parallelogramms',
			promptMd: `Berechne den Flächeninhalt des von $\\vec{a}=${vec3(a1, a2, 0)}$ und $\\vec{b}=${vec3(b1, b2, 0)}$ aufgespannten Parallelogramms.`,
			answerKind: 'numeric',
			numericAnswer: area,
			tolerance: 0.01,
			stepsMd: [
				`$\\vec{a}\\times\\vec{b} = ${vec3(0, 0, det)}$.`,
				`Fläche: $A = |\\vec{a}\\times\\vec{b}| = ${area}$.`
			],
			solutionSummaryMd: `$A = ${area}$`
		};
	}

	const a1 = pick(rng, [1, -1]);
	const a2 = randInt(rng, -3, 3);
	const a3 = randInt(rng, -3, 3);
	const b1 = randInt(rng, -3, 3);
	const b2 = randInt(rng, -3, 3);
	const b3 = randInt(rng, -3, 3);
	const dot = a1 * b1 + a2 * b2 + a3 * b3;
	const t = -dot / a1;
	return {
		id,
		family: 'vektor',
		subjectSlug: 'mathematik',
		difficulty: diff,
		title: 'Orthogonalität mit Parametervektor',
		promptMd: `Bestimme $t$ so, dass $\\vec{a}=${vec3(a1, a2, a3)}$ orthogonal zu $\\vec{b} + t\\vec{c}$ ist, mit $\\vec{b}=${vec3(b1, b2, b3)}$ und $\\vec{c}=${vec3(1, 0, 0)}$.`,
		answerKind: 'numeric',
		numericAnswer: t,
		tolerance: 0.01,
		stepsMd: [
			`Bedingung: $\\vec{a} \\cdot (\\vec{b} + t\\vec{c}) = 0 \\implies \\vec{a}\\cdot\\vec{b} + t\\,(\\vec{a}\\cdot\\vec{c}) = 0$.`,
			`$\\vec{a}\\cdot\\vec{b} = ${dot}$ und $\\vec{a}\\cdot\\vec{c} = ${a1}$.`,
			`$t = -\\frac{${dot}}{${a1}} = ${t}$.`
		],
		solutionSummaryMd: `$t = ${t}$`
	};
}

export function genStochastik(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('sto', rng);

	if (diff === 'basis') {
		const variant = pick(rng, ['erwartungswert', 'varianz', 'gegenereignis'] as const);

		if (variant === 'erwartungswert') {
			const n = pick(rng, [10, 20, 40]);
			const p = pick(rng, [0.2, 0.25, 0.4, 0.5]);
			const ans = roundTo(n * p, 2);
			return {
				id,
				family: 'stochastik',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Erwartungswert Binomialverteilung',
				promptMd: `Eine Zufallsvariable $X$ ist $B(${n};\\,${p})$-verteilt. Berechne den Erwartungswert $E(X)$.`,
				answerKind: 'numeric',
				numericAnswer: ans,
				tolerance: 0.01,
				stepsMd: [`Formel: $E(X) = n \\cdot p$.`, `$E(X) = ${n} \\cdot ${p} = ${ans}$.`],
				solutionSummaryMd: `$$E(X) = ${ans}$$`
			};
		}

		if (variant === 'varianz') {
			const n = pick(rng, [10, 20, 40, 50]);
			const p = pick(rng, [0.2, 0.25, 0.4, 0.5]);
			const ans = roundTo(n * p * (1 - p), 2);
			return {
				id,
				family: 'stochastik',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Varianz Binomialverteilung',
				promptMd: `Eine Zufallsvariable $X$ ist $B(${n};\\,${p})$-verteilt. Berechne die Varianz $\\mathrm{Var}(X)$.`,
				answerKind: 'numeric',
				numericAnswer: ans,
				tolerance: 0.02,
				stepsMd: [
					`Formel: $\\mathrm{Var}(X) = n \\cdot p \\cdot (1 - p)$.`,
					`$\\mathrm{Var}(X) = ${n} \\cdot ${p} \\cdot ${roundTo(1 - p, 2)} = ${ans}$.`
				],
				solutionSummaryMd: `$$\\mathrm{Var}(X) = ${ans}$$`
			};
		}

		const n = pick(rng, [2, 3, 4]);
		const p = pick(rng, [0.2, 0.25, 0.5]);
		const ans = roundTo(Math.pow(1 - p, n) * 100, 2);
		return {
			id,
			family: 'stochastik',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Kein Treffer (Gegenereignis)',
			promptMd: `Ein Zufallsexperiment mit Trefferwahrscheinlichkeit $p = ${p}$ wird ${n}-mal wiederholt. Wie gross ist die Wahrscheinlichkeit, dass kein Treffer auftritt (in Prozent, 2 Dezimalstellen)?`,
			answerKind: 'numeric',
			unit: '%',
			numericAnswer: ans,
			tolerance: 0.1,
			stepsMd: [
				`Einzelwahrscheinlichkeit für keinen Treffer: $q = 1 - p = ${roundTo(1 - p, 2)}$.`,
				`Für ${n} unabhängige Versuche: $(1 - p)^{${n}} = ${roundTo(1 - p, 2)}^{${n}} = ${roundTo(Math.pow(1 - p, n), 4)}$.`,
				`In Prozent: $${ans}\\,\\%$.`
			],
			solutionSummaryMd: `$$P(X = 0) = ${ans}\\,\\%$$`
		};
	}

	if (diff === 'pruefung') {
		const variant = pick(rng, ['binomial', 'mindestens-eins', 'standardabweichung'] as const);

		if (variant === 'binomial') {
			const n = pick(rng, [4, 5]);
			const k = pick(rng, [1, 2]);
			const p = pick(rng, [0.2, 0.5]);
			const prob = roundTo(nCk(n, k) * Math.pow(p, k) * Math.pow(1 - p, n - k) * 100, 2);
			return {
				id,
				family: 'stochastik',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Binomialwahrscheinlichkeit (in %)',
				promptMd: `Bei $X \\sim B(${n};\\,${p})$: Berechne $P(X = ${k})$ in Prozent (auf 2 Dezimalstellen).`,
				answerKind: 'numeric',
				unit: '%',
				numericAnswer: prob,
				tolerance: 0.15,
				stepsMd: [
					`Bernoulli-Formel: $P(X=${k}) = \\binom{${n}}{${k}} \\cdot ${p}^{${k}} \\cdot ${roundTo(1 - p, 2)}^{${n - k}}$.`,
					`Binomialkoeffizient $\\binom{${n}}{${k}} = ${nCk(n, k)}$.`,
					`Ergebnis: $${prob}\\,\\%$.`
				],
				solutionSummaryMd: `$$P(X=${k}) = ${prob}\\,\\%$$`
			};
		}

		if (variant === 'mindestens-eins') {
			const n = pick(rng, [3, 4, 5]);
			const p = pick(rng, [0.2, 0.3, 0.5]);
			const prob = roundTo((1 - Math.pow(1 - p, n)) * 100, 2);
			return {
				id,
				family: 'stochastik',
				subjectSlug: 'mathematik',
				difficulty: diff,
				title: 'Mindestens ein Treffer (in %)',
				promptMd: `Bei $X \\sim B(${n};\\,${p})$: Berechne $P(X \\ge 1)$ in Prozent (auf 2 Dezimalstellen).`,
				answerKind: 'numeric',
				unit: '%',
				numericAnswer: prob,
				tolerance: 0.15,
				stepsMd: [
					`Gegenereignis: $P(X \\ge 1) = 1 - P(X = 0) = 1 - (1 - ${p})^{${n}}$.`,
					`$P(X = 0) = ${roundTo(Math.pow(1 - p, n), 4)} \\implies P(X \\ge 1) = ${roundTo(1 - Math.pow(1 - p, n), 4)}$.`,
					`In Prozent: $${prob}\\,\\%$.`
				],
				solutionSummaryMd: `$$P(X \\ge 1) = ${prob}\\,\\%$$`
			};
		}

		const n = pick(rng, [25, 100]);
		const p = pick(rng, [0.2, 0.5]);
		const ans = roundTo(Math.sqrt(n * p * (1 - p)), 2);
		return {
			id,
			family: 'stochastik',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Standardabweichung Binomialverteilung',
			promptMd: `Berechne die Standardabweichung $\\sigma$ von $X \\sim B(${n};\\,${p})$.`,
			answerKind: 'numeric',
			numericAnswer: ans,
			tolerance: 0.02,
			stepsMd: [
				`$\\sigma = \\sqrt{n \\cdot p \\cdot (1 - p)}$.`,
				`$\\sigma = \\sqrt{${n} \\cdot ${p} \\cdot ${roundTo(1 - p, 2)}} = \\sqrt{${roundTo(n * p * (1 - p), 2)}} = ${ans}$.`
			],
			solutionSummaryMd: `$$\\sigma = ${ans}$$`
		};
	}

	const variant = pick(rng, ['bayes', 'bedingt', 'hypergeometrisch'] as const);

	if (variant === 'bayes') {
		const prev = pick(rng, [0.01, 0.02]);
		const sens = 0.9;
		const fpr = pick(rng, [0.05, 0.1]);
		const pPos = prev * sens + (1 - prev) * fpr;
		const ppv = roundTo(((prev * sens) / pPos) * 100, 1);
		return {
			id,
			family: 'stochastik',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Satz von Bayes (in %)',
			promptMd: `Prävalenz $${prev * 100}\\,\\%$, Sensitivität $90\\,\\%$, Falsch-Positiv-Rate $${fpr * 100}\\,\\%$. Wie gross ist $P(\\text{krank}\\mid\\text{positiv})$ in Prozent (1 Dezimalstelle)?`,
			answerKind: 'numeric',
			unit: '%',
			numericAnswer: ppv,
			tolerance: 0.3,
			stepsMd: [
				`Totale Wahrscheinlichkeit: $P(+) = ${prev}\\cdot 0.9 + ${roundTo(1 - prev, 2)}\\cdot ${fpr} = ${roundTo(pPos, 4)}$.`,
				`Bayes: $P(K\\mid +) = \\frac{${prev}\\cdot 0.9}{${roundTo(pPos, 4)}} \\approx ${ppv}\\,\\%$.`
			],
			solutionSummaryMd: `$$P(K\\mid +) \\approx ${ppv}\\,\\%$$`
		};
	}

	if (variant === 'bedingt') {
		const b = pick(rng, [40, 50, 60, 80]);
		const rate = pick(rng, [0.1, 0.2, 0.25, 0.4]);
		const ab = Math.round(b * rate);
		const ans = roundTo((ab / b) * 100, 2);
		return {
			id,
			family: 'stochastik',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Bedingte Wahrscheinlichkeit (in %)',
			promptMd: `Von 100 Personen treiben ${b} regelmässig Sport. ${ab} davon spielen Fussball. Wie gross ist die bedingte Wahrscheinlichkeit $P(\\text{Fussball}\\mid\\text{Sport})$ in Prozent?`,
			answerKind: 'numeric',
			unit: '%',
			numericAnswer: ans,
			tolerance: 0.2,
			stepsMd: [
				`Bedingte Wahrscheinlichkeit: $P(A\\mid B) = \\frac{P(A \\cap B)}{P(B)}$.`,
				`$P(B) = \\frac{${b}}{100}$, $P(A \\cap B) = \\frac{${ab}}{100}$.`,
				`$P(A\\mid B) = \\frac{${ab}}{${b}} = ${roundTo(ab / b, 4)} = ${ans}\\,\\%$.`
			],
			solutionSummaryMd: `$$P(\\text{Fussball}\\mid\\text{Sport}) = ${ans}\\,\\%$$`
		};
	}

	const configs = [
		{ K: 4, n: 3, k: 1 },
		{ K: 5, n: 3, k: 2 },
		{ K: 6, n: 3, k: 2 },
		{ K: 4, n: 2, k: 1 },
		{ K: 5, n: 2, k: 1 },
		{ K: 6, n: 2, k: 1 }
	];
	const cfg = pick(rng, configs);
	const N = 10;
	const ways = nCk(cfg.K, cfg.k) * nCk(N - cfg.K, cfg.n - cfg.k);
	const totalWays = nCk(N, cfg.n);
	const prob = roundTo((ways / totalWays) * 100, 2);
	return {
		id,
		family: 'stochastik',
		subjectSlug: 'mathematik',
		difficulty: diff,
		title: 'Hypergeometrische Verteilung (in %)',
		promptMd: `In einer Urne liegen ${N} Kugeln, davon ${cfg.K} rote. Es werden ${cfg.n} Kugeln ohne Zurücklegen gezogen. Wie gross ist die Wahrscheinlichkeit, dass genau ${cfg.k} rote Kugeln gezogen werden (in Prozent, 2 Dezimalstellen)?`,
		answerKind: 'numeric',
		unit: '%',
		numericAnswer: prob,
		tolerance: 0.2,
		stepsMd: [
			`Hypergeometrische Formel: $P(X=${cfg.k}) = \\frac{\\binom{${cfg.K}}{${cfg.k}} \\cdot \\binom{${N - cfg.K}}{${cfg.n - cfg.k}}}{\\binom{${N}}{${cfg.n}}}$.`,
			`$\\binom{${cfg.K}}{${cfg.k}} = ${nCk(cfg.K, cfg.k)}$, $\\binom{${N - cfg.K}}{${cfg.n - cfg.k}} = ${nCk(N - cfg.K, cfg.n - cfg.k)}$, $\\binom{${N}}{${cfg.n}} = ${totalWays}$.`,
			`$P(X=${cfg.k}) = \\frac{${ways}}{${totalWays}} = ${prob}\\,\\%$.`
		],
		solutionSummaryMd: `$$P(X=${cfg.k}) = ${prob}\\,\\%$$`
	};
}

export function genPhysikMech(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('pmech', rng);
	const g = 9.81;

	if (diff === 'basis') {
		const variant = pick(rng, ['newton', 'kinematik', 'gewicht'] as const);

		if (variant === 'newton') {
			const m = randInt(rng, 2, 12);
			const a = randInt(rng, 2, 8);
			return {
				id,
				family: 'physik-mech',
				subjectSlug: 'physik',
				difficulty: diff,
				title: 'Newtonsches Grundgesetz',
				promptMd: `Welche Kraft $F$ (in N) beschleunigt einen Körper der Masse $m = ${m}\\,\\text{kg}$ mit $a = ${a}\\,\\text{m/s}^2$?`,
				answerKind: 'numeric',
				unit: 'N',
				numericAnswer: m * a,
				tolerance: 0.01,
				stepsMd: [`$F = m \\cdot a = ${m} \\cdot ${a} = ${m * a}\\,\\text{N}$.`],
				solutionSummaryMd: `$$F = ${m * a}\\,\\text{N}$$`
			};
		}

		if (variant === 'kinematik') {
			const v = pick(rng, [5, 8, 10, 12, 15]);
			const t = randInt(rng, 2, 6);
			const s = v * t;
			return {
				id,
				family: 'physik-mech',
				subjectSlug: 'physik',
				difficulty: diff,
				title: 'Gleichförmige Bewegung',
				promptMd: `Ein Fahrzeug bewegt sich mit der konstanten Geschwindigkeit $v = ${v}\\,\\text{m/s}$ während $t = ${t}\\,\\text{s}$. Welche Strecke $s$ (in m) legt es zurück?`,
				answerKind: 'numeric',
				unit: 'm',
				numericAnswer: s,
				tolerance: 0.01,
				stepsMd: [`$s = v \\cdot t = ${v} \\cdot ${t} = ${s}\\,\\text{m}$.`],
				solutionSummaryMd: `$$s = ${s}\\,\\text{m}$$`
			};
		}

		const m = pick(rng, [2, 5, 8, 10, 12, 20]);
		const fg = roundTo(m * g, 2);
		return {
			id,
			family: 'physik-mech',
			subjectSlug: 'physik',
			difficulty: diff,
			title: 'Gewichtskraft',
			promptMd: `Welche Gewichtskraft $F_G$ (in N) wirkt auf einen Körper der Masse $m = ${m}\\,\\text{kg}$? ($g = 9.81\\,\\text{m/s}^2$, 2 Dezimalstellen)`,
			answerKind: 'numeric',
			unit: 'N',
			numericAnswer: fg,
			tolerance: 0.05,
			stepsMd: [`$F_G = m \\cdot g = ${m} \\cdot 9.81 \\approx ${fg}\\,\\text{N}$.`],
			solutionSummaryMd: `$$F_G \\approx ${fg}\\,\\text{N}$$`
		};
	}

	if (diff === 'pruefung') {
		const variant = pick(rng, ['fall', 'energie', 'beschleunigt'] as const);

		if (variant === 'fall') {
			const m = randInt(rng, 1, 8);
			const h = randInt(rng, 3, 15);
			const v = roundTo(Math.sqrt(2 * g * h), 2);
			return {
				id,
				family: 'physik-mech',
				subjectSlug: 'physik',
				difficulty: diff,
				title: 'Energieerhaltung (Freier Fall)',
				promptMd: `Ein Körper ($m = ${m}\\,\\text{kg}$) fällt reibungsfrei aus $h = ${h}\\,\\text{m}$. Berechne die Aufprallgeschwindigkeit $v$ in m/s ($g = 9.81\\,\\text{m/s}^2$, 2 Dezimalstellen).`,
				answerKind: 'numeric',
				unit: 'm/s',
				numericAnswer: v,
				tolerance: 0.08,
				stepsMd: [
					`Energieerhaltung: $mgh = \\frac{1}{2}mv^2 \\implies v = \\sqrt{2gh}$.`,
					`$v = \\sqrt{2 \\cdot 9.81 \\cdot ${h}} \\approx ${v}\\,\\text{m/s}$.`
				],
				solutionSummaryMd: `$$v \\approx ${v}\\,\\text{m/s}$$`
			};
		}

		if (variant === 'energie') {
			const m = pick(rng, [2, 4, 6, 8]);
			const v = pick(rng, [3, 4, 5, 6, 8, 10]);
			const e = 0.5 * m * v * v;
			return {
				id,
				family: 'physik-mech',
				subjectSlug: 'physik',
				difficulty: diff,
				title: 'Kinetische Energie',
				promptMd: `Ein Körper der Masse $m = ${m}\\,\\text{kg}$ bewegt sich mit $v = ${v}\\,\\text{m/s}$. Berechne seine kinetische Energie $E_{\\text{kin}}$ in J.`,
				answerKind: 'numeric',
				unit: 'J',
				numericAnswer: e,
				tolerance: 0.01,
				stepsMd: [
					`$E_{\\text{kin}} = \\frac{1}{2}mv^2 = \\frac{1}{2} \\cdot ${m} \\cdot ${v}^2 = ${e}\\,\\text{J}$.`
				],
				solutionSummaryMd: `$$E_{\\text{kin}} = ${e}\\,\\text{J}$$`
			};
		}

		const a = pick(rng, [2, 4, 6]);
		const t = randInt(rng, 2, 5);
		const s = 0.5 * a * t * t;
		return {
			id,
			family: 'physik-mech',
			subjectSlug: 'physik',
			difficulty: diff,
			title: 'Beschleunigte Bewegung aus dem Stand',
			promptMd: `Ein Körper startet aus dem Stand und beschleunigt mit $a = ${a}\\,\\text{m/s}^2$ während $t = ${t}\\,\\text{s}$. Welche Strecke $s$ (in m) legt er zurück?`,
			answerKind: 'numeric',
			unit: 'm',
			numericAnswer: s,
			tolerance: 0.01,
			stepsMd: [
				`$s = \\frac{1}{2}at^2 = \\frac{1}{2} \\cdot ${a} \\cdot ${t}^2 = ${s}\\,\\text{m}$.`
			],
			solutionSummaryMd: `$$s = ${s}\\,\\text{m}$$`
		};
	}

	const variant = pick(rng, ['zentripetal', 'kepler', 'leistung'] as const);

	if (variant === 'zentripetal') {
		const m = randInt(rng, 2, 6);
		const v = pick(rng, [4, 6, 8, 10]);
		const r = pick(rng, [2, 4]);
		const fz = (m * v * v) / r;
		return {
			id,
			family: 'physik-mech',
			subjectSlug: 'physik',
			difficulty: diff,
			title: 'Zentripetalkraft auf Kreisbahn',
			promptMd: `Eine Masse $m = ${m}\\,\\text{kg}$ bewegt sich mit $v = ${v}\\,\\text{m/s}$ auf einer Kreisbahn mit Radius $r = ${r}\\,\\text{m}$. Berechne die Zentripetalkraft $F_Z$ in N.`,
			answerKind: 'numeric',
			unit: 'N',
			numericAnswer: fz,
			tolerance: 0.1,
			stepsMd: [`$F_Z = \\frac{m v^2}{r} = \\frac{${m} \\cdot ${v}^2}{${r}} = ${fz}\\,\\text{N}$.`],
			solutionSummaryMd: `$$F_Z = ${fz}\\,\\text{N}$$`
		};
	}

	if (variant === 'kepler') {
		const k = pick(rng, [2, 3]);
		const ratio = k * k;
		const T1 = randInt(rng, 2, 4);
		const T2 = T1 * k * k * k;
		return {
			id,
			family: 'physik-mech',
			subjectSlug: 'physik',
			difficulty: diff,
			title: 'Drittes Keplersches Gesetz',
			promptMd: `Zwei Planeten umkreisen denselben Stern. Planet 2 hat den ${ratio}-fachen Bahnradius von Planet 1. Planet 1 braucht ${T1} Jahre für einen Umlauf. Wie lange braucht Planet 2 (in Jahren)?`,
			answerKind: 'numeric',
			unit: 'Jahre',
			numericAnswer: T2,
			tolerance: 0.05,
			stepsMd: [
				`Keplersches Gesetz: $\\left(\\frac{T_2}{T_1}\\right)^2 = \\left(\\frac{r_2}{r_1}\\right)^3 = ${ratio}^3 = ${Math.pow(ratio, 3)}$.`,
				`$\\frac{T_2}{T_1} = \\sqrt{${Math.pow(ratio, 3)}} = ${k * k * k} \\implies T_2 = ${T1} \\cdot ${k * k * k} = ${T2}\\,\\text{Jahre}$.`
			],
			solutionSummaryMd: `$$T_2 = ${T2}\\,\\text{Jahre}$$`
		};
	}

	const m = pick(rng, [2, 4, 5, 10]);
	const h = pick(rng, [2, 3, 4, 5]);
	const t = pick(rng, [2, 4, 5, 10]);
	const p = roundTo((m * g * h) / t, 1);
	return {
		id,
		family: 'physik-mech',
		subjectSlug: 'physik',
		difficulty: diff,
		title: 'Mechanische Leistung beim Heben',
		promptMd: `Ein Motor hebt eine Masse $m = ${m}\\,\\text{kg}$ in $t = ${t}\\,\\text{s}$ um $h = ${h}\\,\\text{m}$ an. Berechne die mechanische Leistung $P$ in W ($g = 9.81\\,\\text{m/s}^2$, 1 Dezimalstelle).`,
		answerKind: 'numeric',
		unit: 'W',
		numericAnswer: p,
		tolerance: 0.3,
		stepsMd: [
			`Arbeit gegen die Gewichtskraft: $W = mgh = ${m} \\cdot 9.81 \\cdot ${h} = ${roundTo(m * g * h, 2)}\\,\\text{J}$.`,
			`Leistung: $P = \\frac{W}{t} = \\frac{${roundTo(m * g * h, 2)}}{${t}} \\approx ${p}\\,\\text{W}$.`
		],
		solutionSummaryMd: `$$P \\approx ${p}\\,\\text{W}$$`
	};
}

export function genPhysikWellen(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('pwel', rng);

	if (diff === 'basis') {
		const variant = pick(rng, ['schall', 'licht', 'echo'] as const);

		if (variant === 'schall') {
			const c = 340;
			const f = pick(rng, [170, 340, 680, 1000]);
			const lam = roundTo(c / f, 2);
			return {
				id,
				family: 'physik-wellen',
				subjectSlug: 'physik',
				difficulty: diff,
				title: 'Wellenlänge einer Schallwelle',
				promptMd: `Schall ($c = 340\\,\\text{m/s}$) hat die Frequenz $f = ${f}\\,\\text{Hz}$. Berechne die Wellenlänge $\\lambda$ in m (2 Dezimalstellen).`,
				answerKind: 'numeric',
				unit: 'm',
				numericAnswer: lam,
				tolerance: 0.02,
				stepsMd: [
					`$c = \\lambda f \\implies \\lambda = \\frac{c}{f} = \\frac{340}{${f}} = ${lam}\\,\\text{m}$.`
				],
				solutionSummaryMd: `$$\\lambda = ${lam}\\,\\text{m}$$`
			};
		}

		if (variant === 'licht') {
			const lamNm = pick(rng, [400, 500, 600, 750]);
			const thz = roundTo(3e5 / lamNm, 1);
			return {
				id,
				family: 'physik-wellen',
				subjectSlug: 'physik',
				difficulty: diff,
				title: 'Frequenz einer Lichtwelle',
				promptMd: `Licht hat die Wellenlänge $\\lambda = ${lamNm}\\,\\text{nm}$. Berechne die Frequenz $f$ in THz ($c = 3.00\\cdot 10^8\\,\\text{m/s}$, 1 Dezimalstelle).`,
				answerKind: 'numeric',
				unit: 'THz',
				numericAnswer: thz,
				tolerance: 0.5,
				stepsMd: [
					`$f = \\frac{c}{\\lambda} = \\frac{3.00\\cdot 10^8}{${lamNm}\\cdot 10^{-9}} = ${roundTo(3e8 / (lamNm * 1e-9) / 1e12, 1)}\\cdot 10^{12}\\,\\text{Hz}$.`,
					`In THz: $f = ${thz}\\,\\text{THz}$.`
				],
				solutionSummaryMd: `$$f = ${thz}\\,\\text{THz}$$`
			};
		}

		const t = pick(rng, [2, 4, 6]);
		const d = (340 * t) / 2;
		return {
			id,
			family: 'physik-wellen',
			subjectSlug: 'physik',
			difficulty: diff,
			title: 'Echo und Entfernung',
			promptMd: `Ein Schallimpuls wird nach $t = ${t}\\,\\text{s}$ als Echo empfangen. Wie weit ist die reflektierende Wand entfernt (in m)? ($c = 340\\,\\text{m/s}$)`,
			answerKind: 'numeric',
			unit: 'm',
			numericAnswer: d,
			tolerance: 0.01,
			stepsMd: [
				`Der Schall legt Hin- und Rückweg zurück: $2s = c \\cdot t$.`,
				`$s = \\frac{c \\cdot t}{2} = \\frac{340 \\cdot ${t}}{2} = ${d}\\,\\text{m}$.`
			],
			solutionSummaryMd: `$$s = ${d}\\,\\text{m}$$`
		};
	}

	if (diff === 'pruefung') {
		const variant = pick(rng, ['zerfall', 'brechung', 'induktion'] as const);

		if (variant === 'zerfall') {
			const n0 = pick(rng, [800, 1200, 1600]);
			const halfLives = pick(rng, [2, 3, 4]);
			const tHalf = pick(rng, [5, 8, 10]);
			const rem = n0 / Math.pow(2, halfLives);
			return {
				id,
				family: 'physik-wellen',
				subjectSlug: 'physik',
				difficulty: diff,
				title: 'Radioaktiver Zerfall',
				promptMd: `Eine Probe hat $N_0 = ${n0}$ Kerne und Halbwertszeit $T_{1/2} = ${tHalf}\\,\\text{d}$. Wie viele Kerne sind nach $t = ${halfLives * tHalf}\\,\\text{d}$ übrig?`,
				answerKind: 'numeric',
				numericAnswer: rem,
				tolerance: 0.5,
				stepsMd: [
					`Anzahl Halbwertszeiten: $n = \\frac{${halfLives * tHalf}}{${tHalf}} = ${halfLives}$.`,
					`$N(t) = N_0 \\cdot \\left(\\frac{1}{2}\\right)^{${halfLives}} = \\frac{${n0}}{${Math.pow(2, halfLives)}} = ${rem}$.`
				],
				solutionSummaryMd: `$$N(t) = ${rem}$$`
			};
		}

		if (variant === 'brechung') {
			const n2 = pick(rng, [1.33, 1.5, 2.0]);
			const a1 = pick(rng, [30, 45, 60]);
			const a2 = roundTo((Math.asin(Math.sin((a1 * Math.PI) / 180) / n2) * 180) / Math.PI, 1);
			return {
				id,
				family: 'physik-wellen',
				subjectSlug: 'physik',
				difficulty: diff,
				title: 'Brechung an einer Glasfläche',
				promptMd: `Ein Lichtstrahl trifft aus Luft ($n_1 = 1.00$) unter dem Einfallswinkel $\\alpha_1 = ${a1}^\\circ$ auf ein Medium mit $n_2 = ${n2}$. Berechne den Brechungswinkel $\\alpha_2$ in Grad (1 Dezimalstelle, Snellius).`,
				answerKind: 'numeric',
				unit: '°',
				numericAnswer: a2,
				tolerance: 0.7,
				stepsMd: [
					`Snellius: $n_1 \\sin\\alpha_1 = n_2 \\sin\\alpha_2 \\implies \\sin\\alpha_2 = \\frac{\\sin ${a1}^\\circ}{${n2}} = ${roundTo(Math.sin((a1 * Math.PI) / 180) / n2, 4)}$.`,
					`$\\alpha_2 = \\arcsin(${roundTo(Math.sin((a1 * Math.PI) / 180) / n2, 4)}) \\approx ${a2}^\\circ$.`
				],
				solutionSummaryMd: `$$\\alpha_2 \\approx ${a2}^\\circ$$`
			};
		}

		const N = pick(rng, [50, 100, 200]);
		const A = pick(rng, [0.01, 0.02, 0.05]);
		const dB = pick(rng, [0.2, 0.4, 0.5]);
		const dt = pick(rng, [0.1, 0.2, 0.5]);
		const U = roundTo((N * A * dB) / dt, 2);
		return {
			id,
			family: 'physik-wellen',
			subjectSlug: 'physik',
			difficulty: diff,
			title: 'Induktion in einer Spule',
			promptMd: `Eine Spule mit $N = ${N}$ Windungen und der Querschnittsfläche $A = ${A}\\,\\text{m}^2$ liegt senkrecht zu einem Magnetfeld, das sich in $\\Delta t = ${dt}\\,\\text{s}$ um $\\Delta B = ${dB}\\,\\text{T}$ ändert. Berechne den Betrag der induzierten Spannung $U_{\\text{ind}}$ in V (2 Dezimalstellen).`,
			answerKind: 'numeric',
			unit: 'V',
			numericAnswer: U,
			tolerance: 0.05,
			stepsMd: [
				`Induktionsgesetz: $|U_{\\text{ind}}| = N \\cdot A \\cdot \\frac{\\Delta B}{\\Delta t}$.`,
				`$|U_{\\text{ind}}| = ${N} \\cdot ${A} \\cdot \\frac{${dB}}{${dt}} = ${U}\\,\\text{V}$.`
			],
			solutionSummaryMd: `$$|U_{\\text{ind}}| = ${U}\\,\\text{V}$$`
		};
	}

	const variant = pick(rng, ['photon', 'halbwertszeit', 'fotoeffekt'] as const);

	if (variant === 'photon') {
		const lamNm = pick(rng, [310, 400, 500, 620]);
		const ev = roundTo(1240 / lamNm, 2);
		return {
			id,
			family: 'physik-wellen',
			subjectSlug: 'physik',
			difficulty: diff,
			title: 'Photonenenergie (in eV)',
			promptMd: `Berechne die Energie eines Photons der Wellenlänge $\\lambda = ${lamNm}\\,\\text{nm}$ in eV (Nutze $hc \\approx 1240\\,\\text{eV}\\cdot\\text{nm}$, 2 Dezimalstellen).`,
			answerKind: 'numeric',
			unit: 'eV',
			numericAnswer: ev,
			tolerance: 0.05,
			stepsMd: [`$E = \\frac{hc}{\\lambda} = \\frac{1240}{${lamNm}} \\approx ${ev}\\,\\text{eV}$.`],
			solutionSummaryMd: `$$E \\approx ${ev}\\,\\text{eV}$$`
		};
	}

	if (variant === 'halbwertszeit') {
		const tHalf = pick(rng, [4, 6, 8, 10, 12]);
		const n = pick(rng, [2, 3]);
		const t = tHalf * n;
		const pct = 100 / Math.pow(2, n);
		return {
			id,
			family: 'physik-wellen',
			subjectSlug: 'physik',
			difficulty: diff,
			title: 'Halbwertszeit aus der Restmenge',
			promptMd: `Nach $t = ${t}$ Tagen sind von einer radioaktiven Probe noch ${pct} % der Kerne vorhanden. Berechne die Halbwertszeit $T_{1/2}$ in Tagen.`,
			answerKind: 'numeric',
			unit: 'Tage',
			numericAnswer: tHalf,
			tolerance: 0.05,
			stepsMd: [
				`Restanteil: $\\left(\\frac{1}{2}\\right)^n = ${roundTo(pct / 100, 4)} \\implies n = ${n}$ Halbwertszeiten.`,
				`$T_{1/2} = \\frac{t}{n} = \\frac{${t}}{${n}} = ${tHalf}\\,\\text{Tage}$.`
			],
			solutionSummaryMd: `$$T_{1/2} = ${tHalf}\\,\\text{Tage}$$`
		};
	}

	const lamNm = pick(rng, [200, 250, 300, 400]);
	const W = pick(rng, [2.0, 2.5, 3.0]);
	const eKin = roundTo(1240 / lamNm - W, 2);
	return {
		id,
		family: 'physik-wellen',
		subjectSlug: 'physik',
		difficulty: diff,
		title: 'Fotoeffekt: maximale kinetische Energie',
		promptMd: `Licht der Wellenlänge $\\lambda = ${lamNm}\\,\\text{nm}$ trifft auf eine Metalloberfläche mit Austrittsarbeit $W_A = ${W}\\,\\text{eV}$. Berechne die maximale kinetische Energie $E_{\\text{kin}}$ der Photoelektronen in eV ($hc \\approx 1240\\,\\text{eV}\\cdot\\text{nm}$, 2 Dezimalstellen).`,
		answerKind: 'numeric',
		unit: 'eV',
		numericAnswer: eKin,
		tolerance: 0.05,
		stepsMd: [
			`Energie eines Photons: $E_{\\text{Photon}} = \\frac{1240}{${lamNm}} \\approx ${roundTo(1240 / lamNm, 2)}\\,\\text{eV}$.`,
			`$E_{\\text{kin}} = E_{\\text{Photon}} - W_A = ${roundTo(1240 / lamNm, 2)} - ${W} = ${eKin}\\,\\text{eV}$.`
		],
		solutionSummaryMd: `$$E_{\\text{kin}} \\approx ${eKin}\\,\\text{eV}$$`
	};
}
