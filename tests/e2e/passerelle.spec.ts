import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

const SCREENSHOT_DIR = process.env.SCREENSHOT_DIR || 'test-results/screenshots';

function loadVaultOrFallback(vaultPath: string, fallback: string): string {
	try {
		return readFileSync(vaultPath, 'utf8');
	} catch {
		return fallback;
	}
}

const sampleChapters: Record<
	string,
	{
		slug: string;
		subject_slug: string;
		chapter_number: number;
		title: string;
		bm_gap: string;
		estimated_hours: number;
		body_markdown: string;
		podcast_slug: string;
		podcast_code: string;
		podcast_title: string;
	}
> = {
	'03_Differentialrechnung_und_Kurvendiskussion': {
		slug: '03_Differentialrechnung_und_Kurvendiskussion',
		subject_slug: 'mathematik',
		chapter_number: 3,
		title: '03 Differentialrechnung und Kurvendiskussion',
		bm_gap: 'sehr hoch',
		estimated_hours: 18,
		podcast_slug: 'EP08_Mathematik_Analysis_Differential_und_Integral',
		podcast_code: 'EP08',
		podcast_title: 'Analysis – Ableiten & Integrieren',
		body_markdown: loadVaultOrFallback(
			'/home/fankhauserli/Work/Obsidian/Pasarelle/01_Mathematik/03_Differentialrechnung_und_Kurvendiskussion.md',
			`## Ableitung und Tangente

**Differentialquotient**

$$f'(x_0) = \\lim_{h \\to 0} \\frac{f(x_0+h)-f(x_0)}{h}$$

> [!warning] Kettenregel nicht vergessen
> Bei zusammengesetzten Funktionen $u(v(x))$ stets mit der inneren Ableitung $v'(x)$ multiplizieren.

> [!example] Produktregel Schritt für Schritt
> Leite $f(x) = x^2 \\cdot \\sin(x)$ ab.
> 1. Faktoren bestimmen: $u(x)=x^2$, $v(x)=\\sin(x)$.
> 2. Einzeln ableiten: $u'(x)=2x$, $v'(x)=\\cos(x)$.
> 3. Einsetzen: $f'(x)=2x\\sin(x) + x^2\\cos(x)$.

## Kurvendiskussion

- **Extremstelle:** Notwendige Bedingung $f'(x_0)=0$, hinreichend $f''(x_0)\\neq 0$.
- **Wendepunkt:** Vorzeichenwechsel von $f''(x)$ bei $f''(x_W)=0$.
- **Monotonie:** $f'(x) > 0$ bedeutet streng monoton wachsend.

> [!question] Übung
> Leite $f(x) = x^3$ ab.
>
> > [!success]- Lösung anzeigen
> > $f'(x) = 3x^2$`
		)
	},
	'01_Zellbiologie_und_Biomembranen': {
		slug: '01_Zellbiologie_und_Biomembranen',
		subject_slug: 'biologie',
		chapter_number: 1,
		title: '01 Zellbiologie und Biomembranen',
		bm_gap: 'sehr hoch',
		estimated_hours: 14,
		podcast_slug: 'EP01_Biologie_Zelle_und_Stoffwechsel',
		podcast_code: 'EP01',
		podcast_title: 'Zelle & Stoffwechsel',
		body_markdown: loadVaultOrFallback(
			'/home/fankhauserli/Work/Obsidian/Pasarelle/04_Biologie/01_Zellbiologie_und_Biomembranen.md',
			`## Aufbau der eukaryotischen Zelle

- **Zellkern:** Steuert die Genexpression und schützt die chromosomale DNA.
- **Mitochondrium:** Kraftwerk der Zelle — ATP-Synthese über die Atmungskette.
- **Ribosom:** Übersetzt mRNA in Aminosäureketten (Translation).
- **Endoplasmatisches Retikulum:** Synthese von Proteinen (raues ER) und Lipiden (glattes ER).

## Prokaryoten vs. Eukaryoten

| Merkmal | Prokaryoten | Eukaryoten |
| --- | --- | --- |
| Zellkern | ❌ kein echter Kern | ✅ umhüllter Zellkern |
| Organellen | ❌ keine Membranorganellen | ✅ Mitochondrien, ER, Golgi |
| DNA-Form | ringförmig | linear in Chromosomen |`
		)
	},
	'04_Schweizer_Geschichte_1848_und_Moderne_Schweiz': {
		slug: '04_Schweizer_Geschichte_1848_und_Moderne_Schweiz',
		subject_slug: 'geschichte',
		chapter_number: 4,
		title: '04 Schweizer Geschichte 1848 und Moderne Schweiz',
		bm_gap: 'hoch',
		estimated_hours: 12,
		podcast_slug: 'EP14_Geschichte_Schweiz_1848',
		podcast_code: 'EP14',
		podcast_title: 'Bundesstaat 1848',
		body_markdown: loadVaultOrFallback(
			'/home/fankhauserli/Work/Obsidian/Pasarelle/05_Geschichte/04_Schweizer_Geschichte_1848_und_Moderne_Schweiz.md',
			`## Vom Staatenbund zum Bundesstaat

Nach dem kurzen Sonderbundskrieg von 1847 verabschiedete die Mehrheit der Kantone eine liberale Verfassung, die Föderalismus und zentrale Rechtsstaatlichkeit verband.

- **1798–1803: Helvetische Republik** — Erster zentralistischer Einheitsstaat unter französischem Druck.
- **1803–1815: Mediation** — Napoleons Vermittlung stellt den föderalen Staatenbund wieder her.
- **1847: Sonderbundskrieg** — Kurzer Bürgerkrieg zwischen liberalen und konservativen Kantonen.
- **1848: Bundesverfassung** — Gründung des modernen Bundesstaats mit Zweikammersystem.

> [!warning] Staatenbund ≠ Bundesstaat
> Vor 1848 waren die Kantone souverän (Staatenbund); ab 1848 liegt die Souveränität geteilt beim Bund und den Kantonen.`
		)
	},
	'01_Literaturgeschichte_Epochen_Ueberblick': {
		slug: '01_Literaturgeschichte_Epochen_Ueberblick',
		subject_slug: 'deutsch',
		chapter_number: 1,
		title: '01 Literaturgeschichte Epochen Überblick',
		bm_gap: 'mittel',
		estimated_hours: 10,
		podcast_slug: 'EP20_Deutsch_Literaturgeschichte',
		podcast_code: 'EP20',
		podcast_title: 'Literarische Epochen im Überblick',
		body_markdown: loadVaultOrFallback(
			'/home/fankhauserli/Work/Obsidian/Pasarelle/07_Deutsch/01_Literaturgeschichte_Epochen_Ueberblick.md',
			`## Leitgedanken der Aufklärung

> «Habe Mut, dich deines eigenen Verstandes zu bedienen!»
> — Immanuel Kant (1784)

Die deutschsprachige Literatur entfaltet sich seit dem Barock in einem wiederkehrenden Pendelschlag zwischen Vernunft und Gefühl.

- **Barock (1600–1720):** Spannung zwischen Carpe Diem, Memento Mori und Vanitas.
- **Aufklärung (1720–1785):** Vernunft, Toleranz und Emanzipation des Bürgertums.
- **Sturm und Drang (1765–1785):** Genieästhetik, Leidenschaft und Naturbegeisterung.
- **Weimarer Klassik (1786–1805):** Harmonie von Verstand, Gefühl und Humanität.`
		)
	}
};

const mockUser = {
	id: '11111111-1111-1111-1111-111111111111',
	email: 'linus@voyagera.ch',
	display_name: 'Linus',
	preferred_lang: 'de',
	theme: 'light',
	roles: ['passerelle:user', 'passerelle:admin']
};

