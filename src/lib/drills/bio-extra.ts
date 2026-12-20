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

export function genBioZelle(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('bze', rng);

	if (diff === 'basis') {
		const variant = pick(rng, ['organelle', 'prokaryot', 'microscopy'] as const);

		if (variant === 'organelle') {
			const cases = [
				{
					name: 'das Mitochondrium',
					correct: 'Abbau von Nährstoffen und ATP-Synthese durch Zellatmung',
					wrong: [
						'Photosynthese und Aufbau von Glucose',
						'Proteinbiosynthese an Ribosomen',
						'Speicherung der Erbinformation'
					]
				},
				{
					name: 'der Chloroplast',
					correct: 'Photosynthese und Aufbau von Glucose',
					wrong: [
						'ATP-Synthese durch Zellatmung',
						'Abbau von Zellbestandteilen',
						'Verpackung und Versand von Proteinen'
					]
				},
				{
					name: 'das Ribosom',
					correct: 'Proteinbiosynthese (Übersetzung der mRNA)',
					wrong: [
						'Photosynthese und Aufbau von Glucose',
						'Speicherung der DNA',
						'Fettverdauung in der Zelle'
					]
				},
				{
					name: 'der Zellkern',
					correct: 'Speicherung der Erbinformation und Steuerung der Genexpression',
					wrong: [
						'ATP-Synthese durch Zellatmung',
						'Photosynthese und Aufbau von Glucose',
						'Abbau von Fremdstoffen'
					]
				},
				{
					name: 'das Lysosom',
					correct: 'Abbau von Zellbestandteilen und Fremdstoffen durch Hydrolyseenzyme',
					wrong: [
						'Proteinbiosynthese an Ribosomen',
						'Speicherung von Wasser und Regulation des Turgors',
						'Photosynthese und Aufbau von Glucose'
					]
				},
				{
					name: 'der Golgi-Apparat',
					correct: 'Modifikation, Sortierung und Verpackung von Proteinen',
					wrong: [
						'ATP-Synthese durch Zellatmung',
						'Aufnahme von Lichtenergie',
						'Filtration des Blutes und Harnbildung'
					]
				},
				{
					name: 'das Endoplasmatische Retikulum',
					correct: 'Protein- und Lipidsynthese sowie Transport innerhalb der Zelle',
					wrong: [
						'Speicherung der Erbinformation',
						'Photosynthese und Aufbau von Glucose',
						'Blutgerinnung'
					]
				},
				{
					name: 'die Vakuole',
					correct: 'Speicherung von Stoffen und Regulation des Zellinnendrucks (Turgor)',
					wrong: [
						'ATP-Synthese durch Zellatmung',
						'Proteinbiosynthese an Ribosomen',
						'Gasaustausch in der Lunge'
					]
				}
			];
			const c = pick(rng, cases);
			const choices = shuffle(rng, [c.correct, ...c.wrong]);
			return {
				id,
				family: 'bio-zelle',
				subjectSlug: 'biologie',
				difficulty: diff,
				title: 'Zellorganellen und ihre Funktion',
				promptMd: `Welche Aufgabe erfüllt ${c.name} in einer eukaryotischen Zelle?`,
				answerKind: 'choice',
				choices,
				choiceAnswer: c.correct,
				stepsMd: [
					'Jedes Zellorganell ist auf eine bestimmte Aufgabe spezialisiert; die übrigen Optionen gehören zu anderen Organellen.',
					`Die passende Zuordnung lautet: ${c.name} → ${c.correct}.`
				],
				solutionSummaryMd: `Funktion: ${c.correct}`
			};
		}

		if (variant === 'prokaryot') {
			const correct = 'Prokaryoten besitzen keinen membranumhüllten Zellkern.';
			const choices = shuffle(rng, [
				correct,
				'Prokaryoten besitzen keine Ribosomen.',
				'Prokaryoten besitzen keine Zellmembran.',
				'Prokaryoten besitzen immer Chloroplasten.'
			]);
			return {
				id,
				family: 'bio-zelle',
				subjectSlug: 'biologie',
				difficulty: diff,
				title: 'Prokaryot oder Eukaryot',
				promptMd: 'Welches Merkmal unterscheidet prokaryotische von eukaryotischen Zellen?',
				answerKind: 'choice',
				choices,
				choiceAnswer: correct,
				stepsMd: [
					'Prokaryoten (Bakterien und Archaeen) haben keinen Zellkern und keine membranumhüllten Organellen; ihre DNA liegt frei im Cytoplasma.',
					'Ribosomen und eine Zellmembran sind dagegen bei Prokaryoten vorhanden.'
				],
				solutionSummaryMd: 'Unterscheidungsmerkmal: kein membranumhüllter Zellkern.'
			};
		}

		const cases = [
			{ size: 20, mag: 400 },
			{ size: 5, mag: 200 },
			{ size: 10, mag: 400 },
			{ size: 50, mag: 100 },
			{ size: 20, mag: 500 },
			{ size: 10, mag: 500 },
			{ size: 2, mag: 1000 },
			{ size: 40, mag: 400 }
		];
		const c = pick(rng, cases);
		const ans = roundTo((c.size * c.mag) / 1000, 2);
		return {
			id,
			family: 'bio-zelle',
			subjectSlug: 'biologie',
			difficulty: diff,
			title: 'Mikroskop: Bildgrösse umrechnen',
			promptMd: `Ein Objekt hat eine tatsächliche Länge von ${c.size} µm. Es wird mit einem Mikroskop ${c.mag}-fach vergrössert. Wie lang ist das Bild in Millimetern (2 Dezimalstellen)?`,
			answerKind: 'numeric',
			unit: 'mm',
			numericAnswer: ans,
			tolerance: 0.05,
			stepsMd: [
				'$1\\,\\text{mm} = 1000\\,\\mu\\text{m}$.',
				`Bildlänge in µm: $L_{\\text{Bild}} = ${c.size} \\cdot ${c.mag} = ${c.size * c.mag}\\,\\mu\\text{m}$.`,
				`In mm: $L = \\frac{${c.size * c.mag}}{1000} = ${ans}\\,\\text{mm}$.`
			],
			solutionSummaryMd: `$L \\approx ${ans}\\,\\text{mm}$`
		};
	}

	if (diff === 'pruefung') {
		const variant = pick(rng, ['osmose', 'active-transport', 'endosymbiose'] as const);

		if (variant === 'osmose') {
			const cases = [
				{
					wenn: 'eine Pflanzenzelle in eine hypertonische Lösung gelegt wird',
					answer: 'Wasser tritt aus der Zelle aus; die Zelle schrumpft (Plasmolyse).',
					wrong: [
						'Wasser tritt in die Zelle ein; die Zelle wird prall (Turgor).',
						'Es findet kein Netto-Wasserstrom statt.',
						'Die Zellwand wird vollständig abgebaut.'
					],
					expl: 'Die Lösung aussen hat eine höhere Teilchenkonzentration als der Zellsaft; Wasser folgt dem Wasserpotential nach aussen.'
				},
				{
					wenn: 'eine Pflanzenzelle in eine hypotonische Lösung gelegt wird',
					answer: 'Wasser tritt in die Zelle ein; die Zelle wird prall (Turgor).',
					wrong: [
						'Wasser tritt aus der Zelle aus; die Zelle schrumpft (Plasmolyse).',
						'Es findet kein Netto-Wasserstrom statt.',
						'Die Zelle löst sich vollständig auf.'
					],
					expl: 'Aussen ist die Teilchenkonzentration niedriger; Wasser strömt in die Zelle und der Turgor steigt.'
				},
				{
					wenn: 'eine Pflanzenzelle in eine isotonische Lösung gelegt wird',
					answer: 'Es findet kein Netto-Wasserstrom statt; die Zelle behält ihr Volumen.',
					wrong: [
						'Wasser tritt in die Zelle ein; die Zelle wird prall (Turgor).',
						'Wasser tritt aus der Zelle aus; es kommt zur Plasmolyse.',
						'Die Zelle verdoppelt ihr Volumen durch Osmose.'
					],
					expl: 'Der Zellsaft und die Aussenlösung haben die gleiche Teilchenkonzentration; Ein- und Ausstrom sind im Gleichgewicht.'
				},
				{
					wenn: 'rote Blutkörperchen in destilliertes Wasser gelegt werden',
					answer: 'Wasser tritt ein und die Zelle platzt (Hämolyse).',
					wrong: [
						'Wasser tritt aus und die Zelle schrumpft (Plasmolyse).',
						'Die Zelle wird durch die Zellwand stabilisiert.',
						'Die Zelle nimmt Salz auf und schwillt an.'
					],
					expl: 'Destilliertes Wasser ist stark hypotonisch; ohne Zellwand platzen die Erythrozyten.'
				}
			];
			const c = pick(rng, cases);
			const choices = shuffle(rng, [c.answer, ...c.wrong]);
			return {
				id,
				family: 'bio-zelle',
				subjectSlug: 'biologie',
				difficulty: diff,
				title: 'Osmose und Plasmolyse',
				promptMd: `Was geschieht, wenn ${c.wenn}?`,
				answerKind: 'choice',
				choices,
				choiceAnswer: c.answer,
				stepsMd: [
					'Osmose: Wasser diffundiert durch die semipermeable Membran in Richtung der höheren Teilchenkonzentration (niedrigeres Wasserpotential).',
					c.expl
				],
				solutionSummaryMd: `Ergebnis: ${c.answer}`
			};
		}

		if (variant === 'active-transport') {
			const correct = 'Aktiver Transport';
			const choices = shuffle(rng, [
				correct,
				'Einfache Diffusion',
				'Osmose',
				'Erleichterte Diffusion über Kanalproteine'
			]);
			return {
				id,
				family: 'bio-zelle',
				subjectSlug: 'biologie',
				difficulty: diff,
				title: 'Transport durch Biomembranen',
				promptMd:
					'Welcher Transportmechanismus durch eine Biomembran benötigt Energie in Form von ATP?',
				answerKind: 'choice',
				choices,
				choiceAnswer: correct,
				stepsMd: [
					'Passive Transportprozesse (Diffusion, Osmose, erleichterte Diffusion) folgen dem Konzentrationsgefälle und benötigen kein ATP.',
					'Aktiver Transport bewegt Stoffe gegen das Konzentrationsgefälle und benötigt ATP (z. B. Natrium-Kalium-Pumpe).'
				],
				solutionSummaryMd: 'Energieabhängig: Aktiver Transport.'
			};
		}

		const correct =
			'Mitochondrien und Chloroplasten besitzen eigene ringförmige DNA und 70S-Ribosomen.';
		const choices = shuffle(rng, [
			correct,
			'Mitochondrien werden von der Zelle neu aus dem Zellkern gebildet.',
			'Chloroplasten besitzen eine doppelte Kernmembran.',
			'Alle Organellen haben dieselbe DNA wie der Zellkern.'
		]);
		return {
			id,
			family: 'bio-zelle',
			subjectSlug: 'biologie',
			difficulty: diff,
			title: 'Endosymbiontentheorie',
			promptMd: 'Welcher Befund stützt die Endosymbiontentheorie?',
			answerKind: 'choice',
			choices,
			choiceAnswer: correct,
			stepsMd: [
				'Die Endosymbiontentheorie besagt, dass Mitochondrien und Chloroplasten aus aufgenommenen Bakterien entstanden sind.',
				'Dafür sprechen eigene ringförmige DNA, Ribosomen bakteriellen Typs, eine doppelte Membran und die Teilung ähnlich wie bei Bakterien.'
			],
			solutionSummaryMd: 'Beleg: eigene ringförmige DNA und 70S-Ribosomen.'
		};
	}

	const variant = pick(rng, ['permeability', 'surface-volume', 'double-membrane'] as const);

	if (variant === 'permeability') {
		const correct = 'Kleine unpolare Moleküle wie O₂ und CO₂';
		const choices = shuffle(rng, [
			correct,
			'Grosse polare Moleküle wie Glucose',
			'Geladene Ionen wie Na⁺ und Cl⁻',
			'Proteine und Polysaccharide'
		]);
		return {
			id,
			family: 'bio-zelle',
			subjectSlug: 'biologie',
			difficulty: diff,
			title: 'Permeabilität der Biomembran',
			promptMd:
				'Welche Stoffe können die Lipiddoppelschicht einer Biomembran ohne Transportprotein passieren?',
			answerKind: 'choice',
			choices,
			choiceAnswer: correct,
			stepsMd: [
				'Die Lipiddoppelschicht ist für kleine unpolare Moleküle (z. B. O₂, CO₂, Steroide) gut durchlässig.',
				'Grosse polare Moleküle und Ionen benötigen Transportproteine (Kanäle, Carrier).'
			],
			solutionSummaryMd: 'Frei permeabel: kleine unpolare Moleküle (O₂, CO₂).'
		};
	}

	if (variant === 'surface-volume') {
		const a = pick(rng, [1, 2, 3, 4, 5, 6]);
		const ans = roundTo(6 / a, 2);
		return {
			id,
			family: 'bio-zelle',
			subjectSlug: 'biologie',
			difficulty: diff,
			title: 'Oberflächen-Volumen-Verhältnis',
			promptMd: `Ein würfelförmiges Bakterium hat die Kantenlänge $a = ${a}\\,\\mu\\text{m}$. Berechne das Verhältnis von Oberfläche zu Volumen $O/V$ in $\\mu\\text{m}^{-1}$ (2 Dezimalstellen).`,
			answerKind: 'numeric',
			unit: 'µm⁻¹',
			numericAnswer: ans,
			tolerance: 0.02,
			stepsMd: [
				`Oberfläche: $O = 6a^2 = 6 \\cdot ${a}^2 = ${6 * a * a}\\,\\mu\\text{m}^2$.`,
				`Volumen: $V = a^3 = ${a}^3 = ${a * a * a}\\,\\mu\\text{m}^3$.`,
				`Verhältnis: $O/V = \\frac{6a^2}{a^3} = \\frac{6}{a} = ${ans}\\,\\mu\\text{m}^{-1}$.`
			],
			solutionSummaryMd: `$O/V = ${ans}\\,\\mu\\text{m}^{-1}$`
		};
	}

	const correct = 'Zellkern, Mitochondrien und Chloroplasten';
	const choices = shuffle(rng, [
		correct,
		'Ribosomen, Lysosomen und Golgi-Apparat',
		'Nur die Vakuole und die Zellwand',
		'Alle membranumhüllten Organellen'
	]);
	return {
		id,
		family: 'bio-zelle',
		subjectSlug: 'biologie',
		difficulty: diff,
		title: 'Organellen mit doppelter Membran',
		promptMd: 'Welche Organellen besitzen eine doppelte Membran?',
		answerKind: 'choice',
		choices,
		choiceAnswer: correct,
		stepsMd: [
			'Mitochondrien und Chloroplasten haben eine innere und äussere Membran (Endosymbiontentheorie); der Zellkern ist von einer doppelten Kernhülle umgeben.',
			'Ribosomen sind nicht membranumhüllt; Lysosomen und Golgi-Apparat besitzen einfache Membranen.'
		],
		solutionSummaryMd: 'Doppelte Membran: Zellkern, Mitochondrien, Chloroplasten.'
	};
}

