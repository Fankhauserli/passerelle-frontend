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
	roles: ['student', 'admin']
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
		},
		{
			id: 'm5',
			milestone_key: 'm5',
			title: 'Alle 5 Probetests unter Zeitdruck ausgewertet',
			target_label: 'Juni 2027',
			due_date: '2027-06-30',
			completed: false
		},
		{
			id: 'm6',
			milestone_key: 'm6',
			title: 'Mündliche Simulationen (DE, EN, MA)',
			target_label: 'Juli 2027',
			due_date: '2027-07-31',
			completed: false
		},
		{
			id: 'm7',
			milestone_key: 'm7',
			title: 'Schriftliche Prüfungen Passerelle',
			target_label: '09.–13.08.2027',
			due_date: '2027-08-13',
			completed: false
		},
		{
			id: 'm8',
			milestone_key: 'm8',
			title: 'Mündliche Prüfungen Passerelle',
			target_label: '28.08.–04.09.2027',
			due_date: '2027-09-04',
			completed: false
		}
	]
};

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
		if (url.pathname.startsWith('/api/study/milestones/')) {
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

test('dashboard, Learning Studio (4 tabs, KaTeX), /faecher, /labore, CSRF & XSS safety', async ({
	page
}, testInfo) => {
	const mutationHeaders: Record<string, string>[] = [];
	const consoleErrors: string[] = [];
	page.on('pageerror', (err) => consoleErrors.push(err.message));

	await installApiMocks(page, mutationHeaders);
	const mode = testInfo.project.name;

	// 1. Dashboard Light & Dark
	await page.goto('/');
	await page.evaluate(() => {
		localStorage.setItem('passerelle-theme', 'light');
		document.documentElement.dataset.theme = 'light';
	});
	await expect(page.getByRole('heading', { name: 'Atelier-Übersicht' })).toBeVisible();
	await expect(page.getByText('Bestanden')).toBeVisible();

	const overflowLight = await page.evaluate(
		() => document.documentElement.scrollWidth > window.innerWidth + 1
	);
	expect(overflowLight).toBe(false);

	await page.screenshot({ path: `${SCREENSHOT_DIR}/${mode}-dashboard-light.png` });

	// Verify CSRF header on milestone toggle
	await page.getByLabel(/Grundlagenphase abgeschlossen/i).click();
	expect(mutationHeaders.some((h) => h['x-requested-with'] === 'passerelle-web')).toBe(true);

	// Verify zero auth tokens in localStorage
	const localKeys = await page.evaluate(() => Object.keys(localStorage));
	expect(localKeys.every((k) => !/token|jwt|session|secret/i.test(k))).toBe(true);

	await page.evaluate(() => {
		localStorage.setItem('passerelle-theme', 'dark');
		document.documentElement.dataset.theme = 'dark';
		window.scrollTo(0, 0);
	});
	await page.waitForTimeout(300);
	await page.screenshot({ path: `${SCREENSHOT_DIR}/${mode}-dashboard-dark.png` });

	// 2. Subjects gallery with bespoke editorial plates
	await page.evaluate(() => {
		localStorage.setItem('passerelle-theme', 'light');
		document.documentElement.dataset.theme = 'light';
	});
	await page.goto('/faecher');
	await expect(page.getByRole('heading', { name: 'Fächer & Lernmodule' })).toBeVisible();
	await page.waitForLoadState('networkidle');
	await page.screenshot({ path: `${SCREENSHOT_DIR}/${mode}-faecher-light.png` });

	// 3. Learning Studio 4-tab chapter reader
	await page.goto('/kapitel/03_Differentialrechnung_und_Kurvendiskussion');
	await expect(
		page.getByRole('heading', { name: '03 Differentialrechnung und Kurvendiskussion' })
	).toBeVisible();
	await expect(page.getByRole('tab', { name: /Lernmodul/i })).toBeVisible();
	await expect(page.getByRole('tab', { name: /3D & Labor/i })).toBeVisible();
	await expect(page.getByRole('tab', { name: /Üben & Recall/i })).toBeVisible();
	await expect(page.getByRole('tab', { name: /Lernziele & Notizen/i })).toBeVisible();
	expect(await page.locator('.katex-error').count()).toBe(0);
	expect(await page.locator('.katex').count()).toBeGreaterThan(5);
	await page.screenshot({ path: `${SCREENSHOT_DIR}/${mode}-studio-light.png` });

	// Switch to Üben & Recall tab and reveal Musterlösung
	await page.getByRole('tab', { name: /Üben & Recall/i }).click();
	const revealBtn = page.getByRole('button', { name: /Musterlösung anzeigen/i }).first();
	if ((await revealBtn.count()) > 0) {
		await revealBtn.click();
		await expect(page.getByText('Musterlösung', { exact: true }).first()).toBeVisible();
	}

	// 4. Interactive Labs Showcase
	await page.goto('/labore');
	await expect(
		page.getByRole('heading', { name: /Interaktive 3D- & Simulations-Labore/i })
	).toBeVisible();
	// Launch an interactive 3D lab (DNA-Doppelhelix or Vektorgeometrie)
	await page.getByRole('button', { name: 'Starten' }).first().click();
	await page.waitForTimeout(400);
	await page.screenshot({ path: `${SCREENSHOT_DIR}/${mode}-labore-light.png` });

	// 5. XSS check in SM-2 flashcard
	await page.goto('/werkzeuge?tab=karten');
	await expect(page.getByText('Kettenregel')).toBeVisible();
	const xssTriggered = await page.evaluate(() =>
		Boolean((window as unknown as { __xss?: number }).__xss)
	);
	expect(xssTriggered).toBe(false);

	// 6. Search OpenSearch engine badge & safe <mark> snippet rendering
	await page.goto('/suche?q=Kettenregel');
	await expect(page.getByText('OpenSearch · Fuzzy')).toBeVisible();
	await expect(page.locator('.search-snippet mark').first()).toHaveText('Kettenregel');
	const xssSearch = await page.evaluate(() =>
		Boolean((window as unknown as { __xssSearch?: number }).__xssSearch)
	);
	expect(xssSearch).toBe(false);

	expect(consoleErrors).toEqual([]);
});