const mockDashboard = {
	exam_dates: {
		registration_open: '2027-04-20',
		registration_close: '2027-06-01',
		written_start: '2027-08-09',
		written_end: '2027-08-13',
		oral_start: '2027-08-28',
		oral_end: '2027-09-04',
		regional_geo_focus: 'China'
	},
	totals: {
		chapters_total: 69,
		chapters_mastered: 12,
		chapters_in_progress: 8,
		chapters_review: 2,
		hours_total: 830,
		hours_remaining: 690,
		objectives_checked: 74,
		objectives_total: 366,
		flashcards_due: 24,
		open_errors: 3,
		podcasts_completed: 4,
		podcasts_total: 25
	},
	subjects: [
		{
			slug: 'mathematik',
			name: 'Mathematik',
			pruefungsbereich: 'mathematik',
			accent_token: '--subject-math',
			bm_gap_summary: 'Mittel–Hoch',
			tals_weight_pct: 15,
			chapters_total: 8,
			chapters_mastered: 3,
			chapters_in_progress: 1,
			hours_remaining: 78,
			progress_pct: 38
		},
		{
			slug: 'physik',
			name: 'Physik',
			pruefungsbereich: 'naturwissenschaften',
			accent_token: '--subject-phys',
			bm_gap_summary: 'Niedrig–Mittel',
			tals_weight_pct: 10,
			chapters_total: 8,
			chapters_mastered: 4,
			chapters_in_progress: 1,
			hours_remaining: 24,
			progress_pct: 50
		},
		{
			slug: 'chemie',
			name: 'Chemie',
			pruefungsbereich: 'naturwissenschaften',
			accent_token: '--subject-chem',
			bm_gap_summary: 'Hoch',
			tals_weight_pct: 10,
			chapters_total: 8,
			chapters_mastered: 1,
			chapters_in_progress: 2,
			hours_remaining: 92,
			progress_pct: 13
		},
		{
			slug: 'biologie',
			name: 'Biologie',
			pruefungsbereich: 'naturwissenschaften',
			accent_token: '--subject-bio',
			bm_gap_summary: 'Sehr hoch',
			tals_weight_pct: 20,
			chapters_total: 9,
			chapters_mastered: 1,
			chapters_in_progress: 1,
			hours_remaining: 98,
			progress_pct: 11
		},
		{
			slug: 'geschichte',
			name: 'Geschichte',
			pruefungsbereich: 'geistes_sozial',
			accent_token: '--subject-gs',
			bm_gap_summary: 'Hoch',
			tals_weight_pct: 15,
			chapters_total: 9,
			chapters_mastered: 1,
			chapters_in_progress: 1,
			hours_remaining: 96,
			progress_pct: 11
		},
		{
			slug: 'geografie',
			name: 'Geografie',
			pruefungsbereich: 'geistes_sozial',
			accent_token: '--subject-geo',
			bm_gap_summary: 'Sehr hoch',
			tals_weight_pct: 15,
			chapters_total: 8,
			chapters_mastered: 0,
			chapters_in_progress: 1,
			hours_remaining: 108,
			progress_pct: 0
		},
		{
			slug: 'deutsch',
			name: 'Deutsch',
			pruefungsbereich: 'deutsch',
			accent_token: '--subject-de',
			bm_gap_summary: 'Mittel',
			tals_weight_pct: 8,
			chapters_total: 7,
			chapters_mastered: 1,
			chapters_in_progress: 1,
			hours_remaining: 94,
			progress_pct: 14
		},
		{
			slug: 'englisch',
			name: 'Englisch',
			pruefungsbereich: 'englisch',
			accent_token: '--subject-en',
			bm_gap_summary: 'Mittel',
			tals_weight_pct: 7,
			chapters_total: 6,
			chapters_mastered: 1,
			chapters_in_progress: 0,
			hours_remaining: 100,
			progress_pct: 17
		}
	],
	bestehensnorm: {
		areas: [
			{ area: 'mathematik', label: 'Mathematik', grade: 5.0 },
			{ area: 'naturwissenschaften', label: 'Naturwissenschaften', grade: 4.5 },
			{ area: 'geistes_sozial', label: 'Geistes- & Sozialwissenschaften', grade: 4.0 },
			{ area: 'deutsch', label: 'Deutsch', grade: 4.5 },
			{ area: 'englisch', label: 'Englisch', grade: 5.0 }
		],
		sum: 23.0,
		below_4_count: 0,
		min_grade: 4.0,
		passed: true
	},
	continue_reading: {
		slug: '03_Differentialrechnung_und_Kurvendiskussion',
		title: '03 Differentialrechnung und Kurvendiskussion',
		subject_slug: 'mathematik',
		scroll_pct: 42
	},
	continue_listening: {
		slug: 'EP01_Biologie_Zelle_und_Stoffwechsel',
		episode_code: 'EP01',
		title: 'Biologie: Zelle & Stoffwechsel',
		position_seconds: 312,
		duration_seconds: 840
	},
	milestones: [
		{
			id: 'm1',
			milestone_key: 'm1',
			title: 'Offizielle SBFI-Werklisten (DE & EN) herunterladen',
			target_label: 'Dez 2026',
			due_date: '2026-12-31',
			completed: true
		},
		{
			id: 'm2',
			milestone_key: 'm2',
			title: 'Formelsammlung Fundamentum & Schweizer Weltatlas besorgen',
			target_label: 'Dez 2026',
			due_date: '2026-12-31',
			completed: true
		},
		{
			id: 'm3',
			milestone_key: 'm3',
			title: 'Grundlagenphase abgeschlossen (alle 69 Kapitel 1×)',
			target_label: 'März 2027',
			due_date: '2027-03-31',
			completed: false
		},
		{
			id: 'm4',
			milestone_key: 'm4',
			title: 'Online-Anmeldung beim SBFI & BM-Zeugnis per A-Post',
			target_label: '20.04.–01.06.2027',
			due_date: '2027-06-01',
			completed: false
		}
	]
};

async function setTheme(page: Page, mode: 'light' | 'dark') {
	await page.evaluate((m) => {
		localStorage.setItem('passerelle-theme', m);
		document.documentElement.dataset.theme = m;
		window.scrollTo(0, 0);
	}, mode);
	await page.waitForTimeout(320);
}

async function expectFocusTrap(page: Page, dialogLabel: string) {
	for (let i = 0; i < 12; i++) {
		await page.keyboard.press('Tab');
		const inside = await page.evaluate((label) => {
			const dialog = document.querySelector(`[role="dialog"][aria-label="${label}"]`);
			return Boolean(dialog && document.activeElement && dialog.contains(document.activeElement));
		}, dialogLabel);
		expect(inside, `focus escaped dialog "${dialogLabel}" on Tab #${i + 1}`).toBe(true);
	}
}

async function pickDrillFamily(page: Page, mode: string, familyLabel: string) {
	if (mode === 'desktop') {
		const rail = page.getByRole('complementary', { name: 'Themen' });
		await expect(rail).toBeVisible();
		await rail.getByRole('tab', { name: familyLabel, exact: true }).click();
	} else {
		await page.getByRole('button', { name: /Thema wechseln/ }).click();
		const sheet = page.getByRole('dialog', { name: 'Thema wählen' });
		await expect(sheet).toBeVisible();
		await sheet.getByRole('tab', { name: familyLabel, exact: true }).click();
		await expect(sheet).toHaveCount(0);
	}
}

/** Bio Stammbaum (Basis) is always multiple-choice with three text-distinct variants. */
async function answerBioBasisQuestion(
	page: Page,
	opts: { correct: boolean }
): Promise<'correct' | 'wrong'> {
	const article = page.locator('article[aria-labelledby="drill-question-title"]');
	const prompt = await article.innerText();
	let expected = 'Autosomal-rezessiv';
	if (/Genotypen der Eltern/.test(prompt)) expected = 'Aa × Aa (beide Konduktoren)';
	else if (/Bestimme anhand des abgebildeten Stammbaums/.test(prompt))
		expected = 'Autosomal-dominant';
	const choices = article.getByRole('group', { name: 'Antwortmöglichkeiten' }).getByRole('button');
	const texts = (await choices.allInnerTexts()).map((t) => t.trim());
	const target = opts.correct ? expected : texts.find((t) => t !== expected);
	if (!target)
		throw new Error(`No choice available (expected ${expected}, got ${texts.join(' | ')})`);
	await article.getByRole('button', { name: target, exact: true }).click();
	return opts.correct ? 'correct' : 'wrong';
}

async function collectSmallTouchTargets(page: Page) {
	return page.evaluate(() => {
		const selector =
			'a[href],button,input:not([type="hidden"]),select,textarea,summary,[role="tab"],[role="button"],[role="checkbox"],[tabindex]:not([tabindex="-1"])';
		const out: Array<{ text: string; w: number; h: number }> = [];
		for (const el of Array.from(document.querySelectorAll<HTMLElement>(selector))) {
			const cs = getComputedStyle(el);
			if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') continue;
			if (el.closest('[aria-hidden="true"]')) continue;
			if (el.tagName === 'A' && el.closest('.editorial-prose')) continue;
			let rectEl: Element = el;
			if (el.matches('input[type="checkbox"], input[type="radio"]')) {
				rectEl = el.closest('label') ?? el;
			}
			const r = rectEl.getBoundingClientRect();
			if (r.width <= 0 || r.height <= 0) continue;
			if (r.width < 43.5 || r.height < 43.5) {
				out.push({
					text: (el.getAttribute('aria-label') || el.innerText || '').trim().slice(0, 40),
					w: Math.round(r.width * 10) / 10,
					h: Math.round(r.height * 10) / 10
				});
			}
		}
		return out;
	});
}

async function hasHorizontalOverflow(page: Page) {
	return page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
}