export function genBioStoffwechsel(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('bst', rng);

	if (diff === 'basis') {
		const variant = pick(rng, ['specificity', 'atp', 'photosynthesis'] as const);

		if (variant === 'specificity') {
			const correct =
				'Ein Enzym passt mit seinem aktiven Zentrum nur zu einem bestimmten Substrat oder einer bestimmten Wirkungsgruppe.';
			const choices = shuffle(rng, [
				correct,
				'Ein Enzym kann jede beliebige Reaktion katalysieren.',
				'Enzyme werden bei der Reaktion verbraucht und müssen neu gebildet werden.',
				'Enzyme erhöhen die Aktivierungsenergie einer Reaktion.'
			]);
			return {
				id,
				family: 'bio-stoffwechsel',
				subjectSlug: 'biologie',
				difficulty: diff,
				title: 'Substratspezifität von Enzymen',
				promptMd: 'Was beschreibt die Substratspezifität von Enzymen?',
				answerKind: 'choice',
				choices,
				choiceAnswer: correct,
				stepsMd: [
					'Enzyme sind Biokatalysatoren mit einer räumlich passenden Bindungsstelle (aktives Zentrum) für ihr Substrat (Schlüssel-Schloss-Prinzip).',
					'Sie senken die Aktivierungsenergie und werden dabei nicht verbraucht.'
				],
				solutionSummaryMd: 'Substratspezifität: Schlüssel-Schloss-Prinzip am aktiven Zentrum.'
			};
		}

		if (variant === 'atp') {
			const correct =
				'Bei der Hydrolyse von ATP zu ADP und Phosphat wird Energie frei, die die Zelle nutzen kann.';
			const choices = shuffle(rng, [
				correct,
				'ATP ist ein Kohlenhydrat und dient vor allem als Energiespeicher in Form von Stärke.',
				'ATP entsteht ausschliesslich in den Chloroplasten.',
				'ATP wird bei der Energieübertragung verbraucht und nicht regeneriert.'
			]);
			return {
				id,
				family: 'bio-stoffwechsel',
				subjectSlug: 'biologie',
				difficulty: diff,
				title: 'ATP und Energieübertragung',
				promptMd: 'Welche Aussage über ATP ist richtig?',
				answerKind: 'choice',
				choices,
				choiceAnswer: correct,
				stepsMd: [
					'ATP (Adenosintriphosphat) besteht aus Adenosin und drei Phosphatgruppen.',
					'Die Abspaltung der endständigen Phosphatgruppe ist exergon und treibt energiebedürftige Prozesse an; durch Zellatmung oder Photosynthese wird ATP regeneriert.'
				],
				solutionSummaryMd:
					'ATP: Hydrolyse zu ADP + Pi liefert Energie; ATP wird ständig regeneriert.'
			};
		}

		const correct = 'Kohlenstoffdioxid und Wasser';
		const choices = shuffle(rng, [
			correct,
			'Glucose und Sauerstoff',
			'Sauerstoff und Wasser',
			'Glucose und Kohlenstoffdioxid'
		]);
		return {
			id,
			family: 'bio-stoffwechsel',
			subjectSlug: 'biologie',
			difficulty: diff,
			title: 'Photosynthese: Edukte und Produkte',
			promptMd: 'Welche Edukte werden bei der Photosynthese verbraucht?',
			answerKind: 'choice',
			choices,
			choiceAnswer: correct,
			stepsMd: [
				'Wortgleichung: Kohlenstoffdioxid + Wasser → Glucose + Sauerstoff (mit Lichtenergie).',
				'Edukte sind Kohlenstoffdioxid (CO₂) und Wasser (H₂O).'
			],
			solutionSummaryMd: 'Edukte: CO₂ und H₂O.'
		};
	}

	if (diff === 'pruefung') {
		const variant = pick(rng, ['inhibition', 'glycolysis', 'co2'] as const);

		if (variant === 'inhibition') {
			const correct =
				'Er bindet an das aktive Zentrum und erhöht die scheinbare Michaelis-Konstante K_M, während V_max unverändert bleibt.';
			const choices = shuffle(rng, [
				correct,
				'Er bindet an eine andere Stelle als das aktive Zentrum und senkt V_max.',
				'Er erhöht die Aktivierungsenergie und senkt K_M.',
				'Er wird bei der Reaktion verbraucht und wirkt daher nur einmal.'
			]);
			return {
				id,
				family: 'bio-stoffwechsel',
				subjectSlug: 'biologie',
				difficulty: diff,
				title: 'Kompetitive Enzymhemmung',
				promptMd: 'Wie wirkt ein kompetitiver Inhibitor auf ein Enzym?',
				answerKind: 'choice',
				choices,
				choiceAnswer: correct,
				stepsMd: [
					'Kompetitive Inhibitoren ähneln dem Substrat und binden reversibel am aktiven Zentrum.',
					'Durch mehr Substrat lässt sich der Inhibitor verdrängen: V_max bleibt erreichbar, die scheinbare K_M steigt.'
				],
				solutionSummaryMd: 'Kompetitiv: aktives Zentrum blockiert, K_M steigt, V_max unverändert.'
			};
		}

		if (variant === 'glycolysis') {
			return {
				id,
				family: 'bio-stoffwechsel',
				subjectSlug: 'biologie',
				difficulty: diff,
				title: 'Glykolyse: ATP-Bilanz',
				promptMd:
					'Wie viele Moleküle ATP werden bei der Glykolyse pro Molekül Glucose netto gebildet?',
				answerKind: 'numeric',
				numericAnswer: 2,
				tolerance: 0.01,
				stepsMd: [
					'Die Glykolyse findet im Cytoplasma statt und läuft auch ohne Sauerstoff ab.',
					'Pro Glucose werden 4 ATP gebildet und 2 ATP investiert; netto entstehen 2 ATP.'
				],
				solutionSummaryMd: 'Netto: 2 ATP pro Glucose.'
			};
		}

		return {
			id,
			family: 'bio-stoffwechsel',
			subjectSlug: 'biologie',
			difficulty: diff,
			title: 'Zellatmung: CO2-Bilanz',
			promptMd:
				'Wie viele Moleküle Kohlenstoffdioxid entstehen bei der vollständigen aeroben Oxidation von einem Molekül Glucose?',
			answerKind: 'numeric',
			numericAnswer: 6,
			tolerance: 0.01,
			stepsMd: [
				'Bei der Glykolyse und der Oxidation von Pyruvat zu Acetyl-CoA entstehen pro Glucose 2 CO₂.',
				'Im Citratzyklus werden weitere 4 CO₂ freigesetzt; insgesamt sind es 6 CO₂.'
			],
			solutionSummaryMd: 'Insgesamt: 6 CO₂ pro Glucose.'
		};
	}

	const variant = pick(rng, ['light-dark', 'co2-glucose', 'fermentation'] as const);

	if (variant === 'light-dark') {
		const correct = 'ATP und NADPH';
		const choices = shuffle(rng, [
			correct,
			'Glucose und Sauerstoff',
			'Kohlenstoffdioxid und Wasser',
			'NADH und FADH₂'
		]);
		return {
			id,
			family: 'bio-stoffwechsel',
			subjectSlug: 'biologie',
			difficulty: diff,
			title: 'Photosynthese: Licht- und Dunkelreaktion',
			promptMd:
				'Welche Produkte der Lichtreaktion werden im Calvin-Zyklus (Dunkelreaktion) der Photosynthese verbraucht?',
			answerKind: 'choice',
			choices,
			choiceAnswer: correct,
			stepsMd: [
				'In der Lichtreaktion werden an den Thylakoidmembranen ATP und NADPH gebildet sowie Wasser gespalten (O₂ wird freigesetzt).',
				'Der Calvin-Zyklus im Stroma nutzt ATP und NADPH, um CO₂ zu Glucose-Reduktionsäquivalenten zu reduzieren.'
			],
			solutionSummaryMd: 'Im Calvin-Zyklus verbraucht: ATP und NADPH.'
		};
	}

	if (variant === 'co2-glucose') {
		const co2 = pick(rng, [12, 18, 24, 36, 60, 6, 30, 48]);
		const ans = co2 / 6;
		return {
			id,
			family: 'bio-stoffwechsel',
			subjectSlug: 'biologie',
			difficulty: diff,
			title: 'Photosynthese: CO2-Fixierung',
			promptMd: `Bei der Photosynthese werden aus 6 Molekülen Kohlenstoffdioxid ein Molekül Glucose aufgebaut. Ein Blatt fixiert in einer Minute ${co2} µmol CO₂. Wie viele µmol Glucose können daraus theoretisch entstehen?`,
			answerKind: 'numeric',
			unit: 'µmol',
			numericAnswer: ans,
			tolerance: 0.01,
			stepsMd: [
				'Stoffmengenverhältnis: $6\\,\\text{CO}_2 \\rightarrow 1\\,\\text{Glucose}$.',
				`$n(\\text{Glucose}) = \\frac{${co2}}{6} = ${ans}\\,\\mu\\text{mol}$.`
			],
			solutionSummaryMd: `$n(\\text{Glucose}) = ${ans}\\,\\mu\\text{mol}$`
		};
	}

	const correct = 'Gärung (z. B. alkoholische Gärung)';
	const choices = shuffle(rng, [
		correct,
		'Citratzyklus',
		'Atmungskette (oxidative Phosphorylierung)',
		'Calvin-Zyklus'
	]);
	return {
		id,
		family: 'bio-stoffwechsel',
		subjectSlug: 'biologie',
		difficulty: diff,
		title: 'Gärung und Sauerstoffmangel',
		promptMd:
			'Welcher Stoffwechselweg läuft ohne Sauerstoff im Cytoplasma ab und liefert nur eine geringe ATP-Ausbeute?',
		answerKind: 'choice',
		choices,
		choiceAnswer: correct,
		stepsMd: [
			'Bei Sauerstoffmangel wird Glucose im Cytoplasma über die Gärung abgebaut (z. B. zu Ethanol und CO₂ oder zu Lactat).',
			'Dabei wird nur ATP aus der Glykolyse gewonnen (netto 2 ATP pro Glucose); Citratzyklus und Atmungskette laufen aerob in Mitochondrien ab.'
		],
		solutionSummaryMd: 'Sauerstoffunabhängig: Gärung.'
	};
}

