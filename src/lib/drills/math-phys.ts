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

export function genAbleitung(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('abl', rng);
	if (diff === 'basis') {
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

	if (diff === 'pruefung') {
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
			solutionSummaryMd: `$$f'(0) = ${ans}$$`
		};
	}

	// challenge: product rule f(x) = (a*x + b) * e^(c*x) at x=0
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
		solutionSummaryMd: `$$f'(0) = ${ans}$$`
	};
}

export function genKurve(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('kur', rng);
	if (diff === 'basis') {
		const xV = randInt(rng, -4, 4);
		const b = -2 * xV;
		const c = randInt(rng, -5, 5);
		const signB = b >= 0 ? `+ ${b}x` : `- ${Math.abs(b)}x`;
		const signC = c >= 0 ? `+ ${c}` : `- ${Math.abs(c)}`;
		return {
			id,
			family: 'kurve',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Extremstelle einer Parabel',
			promptMd: `An welcher Stelle $x_E$ liegt das Minimum von $f(x) = x^2 ${signB} ${signC}$?`,
			answerKind: 'numeric',
			numericAnswer: xV,
			tolerance: 0.01,
			stepsMd: [
				`Erste Ableitung nullsetzen: $f'(x) = 2x ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`} = 0$.`,
				`Auflösen ergibt $x_E = ${xV}$.`,
				`Da $f''(x) = 2 > 0$, handelt es sich um ein lokales Minimum.`
			],
			solutionSummaryMd: `$$x_E = ${xV}$$`
		};
	}

	if (diff === 'pruefung') {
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
			solutionSummaryMd: `$$t(x) = ${m}x ${q >= 0 ? `+ ${q}` : `- ${Math.abs(q)}`} \\implies q = ${q}$$`
		};
	}

	// challenge: inflection point of f(x) = x^3 - 3*a*x^2 + 2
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

export function genIntegral(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('int', rng);
	if (diff === 'basis') {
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

	if (diff === 'pruefung') {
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

	// challenge: area between x^2 and c*x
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

export function genVektor(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('vec', rng);
	const a1 = randInt(rng, -3, 4);
	const a2 = randInt(rng, -3, 4);
	const a3 = randInt(rng, -2, 3);
	const b1 = randInt(rng, -3, 4);
	const b2 = randInt(rng, -3, 4);
	const b3 = randInt(rng, -2, 3);

	if (diff === 'basis') {
		const ans = a1 * b1 + a2 * b2 + a3 * b3;
		return {
			id,
			family: 'vektor',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Skalarprodukt im Raum',
			promptMd: `Berechne $\\vec{a} \\cdot \\vec{b}$ für $\\vec{a}=\\begin{pmatrix}${a1}\\\\${a2}\\\\${a3}\\end{pmatrix}$ und $\\vec{b}=\\begin{pmatrix}${b1}\\\\${b2}\\\\${b3}\\end{pmatrix}$.`,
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

	if (diff === 'pruefung') {
		const mag = roundTo(Math.sqrt(a1 * a1 + a2 * a2 + a3 * a3), 2);
		return {
			id,
			family: 'vektor',
			subjectSlug: 'mathematik',
			difficulty: diff,
			title: 'Betrag eines Vektors',
			promptMd: `Berechne die Länge $|\\vec{a}|$ von $\\vec{a}=\\begin{pmatrix}${a1}\\\\${a2}\\\\${a3}\\end{pmatrix}$ (auf 2 Dezimalstellen).`,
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

	// challenge: z-component of cross product a × b
	const cz = a1 * b2 - a2 * b1;
	return {
		id,
		family: 'vektor',
		subjectSlug: 'mathematik',
		difficulty: diff,
		title: 'z-Komponente des Kreuzprodukts',
		promptMd: `Bestimme die $z$-Komponente von $\\vec{a} \\times \\vec{b}$ für $\\vec{a}=\\begin{pmatrix}${a1}\\\\${a2}\\\\${a3}\\end{pmatrix}$ und $\\vec{b}=\\begin{pmatrix}${b1}\\\\${b2}\\\\${b3}\\end{pmatrix}$.`,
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

export function genStochastik(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('sto', rng);
	if (diff === 'basis') {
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

	if (diff === 'pruefung') {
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

	// challenge: Bayes theorem (medical test PPV in %)
	const prev = pick(rng, [0.01, 0.02]); // 1% or 2%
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

export function genPhysikMech(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('pmech', rng);
	const g = 9.81;
	if (diff === 'basis') {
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

	if (diff === 'pruefung') {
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

	// challenge: centripetal force F_z = m*v^2/r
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

export function genPhysikWellen(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('pwel', rng);
	if (diff === 'basis') {
		const c = 340; // Schallgeschwindigkeit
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

	if (diff === 'pruefung') {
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

	// challenge: photon energy in eV from wavelength in nm (E = hc / lambda ≈ 1240 eV·nm / lambda)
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