async function installApiMocks(page: Page, seenMutationHeaders: Record<string, string>[]) {
	await page.route('**/api/**', async (route) => {
		const req = route.request();
		const url = new URL(req.url());
		// In Vite dev, client modules are served from /src/lib/api/** — let those through.
		if (!url.pathname.startsWith('/api/')) return route.fallback();
		if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method())) {
			seenMutationHeaders.push(req.headers());
		}

		if (url.pathname === '/api/me') return route.fulfill({ json: mockUser });
		if (url.pathname === '/api/dashboard') return route.fulfill({ json: mockDashboard });
		if (url.pathname === '/api/subjects') {
			return route.fulfill({
				json: {
					subjects: mockDashboard.subjects.map((s, i) => ({
						slug: s.slug,
						folder_name: `0${i + 1}_${s.name}`,
						name: s.name,
						pruefungsbereich: s.pruefungsbereich,
						sort_order: i + 1,
						accent_token: s.accent_token,
						bm_gap_summary: s.bm_gap_summary,
						tals_weight_pct: s.tals_weight_pct,
						target_grade_range: '4.5–5.5',
						chapters: Array.from({ length: s.chapters_total }, (_, k) => ({
							slug: `${String(k + 1).padStart(2, '0')}_${s.name}_Kapitel`,
							chapter_number: k + 1,
							title: `${String(k + 1).padStart(2, '0')} Kapitel ${s.name}`,
							bm_gap: 'hoch',
							estimated_hours: 12,
							status: k < s.chapters_mastered ? 'gemeistert' : 'offen',
							objectives_checked: k < s.chapters_mastered ? 5 : 0,
							objectives_total: 5
						}))
					}))
				}
			});
		}
		if (url.pathname.startsWith('/api/subjects/')) {
			const subj = mockDashboard.subjects[0];
			return route.fulfill({
				json: {
					slug: subj.slug,
					folder_name: '01_Mathematik',
					name: subj.name,
					pruefungsbereich: subj.pruefungsbereich,
					sort_order: 1,
					accent_token: subj.accent_token,
					bm_gap_summary: subj.bm_gap_summary,
					tals_weight_pct: subj.tals_weight_pct,
					target_grade_range: '4.5–5.5',
					moc: { slug: '00_MOC_Mathematik', title: 'Fachübersicht Mathematik', body_markdown: '' },
					chapters: [
						{
							slug: '03_Differentialrechnung_und_Kurvendiskussion',
							chapter_number: 3,
							title: '03 Differentialrechnung und Kurvendiskussion',
							bm_gap: 'sehr hoch',
							estimated_hours: 18,
							status: 'in_arbeit',
							objectives_checked: 1,
							objectives_total: 2
						}
					],
					podcasts: [
						{
							slug: 'EP08_Mathematik_Analysis_Differential_und_Integral',
							episode_code: 'EP08',
							title: 'Analysis – Ableiten & Integrieren',
							audio_url: '/api/media/audio/EP08_Mathematik_Analysis_Differential_und_Integral.mp3',
							turn_count: 74,
							duration_seconds: 960
						}
					],
					diagrams: []
				}
			});
		}
		if (url.pathname.startsWith('/api/chapters/')) {
			const slug = decodeURIComponent(url.pathname.replace('/api/chapters/', ''));
			const entry =
				sampleChapters[slug] ?? sampleChapters['03_Differentialrechnung_und_Kurvendiskussion'];
			return route.fulfill({
				json: {
					slug: entry.slug,
					doc_type: 'chapter',
					subject_slug: entry.subject_slug,
					chapter_number: entry.chapter_number,
					title: entry.title,
					bm_gap: entry.bm_gap,
					estimated_hours: entry.estimated_hours,
					tags: ['passerelle2027', entry.subject_slug],
					body_markdown: entry.body_markdown,
					toc: [],
					objectives: [
						{
							id: 'obj-1',
							stable_key: 'k1',
							section_heading: 'Lernziele',
							text: 'Zentrale Konzepte anschaulich & formal definieren',
							checked: true
						},
						{
							id: 'obj-2',
							stable_key: 'k2',
							section_heading: 'Lernziele',
							text: 'Schlüsselzusammenhänge sicher auf Prüfungsaufgaben anwenden',
							checked: false
						}
					],
					media_refs: [],
					outgoing_links: [],
					backlinks: [
						{
							slug: `00_MOC_${entry.subject_slug}`,
							title: `Fachübersicht ${entry.subject_slug}`,
							doc_type: 'moc'
						}
					],
					related_podcasts: [
						{
							slug: entry.podcast_slug,
							episode_code: entry.podcast_code,
							title: entry.podcast_title
						}
					],
					progress: {
						status: 'in_arbeit',
						scroll_pct: 42,
						last_opened_at: null,
						completed_at: null
					},
					note: { body_markdown: 'Wichtige Zusammenhänge markieren!', updated_at: null },
					prev_chapter: {
						slug: '02_Funktionen_und_Funktionsklassen',
						title: '02 Funktionen und Funktionsklassen'
					},
					next_chapter: {
						slug: '04_Integralrechnung_und_Flaechen',
						title: '04 Integralrechnung und Flächen'
					}
				}
			});
		}
		if (url.pathname === '/api/probetests') {
			return route.fulfill({
				json: {
					probetests: [
						{
							slug: '01_Probetest_Mathematik_Schriftlich_und_Muendlich',
							title: '01 Probetest Mathematik Schriftlich und Mündlich',
							pruefungsbereich: 'mathematik',
							written_minutes: 180,
							written_max_points: 60,
							has_oral: true,
							oral_prep_minutes: 15,
							oral_exam_minutes: 15,
							sections: [],
							allowed_aids: [],
							sort_order: 1,
							latest_attempt: null,
							best_grade: 5.0,
							attempt_count: 1
						},
						{
							slug: '02_Probetest_Naturwissenschaften_Bio_Chemie_Physik',
							title: '02 Probetest Naturwissenschaften',
							pruefungsbereich: 'naturwissenschaften',
							written_minutes: 240,
							written_max_points: 90,
							has_oral: false,
							oral_prep_minutes: null,
							oral_exam_minutes: null,
							sections: [],
							allowed_aids: [],
							sort_order: 2,
							latest_attempt: null,
							best_grade: null,
							attempt_count: 0
						}
					]
				}
			});
		}
		if (url.pathname.startsWith('/api/probetests/')) {
			return route.fulfill({
				json: {
					slug: '01_Probetest_Mathematik_Schriftlich_und_Muendlich',
					title: '01 Probetest Mathematik Schriftlich und Mündlich',
					pruefungsbereich: 'mathematik',
					written_minutes: 180,
					written_max_points: 60,
					has_oral: true,
					oral_prep_minutes: 15,
					oral_exam_minutes: 15,
					sections: [{ code: 'A', label: 'Analysis', max_points: 30, minutes: 90 }],
					allowed_aids: ['Fundamentum'],
					body_markdown: '## Teil A\n\nBestimme die Ableitung von $f(x) = x^3$.',
					attempts: []
				}
			});
		}
		if (url.pathname === '/api/podcasts') {
			return route.fulfill({
				json: {
					episodes: [
						{
							slug: 'EP01_Biologie_Zelle_und_Stoffwechsel',
							episode_code: 'EP01',
							subject_slug: 'biologie',
							title: 'Biologie: Zelle & Stoffwechsel',
							audio_filename: 'EP01_Biologie_Zelle_und_Stoffwechsel.mp3',
							audio_url: '/api/media/audio/EP01_Biologie_Zelle_und_Stoffwechsel.mp3',
							turn_count: 80,
							word_count: 2066,
							duration_seconds: 840,
							covered_chapters: ['01_Zellbiologie_und_Biomembranen'],
							progress: {
								position_seconds: 312,
								duration_seconds: 840,
								playback_rate: 1,
								completed: false
							}
						},
						{
							slug: 'EP08_Mathematik_Analysis_Differential_und_Integral',
							episode_code: 'EP08',
							subject_slug: 'mathematik',
							title: 'Mathematik: Analysis – Ableiten & Integrieren',
							audio_filename: 'EP08_Mathematik_Analysis_Differential_und_Integral.mp3',
							audio_url: '/api/media/audio/EP08_Mathematik_Analysis_Differential_und_Integral.mp3',
							turn_count: 74,
							word_count: 1920,
							duration_seconds: 960,
							covered_chapters: ['03_Differentialrechnung_und_Kurvendiskussion'],
							progress: { position_seconds: 0, playback_rate: 1, completed: false }
						}
					]
				}
			});
		}
		if (url.pathname.startsWith('/api/podcasts/')) {
			return route.fulfill({
				json: {
					slug: 'EP01_Biologie_Zelle_und_Stoffwechsel',
					episode_code: 'EP01',
					subject_slug: 'biologie',
					title: 'Biologie: Zelle & Stoffwechsel',
					audio_filename: 'EP01_Biologie_Zelle_und_Stoffwechsel.mp3',
					audio_url: '/api/media/audio/EP01_Biologie_Zelle_und_Stoffwechsel.mp3',
					turn_count: 2,
					word_count: 20,
					duration_seconds: 840,
					covered_chapters: ['01_Zellbiologie_und_Biomembranen'],
					transcript: [
						{ speaker: 'LINA', text: 'Willkommen zur Folge über die Zelle!' },
						{ speaker: 'ALEX', text: 'Heute starten wir mit Mitochondrien und ATP.' }
					],
					progress: { position_seconds: 0, playback_rate: 1, completed: false }
				}
			});
		}
		if (url.pathname === '/api/diagrams') {
			return route.fulfill({ json: { diagrams: [] } });
		}
		if (url.pathname === '/api/schedule') {
			return route.fulfill({
				json: { weeks: [], schedule_document: null, connections_document: null }
			});
		}
		if (url.pathname === '/api/study/milestones') {
			return route.fulfill({ json: { milestones: mockDashboard.milestones } });
		}
		if (url.pathname === '/api/study/flashcards') {
			return route.fulfill({ json: { cards: [] } });
		}
		if (url.pathname === '/api/study/fehlerprotokoll') {
			return route.fulfill({ json: { entries: [] } });
		}
		if (url.pathname === '/api/study/lektuere') {
			return route.fulfill({ json: { books: [] } });
		}
		if (url.pathname === '/api/study/wochenreviews') {
			return route.fulfill({ json: { reviews: [] } });
		}
		if (url.pathname === '/api/study/guided-today') {
			return route.fulfill({
				json: {
					onboarding_completed: true,
					prefs: {
						weekly_hours_goal: 22,
						focus_mode: 'tals_gaps',
						daily_xp_goal: 200,
						onboarding_completed: true
					},
					steps: [
						{
							id: 's1',
							kind: 'flashcards',
							title: '5 Karteikarten zur Auffrischung',
							subtitle: 'Kurzes Active-Recall-Aufwärmen vor dem tiefen Lernen',
							duration_min: 5,
							xp_reward: 25,
							href: '/werkzeuge?tab=karten',
							completed: true,
							reason: 'SM-2 Wiederholung'
						},
						{
							id: 's2',
							kind: 'chapter',
							title: 'Differentialrechnung & Kurvendiskussion',
							subtitle: 'Formel-Plaques sichern und Musterbeispiele nachvollziehen',
							duration_min: 25,
							xp_reward: 60,
							href: '/kapitel/03_Differentialrechnung_und_Kurvendiskussion',
							completed: false,
							reason: 'TALS-Lücke'
						},
						{
							id: 's3',
							kind: 'lab',
							title: '3D-Vektorgeometrie im Raum',
							subtitle: 'Gelerntes visuell und interaktiv verankern',
							duration_min: 10,
							xp_reward: 30,
							href: '/labore?lab=vec3d',
							completed: false,
							reason: 'Transfer'
						}
					],
					gamification: {
						total_xp: 520,
						level: 3,
						level_title: 'Kandidat',
						current_level_xp: 400,
						next_level_xp: 800,
						current_streak: 4,
						longest_streak: 9,
						today_xp: 120,
						daily_xp_goal: 200,
						heatmap: Array.from({ length: 84 }, (_, idx) => {
							const d = new Date('2026-12-19T00:00:00Z');
							d.setUTCDate(d.getUTCDate() - (83 - idx));
							const pattern = [0, 45, 95, 140, 210, 60, 0, 120, 180, 30];
							const xp = pattern[idx % pattern.length];
							return {
								date: d.toISOString().slice(0, 10),
								xp,
								actions: xp > 0 ? Math.max(1, Math.round(xp / 25)) : 0
							};
						}),
						achievements: [
							{
								id: 'first_step',
								title: 'Erster Schritt',
								description: 'Erste Lernaktion erfolgreich abgeschlossen.',
								icon: 'compass',
								unlocked: true,
								unlocked_at: '2026-12-10T10:00:00Z',
								progress: 1,
								target: 1
							},
							{
								id: 'pencil_sketcher',
								title: 'Atelier-Skizzierer',
								description: 'Erste Herleitung auf dem Zeichenblock.',
								icon: 'pen',
								unlocked: true,
								unlocked_at: '2026-12-15T14:00:00Z',
								progress: 1,
								target: 1
							},
							{
								id: 'streak_7',
								title: '7-Tage-Serie',
								description: 'Eine ganze Woche täglich gelernt.',
								icon: 'flame',
								unlocked: false,
								unlocked_at: null,
								progress: 4,
								target: 7
							},
							{
								id: 'tals_breaker',
								title: 'TALS-Lückenbrecher',
								description: '5 Kapitel mit hoher BM-Lücke bearbeitet.',
								icon: 'target',
								unlocked: false,
								unlocked_at: null,
								progress: 3,
								target: 5
							},
							{
								id: 'lab_explorer',
								title: '3D-Entdecker',
								description: '3 interaktive 3D-Labore genutzt.',
								icon: 'box',
								unlocked: true,
								unlocked_at: '2026-12-16T09:00:00Z',
								progress: 3,
								target: 3
							},
							{
								id: 'podcast_listener',
								title: 'Podcast-Hörer',
								description: '5 Lernpodcasts angehört.',
								icon: 'headphones',
								unlocked: false,
								unlocked_at: null,
								progress: 4,
								target: 5
							}
						]
					}
				}
			});
		}
		if (url.pathname.startsWith('/api/study/sketches/')) {
			if (req.method() === 'DELETE') return route.fulfill({ status: 204 });
			return route.fulfill({
				json: {
					scope: 'scratch',
					key: 'atelier-notizblock',
					paper_style: 'dot',
					strokes: [],
					updated_at: '2026-12-19T12:00:00Z'
				}
			});
		}
		if (url.pathname === '/api/study/gamification/event') {
			return route.fulfill({
				json: {
					event_type: 'sketch',
					xp_awarded: 15,
					gamification: {
						total_xp: 535,
						level: 3,
						level_title: 'Kandidat',
						current_level_xp: 400,
						next_level_xp: 800,
						current_streak: 4,
						longest_streak: 9,
						today_xp: 135,
						daily_xp_goal: 200,
						heatmap: [],
						achievements: []
					}
				}
			});
		}
		if (url.pathname.startsWith('/api/study/milestones/')) {
			return route.fulfill({ json: { ok: true } });
		}
		if (url.pathname.startsWith('/api/study/progress/')) {
			return route.fulfill({ json: { ok: true } });
		}
		if (url.pathname === '/api/study/flashcards/due') {
			return route.fulfill({
				json: {
					due_total: 1,
					new_total: 0,
					cards: [
						{
							id: 'c1',
							vault_flashcard_id: 'v1',
							is_vault: true,
							is_custom: false,
							subject_slug: 'mathematik',
							document_slug: '03_Differentialrechnung_und_Kurvendiskussion',
							front_markdown:
								'Wie lautet die **Kettenregel** für $f(x) = u(v(x))$?<img src=x onerror="window.__xss=1">',
							back_markdown: "$$f'(x) = u'(v(x)) \\cdot v'(x)$$",
							repetitions: 1,
							interval_days: 1,
							ease_factor: 2.5,
							lapses: 0,
							due_at: null,
							last_reviewed_at: null
						}
					]
				}
			});
		}
		if (url.pathname === '/api/search') {
			const q = url.searchParams.get('q') || 'Kettenregel';
			if (/photosynthese/i.test(q)) {
				return route.fulfill({
					json: {
						query: q,
						total: 2,
						engine: 'opensearch',
						results: [
							{
								kind: 'transcript',
								slug: 'EP01_Biologie_Zelle_und_Stoffwechsel',
								title: 'EP01 Zelle & Stoffwechsel',
								subject_slug: 'biologie',
								snippet: 'Die <mark>Photosynthese</mark> liefert Glukose und Sauerstoff.',
								rank: 1.0
							},
							{
								kind: 'transcript',
								slug: 'EP01_Biologie_Zelle_und_Stoffwechsel',
								title: 'EP01 Zelle & Stoffwechsel',
								subject_slug: 'biologie',
								snippet: 'In den Chloroplasten läuft die <mark>Photosynthese</mark> ab.',
								rank: 0.9
							}
						]
					}
				});
			}
			if (/titelmarkdown/i.test(q)) {
				return route.fulfill({
					json: {
						query: q,
						total: 1,
						engine: 'opensearch',
						results: [
							{
								kind: 'chapter',
								slug: '03_Differentialrechnung_und_Kurvendiskussion',
								title: '## **Kettenregel** im `Bogen` und __Grenzwert__',
								subject_slug: 'mathematik',
								snippet:
									'Die <mark>Kettenregel</mark> <script>window.__xssTitle=1</script>für zusammengesetzte Funktionen.',
								rank: 1.0
							}
						]
					}
				});
			}
			return route.fulfill({
				json: {
					query: 'Kettenregel',
					total: 1,
					engine: 'opensearch',
					results: [
						{
							kind: 'chapter',
							slug: '03_Differentialrechnung_und_Kurvendiskussion',
							title: '03 Differentialrechnung und Kurvendiskussion',
							subject_slug: 'mathematik',
							snippet:
								'Die <mark>Kettenregel</mark> <script>window.__xssSearch=1</script>für zusammengesetzte Funktionen.',
							rank: 1.0
						}
					]
				}
			});
		}
		if (url.pathname.startsWith('/api/media/')) {
			return route.fulfill({ status: 404 });
		}
		return route.fulfill({ json: [] });
	});
}