export function genBioMensch(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('bme', rng);

	if (diff === 'basis') {
		const variant = pick(rng, ['cardiac-output', 'blood-components', 'organ-function'] as const);

		if (variant === 'cardiac-output') {
			const cases = [
				{ hf: 70, sv: 80 },
				{ hf: 60, sv: 70 },
				{ hf: 75, sv: 80 },
				{ hf: 80, sv: 70 },
				{ hf: 60, sv: 90 },
				{ hf: 75, sv: 70 },
				{ hf: 90, sv: 80 },
				{ hf: 80, sv: 60 }
			];
			const c = pick(rng, cases);
			const ans = roundTo((c.hf * c.sv) / 1000, 2);
			return {
				id,
				family: 'bio-mensch',
				subjectSlug: 'biologie',
				difficulty: diff,
				title: 'Herzzeitvolumen berechnen',
				promptMd: `Ein Herz schlägt ${c.hf}-mal pro Minute und wirft pro Schlag ${c.sv} mL Blut aus. Berechne das Herzzeitvolumen in L/min (2 Dezimalstellen).`,
				answerKind: 'numeric',
				unit: 'L/min',
				numericAnswer: ans,
				tolerance: 0.05,
				stepsMd: [
					'Herzzeitvolumen $HZV = \\text{Schlagvolumen} \\times \\text{Herzfrequenz}$.',
					`$HZV = ${c.sv}\\,\\text{mL} \\cdot ${c.hf}\\,\\text{min}^{-1} = ${c.hf * c.sv}\\,\\text{mL/min} = ${ans}\\,\\text{L/min}$.`
				],
				solutionSummaryMd: `$HZV = ${ans}\\,\\text{L/min}$`
			};
		}

		if (variant === 'blood-components') {
			const correct = 'Erythrozyten (rote Blutkörperchen) mit Hämoglobin';
			const choices = shuffle(rng, [
				correct,
				'Leukozyten (weisse Blutkörperchen)',
				'Thrombozyten (Blutplättchen)',
				'Blutplasma ohne Zellen'
			]);
			return {
				id,
				family: 'bio-mensch',
				subjectSlug: 'biologie',
				difficulty: diff,
				title: 'Blut: Sauerstofftransport',
				promptMd: 'Welcher Blutbestandteil transportiert Sauerstoff von der Lunge zu den Geweben?',
				answerKind: 'choice',
				choices,
				choiceAnswer: correct,
				stepsMd: [
					'Erythrozyten enthalten Hämoglobin, das Sauerstoff bindet und im Gewebe wieder abgibt.',
					'Leukozyten dienen der Immunabwehr, Thrombozyten der Blutgerinnung; das Plasma transportiert u. a. Nährstoffe und CO₂.'
				],
				solutionSummaryMd: 'Sauerstofftransport: Erythrozyten (Hämoglobin).'
			};
		}

		const cases = [
			{
				organ: 'die Leber',
				correct: 'Bildung von Gallenflüssigkeit und Entgiftung von Stoffen',
				wrong: [
					'Aufnahme von Nährstoffen über Zotten',
					'Bildung von Magensäure',
					'Filtration des Blutes und Harnbildung'
				]
			},
			{
				organ: 'die Niere',
				correct:
					'Filtration des Blutes und Bildung von Harn (Regulation des Wasser- und Salzhaushalts)',
				wrong: [
					'Bildung von Gallenflüssigkeit',
					'Aufnahme von Nährstoffen über Zotten',
					'Produktion von Verdauungsenzymen'
				]
			},
			{
				organ: 'der Dünndarm',
				correct: 'Aufnahme von Nährstoffen über die Darmzotten',
				wrong: [
					'Filtration des Blutes und Harnbildung',
					'Produktion von Magensäure',
					'Speicherung von Gallenflüssigkeit'
				]
			},
			{
				organ: 'der Magen',
				correct: 'Produktion von Magensäure und Beginn der Proteinverdauung',
				wrong: [
					'Aufnahme von Nährstoffen über Zotten',
					'Filtration des Blutes und Harnbildung',
					'Bildung von Insulin'
				]
			},
			{
				organ: 'die Bauchspeicheldrüse',
				correct: 'Produktion von Verdauungsenzymen und Hydrogencarbonat sowie von Insulin',
				wrong: [
					'Filtration des Blutes und Harnbildung',
					'Aufnahme von Nährstoffen über Zotten',
					'Bildung von Gallenflüssigkeit'
				]
			},
			{
				organ: 'die Lunge',
				correct: 'Gasaustausch: Aufnahme von Sauerstoff und Abgabe von Kohlenstoffdioxid',
				wrong: [
					'Filtration des Blutes und Harnbildung',
					'Aufnahme von Nährstoffen über Zotten',
					'Produktion von Magensäure'
				]
			},
			{
				organ: 'der Dickdarm',
				correct: 'Wasserresorption und Rückgewinnung von Salzen',
				wrong: [
					'Filtration des Blutes und Harnbildung',
					'Gasaustausch in den Lungenbläschen',
					'Produktion von Magensäure'
				]
			}
		];
		const c = pick(rng, cases);
		const choices = shuffle(rng, [c.correct, ...c.wrong]);
		return {
			id,
			family: 'bio-mensch',
			subjectSlug: 'biologie',
			difficulty: diff,
			title: 'Organe und ihre Funktion',
			promptMd: `Welche Aufgabe erfüllt ${c.organ} im menschlichen Körper?`,
			answerKind: 'choice',
			choices,
			choiceAnswer: c.correct,
			stepsMd: [
				'Das genannte Organ übernimmt diese Aufgabe im entsprechenden Organsystem; die übrigen Optionen gehören zu anderen Organen.',
				`Die passende Funktion lautet: ${c.correct}.`
			],
			solutionSummaryMd: `Funktion: ${c.correct}`
		};
	}

	if (diff === 'pruefung') {
		const variant = pick(rng, ['action-potential', 'reflex-arc', 'hormone'] as const);

		if (variant === 'action-potential') {
			const correct = 'Natriumionen (Na⁺)';
			const choices = shuffle(rng, [
				correct,
				'Kaliumionen (K⁺)',
				'Chloridionen (Cl⁻)',
				'Calciumionen (Ca²⁺)'
			]);
			return {
				id,
				family: 'bio-mensch',
				subjectSlug: 'biologie',
				difficulty: diff,
				title: 'Aktionspotential: Ionenströme',
				promptMd:
					'Welches Ion strömt während der Depolarisation einer Nervenzelle über spannungsgesteuerte Kanäle in die Zelle ein?',
				answerKind: 'choice',
				choices,
				choiceAnswer: correct,
				stepsMd: [
					'Im Ruhezustand ist die Membran durch K⁺-Ausstrom polarisiert.',
					'Bei der Depolarisation öffnen sich spannungsgesteuerte Na⁺-Kanäle; Na⁺ strömt in die Zelle ein und das Membranpotential wird positiver.'
				],
				solutionSummaryMd: 'Depolarisation: Na⁺-Einstrom.'
			};
		}

		if (variant === 'reflex-arc') {
			const correct = 'Rezeptor → sensorisches Neuron → Rückenmark → motorisches Neuron → Effektor';
			const choices = shuffle(rng, [
				correct,
				'Rezeptor → motorisches Neuron → Rückenmark → sensorisches Neuron → Effektor',
				'Effektor → sensorisches Neuron → Rückenmark → motorisches Neuron → Rezeptor',
				'Rezeptor → Rückenmark → sensorisches Neuron → motorisches Neuron → Effektor'
			]);
			return {
				id,
				family: 'bio-mensch',
				subjectSlug: 'biologie',
				difficulty: diff,
				title: 'Reflexbogen: Ablauf',
				promptMd: 'Welche Reihenfolge beschreibt einen Reflexbogen korrekt?',
				answerKind: 'choice',
				choices,
				choiceAnswer: correct,
				stepsMd: [
					'Ein Reiz wird von einem Rezeptor aufgenommen und über ein sensorisches (afferentes) Neuron zum Rückenmark geleitet.',
					'Dort erfolgt die Umschaltung (Synapse) auf ein motorisches (efferentes) Neuron, das die Antwort am Effektor (Muskel oder Drüse) auslöst.'
				],
				solutionSummaryMd:
					'Reihenfolge: Rezeptor → sensorisches Neuron → Rückenmark → motorisches Neuron → Effektor.'
			};
		}

		const correct = 'Insulin';
		const choices = shuffle(rng, [correct, 'Glucagon', 'Adrenalin', 'Cortisol']);
		return {
			id,
			family: 'bio-mensch',
			subjectSlug: 'biologie',
			difficulty: diff,
			title: 'Hormone: Blutzuckerregulation',
			promptMd: 'Welches Hormon senkt den Blutzuckerspiegel?',
			answerKind: 'choice',
			choices,
			choiceAnswer: correct,
			stepsMd: [
				'Insulin wird in den Beta-Zellen der Bauchspeicheldrüse bei hohem Blutzucker freigesetzt.',
				'Es fördert die Aufnahme von Glucose in Zellen und die Speicherung als Glykogen und senkt so den Blutzucker; Glucagon wirkt gegensätzlich.'
			],
			solutionSummaryMd: 'Blutzucker senkend: Insulin.'
		};
	}

	const variant = pick(rng, ['accommodation', 'ear', 'immunization'] as const);

	if (variant === 'accommodation') {
		const correct =
			'Der Ziliarmuskel kontrahiert, die Aufhängebänder entspannen sich und die Linse wird stärker gekrümmt.';
		const choices = shuffle(rng, [
			correct,
			'Der Ziliarmuskel erschlafft, die Aufhängebänder spannen sich und die Linse wird flacher.',
			'Die Iris wird maximal verengt, die Linse bleibt unverändert.',
			'Die Netzhaut wird nach hinten verschoben, die Linse wird flacher.'
		]);
		return {
			id,
			family: 'bio-mensch',
			subjectSlug: 'biologie',
			difficulty: diff,
			title: 'Auge: Akkommodation',
			promptMd: 'Was geschieht beim Nahsehen (Akkommodation) im menschlichen Auge?',
			answerKind: 'choice',
			choices,
			choiceAnswer: correct,
			stepsMd: [
				'Beim Nahsehen muss die Brechkraft der Linse zunehmen.',
				'Der Ziliarmuskel zieht sich zusammen, die Aufhängebänder werden entlastet, die elastische Linse nimmt eine stärker gekrümmte Form an.'
			],
			solutionSummaryMd: 'Nahsehen: Ziliarmuskel kontrahiert → Linse stärker gekrümmt.'
		};
	}

	if (variant === 'ear') {
		const correct = 'In den Haarzellen der Cochlea (Innenohr)';
		const choices = shuffle(rng, [
			correct,
			'Im Trommelfell',
			'In den Gehörknöchelchen (Hammer, Amboss, Steigbügel)',
			'In der Ohrmuschel'
		]);
		return {
			id,
			family: 'bio-mensch',
			subjectSlug: 'biologie',
			difficulty: diff,
			title: 'Ohr: Schallwahrnehmung',
			promptMd: 'Wo werden Schallwellen im Ohr in Nervensignale umgewandelt?',
			answerKind: 'choice',
			choices,
			choiceAnswer: correct,
			stepsMd: [
				'Trommelfell und Gehörknöchelchen übertragen die Schallschwingungen mechanisch auf die Cochlea.',
				'In der Cochlea bewegen die Druckwellen die Haarzellen; deren Sinneshärchen werden abgelenkt und lösen Nervensignale aus.'
			],
			solutionSummaryMd: 'Umwandlung in Nervensignale: Haarzellen der Cochlea.'
		};
	}

	const correct =
		'Der Körper bildet selbst Antikörper und Gedächtniszellen gegen das Antigen und erwirbt so einen Immunschutz.';
	const choices = shuffle(rng, [
		correct,
		'Dem Körper werden fertige Antikörper zugeführt, die nur kurzfristig schützen.',
		'Das Immunsystem wird unterdrückt und reagiert nicht mehr auf den Erreger.',
		'Es werden sofort alle Erreger im Blut abgetötet, ohne eine Immunantwort auszulösen.'
	]);
	return {
		id,
		family: 'bio-mensch',
		subjectSlug: 'biologie',
		difficulty: diff,
		title: 'Immunsystem: Impfung',
		promptMd: 'Was bewirkt eine aktive Immunisierung (Impfung)?',
		answerKind: 'choice',
		choices,
		choiceAnswer: correct,
		stepsMd: [
			'Bei einer aktiven Immunisierung werden Antigene (z. B. abgeschwächte Erreger oder Bestandteile) verabreicht.',
			'Das Immunsystem bildet gezielt Antikörper und Gedächtniszellen; bei späterem Kontakt reagiert es schneller und stärker.'
		],
		solutionSummaryMd: 'Aktive Immunisierung: körpereigene Antikörper und Gedächtniszellen.'
	};
}

