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
	const cspErrors: string[] = [];
	page.on('pageerror', (err) => consoleErrors.push(err.message));
	page.on('console', (msg) => {
		if (msg.type() === 'error') {
			const text = msg.text();
			if (/content security policy|refused to load/i.test(text)) cspErrors.push(text);
			if (/file:\/\/|not allowed to load local resource/i.test(text)) consoleErrors.push(text);
		}
	});

	await installApiMocks(page, mutationHeaders);
	const mode = testInfo.project.name;

	// 1. Dashboard Cockpit (Guided Coach Hero + Gamification Strip + Heatmap + Achievements)
	await page.goto('/');
	await setTheme(page, 'light');
	await expect(page.getByRole('heading', { name: 'Atelier-Übersicht' })).toBeVisible();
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
	for (let i = 0; i < 12; i++) {
		await page.keyboard.press('Tab');
		const inside = await page.evaluate(
			() =>
				!!document.activeElement?.closest('[role="dialog"][aria-label="Bestehensnorm-Simulator"]')
		);
		expect(inside).toBe(true);
	}
	await page.keyboard.press('Escape');
	await expect(normDialog).toHaveCount(0);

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
	await expect(page.getByRole('heading', { name: 'Unendlicher Drill-Generator' })).toBeVisible();
	expect(await page.locator('.katex-error').count()).toBe(0);
	await page.screenshot({ path: `${SCREENSHOT_DIR}/${mode}-ueben-light.png` });
	await page.getByRole('tab', { name: /Stammbaumanalyse/i }).click();
	await expect(page.locator('svg[aria-label*="Stammbaum"]')).toBeVisible();
	await page.screenshot({ path: `${SCREENSHOT_DIR}/${mode}-ueben-stammbaum-light.png` });
	await page.getByRole('tab', { name: /IUPAC/i }).click();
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
	await expect(page.locator('.search-snippet mark')).toHaveCount(2);

	// 9. Command palette: focus trap, current chapter count copy, Escape close
	await page.goto('/');
	await expect(page.getByRole('heading', { name: 'Atelier-Übersicht' })).toBeVisible();
	await page.keyboard.press('Control+k');
	const palette = page.getByRole('dialog', { name: 'Schnellsuche' });
	await expect(palette).toBeVisible();
	await expect(palette.getByText('Fächer & Kapitel (69)')).toBeVisible();
	for (let i = 0; i < 12; i++) {
		await page.keyboard.press('Tab');
		const inside = await page.evaluate(
			() => !!document.activeElement?.closest('[role="dialog"][aria-label="Schnellsuche"]')
		);
		expect(inside).toBe(true);
	}
	await page.keyboard.press('Escape');
	await expect(palette).toHaveCount(0);

	// 10. Mobile 390px: every non-prose interactive control meets the 44×44px touch floor
	if (mode === 'mobile') {
		for (const route of [
			'/',
			'/kapitel/03_Differentialrechnung_und_Kurvendiskussion',
			'/zeitplan',
			'/podcasts',
			'/labore?lab=cell-3d'
		]) {
			await page.goto(route);
			await page.waitForTimeout(route.includes('/labore') ? 1000 : 500);
			const small = await page.evaluate(() => {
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
			expect(small, `touch-target violations on ${route}: ${JSON.stringify(small)}`).toEqual([]);
		}
	}

	expect(consoleErrors).toEqual([]);
	expect(cspErrors).toEqual([]);
});