test('login page uses Zitadel SSO only without fake password inputs', async ({ page }) => {
	await page.route('**/api/me', (route) =>
		route.fulfill({
			status: 401,
			json: { error: { code: 'UNAUTHORIZED', message: 'Login required' } }
		})
	);
	await page.goto('/login');
	await expect(page.getByRole('button', { name: /Zitadel SSO/i })).toBeVisible();
	await expect(page.locator('input[type="password"]')).toHaveCount(0);
	await expect(page.getByText(/69 Kapitel/).first()).toBeVisible();
	await expect(page.getByRole('complementary', { name: 'Hauptnavigation' })).toHaveCount(0);
	await expect(page.getByRole('navigation', { name: 'Mobile Navigation' })).toHaveCount(0);
});

test('Roter Faden: station rail/tabs, dashboard route waypoints and chapter Lernpfad', async ({
	page
}, testInfo) => {
	const mutationHeaders: Record<string, string>[] = [];
	await installApiMocks(page, mutationHeaders);
	const mode = testInfo.project.name;

	await page.goto('/');

	if (mode === 'desktop') {
		const rail = page.getByRole('complementary', { name: 'Hauptnavigation' });
		await expect(rail).toBeVisible();
		const stations = [
			{ href: '/', label: 'Heute' },
			{ href: '/faecher', label: 'Lernen' },
			{ href: '/ueben', label: 'Üben' },
			{ href: '/probetests', label: 'Prüfen' }
		];
		const numbers = rail.locator('nav[aria-label="Bereiche"] ol > li > span[aria-hidden="true"]');
		await expect(numbers).toHaveText(['1', '2', '3', '4']);
		for (const station of stations) {
			const link = rail.locator(`nav[aria-label="Bereiche"] a[href="${station.href}"]`).first();
			await expect(link).toBeVisible();
			await expect(link).toContainText(station.label);
		}
		// Active station carries aria-current
		await expect(rail.locator('nav[aria-label="Bereiche"] a[href="/"]').first()).toHaveAttribute(
			'aria-current',
			'page'
		);
		for (const station of stations.slice(1)) {
			await page.goto(station.href);
			const active = rail.locator(`nav[aria-label="Bereiche"] a[href="${station.href}"]`).first();
			await expect(active).toHaveAttribute('aria-current', 'page');
			await expect(rail.locator('nav[aria-label="Bereiche"] a[aria-current="page"]')).toHaveCount(
				1
			);
		}
		// Werkstatt links live beside the route
		for (const label of ['3D-Labore', 'Podcasts', 'Zeitplan', 'Werkzeuge']) {
			await expect(rail.getByRole('link', { name: label })).toBeVisible();
		}
	} else {
		const nav = page.getByRole('navigation', { name: 'Mobile Navigation' });
		await expect(nav).toBeVisible();
		for (const label of ['Heute', 'Lernen', 'Üben', 'Prüfen']) {
			await expect(nav.getByRole('link', { name: label, exact: true })).toBeVisible();
		}
		await expect(nav.getByRole('link', { name: 'Heute', exact: true })).toHaveAttribute(
			'aria-current',
			'page'
		);
		const mehr = nav.getByRole('button', { name: 'Mehr' });
		await expect(mehr).toBeVisible();
		await mehr.click();
		for (const label of ['3D-Labore', 'Podcasts', 'Zeitplan', 'Werkzeuge']) {
			await expect(page.getByRole('link', { name: label, exact: true })).toBeVisible();
		}
		await mehr.click();
		await page.goto('/ueben');
		await expect(nav.getByRole('link', { name: 'Üben', exact: true })).toHaveAttribute(
			'aria-current',
			'page'
		);
	}

	// Dashboard: guided 3-step route, waypoint links and a route link to /ueben
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1, name: /Heute/ })).toBeVisible();
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Atelier-Übersicht');
	await expect(page.getByText('Heute für dich bereit')).toBeVisible();
	const hero = page.locator('main section').filter({ hasText: 'Heute für dich bereit' }).first();
	const waypoints = hero.locator('ol a');
	await expect(waypoints).toHaveCount(3);
	for (const text of [
		'5 Karteikarten zur Auffrischung',
		'Differentialrechnung & Kurvendiskussion',
		'3D-Vektorgeometrie im Raum',
		'Jetzt dran'
	]) {
		await expect(waypoints.filter({ hasText: text })).toHaveCount(1);
	}
	await expect(waypoints.filter({ hasText: 'Jetzt dran' })).toBeVisible();
	const startLink = hero.getByRole('link', { name: /Jetzt starten/i });
	await expect(startLink).toBeVisible();
	await expect(startLink).toHaveAttribute(
		'href',
		'/kapitel/03_Differentialrechnung_und_Kurvendiskussion'
	);
	const uebenLink = page.locator('main a[href="/ueben"]').first();
	await expect(uebenLink).toBeVisible();
	await expect(uebenLink).toContainText(/Drill-Generator/i);

	// Chapter: 5-waypoint Geführter Lernpfad, labels without numeric prefixes
	await page.goto('/kapitel/03_Differentialrechnung_und_Kurvendiskussion');
	const path = page.getByRole('navigation', { name: 'Geführter Lernpfad' });
	await expect(path).toBeVisible();
	await expect(path.getByText('Dein roter Faden in diesem Kapitel')).toBeVisible();
	await expect(path.locator('li button > span[aria-hidden="true"]')).toHaveText([
		'1',
		'2',
		'3',
		'4',
		'5'
	]);
	await expect(path.locator('li button > span:last-child')).toHaveText([
		'Einstieg',
		'Konzept',
		'3D-Labor',
		'Üben',
		'Meistern'
	]);
	for (const [i, label] of ['Einstieg', 'Konzept', '3D-Labor', 'Üben', 'Meistern'].entries()) {
		const step = path.getByRole('button', { name: label, exact: true });
		await expect(step).toHaveCount(1);
		expect(label, `step ${i + 1} label has no numeric prefix`).not.toMatch(/^\d+[.)]\s*/);
	}
	await expect(path.locator('[aria-current="step"]')).toHaveCount(1);
	const studioTablist = page.getByRole('tablist', { name: 'Lernatelier' });
	await path.getByRole('button', { name: 'Üben', exact: true }).click();
	await expect(studioTablist.getByRole('tab', { name: /Üben/ })).toHaveAttribute(
		'aria-selected',
		'true'
	);
	await expect(path.getByRole('button', { name: 'Üben', exact: true })).toHaveAttribute(
		'aria-current',
		'step'
	);
	// Embedded contextual drill appears inside Üben & Recall
	await expect(
		page.getByRole('heading', { level: 2, name: 'Kurvendiskussion & Tangenten', exact: true })
	).toBeVisible();
	await expect(page.locator('article[aria-labelledby="drill-question-title"]')).toBeVisible();
	await path.getByRole('button', { name: '3D-Labor', exact: true }).click();
	await expect(studioTablist.getByRole('tab', { name: /3D/ })).toHaveAttribute(
		'aria-selected',
		'true'
	);
	await expect(path.getByRole('button', { name: '3D-Labor', exact: true })).toHaveAttribute(
		'aria-current',
		'step'
	);
	const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' });
	await expect(breadcrumb).toBeVisible();
	await expect(breadcrumb.getByRole('link', { name: 'Fächer' })).toBeVisible();
});