export function genBioOekoEvo(diff: DrillDifficulty, rng: Rng): DrillQuestion {
	const id = makeId('boe', rng);

	if (diff === 'basis') {
		const variant = pick(rng, ['homology', 'selection', 'energy-flow'] as const);

		if (variant === 'homology') {
			const HOMOLOG = 'Homolog (gleicher Grundbauplan, gemeinsame Abstammung)';
			const ANALOG = 'Analog (gleiche Funktion, unabhängiger Ursprung)';
			const cases = [
				{
					pair: 'Vogelflügel und Fledermausflügel',
					answer: HOMOLOG,
					note: 'Beide sind umgebaute Vorderextremitäten von Wirbeltieren, trotz unterschiedlicher Funktion.'
				},
				{
					pair: 'Insektenflügel und Vogelflügel',
					answer: ANALOG,
					note: 'Gleiche Funktion (Fliegen), aber unterschiedlicher Bauplan und keine gemeinsame Flügel-Abstammung.'
				},
				{
					pair: 'Flosse eines Wals und menschlicher Arm',
					answer: HOMOLOG,
					note: 'Beide gehen auf die Vorderextremität der Landwirbeltiere zurück.'
				},
				{
					pair: 'Auge eines Oktopus und menschliches Auge',
					answer: ANALOG,
					note: 'Beide leisten Bildsehen, sind aber unabhängig voneinander entstanden.'
				},
				{
					pair: 'Schwimmflosse eines Delfins und Haifischflosse',
					answer: ANALOG,
					note: 'Gleiche Funktion, aber der Delfin ist ein Säugetier und der Hai ein Knorpelfisch.'
				}
			];
			const c = pick(rng, cases);
			const choices = shuffle(rng, [
				HOMOLOG,
				ANALOG,
				'Rudimentär (Funktionsverlust)',
				'Atavismus (Rückschlag)'
			]);
			return {
				id,
				family: 'bio-oeko-evo',
				subjectSlug: 'biologie',
				difficulty: diff,
				title: 'Homologie und Analogie',
				promptMd: `Sind ${c.pair} homolog oder analog?`,
				answerKind: 'choice',
				choices,
				choiceAnswer: c.answer,
				stepsMd: [c.note, `Einordnung: ${c.answer}.`],
				solutionSummaryMd: `Einordnung: **${c.answer}**`
			};
		}

		if (variant === 'selection') {
			const cases = [
				{
					scenario: 'die Züchtung von Hunden aus Wölfen durch den Menschen',
					correct: 'Künstliche Selektion',
					note: 'Der Mensch wählt gezielt Merkmale aus und bestimmt damit die Fortpflanzung.'
				},
				{
					scenario: 'die Anpassung von Bakterien an Antibiotika in einer Population',
					correct: 'Natürliche Selektion',
					note: 'Resistente Bakterien überleben und vermehren sich; das Antibiotikum wirkt als Selektionsdruck.'
				},
				{
					scenario: 'die unterschiedlichen Schnäbel der Darwin-Finken auf den Galápagos-Inseln',
					correct: 'Natürliche Selektion',
					note: 'Je nach Nahrungsangebot überleben Vögel mit der besser passenden Schnabelform.'
				},
				{
					scenario: 'die gezielte Paarung von Hühnern zur Steigerung der Legeleistung',
					correct: 'Künstliche Selektion',
					note: 'Der Mensch selektiert gezielt auf Leistungsmerkmale.'
				},
				{
					scenario: 'das prächtige Gefieder männlicher Pfauen, das Weibchen anzieht',
					correct: 'Sexuelle Selektion',
					note: 'Die Partnerwahl durch das andere Geschlecht begünstigt bestimmte Merkmale.'
				},
				{
					scenario:
						'zufällige Änderung der Allelfrequenzen in einer sehr kleinen Population nach einem Flaschenhals',
					correct: 'Gendrift',
					note: 'In kleinen Populationen wirken Zufallsereignisse stark auf die Allelfrequenzen.'
				}
			];
			const c = pick(rng, cases);
			const choices = shuffle(rng, [
				'Natürliche Selektion',
				'Künstliche Selektion',
				'Sexuelle Selektion',
				'Gendrift'
			]);
			return {
				id,
				family: 'bio-oeko-evo',
				subjectSlug: 'biologie',
				difficulty: diff,
				title: 'Selektion und Evolutionskräfte',
				promptMd: `Welche Form der Selektion bzw. Evolutionskraft wird beschrieben: ${c.scenario}?`,
				answerKind: 'choice',
				choices,
				choiceAnswer: c.correct,
				stepsMd: [c.note, `Einordnung: ${c.correct}.`],
				solutionSummaryMd: `Einordnung: **${c.correct}**`
			};
		}

		const prod = pick(rng, [10000, 20000, 50000, 100000]);
		const ans = prod / 100;
		return {
			id,
			family: 'bio-oeko-evo',
			subjectSlug: 'biologie',
			difficulty: diff,
			title: 'Energiefluss im Ökosystem',
			promptMd: `Die Produzenten eines Ökosystems binden ${prod} kJ Energie. Pro Trophiestufe werden nur 10 % der Energie weitergegeben. Wie viel Energie in kJ erreicht die dritte Trophiestufe (Konsumenten 2. Ordnung)?`,
			answerKind: 'numeric',
			unit: 'kJ',
			numericAnswer: ans,
			tolerance: 0.1,
			stepsMd: [
				'Energiefluss: 1. Trophiestufe (Produzenten) → 2. Trophiestufe (Herbivoren) → 3. Trophiestufe (Karnivoren).',
				`Von ${prod} kJ bleiben nach zwei Stufen $E_3 = ${prod} \\cdot 0.1^2 = ${ans}\\,\\text{kJ}$ übrig.`
			],
			solutionSummaryMd: `$E_3 = ${ans}\\,\\text{kJ}$`
		};
	}

	if (diff === 'pruefung') {
		const variant = pick(rng, ['speciation', 'hardy-weinberg', 'carbon-cycle'] as const);

		if (variant === 'speciation') {
			const cases = [
				{
					scenario:
						'zwei Populationen werden durch einen Fluss geografisch getrennt und entwickeln sich unabhängig zu verschiedenen Arten',
					correct: 'Allopatrische Artbildung',
					note: 'Geografische Isolation verhindert Genfluss; getrennte Populationen divergieren.'
				},
				{
					scenario:
						'in einem See entstehen innerhalb desselben Gebiets durch unterschiedliche Nahrungsnutzung neue Arten',
					correct: 'Sympatrische Artbildung',
					note: 'Artbildung ohne geografische Barriere, z. B. durch ökologische Nischen.'
				},
				{
					scenario:
						'durch eine Verdopplung des Chromosomensatzes entsteht eine fortpflanzungsfähige neue Pflanzenart im selben Gebiet',
					correct: 'Sympatrische Artbildung',
					note: 'Polyploidie führt unmittelbar zur reproduktiven Isolation ohne räumliche Trennung.'
				},
				{
					scenario:
						'eine kleine Gruppe von Vögeln gelangt auf eine abgelegene Insel und bildet dort neue Arten',
					correct: 'Allopatrische Artbildung',
					note: 'Gründer-Effekt und geografische Isolation fördern die Artbildung.'
				}
			];
			const c = pick(rng, cases);
			const choices = shuffle(rng, [
				'Allopatrische Artbildung',
				'Sympatrische Artbildung',
				'Künstliche Selektion',
				'Gendrift ohne Artbildung'
			]);
			return {
				id,
				family: 'bio-oeko-evo',
				subjectSlug: 'biologie',
				difficulty: diff,
				title: 'Artbildung: allopatrisch und sympatrisch',
				promptMd: `Welche Art der Artbildung wird beschrieben: ${c.scenario}?`,
				answerKind: 'choice',
				choices,
				choiceAnswer: c.correct,
				stepsMd: [c.note, `Artbildung: ${c.correct}.`],
				solutionSummaryMd: `Artbildung: **${c.correct}**`
			};
		}

		if (variant === 'hardy-weinberg') {
			const p = pick(rng, [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.25, 0.35, 0.65]);
			const q = roundTo(1 - p, 2);
			const ans = roundTo(2 * p * q * 100, 1);
			return {
				id,
				family: 'bio-oeko-evo',
				subjectSlug: 'biologie',
				difficulty: diff,
				title: 'Hardy-Weinberg: Heterozygote',
				promptMd: `In einer Population im Hardy-Weinberg-Gleichgewicht hat das Allel A die Frequenz $p = ${p}$ (und das Allel a die Frequenz $q = 1 - p$). Wie gross ist der Anteil heterozygoter Individuen $2pq$ in Prozent (1 Dezimalstelle)?`,
				answerKind: 'numeric',
				unit: '%',
				numericAnswer: ans,
				tolerance: 0.15,
				stepsMd: [
					`$q = 1 - p = ${q}$.`,
					`Heterozygote Frequenz: $2pq = 2 \\cdot ${p} \\cdot ${q} = ${roundTo(2 * p * q, 4)}$.`,
					`In Prozent: $${ans}\\,\\%$.`
				],
				solutionSummaryMd: `$2pq = ${ans}\\,\\%$`
			};
		}

		const correct = 'Photosynthese';
		const choices = shuffle(rng, [
			correct,
			'Zellatmung',
			'Verbrennung fossiler Brennstoffe',
			'Gärung'
		]);
		return {
			id,
			family: 'bio-oeko-evo',
			subjectSlug: 'biologie',
			difficulty: diff,
			title: 'Kohlenstoffkreislauf',
			promptMd:
				'Welcher Vorgang entzieht der Atmosphäre Kohlenstoffdioxid und speichert den Kohlenstoff in Biomasse?',
			answerKind: 'choice',
			choices,
			choiceAnswer: correct,
			stepsMd: [
				'Bei der Photosynthese nehmen Pflanzen CO₂ auf und bauen daraus organische Stoffe (Biomasse) auf.',
				'Zellatmung, Gärung und Verbrennung setzen dagegen CO₂ frei.'
			],
			solutionSummaryMd: 'CO₂-Entzug: Photosynthese.'
		};
	}

	const variant = pick(rng, ['population-growth', 'hw-conditions', 'succession'] as const);

	if (variant === 'population-growth') {
		const cases = [
			{ n0: 500, dt: 20, total: 120 },
			{ n0: 100, dt: 30, total: 180 },
			{ n0: 200, dt: 15, total: 60 },
			{ n0: 1000, dt: 20, total: 60 },
			{ n0: 50, dt: 10, total: 60 },
			{ n0: 300, dt: 30, total: 120 },
			{ n0: 100, dt: 15, total: 120 }
		];
		const c = pick(rng, cases);
		const doublings = c.total / c.dt;
		const ans = c.n0 * Math.pow(2, doublings);
		return {
			id,
			family: 'bio-oeko-evo',
			subjectSlug: 'biologie',
			difficulty: diff,
			title: 'Populationswachstum berechnen',
			promptMd: `Eine Bakterienpopulation verdoppelt sich alle ${c.dt} Minuten. Zu Beginn sind ${c.n0} Bakterien vorhanden. Wie viele Bakterien sind es nach ${c.total} Minuten?`,
			answerKind: 'numeric',
			numericAnswer: ans,
			tolerance: 0.5,
			stepsMd: [
				`Anzahl Verdopplungen: $n = \\frac{${c.total}}{${c.dt}} = ${doublings}$.`,
				`$N = ${c.n0} \\cdot 2^{${doublings}} = ${ans}$.`
			],
			solutionSummaryMd: `$N = ${ans}$`
		};
	}

	if (variant === 'hw-conditions') {
		const correct =
			'Keine Selektion, keine Mutation, keine Migration, grosse Population und zufällige Paarung.';
		const choices = shuffle(rng, [
			correct,
			'Starke Selektion und häufige Mutationen sorgen für konstante Allelfrequenzen.',
			'Die Population muss sehr klein sein und regelmässig Gendrift ausgesetzt sein.',
			'Nur gerichtete Paarung mit bestimmten Genotypen erhält die Allelfrequenzen.'
		]);
		return {
			id,
			family: 'bio-oeko-evo',
			subjectSlug: 'biologie',
			difficulty: diff,
			title: 'Hardy-Weinberg: Voraussetzungen',
			promptMd:
				'Welche Bedingung muss erfüllt sein, damit eine Population im Hardy-Weinberg-Gleichgewicht bleibt?',
			answerKind: 'choice',
			choices,
			choiceAnswer: correct,
			stepsMd: [
				'Das Hardy-Weinberg-Gesetz gilt für idealisierte Populationen ohne Evolutionskräfte.',
				'Voraussetzungen: grosse Population (keine Gendrift), keine Mutation, keine Migration, keine Selektion und zufällige Paarung.'
			],
			solutionSummaryMd:
				'Voraussetzungen: keine Evolutionskräfte, grosse Population, zufällige Paarung.'
		};
	}

	const cases = [
		{
			scenario:
				'ein nackter Felshang nach einem Gletscherrückzug wird zunächst von Flechten und Moosen besiedelt',
			correct: 'Primärsukzession',
			note: 'Es gibt noch keinen Boden; Pionierarten müssen den Boden erst bilden.'
		},
		{
			scenario:
				'ein Wald brennt vollständig ab und wird danach von Kräutern und Sträuchern wiederbesiedelt',
			correct: 'Sekundärsukzession',
			note: 'Der Boden und Samen sind noch vorhanden; die Sukzession beginnt daher schneller.'
		},
		{
			scenario:
				'nach einer Überschwemmung wächst auf einem Brachfeld mit vorhandenem Boden wieder eine Pflanzengesellschaft heran',
			correct: 'Sekundärsukzession',
			note: 'Der Boden ist bereits ausgebildet, daher handelt es sich um eine Sekundärsukzession.'
		},
		{
			scenario: 'auf einer neu entstandenen Vulkaninsel aus erkalteter Lava beginnt die Besiedlung',
			correct: 'Primärsukzession',
			note: 'Auf dem neuen Substrat fehlt zunächst jeder Boden; Pionierarten besiedeln den Rohboden.'
		}
	];
	const c = pick(rng, cases);
	const choices = shuffle(rng, [
		'Primärsukzession',
		'Sekundärsukzession',
		'Eutrophierung',
		'Verlandung'
	]);
	return {
		id,
		family: 'bio-oeko-evo',
		subjectSlug: 'biologie',
		difficulty: diff,
		title: 'Ökologie: Sukzession',
		promptMd: `Welche Form der Sukzession wird beschrieben: ${c.scenario}?`,
		answerKind: 'choice',
		choices,
		choiceAnswer: c.correct,
		stepsMd: [c.note, `Sukzession: ${c.correct}.`],
		solutionSummaryMd: `Sukzession: **${c.correct}**`
	};
}
