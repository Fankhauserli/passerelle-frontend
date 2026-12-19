import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

const SCREENSHOT_DIR = process.env.SCREENSHOT_DIR || 'test-results/screenshots';

const sampleChapterMd = (() => {
	try {
		return readFileSync(
			'/home/fankhauserli/Work/Obsidian/Pasarelle/01_Mathematik/03_Differentialrechnung_und_Kurvendiskussion.md',
			'utf8'
		);
	} catch {
		return `## Ableitung\n\nDer Differentialquotient lautet $f'(x_0)$ für $x_0 \\in D_f$ mit $h \\to 0$:\n\n$$f'(x_0) = \\lim_{h \\to 0} \\frac{f(x_0+h)-f(x_0)}{h}$$\n\nBeispiele: $(x^n)' = nx^{n-1}$, $(e^x)' = e^x$, $(\\ln x)' = \\frac{1}{x}$.\n\n> [!question] Übung\n> Leite $f(x) = x^3$ ab.\n>\n> > [!success]- Lösung anzeigen\n> > $f'(x) = 3x^2$\n`;
	}
})();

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
		chapters_total: 63,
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
			title: 'Grundlagenphase abgeschlossen (alle 63 Kapitel 1×)',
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

async function installApiMocks(page: Page, seenMutationHeaders: Record<string, string>[]) {
	await page.route('**/api/**', async (route) => {
		const req = route.request();
		const url = new URL(req.url());
		if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method())) {
			seenMutationHeaders.push(req.headers());
		}

		if (url.pathname === '/api/me') return route.fulfill({ json: mockUser });
		if (url.pathname === '/api/dashboard') return route.fulfill({ json: mockDashboard });
		if (url.pathname === '/api/subjects') {
			return route.fulfill({
				json: mockDashboard.subjects.map((s, i) => ({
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
			});
		}
		if (url.pathname.startsWith('/api/chapters/')) {
			return route.fulfill({
				json: {
					slug: '03_Differentialrechnung_und_Kurvendiskussion',
					doc_type: 'chapter',
					subject_slug: 'mathematik',
					chapter_number: 3,
					title: '03 Differentialrechnung und Kurvendiskussion',
					bm_gap: 'sehr hoch',
					estimated_hours: 18,
					tags: ['passerelle2027', 'mathematik', 'analysis'],
					body_markdown: sampleChapterMd,
					toc: [],
					objectives: [
						{
							id: 'obj-1',
							stable_key: 'k1',
							section_heading: 'Lernziele',
							text: 'Differentialquotient anschaulich & formal definieren',
							checked: true
						},
						{
							id: 'obj-2',
							stable_key: 'k2',
							section_heading: 'Lernziele',
							text: 'Produkt-, Quotienten- und Kettenregel sicher anwenden',
							checked: false
						}
					],
					media_refs: [],
					outgoing_links: [],
					backlinks: [{ slug: '00_MOC_Mathematik', title: '00 MOC Mathematik', doc_type: 'moc' }],
					related_podcasts: [
						{
							slug: 'EP08_Mathematik_Analysis_Differential_und_Integral',
							episode_code: 'EP08',
							title: 'Analysis – Ableiten & Integrieren'
						}
					],
					progress: {
						status: 'in_arbeit',
						scroll_pct: 42,
						last_opened_at: null,
						completed_at: null
					},
					note: { body_markdown: 'Kettenregel: aussen × innen!', updated_at: null },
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
				json: [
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
			});
		}
		if (url.pathname === '/api/podcasts') {
			return route.fulfill({
				json: [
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
						progress: null
					}
				]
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
});

test('UX overhaul: cockpit dashboard, dark editorial plates, clean Studio, labs, podcasts, probetests, CSRF & XSS', async ({
	page
}, testInfo) => {
	const mutationHeaders: Record<string, string>[] = [];
	const consoleErrors: string[] = [];
	page.on('pageerror', (err) => consoleErrors.push(err.message));

	await installApiMocks(page, mutationHeaders);
	const mode = testInfo.project.name;

	// 1. Dashboard Cockpit (Light & Dark)
	await page.goto('/');
	await setTheme(page, 'light');
	await expect(page.getByRole('heading', { name: 'Atelier-Übersicht' })).toBeVisible();
	await expect(page.getByText('Dein nächster Schritt')).toBeVisible();
	await expect(page.getByText('3D- & Simulations-Atelier')).toBeVisible();

	const overflowLight = await page.evaluate(
		() => document.documentElement.scrollWidth > window.innerWidth + 1
	);
	expect(overflowLight).toBe(false);
	await page.screenshot({ path: `${SCREENSHOT_DIR}/${mode}-dashboard-light.png` });

	// Verify Bestehensnorm modal opens cleanly
	await page.getByRole('button', { name: /Bestehensnorm/i }).click();
	await expect(page.getByRole('dialog', { name: 'Bestehensnorm-Simulator' })).toBeVisible();
	await page.keyboard.press('Escape');

	// Verify CSRF header on milestone toggle
	await page.getByLabel(/Grundlagenphase abgeschlossen/i).click();
	expect(mutationHeaders.some((h) => h['x-requested-with'] === 'passerelle-web')).toBe(true);

	// Zero auth tokens in localStorage
	const localKeys = await page.evaluate(() => Object.keys(localStorage));
	expect(localKeys.every((k) => !/token|jwt|session|secret/i.test(k))).toBe(true);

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

	// 3. Learning Studio (clean title without leading "03 ", zero orphan "Einführung", unclipped 4 tabs)
	await setTheme(page, 'light');
	await page.goto('/kapitel/03_Differentialrechnung_und_Kurvendiskussion');
	await expect(
		page.getByRole('heading', { name: 'Differentialrechnung und Kurvendiskussion', exact: true })
	).toBeVisible();
	await expect(page.getByText('Kapitel 03 · Mathematik')).toBeVisible();
	expect(await page.locator('.katex-error').count()).toBe(0);
	expect(await page.locator('.katex').count()).toBeGreaterThanOrEqual(1);
	await page.screenshot({ path: `${SCREENSHOT_DIR}/${mode}-studio-light.png` });

	await setTheme(page, 'dark');
	await page.screenshot({ path: `${SCREENSHOT_DIR}/${mode}-studio-dark.png` });

	// Switch to Üben & Recall tab
	await setTheme(page, 'light');
	await page.getByRole('tab').nth(2).click();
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

	await setTheme(page, 'dark');
	await page.screenshot({ path: `${SCREENSHOT_DIR}/${mode}-labore-dark.png` });

	// 5. Podcasts (clean titles)
	await setTheme(page, 'light');
	await page.goto('/podcasts');
	await expect(page.getByRole('heading', { name: 'Lernpodcasts' })).toBeVisible();
	await page.screenshot({ path: `${SCREENSHOT_DIR}/${mode}-podcasts-light.png` });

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

	// 8. Search OpenSearch engine badge & safe <mark> snippet rendering
	await page.goto('/suche?q=Kettenregel');
	await expect(page.getByText('OpenSearch · Fuzzy')).toBeVisible();
	await expect(page.locator('.search-snippet mark').first()).toHaveText('Kettenregel');
	const xssSearch = await page.evaluate(() =>
		Boolean((window as unknown as { __xssSearch?: number }).__xssSearch)
	);
	expect(xssSearch).toBe(false);

	expect(consoleErrors).toEqual([]);
});