test('Suche: transcript grouping stays resilient and cleans Markdown titles safely', async ({
	page
}) => {
	const consoleErrors: string[] = [];
	const duplicateWarnings: string[] = [];
	page.on('pageerror', (err) => consoleErrors.push(err.message));
	page.on('console', (msg) => {
		const text = msg.text();
		if (msg.type() === 'error') consoleErrors.push(text);
		if (/each_key_duplicate|duplicate key|duplicate-key/i.test(text)) duplicateWarnings.push(text);
	});
	await installApiMocks(page, []);

	await page.goto('/suche?q=Photosynthese');
	await expect(page.getByText('2 Treffer')).toBeVisible();
	await expect(page.locator('.search-snippet mark').first()).toHaveText('Photosynthese');
	expect(await page.locator('.search-snippet').count()).toBeGreaterThanOrEqual(1);
	const xssPhotosynthese = await page.evaluate(() =>
		Boolean((window as unknown as { __xssSearch?: number }).__xssSearch)
	);
	expect(xssPhotosynthese).toBe(false);

	await page.goto('/suche?q=Kettenregel');
	await expect(page.getByText(/OpenSearch/i)).toBeVisible();
	await expect(page.locator('.search-snippet mark').first()).toHaveText('Kettenregel');
	const xssKettenregel = await page.evaluate(() =>
		Boolean((window as unknown as { __xssSearch?: number }).__xssSearch)
	);
	expect(xssKettenregel).toBe(false);

	await page.goto('/suche?q=Titelmarkdown');
	await expect(page.getByText('Kettenregel im Bogen und Grenzwert')).toBeVisible();
	const mainText = await page.locator('main').innerText();
	expect(mainText).not.toContain('## **');
	expect(mainText).not.toContain('`Bogen`');
	expect(mainText).not.toContain('__Grenzwert__');
	const xssTitle = await page.evaluate(() =>
		Boolean(
			(window as unknown as { __xssTitle?: number }).__xssTitle ||
			(window as unknown as { __xssSearch?: number }).__xssSearch
		)
	);
	expect(xssTitle).toBe(false);
	expect(duplicateWarnings).toEqual([]);
	expect(consoleErrors).toEqual([]);
});

test('Kapitel: eingebetteter ChapterDrill im Üben & Recall Tab', async ({ page }) => {
	const consoleErrors: string[] = [];
	const cspErrors: string[] = [];
	page.on('pageerror', (err) => consoleErrors.push(err.message));
	page.on('console', (msg) => {
		if (msg.type() === 'error') {
			const text = msg.text();
			if (/content security policy|refused to load/i.test(text)) cspErrors.push(text);
			if (/file:\/\/|not allowed to load local resource/i.test(text)) consoleErrors.push(text);
		}
	});
	await installApiMocks(page, []);
	await page.goto('/kapitel/03_Differentialrechnung_und_Kurvendiskussion');
	await expect(
		page.getByRole('heading', { name: 'Differentialrechnung und Kurvendiskussion', exact: true })
	).toBeVisible();

	const studioTabs = page.getByRole('tablist', { name: 'Lernatelier' });
	await studioTabs.getByRole('tab', { name: /Üben/ }).click();
	// Contextual family for this chapter: Kurvendiskussion → 'Kurvendiskussion & Tangenten'
	await expect(
		page.getByRole('heading', { level: 2, name: 'Kurvendiskussion & Tangenten', exact: true })
	).toBeVisible();
	const article = page.locator('article[aria-labelledby="drill-question-title"]');
	await expect(article).toBeVisible();
	await expect(page.locator('#drill-question-title')).not.toBeEmpty();
	await expect(page.getByRole('progressbar', { name: 'Rundenfortschritt' })).toHaveAttribute(
		'aria-valuenow',
		'1'
	);
	expect(await page.locator('.katex-error').count()).toBe(0);

	// Answer the embedded question (numeric input or multiple choice) and advance
	const numeric = article.locator('#drill-input');
	if ((await numeric.count()) > 0) {
		await numeric.fill('999999');
		await article.getByRole('button', { name: 'Antwort prüfen' }).click();
	} else {
		const choices = article
			.getByRole('group', { name: 'Antwortmöglichkeiten' })
			.getByRole('button');
		await expect(choices.first()).toBeVisible();
		await choices.first().click();
	}
	const feedback = article.getByRole('status');
	await expect(feedback).toBeVisible();
	await expect(feedback).toContainText(/Richtig gelöst|Noch nicht richtig/);

	const nextBtn = page.getByRole('button', { name: 'Nächste Aufgabe' });
	if ((await nextBtn.count()) === 0) {
		await page.getByRole('button', { name: 'Ganzen Weg zeigen' }).click();
	}
	await expect(nextBtn).toBeVisible();
	const firstTitle = await page.locator('#drill-question-title').innerText();
	await nextBtn.click();
	await expect(page.getByRole('progressbar', { name: 'Rundenfortschritt' })).toHaveAttribute(
		'aria-valuenow',
		'2'
	);
	await expect(page.locator('#drill-question-title')).toBeVisible();
	await expect(page.locator('#drill-question-title')).toBeFocused();
	expect(firstTitle.length).toBeGreaterThan(0);
	expect(consoleErrors).toEqual([]);
	expect(cspErrors).toEqual([]);
});

test('Drill-Generator: Themen, Schwierigkeit, Lösungsweg-Waypoints, Scratchpad & Runde', async ({
	page
}, testInfo) => {
	testInfo.setTimeout(90_000);
	const consoleErrors: string[] = [];
	const duplicateWarnings: string[] = [];
	page.on('pageerror', (err) => consoleErrors.push(err.message));
	page.on('console', (msg) => {
		const text = msg.text();
		if (msg.type() === 'error') consoleErrors.push(text);
		if (/each_key_duplicate|duplicate key|duplicate-key/i.test(text)) duplicateWarnings.push(text);
	});
	await installApiMocks(page, []);
	const mode = testInfo.project.name;
	const article = page.locator('article[aria-labelledby="drill-question-title"]');
	const progress = page.getByRole('progressbar', { name: 'Rundenfortschritt' });

	// Seed the client RNG so randomly generated drill variants are reproducible
	// (the variety assertion then checks real generator variety, not luck).
	await page.addInitScript(() => {
		let seed = 20271207;
		Math.random = () => {
			seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
			return seed / 4294967296;
		};
	});

	await page.goto('/ueben');
	await expect(page.getByRole('heading', { level: 1, name: /Üben/ })).toBeVisible();
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Drill-Generator');
	await expect(progress).toHaveAttribute('aria-valuenow', '1');
	await expect(page.getByText('Runde 1', { exact: true })).toBeVisible();
	expect(await page.locator('.katex-error').count()).toBe(0);

	// Scratchpad is visible by default in the workspace
	const scratchToggle = page.getByRole('button', { name: /Skizzenblock/ });
	await expect(scratchToggle).toHaveAttribute('aria-expanded', 'true');
	const scratchPad = page.locator('section[aria-label^="Skizzenblock"]');
	await expect(scratchPad).toBeVisible();
	await expect(scratchPad.locator('canvas')).toBeVisible();

	if (mode === 'mobile') {
		expect(await hasHorizontalOverflow(page), 'no 390px overflow on /ueben').toBe(false);
		const smallWorkspace = await collectSmallTouchTargets(page);
		expect(
			smallWorkspace,
			`touch-target violations on /ueben workspace: ${JSON.stringify(smallWorkspace)}`
		).toEqual([]);
	}

	// Theme picker: desktop rail list, mobile "Thema wechseln" sheet
	if (mode === 'desktop') {
		const rail = page.getByRole('complementary', { name: 'Themen' });
		await expect(rail).toBeVisible();
		await expect(rail.getByRole('heading', { name: 'Themen' })).toBeVisible();
		await expect(rail.getByRole('tab')).toHaveCount(27);
	} else {
		await expect(page.getByRole('complementary', { name: 'Themen' })).toBeHidden();
		await page.getByRole('button', { name: /Thema wechseln/ }).click();
		const sheet = page.getByRole('dialog', { name: 'Thema wählen' });
		await expect(sheet).toBeVisible();
		await expect(sheet.getByRole('tab')).toHaveCount(27);
		await page.keyboard.press('Escape');
		await expect(sheet).toHaveCount(0);
	}

	// Q1 (Ableitungen, Prüfung): answer, reveal solution, next → a different question of the same family
	const q1Text = await article.innerText();
	const q1Title = await page.locator('#drill-question-title').innerText();
	const input = article.locator('#drill-input');
	await expect(input).toBeVisible();
	await input.fill('999999');
	await article.getByRole('button', { name: 'Antwort prüfen' }).click();
	await expect(article.getByRole('status')).toBeVisible();
	const nextBtn = page.getByRole('button', { name: 'Nächste Aufgabe' });
	if ((await nextBtn.count()) === 0) {
		await page.getByRole('button', { name: 'Ganzen Weg zeigen' }).click();
	}
	await expect(nextBtn).toBeVisible();
	await nextBtn.click();
	await expect(progress).toHaveAttribute('aria-valuenow', '2');
	const q2Text = await article.innerText();
	const q2Title = await page.locator('#drill-question-title').innerText();
	expect(
		q2Text !== q1Text || q2Title !== q1Title,
		'consecutive questions of the same family must vary'
	).toBe(true);

	// Families selectable via the theme picker
	await pickDrillFamily(page, mode, 'Stammbaumanalyse');
	await expect(
		page.getByRole('heading', { level: 2, name: 'Stammbaumanalyse', exact: true })
	).toBeVisible();

	// Difficulty switches
	const difficulty = page.getByRole('group', { name: 'Schwierigkeit' });
	await expect(difficulty.getByRole('button', { name: 'Prüfung', exact: true })).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	await difficulty.getByRole('button', { name: 'Basis', exact: true }).click();
	await expect(difficulty.getByRole('button', { name: 'Basis', exact: true })).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	await expect(difficulty.getByRole('button', { name: 'Prüfung', exact: true })).toHaveAttribute(
		'aria-pressed',
		'false'
	);
	await expect(article.getByRole('group', { name: 'Antwortmöglichkeiten' })).toBeVisible();

	// Q2 (Stammbaum, Basis): wrong answer → step-by-step waypoint reveal → next
	expect(await answerBioBasisQuestion(page, { correct: false })).toBe('wrong');
	await expect(article.getByRole('status')).toContainText('Noch nicht richtig.');
	const stepsList = page.locator('ol[aria-label="Lösungsschritte"]');
	await page.getByRole('button', { name: 'Lösungsschritt zeigen' }).click();
	await expect(stepsList.locator('li')).toHaveCount(1);
	await expect(stepsList.locator('li > span.relative')).toHaveText(['1']);
	await expect(stepsList.locator('.sr-only').first()).toHaveText('Schritt 1:');
	const totalSteps = Number(
		(await page.locator('#drill-solution-title').innerText()).match(/\/\s*(\d+)/)?.[1]
	);
	expect(totalSteps).toBeGreaterThanOrEqual(2);
	await page.getByRole('button', { name: 'Nächster Schritt' }).click();
	await expect(stepsList.locator('li')).toHaveCount(2);
	await page.getByRole('button', { name: 'Ganzen Weg zeigen' }).click();
	await expect(stepsList.locator('li')).toHaveCount(totalSteps);
	await expect(stepsList.locator('li > span.relative')).toHaveText(
		Array.from({ length: totalSteps }, (_, i) => String(i + 1))
	);
	await expect(page.getByText('Ergebnis', { exact: true })).toBeVisible();
	await nextBtn.click();
	await expect(progress).toHaveAttribute('aria-valuenow', '3');

	// Q3 (Stammbaum, Basis): correct answer auto-reveals solution and advances
	await answerBioBasisQuestion(page, { correct: true });
	await expect(article.getByRole('status')).toContainText('Richtig gelöst.');
	await expect(page.getByText('Ergebnis', { exact: true })).toBeVisible();
	await nextBtn.click();
	await expect(progress).toHaveAttribute('aria-valuenow', '4');

	// Q4 (Stammbaum, Basis): wrong answer + full solution → next
	expect(await answerBioBasisQuestion(page, { correct: false })).toBe('wrong');
	await expect(article.getByRole('status')).toContainText('Noch nicht richtig.');
	await page.getByRole('button', { name: 'Ganzen Weg zeigen' }).click();
	await nextBtn.click();
	await expect(progress).toHaveAttribute('aria-valuenow', '5');

	// Q5 (Stammbaum, Basis): finish the round of 5 → completion summary
	expect(await answerBioBasisQuestion(page, { correct: false })).toBe('wrong');
	await expect(article.getByRole('status')).toContainText('Noch nicht richtig.');
	await page.getByRole('button', { name: 'Ganzen Weg zeigen' }).click();
	await nextBtn.click();
	await expect(
		page.getByRole('heading', { level: 2, name: /Runde 1 abgeschlossen/ })
	).toBeVisible();
	await expect(
		page.getByText('Fünf Aufgaben auf dem Weg. Dein Stand für diese Runde:')
	).toBeVisible();
	await expect(page.getByRole('button', { name: /Noch eine Runde/ })).toBeVisible();
	await expect(page.getByRole('link', { name: /Weiterlernen/ })).toBeVisible();

	if (mode === 'mobile') {
		expect(await hasHorizontalOverflow(page), 'no 390px overflow on drill summary').toBe(false);
		const smallSummary = await collectSmallTouchTargets(page);
		expect(
			smallSummary,
			`touch-target violations on /ueben summary: ${JSON.stringify(smallSummary)}`
		).toEqual([]);
	}
	expect(duplicateWarnings).toEqual([]);
	expect(consoleErrors).toEqual([]);
});

test('UX overhaul: cockpit dashboard, dark editorial plates, clean Studio, labs, podcasts, probetests, CSRF & XSS', async ({
	page
}, testInfo) => {
	testInfo.setTimeout(90_000);
	const mutationHeaders: Record<string, string>[] = [];
	const consoleErrors: string[] = [];
	const cspErrors: string[] = [];
	const duplicateWarnings: string[] = [];
	page.on('pageerror', (err) => consoleErrors.push(err.message));
	page.on('console', (msg) => {
		const text = msg.text();
		if (msg.type() === 'error') {
			if (/content security policy|refused to load/i.test(text)) cspErrors.push(text);
			if (/file:\/\/|not allowed to load local resource/i.test(text)) consoleErrors.push(text);
		}
		if (/each_key_duplicate|duplicate key|duplicate-key/i.test(text)) duplicateWarnings.push(text);
	});

	await installApiMocks(page, mutationHeaders);
	const mode = testInfo.project.name;

	// 1. Dashboard Cockpit (Guided Coach Hero + Gamification Strip + Heatmap + Achievements)
	await page.goto('/');
	await setTheme(page, 'light');
	await expect(page.getByRole('heading', { level: 1, name: /Heute/ })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Atelier-Übersicht' })).toBeVisible();
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Atelier-Übersicht');
	await expect(page.getByText('Heute für dich bereit')).toBeVisible();
	await expect(page.getByText('Jetzt starten')).toBeVisible();
	await expect(page.getByText('3D- & Simulations-Atelier')).toBeVisible();

	const overflowLight = await page.evaluate(
		() => document.documentElement.scrollWidth > window.innerWidth + 1
	);
	expect(overflowLight).toBe(false);
	await page.screenshot({ path: `${SCREENSHOT_DIR}/${mode}-dashboard-light.png` });

	// Verify Bestehensnorm modal opens cleanly, traps Tab focus and closes on Escape
	await page.getByRole('button', { name: /Bestehensnorm/i }).click();
	const normDialog = page.getByRole('dialog', { name: 'Bestehensnorm-Simulator' });
	await expect(normDialog).toBeVisible();
	await expectFocusTrap(page, 'Bestehensnorm-Simulator');
	await page.keyboard.press('Escape');
	await expect(normDialog).toHaveCount(0);

	// Guided onboarding modal traps Tab focus and closes on Escape
	await page.getByRole('button', { name: 'Plan anpassen' }).click();
	const guidedDialog = page.getByRole('dialog', { name: 'Geführter Lernstart' });
	await expect(guidedDialog).toBeVisible();
	await expectFocusTrap(page, 'Geführter Lernstart');
	await page.keyboard.press('Escape');
	await expect(guidedDialog).toHaveCount(0);

	// 5-minute sprint modal traps Tab focus and closes on Escape
	await page.getByRole('button', { name: /5-Min-Sprint/ }).click();
	const sprintDialog = page.getByRole('dialog', { name: '5-Minuten-Sprint' });
	await expect(sprintDialog).toBeVisible();
	await expectFocusTrap(page, '5-Minuten-Sprint');
	await page.keyboard.press('Escape');
	await expect(sprintDialog).toHaveCount(0);

	// Focus timer popover traps Tab focus and closes on Escape
	await page.getByRole('button', { name: 'Fokus-Timer öffnen' }).click();
	const timerDialog = page.getByRole('dialog', { name: 'Fokus-Timer' });
	await expect(timerDialog).toBeVisible();
	await expectFocusTrap(page, 'Fokus-Timer');
	await page.keyboard.press('Escape');
	await expect(timerDialog).toHaveCount(0);

	// Verify CSRF header on milestone toggle
	await page.getByLabel(/Grundlagenphase abgeschlossen/i).click();
	expect(mutationHeaders.some((h) => h['x-requested-with'] === 'passerelle-web')).toBe(true);

	// Zero auth tokens in localStorage
	const localKeys = await page.evaluate(() => Object.keys(localStorage));
	expect(localKeys.every((k) => !/token|jwt|session|secret/i.test(k))).toBe(true);

	// Scroll to capture heatmap & achievements on desktop
	if (mode === 'desktop') {
		await page.getByText('12-Wochen-Lernkontinuität').scrollIntoViewIfNeeded();
		await page.waitForTimeout(200);
		await page.screenshot({ path: `${SCREENSHOT_DIR}/${mode}-gamification-light.png` });
		await page.evaluate(() => window.scrollTo(0, 0));
	}

	await setTheme(page, 'dark');
	await page.screenshot({ path: `${SCREENSHOT_DIR}/${mode}-dashboard-dark.png` });

	// 2. Subjects gallery with archival plates (Light & Dark)
	await setTheme(page, 'light');
	await page.goto('/faecher');
	await expect(page.getByRole('heading', { name: 'Fächer & Lernmodule' })).toBeVisible();
	await page.waitForLoadState('networkidle');
	await page.screenshot({ path: `${SCREENSHOT_DIR}/${mode}-faecher-light.png` });

	await setTheme(page, 'dark');
	await page.screenshot({ path: `${SCREENSHOT_DIR}/${mode}-faecher-dark.png` });

	// 3. Learning Studio — 4 Visually Distinct Disciplinary Layouts!
	// 3a. Exact: Mathematik Blueprint & Formelsammlung
	await setTheme(page, 'light');
	await page.goto('/kapitel/03_Differentialrechnung_und_Kurvendiskussion');
	await expect(
		page.getByRole('heading', { name: 'Differentialrechnung und Kurvendiskussion', exact: true })
	).toBeVisible();
	await expect(page.getByText(/Blueprint & Formelsammlung/i)).toBeVisible();
	expect(await page.locator('.katex-error').count()).toBe(0);
	expect(await page.locator('.katex').count()).toBeGreaterThanOrEqual(1);
	await page.screenshot({ path: `${SCREENSHOT_DIR}/${mode}-discipline-mathe-light.png` });
	await setTheme(page, 'dark');
	await page.screenshot({ path: `${SCREENSHOT_DIR}/${mode}-discipline-mathe-dark.png` });

	// Verify Reading Comfort Controls (S/M/L font size toggle) & Fokus-Timer
	await setTheme(page, 'light');
	await page.getByRole('button', { name: 'l', exact: true }).click();
	await expect(page.locator('.reading-scale-l')).toHaveCount(1);
	await page.getByRole('button', { name: 'm', exact: true }).click();

	// 3b. Natural: Biologie Naturkundlicher Atlas
	await page.goto('/kapitel/01_Zellbiologie_und_Biomembranen');
	await expect(page.getByText(/Naturkundlicher Atlas/i)).toBeVisible();
	await page.screenshot({ path: `${SCREENSHOT_DIR}/${mode}-discipline-bio-light.png` });
	await setTheme(page, 'dark');
	await page.screenshot({ path: `${SCREENSHOT_DIR}/${mode}-discipline-bio-dark.png` });

	// 3c. Humanities: Geschichte Chronik & Raumfolio (+ verify Mermaid renders non-empty labels)
	await setTheme(page, 'light');
	await page.goto('/kapitel/04_Schweizer_Geschichte_1848_und_Moderne_Schweiz');
	await expect(page.getByText(/Chronik & Raumfolio/i)).toBeVisible();
	const mermaidPlates = page.locator('.mermaid-plate svg');
	if ((await mermaidPlates.count()) > 0) {
		await mermaidPlates.first().waitFor({ state: 'visible', timeout: 5000 });
		const svgText = (await mermaidPlates.first().textContent()) || '';
		expect(svgText.trim().length).toBeGreaterThan(0);
	}
	await page.screenshot({ path: `${SCREENSHOT_DIR}/${mode}-discipline-geschichte-light.png` });

	// 3d. Languages: Deutsch Literarischer Salon
	await page.goto('/kapitel/01_Literaturgeschichte_Epochen_Ueberblick');
	await expect(page.getByText(/Literarischer Salon/i)).toBeVisible();
	await page.screenshot({ path: `${SCREENSHOT_DIR}/${mode}-discipline-deutsch-light.png` });

	// Switch to Üben & Recall tab on Mathe chapter
	await page.goto('/kapitel/03_Differentialrechnung_und_Kurvendiskussion');
	await page
		.getByRole('tablist', { name: 'Lernatelier' })
		.getByRole('tab', { name: /Üben/ })
		.click();
	const revealBtn = page.getByRole('button', { name: /Musterlösung anzeigen/i }).first();
	if ((await revealBtn.count()) > 0) {
		await revealBtn.click();
		await expect(page.getByText('Musterlösung', { exact: true }).first()).toBeVisible();
	}

	// 4. Interactive Labs (single compact header, zero duplicate title, clean subscripts)
	await page.goto('/labore?lab=vec3d');
	await expect(
		page.getByRole('heading', { name: 'Vektorgeometrie im Raum', exact: true })
	).toHaveCount(1);
	await page.waitForTimeout(450);
	const bodyTextLab = await page.locator('body').innerText();
	expect(bodyTextLab).not.toContain('a_z');
	expect(bodyTextLab).not.toContain('b_z');
	await page.screenshot({ path: `${SCREENSHOT_DIR}/${mode}-labore-light.png` });

	// Mobile: 3D lab canvas is full-bleed edge-to-edge (x=0, width=viewport)
	if (mode === 'mobile') {
		for (const lab of ['vec3d', 'cell-3d']) {
			await page.goto(`/labore?lab=${lab}`);
			await page.waitForTimeout(1100);
			const canvas = await page.evaluate(() => {
				const c = Array.from(document.querySelectorAll('canvas')).find(
					(x) => getComputedStyle(x).display !== 'none'
				);
				if (!c) return null;
				const r = c.getBoundingClientRect();
				return { x: Math.round(r.x), w: Math.round(r.width), vw: window.innerWidth };
			});
			expect(canvas).not.toBeNull();
			expect(canvas!.x).toBe(0);
			expect(canvas!.w).toBe(canvas!.vw);
		}
		await page.goto('/labore?lab=vec3d');
		await page.waitForTimeout(600);
	}

	await setTheme(page, 'dark');
	await page.screenshot({ path: `${SCREENSHOT_DIR}/${mode}-labore-dark.png` });

	// 5. Podcasts (clean titles + real envelope + detail transcript)
	await setTheme(page, 'light');
	await page.goto('/podcasts');
	await expect(page.getByRole('heading', { name: 'Lernpodcasts' })).toBeVisible();
	await expect(page.getByText('Zelle & Stoffwechsel')).toBeVisible();
	await page.screenshot({ path: `${SCREENSHOT_DIR}/${mode}-podcasts-light.png` });
	await page.goto('/podcasts/EP01_Biologie_Zelle_und_Stoffwechsel');
	await expect(page.getByText('Willkommen zur Folge über die Zelle!')).toBeVisible();

	// 5c. Drill-Generator (/ueben) including Bio Stammbaum SVG & Chemie IUPAC SVG
	await page.goto('/ueben');
	await expect(page.getByRole('heading', { level: 1, name: /Üben/ })).toBeVisible();
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Drill-Generator');
	expect(await page.locator('.katex-error').count()).toBe(0);
	await page.screenshot({ path: `${SCREENSHOT_DIR}/${mode}-ueben-light.png` });
	const difficultyGroup = page.getByRole('group', { name: 'Schwierigkeit' });
	await difficultyGroup.getByRole('button', { name: 'Basis', exact: true }).click();
	await expect(difficultyGroup.getByRole('button', { name: 'Basis', exact: true })).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	await pickDrillFamily(page, mode, 'Stammbaumanalyse');
	await expect(page.locator('svg[aria-label*="Stammbaum"]')).toBeVisible();
	await page.screenshot({ path: `${SCREENSHOT_DIR}/${mode}-ueben-stammbaum-light.png` });
	await pickDrillFamily(page, mode, 'IUPAC-Nomenklatur');
	// Half of IUPAC basis variants carry a structure formula; re-roll until we hit one.
	for (let attempt = 0; attempt < 20; attempt++) {
		if ((await page.locator('svg[aria-label*="Skelett"]').count()) > 0) break;
		await pickDrillFamily(page, mode, 'Ableitungen');
		await pickDrillFamily(page, mode, 'IUPAC-Nomenklatur');
		await page.waitForTimeout(80);
	}
	await expect(page.locator('svg[aria-label*="Skelett"]')).toBeVisible();

	// 5d. Mündliche Prüfung Simulator (/probetests/muendlich)
	await page.goto('/probetests/muendlich');
	await expect(page.getByRole('heading', { name: 'Mündliche Prüfung Simulator' })).toBeVisible();
	await page.screenshot({ path: `${SCREENSHOT_DIR}/${mode}-muendlich-light.png` });

	// 5b. Subject detail (verify zero horizontal overflow!) + Zeitplan + Einstellungen + Probetest detail + all Werkzeuge tabs
	await page.goto('/faecher/mathematik');
	await expect(page.getByRole('heading', { name: 'Mathematik' })).toBeVisible();
	const subjectOverflow = await page.evaluate(
		() => document.documentElement.scrollWidth > window.innerWidth + 1
	);
	expect(subjectOverflow).toBe(false);
	await page.goto('/zeitplan');
	await expect(page.getByRole('heading', { name: /Zeitplan/i })).toBeVisible();
	await page.goto('/einstellungen');
	await expect(page.getByRole('heading', { name: 'Einstellungen' })).toBeVisible();
	await page.goto('/probetests/01_Probetest_Mathematik_Schriftlich_und_Muendlich');
	await expect(page.getByText('Auswertung & Note')).toBeVisible();
	for (const tab of ['fehler', 'lektuere', 'review', 'grafiken']) {
		await page.goto(`/werkzeuge?tab=${tab}`);
		await page.waitForTimeout(120);
	}

	// 6. Probetests (clean titles without leading "01 ")
	await page.goto('/probetests');
	await expect(page.getByText('Probetest Mathematik Schriftlich und Mündlich')).toBeVisible();
	await page.screenshot({ path: `${SCREENSHOT_DIR}/${mode}-probetests-light.png` });

	// 7. XSS check in SM-2 flashcard
	await page.goto('/werkzeuge?tab=karten');
	await expect(page.getByText('Kettenregel')).toBeVisible();
	const xssTriggered = await page.evaluate(() =>
		Boolean((window as unknown as { __xss?: number }).__xss)
	);
	expect(xssTriggered).toBe(false);

	// 7b. Apple Pencil / Stylus Canvas tab in Werkzeuge
	await page.goto('/werkzeuge?tab=skizzen');
	await expect(page.getByText('Atelier-Skizzenblock')).toBeVisible();
	await expect(page.locator('canvas')).toBeVisible();
	await page.screenshot({ path: `${SCREENSHOT_DIR}/${mode}-pencil-canvas-light.png` });
	await setTheme(page, 'dark');
	await page.screenshot({ path: `${SCREENSHOT_DIR}/${mode}-pencil-canvas-dark.png` });

	// 8. Search OpenSearch engine badge, safe <mark> snippet & multi-hit duplicate-key regression
	await page.goto('/suche?q=Kettenregel');
	await expect(page.getByText('OpenSearch · Fuzzy')).toBeVisible();
	await expect(page.locator('.search-snippet mark').first()).toHaveText('Kettenregel');
	const xssSearch = await page.evaluate(() =>
		Boolean((window as unknown as { __xssSearch?: number }).__xssSearch)
	);
	expect(xssSearch).toBe(false);

	await page.goto('/suche?q=Photosynthese');
	await expect(page.getByText('2 Treffer')).toBeVisible();
	await expect(page.locator('.search-snippet mark').first()).toHaveText('Photosynthese');
	expect(await page.locator('.search-snippet').count()).toBeGreaterThanOrEqual(1);

	// 9. Command palette: focus trap, quick-link copy, Escape close
	await page.goto('/');
	await expect(page.getByRole('heading', { name: 'Atelier-Übersicht' })).toBeVisible();
	await page.keyboard.press('Control+k');
	const palette = page.getByRole('dialog', { name: 'Schnellsuche' });
	await expect(palette).toBeVisible();
	for (const label of [
		'Heute',
		'Fächer & Kapitel (69)',
		'Üben: Drill-Generator',
		'Probetests (5)',
		'3D-Labore (12)',
		'Podcasts (25)',
		'Zeitplan (34 Wochen)',
		'Werkzeuge & Karteikarten'
	]) {
		await expect(palette.getByRole('button', { name: label, exact: true })).toHaveCount(1);
	}
	await expect(palette.getByText('Fächer & Kapitel (69)')).toBeVisible();
	await expectFocusTrap(page, 'Schnellsuche');
	await page.keyboard.press('Escape');
	await expect(palette).toHaveCount(0);

	// 10. Mobile 390px: every non-prose interactive control meets the 44×44px touch floor
	if (mode === 'mobile') {
		for (const route of [
			'/',
			'/kapitel/03_Differentialrechnung_und_Kurvendiskussion',
			'/zeitplan',
			'/podcasts',
			'/suche?q=Photosynthese',
			'/labore?lab=cell-3d'
		]) {
			await page.goto(route);
			await page.waitForTimeout(route.includes('/labore') ? 1000 : 500);
			const small = await collectSmallTouchTargets(page);
			expect(small, `touch-target violations on ${route}: ${JSON.stringify(small)}`).toEqual([]);
		}
	}

	expect(consoleErrors).toEqual([]);
	expect(cspErrors).toEqual([]);
	expect(duplicateWarnings).toEqual([]);
});
