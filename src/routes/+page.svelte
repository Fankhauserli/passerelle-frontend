<script lang="ts">
	import {
		Activity,
		ArrowRight,
		Box,
		Calculator,
		Calendar,
		Check,
		Headphones,
		Layers,
		Pause,
		Play,
		X
	} from '@lucide/svelte';
	import { api } from '$lib/api/endpoints';
	import { PRUEFUNGSBEREICHE } from '$lib/domain/subjects';
	import { cleanChapterTitle, cleanPodcastTitle } from '$lib/domain/format';
	import { daysUntil, formatDuration } from '$lib/domain/countdown';
	import { formatGrade } from '$lib/domain/grades';
	import {
		formatProbetestTitle,
		hasAnyProbetestAttempts,
		selectNextProbetest
	} from '$lib/domain/probetests';
	import { inferLabIdsForChapter } from '$lib/markdown/studio-parser';
	import type { DashboardResponse, Milestone, ProbetestSummary, SubjectSummary } from '$lib/types';
	import SubjectMark from '$lib/components/SubjectMark.svelte';
	import ProgressBar from '$lib/components/ProgressBar.svelte';
	import BestehensnormWidget from '$lib/components/BestehensnormWidget.svelte';
	import ErrorState from '$lib/components/ErrorState.svelte';
	import FocusTimer from '$lib/components/FocusTimer.svelte';
	import GamificationStrip from '$lib/components/GamificationStrip.svelte';
	import ConsistencyHeatmap from '$lib/components/ConsistencyHeatmap.svelte';
	import AchievementsGallery from '$lib/components/AchievementsGallery.svelte';
	import GuidedOnboardingModal from '$lib/components/GuidedOnboardingModal.svelte';
	import SprintDrillModal from '$lib/components/SprintDrillModal.svelte';
	import { gamificationStore } from '$lib/stores/gamification.svelte';
	import { playerStore } from '$lib/stores/player.svelte';
	import { uiStore } from '$lib/stores/ui.svelte';
	import { focusTrap } from '$lib/utils/focus-trap';

	interface EtappeNextChapter {
		slug: string;
		number: string | null;
		title: string;
	}

	interface EtappeView {
		slug: string;
		name: string;
		order: number;
		gap: string;
		weightPct: number;
		mastered: number;
		total: number;
		pct: number;
		hoursRemaining: number;
		inProgress: number;
		next: EtappeNextChapter | null;
		allDone: boolean;
	}

	interface NextStepView {
		label: string;
		title: string;
		meta: string;
		href: string;
		etappe: EtappeView | null;
		xp: number | null;
	}

	let data = $state<DashboardResponse | null>(null);
	let subjectList = $state<SubjectSummary[]>([]);
	let probetests = $state<ProbetestSummary[] | null>(null);
	let loading = $state(true);
	let errorMsg = $state<string | null>(null);
	let normModalOpen = $state(false);

	const spotlightLabs: Array<{
		id: string;
		title: string;
		subject: string;
		kind: '3d' | '2d';
		tagline: string;
	}> = [
		{
			id: 'vec3d',
			title: 'Vektorgeometrie',
			subject: 'mathematik',
			kind: '3d',
			tagline: 'Kreuzprodukt, Winkel & Ebene E'
		},
		{
			id: 'vsepr-3d',
			title: 'VSEPR-Moleküle',
			subject: 'chemie',
			kind: '3d',
			tagline: 'CH₄, H₂O, NH₃, CO₂ & Dipol'
		},
		{
			id: 'dna-3d',
			title: 'DNA-Doppelhelix',
			subject: 'biologie',
			kind: '3d',
			tagline: 'Basenpaare & Transkription'
		},
		{
			id: 'cell-3d',
			title: 'Tier- & Pflanzenzelle',
			subject: 'biologie',
			kind: '3d',
			tagline: 'Anklickbare Organellen'
		},
		{
			id: 'globe-3d',
			title: 'Erdglobus & China 2027',
			subject: 'geografie',
			kind: '3d',
			tagline: 'Tektonik, Wind & Fokusländer'
		},
		{
			id: 'calculus-plot',
			title: 'Kurvendiskussion',
			subject: 'mathematik',
			kind: '2d',
			tagline: "f, f', f'' & Integralfläche"
		}
	];

	const MONTHS_SHORT = [
		'JAN',
		'FEB',
		'MÄR',
		'APR',
		'MAI',
		'JUN',
		'JUL',
		'AUG',
		'SEP',
		'OKT',
		'NOV',
		'DEZ'
	];

	const NUMBER_WORDS: Record<number, string> = {
		0: 'null',
		1: 'ein',
		2: 'zwei',
		3: 'drei',
		4: 'vier',
		5: 'fünf',
		6: 'sechs',
		7: 'sieben',
		8: 'acht',
		9: 'neun',
		10: 'zehn',
		11: 'elf',
		12: 'zwölf'
	};

	function pad2(n: number): string {
		return String(n).padStart(2, '0');
	}

	function numberWord(n: number): string {
		return NUMBER_WORDS[n] ?? String(n);
	}

	function capitalize(word: string): string {
		return word.charAt(0).toUpperCase() + word.slice(1);
	}

	function formatDateLong(date: Date): string {
		try {
			return new Intl.DateTimeFormat('de-CH', {
				weekday: 'long',
				day: 'numeric',
				month: 'long'
			}).format(date);
		} catch {
			return '';
		}
	}

	function isoParts(iso: string): { day: string; month: string; year: string } {
		const [year, month, day] = iso.split('-');
		return {
			day: day ?? '',
			month: MONTHS_SHORT[Number(month) - 1] ?? '',
			year: year ?? ''
		};
	}

	function formatExamRange(start: string, end: string): string {
		const a = isoParts(start);
		const b = isoParts(end);
		if (!a.day || !b.day) return '';
		if (a.month === b.month && a.year === b.year) {
			return `${a.day}.–${b.day}. ${a.month} ${a.year}`;
		}
		return `${a.day}. ${a.month} ${a.year} – ${b.day}. ${b.month} ${b.year}`;
	}

	function formatExamDate(iso: string): string {
		const p = isoParts(iso);
		return p.day ? `${p.day}. ${p.month} ${p.year}` : '';
	}

	function buildNextChapter(chapters: SubjectSummary['chapters']): EtappeNextChapter | null {
		const ch =
			chapters.find((c) => c.status === 'in_arbeit') ??
			chapters.find((c) => c.status !== 'gemeistert') ??
			null;
		if (!ch) return null;
		const cleaned = cleanChapterTitle(ch.title, ch.slug);
		const number = ch.chapter_number ? pad2(ch.chapter_number) : (cleaned.number ?? null);
		return {
			slug: ch.slug,
			number,
			title: cleaned.title || ch.title
		};
	}

	function subjectSlugForHref(href: string): string | null {
		const chapterMatch = /^\/kapitel\/([^/?#]+)/.exec(href);
		if (chapterMatch) {
			const slug = decodeURIComponent(chapterMatch[1]);
			const found = subjectList.find((s) => s.chapters?.some((c) => c.slug === slug));
			return found?.slug ?? null;
		}
		const subjectMatch = /^\/faecher\/([^/?#]+)/.exec(href);
		if (subjectMatch) return decodeURIComponent(subjectMatch[1]);
		return null;
	}

	const etappen = $derived.by((): EtappeView[] => {
		if (!data) return [];
		const dashBySlug = new Map(data.subjects.map((s) => [s.slug, s]));
		const sorted = [...subjectList].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));

		if (sorted.length > 0) {
			return sorted.map((subject, idx) => {
				const dash = dashBySlug.get(subject.slug);
				const chapters = Array.isArray(subject.chapters) ? subject.chapters : [];
				const total = chapters.length || dash?.chapters_total || 0;
				const mastered = chapters.length
					? chapters.filter((c) => c.status === 'gemeistert').length
					: (dash?.chapters_mastered ?? 0);
				const inProgress = dash
					? dash.chapters_in_progress
					: chapters.filter((c) => c.status === 'in_arbeit').length;
				const hoursRemaining = dash
					? Math.round(dash.hours_remaining)
					: Math.round(chapters.reduce((acc, c) => acc + (c.estimated_hours ?? 0), 0));
				return {
					slug: subject.slug,
					name: subject.name,
					order: idx + 1,
					gap: dash?.bm_gap_summary ?? subject.bm_gap_summary,
					weightPct: dash?.tals_weight_pct ?? subject.tals_weight_pct,
					mastered,
					total,
					pct:
						total > 0 ? Math.round((mastered / total) * 100) : Math.round(dash?.progress_pct ?? 0),
					hoursRemaining,
					inProgress,
					next: buildNextChapter(chapters),
					allDone: total > 0 && mastered >= total
				};
			});
		}

		return data.subjects.map((subject, idx) => ({
			slug: subject.slug,
			name: subject.name,
			order: idx + 1,
			gap: subject.bm_gap_summary,
			weightPct: subject.tals_weight_pct,
			mastered: subject.chapters_mastered,
			total: subject.chapters_total,
			pct: Math.round(subject.progress_pct),
			hoursRemaining: Math.round(subject.hours_remaining),
			inProgress: subject.chapters_in_progress,
			next: null,
			allDone: subject.chapters_total > 0 && subject.chapters_mastered >= subject.chapters_total
		}));
	});

	const resumeChapter = $derived.by(() => {
		const cr = data?.continue_reading;
		if (!cr) return null;
		const clean = cleanChapterTitle(cr.title, cr.slug);
		const subject = subjectList.find((s) => s.slug === cr.subject_slug);
		const chapter = subject?.chapters.find((c) => c.slug === cr.slug);
		const etappe = etappen.find((e) => e.slug === cr.subject_slug) ?? null;
		const number = chapter?.chapter_number ? pad2(chapter.chapter_number) : (clean.number ?? null);
		return {
			...cr,
			...clean,
			number,
			etappe,
			labId: inferLabIdsForChapter(cr.slug)[0] ?? null
		};
	});

	const resumePodcast = $derived.by(() => {
		const cl = data?.continue_listening;
		if (!cl) return null;
		const cleaned = cleanPodcastTitle(cl.episode_code, cl.title);
		return {
			...cl,
			cleanCode: cleaned.code,
			cleanTitle: cleaned.title
		};
	});

	const isResumePodcastPlaying = $derived(
		resumePodcast !== null && playerStore.track?.slug === resumePodcast.slug && playerStore.playing
	);

	const currentEtappe = $derived.by((): EtappeView | null => {
		if (etappen.length === 0) return null;
		const guidedStep = gamificationStore.guided?.steps.find((s) => !s.completed);
		const guidedSubject = guidedStep ? subjectSlugForHref(guidedStep.href) : null;
		if (guidedSubject) {
			const hit = etappen.find((e) => e.slug === guidedSubject);
			if (hit && !hit.allDone) return hit;
		}
		const resumeSlug = data?.continue_reading?.subject_slug;
		if (resumeSlug) {
			const hit = etappen.find((e) => e.slug === resumeSlug);
			if (hit && !hit.allDone) return hit;
		}
		return etappen.find((e) => e.inProgress > 0) ?? etappen.find((e) => !e.allDone) ?? etappen[0];
	});

	const activeGuidedStep = $derived(
		gamificationStore.guided?.steps.find((s) => !s.completed) ?? null
	);

	const currentGuidedIdx = $derived(
		gamificationStore.guided?.steps.findIndex((s) => !s.completed) ?? -1
	);

	const guidedSteps = $derived(gamificationStore.guided?.steps ?? []);

	const nextStep = $derived.by((): NextStepView | null => {
		const step = activeGuidedStep;
		if (step) {
			const matchedEtappe = etappen.find((e) => e.slug === subjectSlugForHref(step.href)) ?? null;
			const etappe = matchedEtappe ?? currentEtappe;
			const meta: string[] = [];
			const chapterSlug = /^\/kapitel\/([^/?#]+)/.exec(step.href)?.[1];
			if (chapterSlug) {
				const slug = decodeURIComponent(chapterSlug);
				const subject = subjectList.find((s) => s.chapters?.some((c) => c.slug === slug));
				const chapter = subject?.chapters.find((c) => c.slug === slug);
				const et = subject ? etappen.find((e) => e.slug === subject.slug) : null;
				if (chapter && et && et.total > 0) {
					const num =
						chapter.chapter_number ??
						Number(cleanChapterTitle(chapter.title, chapter.slug).number ?? 0);
					if (num > 0) meta.push(`Kapitel ${num} von ${et.total}`);
				}
			}
			meta.push(`${step.duration_min} Min`);
			if (step.xp_reward > 0) meta.push(`+ ${step.xp_reward} XP`);
			const stepLabel = matchedEtappe
				? `NÄCHSTER SCHRITT · ETAPPE ${pad2(matchedEtappe.order)} · ${matchedEtappe.name.toUpperCase()}`
				: step.kind === 'flashcards'
					? 'NÄCHSTER SCHRITT · WIEDERHOLEN'
					: step.kind === 'probetest'
						? 'NÄCHSTER SCHRITT · PRÜFEN'
						: 'NÄCHSTER SCHRITT';
			return {
				label: stepLabel,
				title: cleanChapterTitle(step.title).title || step.title,
				meta: meta.join(' · '),
				href: step.href,
				etappe,
				xp: step.xp_reward
			};
		}

		if (resumeChapter) {
			const etappe = resumeChapter.etappe ?? currentEtappe;
			const meta: string[] = [];
			if (resumeChapter.number && etappe && etappe.total > 0) {
				meta.push(`Kapitel ${Number(resumeChapter.number)} von ${etappe.total}`);
			}
			meta.push(`Zuletzt bei ${Math.round(resumeChapter.scroll_pct)} %`);
			return {
				label: etappe
					? `NÄCHSTER SCHRITT · ETAPPE ${pad2(etappe.order)} · ${etappe.name.toUpperCase()}`
					: 'NÄCHSTER SCHRITT',
				title: resumeChapter.title,
				meta: meta.join(' · '),
				href: `/kapitel/${encodeURIComponent(resumeChapter.slug)}`,
				etappe,
				xp: null
			};
		}

		if (currentEtappe) {
			return {
				label: `NÄCHSTER SCHRITT · ETAPPE ${pad2(currentEtappe.order)} · ${currentEtappe.name.toUpperCase()}`,
				title: `Starte mit ${currentEtappe.name}`,
				meta: `${currentEtappe.mastered} von ${currentEtappe.total} Kapiteln`,
				href: currentEtappe.next
					? `/kapitel/${encodeURIComponent(currentEtappe.next.slug)}`
					: `/faecher/${currentEtappe.slug}`,
				etappe: currentEtappe,
				xp: null
			};
		}

		return null;
	});

	const nextProbetest = $derived(
		probetests && probetests.length > 0 ? selectNextProbetest(probetests) : null
	);
	const nextProbetestLabel = $derived.by(() => {
		if (probetests === null || probetests.length === 0) return 'Zu den Probetests';
		if (!nextProbetest) return 'Alle Prüfungssteine bestanden';
		return formatProbetestTitle(nextProbetest);
	});
	const hasProbetestAttempts = $derived(
		probetests !== null && probetests.length > 0 ? hasAnyProbetestAttempts(probetests) : false
	);

	const chaptersTotal = $derived(
		data?.totals.chapters_total || etappen.reduce((acc, e) => acc + e.total, 0)
	);
	const chaptersMastered = $derived(data?.totals.chapters_mastered ?? 0);
	const overallPct = $derived(
		chaptersTotal > 0 ? Math.min(100, Math.round((chaptersMastered / chaptersTotal) * 100)) : 0
	);
	const daysToExam = $derived(data ? Math.max(0, daysUntil(data.exam_dates.written_start)) : 0);
	const todayLabel = $derived(formatDateLong(new Date()));
	const etappenWord = $derived(
		`${capitalize(numberWord(etappen.length))} ${etappen.length === 1 ? 'Etappe' : 'Etappen'}`
	);
	const pruefungenWord = $derived(
		`${capitalize(numberWord(PRUEFUNGSBEREICHE.length))} ${
			PRUEFUNGSBEREICHE.length === 1 ? 'Prüfungsstein' : 'Prüfungssteine'
		}`
	);
	const writtenRange = $derived(
		data ? formatExamRange(data.exam_dates.written_start, data.exam_dates.written_end) : ''
	);
	const oralDate = $derived(data ? formatExamDate(data.exam_dates.oral_start) : '');

	async function load() {
		loading = true;
		errorMsg = null;
		try {
			const [dash, subs, exams] = await Promise.all([
				api.dashboard(),
				api.subjects().catch(() => [] as SubjectSummary[]),
				api.probetests().catch(() => null as ProbetestSummary[] | null)
			]);
			data = dash;
			subjectList = Array.isArray(subs) ? subs : [];
			probetests = Array.isArray(exams) ? exams : null;
			void gamificationStore.load(dash);
		} catch (err) {
			errorMsg = err instanceof Error ? err.message : 'Dashboard konnte nicht geladen werden.';
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		void load();
	});

	async function toggleMilestone(m: Milestone) {
		if (!data) return;
		const nextCompleted = !m.completed;
		data = {
			...data,
			milestones: data.milestones.map((item) =>
				item.id === m.id ? { ...item, completed: nextCompleted } : item
			)
		};
		try {
			await api.updateMilestone(m.id, { completed: nextCompleted });
		} catch {
			data = {
				...data,
				milestones: data.milestones.map((item) =>
					item.id === m.id ? { ...item, completed: m.completed } : item
				)
			};
			uiStore.toast('Meilenstein konnte nicht gespeichert werden.', 'error');
		}
	}

	function toggleResumePodcast() {
		if (!resumePodcast) return;
		if (playerStore.track?.slug === resumePodcast.slug) {
			playerStore.togglePlay();
			return;
		}
		void playerStore.loadAndPlay(
			{
				slug: resumePodcast.slug,
				episodeCode: resumePodcast.cleanCode,
				title: resumePodcast.cleanTitle,
				audioUrl: `/api/media/audio/${encodeURIComponent(resumePodcast.slug)}.mp3`
			},
			resumePodcast.position_seconds
		);
	}

	function handleEsc(e: KeyboardEvent) {
		if (e.key === 'Escape' && normModalOpen) normModalOpen = false;
	}
</script>

<svelte:window onkeydown={handleEsc} />

{#if loading}
	<div class="faden-page">
		<div class="sr-only" role="status">Dein Faden wird geladen…</div>
		<div class="spread loading-spread" aria-hidden="true">
			<div class="left">
				<div class="sk sk-short"></div>
				<div class="sk sk-title"></div>
				<div class="sk sk-title sk-title-2"></div>
				<div class="sk sk-lede"></div>
				<div class="sk sk-block"></div>
				<div class="sk sk-rows"></div>
			</div>
			<div class="faden-col">
				<div class="sk sk-short"></div>
				<div class="sk sk-heading"></div>
				<div class="sk sk-sub"></div>
				{#each [1, 2, 3, 4, 5, 6] as n (n)}
					<div class="sk sk-row"></div>
				{/each}
			</div>
		</div>
	</div>
{:else if errorMsg}
	<div class="faden-error">
		<ErrorState message={errorMsg} onRetry={load} />
	</div>
{:else if data}
	<div class="faden-page">
		<div class="spread">
			<section class="left" aria-labelledby="faden-title">
				<p class="dateline">
					{todayLabel}{#if todayLabel}
						·
					{/if}<b>{daysToExam} {daysToExam === 1 ? 'Tag' : 'Tage'} bis zur Prüfung</b>
				</p>
				<h1 id="faden-title" class="faden-title">
					Dein <em>Faden<span class="title-dot">.</span></em>
				</h1>
				<p class="lede">
					Ein Weg durch {chaptersTotal} Kapitel, {numberWord(etappen.length)} Etappen und
					{numberWord(PRUEFUNGSBEREICHE.length)} Prüfungen. Alles baut aufeinander auf — du folgst nur
					dem nächsten Schritt.
				</p>

				{#if nextStep}
					<div class="next">
						<p class="next-lab">{nextStep.label}</p>
						<h2 class="next-title">{nextStep.title}</h2>
						{#if nextStep.meta}
							<p class="next-meta">{nextStep.meta}</p>
						{/if}
						<div class="next-actions">
							<a href={nextStep.href} class="btn btn-primary">
								Weiterlernen <span class="btn-arrow" aria-hidden="true">→</span>
							</a>
							<SprintDrillModal />
							{#if nextStep.etappe}
								<a class="next-ghost" href={`/faecher/${nextStep.etappe.slug}`}>Etappe ansehen</a>
							{/if}
						</div>
					</div>
				{/if}

				{#if guidedSteps.length > 0}
					<div class="today">
						<div class="today-head">
							<p class="today-lab">HEUTE AUF DEM FADEN</p>
							<button
								type="button"
								class="plan-link"
								onclick={() => (gamificationStore.onboardingOpen = true)}
							>
								Plan anpassen
							</button>
						</div>
						<ol class="tlist">
							{#each guidedSteps as step, idx (step.id)}
								{@const isCurrent = !step.completed && idx === currentGuidedIdx}
								{@const status = step.completed
									? 'ERLEDIGT'
									: isCurrent
										? `JETZT · ${step.duration_min} MIN`
										: `DANACH · ${step.duration_min} MIN`}
								<li>
									<a
										href={step.href}
										class="trow"
										class:done={step.completed}
										class:now={isCurrent}
										title={step.subtitle}
									>
										<span class="t">{cleanChapterTitle(step.title).title || step.title}</span>
										<span class="s">{status}</span>
									</a>
								</li>
							{/each}
						</ol>
					</div>
				{/if}

				<div class="quick-links">
					{#if resumeChapter}
						<a href={`/kapitel/${encodeURIComponent(resumeChapter.slug)}`} class="quick-link">
							<SubjectMark slug={resumeChapter.subject_slug} size="xs" />
							<span>
								Zuletzt: <strong>{resumeChapter.title}</strong>
								({Math.round(resumeChapter.scroll_pct)}%)
							</span>
						</a>
						{#if resumeChapter.labId}
							<a href={`/labore?lab=${encodeURIComponent(resumeChapter.labId)}`} class="quick-link">
								<Box size={12} strokeWidth={1.8} /> 3D-Labor
							</a>
						{/if}
					{/if}
					<a href="/ueben" class="quick-link">Drill-Generator</a>
					<a href="/probetests/muendlich" class="quick-link">Mündlich</a>
					<a href="/werkzeuge?tab=karten" class="quick-link">
						<Layers size={12} strokeWidth={1.7} />
						{data.totals.flashcards_due} Karten fällig
					</a>
				</div>

				<div class="left-foot">
					<p>
						<b>{chaptersMastered} von {chaptersTotal}</b> Kapiteln gemeistert ·
						<b class="xp-inline">{overallPct} %</b> des Fadens
					</p>
					<p>
						Nächster Prüfungsstein:
						<a href="/probetests" class="foot-link">
							<b>{nextProbetestLabel}</b>
						</a>
					</p>
					<div class="left-tools">
						<button type="button" class="norm-btn" onclick={() => (normModalOpen = true)}>
							<Calculator size={13} strokeWidth={1.8} />
							<span>
								Bestehensnorm:
								{#if hasProbetestAttempts}
									<b>{formatGrade(data.bestehensnorm.sum)} Pkt</b> ·
									{data.bestehensnorm.passed ? 'Bestanden' : 'Offen'}
								{:else}
									<b>Noch offen</b>
								{/if}
							</span>
							<span class="norm-more">Simulieren</span>
						</button>
						<div class="mobile-timer">
							<FocusTimer align="left" />
						</div>
					</div>
				</div>
			</section>

			<section class="faden-col" aria-labelledby="journey-title">
				<div class="fhead">
					<span class="l">DER FADEN</span>
					<span class="r">
						{etappen.length} ETAPPEN · {chaptersTotal} KAPITEL · {PRUEFUNGSBEREICHE.length}
						PRÜFUNGEN
					</span>
				</div>
				<h2 id="journey-title" class="journey-title">{etappenWord}, <em>ein</em> Weg.</h2>
				<p class="fsub">Vom ersten Kapitel bis zur Prüfung — jeder Schritt hängt am vorigen.</p>

				<ol class="journey">
					{#each etappen as et (et.slug)}
						{@const isNow = currentEtappe?.slug === et.slug}
						{@const rowHref = et.next
							? `/kapitel/${encodeURIComponent(et.next.slug)}`
							: `/faecher/${et.slug}`}
						<li>
							<a
								href={rowHref}
								class="etappe"
								class:now={isNow}
								aria-current={isNow ? 'step' : undefined}
								title={`${et.gap} · ${Math.round(et.weightPct)} % Gewichtung`}
							>
								<span class="ek">
									ETAPPE {pad2(et.order)}{isNow ? ' · DU BIST HIER' : ''}
								</span>
								<span class="etappe-main">
									<span class="en-row">
										<SubjectMark slug={et.slug} motif size="sm" />
										<span class="en">{et.name}</span>
									</span>
									<span class="eprog">
										<b>{et.mastered}</b> von {et.total} Kapiteln
									</span>
								</span>
								<span class="enext">
									{#if et.next}
										weiter mit {et.next.number ? `${et.next.number} ` : ''}{et.next.title}
									{:else if et.allDone}
										Etappe abgeschlossen
									{:else}
										Etappe öffnen
									{/if}
								</span>
							</a>
						</li>
					{/each}
				</ol>

				<a href="/probetests" class="ziel" aria-label="Ziel Prüfung 2027 — zu den Probetests">
					<span class="ziel-main">
						<span class="zk">ZIEL · PRÜFUNG 2027</span>
						<span class="ziel-title">{pruefungenWord} bis zur Freiheit.</span>
					</span>
					<span class="ziel-meta">
						{#if writtenRange}
							<span><b>SCHRIFTLICH</b> {writtenRange}</span>
						{/if}
						{#if oralDate}
							<span><b>MÜNDLICH</b> AB {oralDate}</span>
						{/if}
					</span>
				</a>
			</section>
		</div>

		<section class="under-band fog-band" aria-labelledby="weiter-title">
			<div class="band-head">
				<div>
					<p class="band-kicker">WEITER · WERKSTATT, KLANG &amp; MEILENSTEINE</p>
					<h2 id="weiter-title" class="band-title">Was dich heute trägt.</h2>
				</div>
				<a href="/zeitplan" class="band-link">
					<Calendar size={14} strokeWidth={1.7} /> Zeitplan öffnen
				</a>
			</div>

			<div class="band-grid">
				<div class="band-col">
					<section class="podcast-panel" aria-labelledby="podcast-title">
						<div class="panel-head">
							<span class="panel-label">
								<Headphones size={13} strokeWidth={1.8} /> Weiterhören
							</span>
							{#if resumePodcast}
								<span class="font-data text-[11px] text-[var(--fg-secondary)]">
									{formatDuration(resumePodcast.position_seconds)}
									{#if resumePodcast.duration_seconds}
										/ {formatDuration(resumePodcast.duration_seconds)}
									{/if}
								</span>
							{/if}
						</div>
						{#if resumePodcast}
							<p class="podcast-code">{resumePodcast.cleanCode}</p>
							<h3 id="podcast-title" class="podcast-title">{resumePodcast.cleanTitle}</h3>
							<div class="mt-4">
								<ProgressBar
									value={resumePodcast.position_seconds}
									max={resumePodcast.duration_seconds || 1}
									height={3}
									color="var(--accent-2)"
									label="Podcast-Fortschritt"
								/>
							</div>
							<div class="mt-5 flex flex-wrap items-center gap-2">
								<button type="button" class="btn btn-primary text-xs" onclick={toggleResumePodcast}>
									{#if isResumePodcastPlaying}
										<Pause size={14} strokeWidth={2} /> Pausieren
									{:else}
										<Play size={14} strokeWidth={2} /> Anhören
									{/if}
								</button>
								<a
									href={`/podcasts/${encodeURIComponent(resumePodcast.slug)}`}
									class="btn btn-secondary text-xs"
								>
									Skript lesen
								</a>
							</div>
						{:else}
							<h3 id="podcast-title" class="podcast-title">Lernpodcasts für unterwegs</h3>
							<p class="mt-2 max-w-sm text-sm text-[var(--fg-secondary)]">
								Kompakte Folgen mit Lina &amp; Alex begleiten jede Etappe — hören, während du
								unterwegs bist.
							</p>
							<a href="/podcasts" class="btn btn-secondary mt-5 text-xs">Podcasts öffnen</a>
						{/if}
					</section>

					<section class="labs-panel" aria-labelledby="labs-title">
						<div class="section-head">
							<div>
								<p class="section-kicker">WERKSTATT · 3D &amp; SIMULATION</p>
								<h3 id="labs-title" class="section-title">Modelle zum Anfassen.</h3>
							</div>
							<a href="/labore" class="section-link">
								Alle Labore <ArrowRight size={13} strokeWidth={1.8} />
							</a>
						</div>
						<ul class="lab-list">
							{#each spotlightLabs as lab (lab.id)}
								<li>
									<a href={`/labore?lab=${encodeURIComponent(lab.id)}`} class="lab-row">
										<SubjectMark slug={lab.subject} motif size="sm" />
										<span class="lab-text">
											<span class="lab-title">{lab.title}</span>
											<span class="lab-tagline">{lab.tagline}</span>
										</span>
										<span class="lab-kind">
											{#if lab.kind === '3d'}
												<Box size={11} strokeWidth={1.8} /> 3D
											{:else}
												<Activity size={11} strokeWidth={1.8} /> 2D
											{/if}
										</span>
									</a>
								</li>
							{/each}
						</ul>
					</section>
				</div>

				<div class="band-col">
					<section aria-labelledby="milestones-title">
						<div class="section-head">
							<div>
								<p class="section-kicker">PLAN · HAUPTMEILENSTEINE</p>
								<h3 id="milestones-title" class="section-title">Die grossen Schritte.</h3>
							</div>
							<a href="/zeitplan" class="section-link">
								Zeitplan ansehen <ArrowRight size={13} strokeWidth={1.8} />
							</a>
						</div>
						<ul class="milestones">
							{#each data.milestones as m (m.id)}
								<li>
									<label class="milestone-row">
										<input
											type="checkbox"
											checked={m.completed}
											onchange={() => void toggleMilestone(m)}
											aria-label={m.title}
											class="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent)]"
										/>
										<span class="min-w-0 flex-1">
											<span
												class={`block text-sm leading-snug ${
													m.completed
														? 'text-[var(--fg-secondary)] line-through'
														: 'font-medium text-[var(--fg)]'
												}`}
											>
												{m.title}
											</span>
											{#if m.target_label}
												<span class="font-data mt-0.5 block text-[10px] text-[var(--fg-secondary)]">
													{m.target_label}
												</span>
											{/if}
										</span>
										{#if m.completed}
											<Check
												size={14}
												strokeWidth={2}
												class="mt-0.5 shrink-0 text-[var(--success)]"
											/>
										{/if}
									</label>
								</li>
							{/each}
						</ul>
					</section>

					<section class="stats-grid" aria-label="Dein Lernstand in Zahlen">
						<div class="stat">
							<p class="stat-label">Lernziele erledigt</p>
							<p class="stat-value">
								{data.totals.objectives_checked}
								<span>/ {data.totals.objectives_total}</span>
							</p>
							<div class="mt-2">
								<ProgressBar
									value={data.totals.objectives_checked}
									max={data.totals.objectives_total || 1}
									height={2}
									color="var(--accent-2)"
									label="Lernziele erledigt"
								/>
							</div>
						</div>
						<div class="stat">
							<p class="stat-label">Karteikarten &amp; Fehler</p>
							<p class="stat-value">
								{data.totals.flashcards_due}
								<span>fällig</span>
							</p>
							<p class="stat-meta">{data.totals.open_errors} offene Fehler</p>
						</div>
						<div class="stat">
							<p class="stat-label">Verbleibende Lernzeit</p>
							<p class="stat-value">
								{Math.round(data.totals.hours_remaining)}
								<span>h</span>
							</p>
							<p class="stat-meta">{data.totals.chapters_in_progress} Kapitel in Arbeit</p>
						</div>
						<div class="stat">
							<p class="stat-label">Podcasts gehört</p>
							<p class="stat-value">
								{data.totals.podcasts_completed}
								<span>/ {data.totals.podcasts_total}</span>
							</p>
							<p class="stat-meta">
								{Math.round(data.totals.hours_total)} h Gesamtumfang
							</p>
						</div>
					</section>
				</div>
			</div>
		</section>

		{#if gamificationStore.guided}
			<section class="under-band paper-band" aria-labelledby="gamification-title">
				<div class="band-head">
					<div>
						<p class="band-kicker">DEIN WEG IN ZAHLEN</p>
						<h2 id="gamification-title" class="band-title">Rhythmus, Serie, Abzeichen.</h2>
					</div>
					<p class="band-note">
						Stufe {gamificationStore.guided.gamification.level} ·
						{gamificationStore.guided.gamification.level_title}
					</p>
				</div>
				<GamificationStrip state={gamificationStore.guided.gamification} />
				<div class="game-grid">
					<ConsistencyHeatmap days={gamificationStore.guided.gamification.heatmap} />
					<AchievementsGallery achievements={gamificationStore.guided.gamification.achievements} />
				</div>
			</section>
		{/if}

		<GuidedOnboardingModal dashboard={data} />

		{#if normModalOpen}
			<div
				class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#06110F]/75 p-4"
				role="dialog"
				aria-modal="true"
				aria-label="Bestehensnorm-Simulator"
			>
				<button
					type="button"
					tabindex="-1"
					class="fixed inset-0 cursor-default"
					aria-label="Simulator schliessen"
					onclick={() => (normModalOpen = false)}
				></button>
				<div
					use:focusTrap
					class="relative z-10 my-auto w-full max-w-lg border-t-[3px] border-[var(--accent)] bg-[var(--surface-elevated)] p-6 sm:p-8"
					style="box-shadow: var(--shadow-floating);"
				>
					<button
						type="button"
						class="touch-target absolute top-3 right-3 inline-flex h-10 w-10 items-center justify-center text-[var(--fg-secondary)] hover:bg-[var(--surface-sunken)] hover:text-[var(--fg)]"
						aria-label="Schliessen"
						onclick={() => (normModalOpen = false)}
					>
						<X size={18} strokeWidth={1.8} />
					</button>
					<BestehensnormWidget
						initialAreas={data.bestehensnorm.areas}
						hasAttempts={hasProbetestAttempts}
					/>
					<p
						class="mt-5 border-t border-[var(--border)] pt-3 text-xs leading-relaxed text-[var(--fg-secondary)]"
					>
						Alle drei SBFI-Bedingungen müssen gleichzeitig erfüllt sein: Summe ≥ 20.0, höchstens
						zwei Noten unter 4.0 und keine Note unter 2.0.
					</p>
				</div>
			</div>
		{/if}
	</div>
{/if}

<style>
	.faden-page {
		background-color: var(--bg);
	}

	.faden-error {
		padding: 2.5rem var(--pad-x) 4rem;
	}

	.spread {
		display: grid;
		grid-template-columns: minmax(400px, 34vw) minmax(0, 1fr);
		min-height: calc(100vh - var(--topbar-h));
		background-color: var(--bg);
	}

	.left {
		display: flex;
		flex-direction: column;
		min-width: 0;
		background-color: var(--bg);
		color: var(--fg);
		padding: 44px clamp(28px, 3.6vw, 64px) 34px;
	}

	.dateline {
		font-family: var(--font-mono);
		font-size: 10px;
		line-height: 1.6;
		color: var(--fg-secondary);
		margin: 0 0 26px;
	}

	.dateline b {
		color: var(--fg);
		font-weight: 500;
	}

	.faden-title {
		font-family: var(--font-display);
		font-weight: 520;
		font-size: clamp(4.25rem, 6.1vw, 5.5rem);
		line-height: 0.86;
		letter-spacing: -0.045em;
		margin: 0 0 22px;
		color: var(--fg);
	}

	.faden-title em {
		display: block;
		font-style: italic;
		font-weight: 400;
		color: var(--fg);
	}

	.title-dot {
		color: var(--accent-2);
		font-style: normal;
	}

	.lede {
		font-family: var(--font-display);
		font-weight: 400;
		font-size: 20.5px;
		line-height: 1.36;
		color: var(--fg-secondary);
		max-width: 33ch;
		margin: 0 0 30px;
	}

	.next {
		margin-bottom: 32px;
	}

	.next-lab {
		font-family: var(--font-mono);
		font-size: 9.5px;
		letter-spacing: 0.03em;
		color: var(--fg-secondary);
		margin: 0 0 5px;
		overflow-wrap: anywhere;
	}

	.next-title {
		font-family: var(--font-display);
		font-weight: 560;
		font-size: clamp(1.85rem, 2.4vw, 2.125rem);
		letter-spacing: -0.025em;
		line-height: 1.05;
		color: var(--fg);
		margin: 0 0 6px;
	}

	.next-meta {
		font-size: 12.5px;
		color: var(--fg-secondary);
		margin: 0 0 16px;
	}

	.next-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px 16px;
	}

	.btn-arrow {
		font-family: var(--font-mono);
		font-weight: 400;
		opacity: 0.8;
	}

	.next-ghost {
		font-family: var(--font-display);
		font-style: italic;
		font-size: 15.5px;
		color: var(--fg-secondary);
		text-decoration: none;
		transition: color var(--dur-fast) var(--ease-out);
	}

	.next-ghost:hover {
		color: var(--fg);
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.today {
		max-width: 340px;
	}

	.today-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 12px;
		margin-bottom: 4px;
	}

	.today-lab {
		font-family: var(--font-mono);
		font-size: 9.5px;
		letter-spacing: 0.03em;
		color: var(--fg-secondary);
		margin: 0;
	}

	.plan-link {
		border: 0;
		background: transparent;
		padding: 0;
		font-family: var(--font-mono);
		font-size: 9px;
		letter-spacing: 0.02em;
		color: var(--fg-secondary);
		text-decoration: underline;
		text-underline-offset: 3px;
		cursor: pointer;
		white-space: nowrap;
	}

	.plan-link:hover {
		color: var(--fg);
	}

	.tlist {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.trow {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 12px;
		padding: 5px 0;
		color: inherit;
		text-decoration: none;
	}

	.trow .t {
		font-family: var(--font-display);
		font-size: 17px;
		font-weight: 450;
		letter-spacing: -0.01em;
		color: var(--fg-secondary);
	}

	.trow .s {
		font-family: var(--font-mono);
		font-size: 8.5px;
		letter-spacing: 0.02em;
		color: var(--fg-secondary);
		white-space: nowrap;
	}

	.trow.done .t {
		color: var(--fg-secondary);
		opacity: 0.78;
	}

	.trow.done .s {
		color: var(--fg-secondary);
	}

	.trow.now .t {
		color: var(--fg);
		font-weight: 560;
	}

	.trow.now .s {
		color: var(--fg);
	}

	.trow:hover .t {
		color: var(--fg);
	}

	.quick-links {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 2px 16px;
		margin-top: 18px;
		max-width: 420px;
	}

	.quick-link {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-size: 11.5px;
		color: var(--fg-secondary);
		text-decoration: none;
		transition: color var(--dur-fast) var(--ease-out);
	}

	.quick-link strong {
		font-weight: 550;
		color: var(--fg);
	}

	.quick-link:hover {
		color: var(--fg);
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.left-foot {
		margin-top: auto;
		padding-top: 34px;
		font-family: var(--font-mono);
		font-size: 9.5px;
		line-height: 1.9;
		color: var(--fg-secondary);
	}

	.left-foot p {
		margin: 0;
	}

	.left-foot b {
		color: var(--fg);
		font-weight: 500;
	}

	.xp-inline {
		color: var(--fg) !important;
	}

	.foot-link {
		display: inline-flex;
		align-items: center;
		color: inherit;
		text-decoration: none;
	}

	.foot-link:hover {
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.left-tools {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px 16px;
		margin-top: 10px;
	}

	.norm-btn {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		border: 0;
		background: transparent;
		padding: 0;
		color: var(--fg-secondary);
		font-family: var(--font-mono);
		font-size: 9.5px;
		line-height: 1.5;
		text-align: left;
		cursor: pointer;
	}

	.norm-btn b {
		color: var(--fg);
		font-weight: 500;
	}

	.norm-btn:hover {
		color: var(--fg);
	}

	.norm-more {
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.mobile-timer {
		display: none;
	}

	.faden-col {
		min-width: 0;
		background-color: var(--surface);
		padding: 34px clamp(28px, 3.6vw, 64px) 36px clamp(28px, 3.8vw, 72px);
	}

	.fhead {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 4px 16px;
		margin-bottom: 8px;
	}

	.fhead .l {
		font-family: var(--font-mono);
		font-size: 10px;
		letter-spacing: 0.03em;
		color: var(--accent-2);
	}

	.fhead .r {
		font-family: var(--font-mono);
		font-size: 9px;
		letter-spacing: 0.02em;
		color: var(--fg-secondary);
	}

	.journey-title {
		font-family: var(--font-display);
		font-weight: 480;
		font-size: clamp(1.85rem, 2.4vw, 2.0625rem);
		letter-spacing: -0.025em;
		line-height: 1.1;
		color: var(--fg);
		margin: 0 0 4px;
	}

	.journey-title em {
		font-style: italic;
		color: var(--accent-2);
	}

	.fsub {
		font-family: var(--font-display);
		font-size: 16px;
		font-style: italic;
		color: var(--fg-secondary);
		margin: 0 0 22px;
	}

	.journey {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.etappe {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		column-gap: 24px;
		align-items: center;
		padding: 12px 18px 13px;
		margin: 0 -18px;
		color: inherit;
		text-decoration: none;
		transition: background-color var(--dur-fast) var(--ease-out);
	}

	.etappe:hover {
		background-color: color-mix(in srgb, var(--surface-sunken) 55%, transparent);
	}

	.etappe.now {
		background-color: var(--surface-sunken);
	}

	.ek {
		grid-column: 1 / -1;
		font-family: var(--font-mono);
		font-size: 8.5px;
		letter-spacing: 0.05em;
		color: var(--fg-secondary);
		margin-bottom: 1px;
	}

	.etappe.now .ek {
		color: var(--fg);
	}

	.etappe-main {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		min-width: 0;
	}

	.en-row {
		display: flex;
		align-items: center;
		gap: 12px;
		min-width: 0;
	}

	.en-row :global(.subject-motif) {
		opacity: 0.72;
	}

	.etappe.now .en-row :global(.subject-motif),
	.etappe:hover .en-row :global(.subject-motif) {
		opacity: 1;
	}

	.en {
		font-family: var(--font-display);
		font-weight: 500;
		font-size: 27px;
		letter-spacing: -0.025em;
		line-height: 1.08;
		color: var(--fg);
	}

	.etappe.now .en {
		font-size: 31px;
		font-weight: 600;
	}

	.eprog {
		text-align: right;
		font-family: var(--font-mono);
		font-size: 9px;
		color: var(--fg-secondary);
		white-space: nowrap;
	}

	.eprog b {
		font-family: var(--font-display);
		font-size: 21px;
		font-weight: 560;
		letter-spacing: -0.02em;
		color: var(--fg);
		margin-right: 2px;
	}

	.etappe.now .eprog b {
		color: var(--fg);
	}

	.enext {
		grid-column: 1 / -1;
		font-family: var(--font-display);
		font-style: italic;
		font-size: 14px;
		color: var(--fg-secondary);
		margin-top: 1px;
	}

	.etappe.now .enext {
		color: var(--fg);
	}

	.ziel {
		margin-top: 16px;
		background-color: var(--accent);
		color: var(--accent-fg);
		padding: 20px 24px 19px;
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 24px;
		text-decoration: none;
		transition: background-color var(--dur-fast) var(--ease-out);
	}

	.ziel:hover {
		background-color: var(--accent-hover);
	}

	.ziel-main {
		display: block;
		min-width: 0;
	}

	.zk {
		display: block;
		font-family: var(--font-mono);
		font-size: 8.5px;
		letter-spacing: 0.06em;
		color: #c7d8cf;
		margin-bottom: 4px;
	}

	.ziel-title {
		display: block;
		font-family: var(--font-display);
		font-weight: 520;
		font-size: 27px;
		letter-spacing: -0.025em;
		line-height: 1.1;
	}

	.ziel-meta {
		display: flex;
		flex-direction: column;
		gap: 0;
		font-family: var(--font-mono);
		font-size: 8.5px;
		line-height: 1.8;
		color: #b6c8be;
		text-align: right;
		white-space: nowrap;
	}

	.ziel-meta b {
		color: #c7d8cf;
		font-weight: 500;
	}

	:global([data-theme='dark']) .ziel {
		background-color: #173b36;
		color: #f1ecdf;
	}

	:global([data-theme='dark']) .ziel:hover {
		background-color: #1d4842;
	}

	:global([data-theme='dark']) .zk,
	:global([data-theme='dark']) .ziel-meta b {
		color: var(--accent-2);
	}

	:global([data-theme='dark']) .ziel-meta {
		color: #b6c8be;
	}

	/* Lower editorial bands */
	.under-band {
		padding: clamp(32px, 4.4vw, 56px) var(--pad-x);
	}

	.fog-band {
		background-color: var(--bg);
	}

	.paper-band {
		background-color: var(--surface);
	}

	.band-head {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: 14px 24px;
		margin-bottom: 26px;
	}

	.band-kicker {
		font-family: var(--font-mono);
		font-size: 10px;
		letter-spacing: 0.04em;
		color: var(--accent-2);
		margin: 0 0 4px;
	}

	.band-title {
		font-family: var(--font-display);
		font-weight: 500;
		font-size: clamp(1.9rem, 3vw, 2.5rem);
		letter-spacing: -0.03em;
		line-height: 1.06;
		color: var(--fg);
		margin: 0;
	}

	.band-link {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		font-size: 12.5px;
		font-weight: 500;
		color: var(--fg);
		text-decoration: none;
		border-bottom: 1px solid var(--border-strong);
		padding-bottom: 3px;
	}

	.band-link:hover {
		border-color: var(--accent-2);
		color: var(--accent-2);
	}

	.band-note {
		font-family: var(--font-mono);
		font-size: 10px;
		letter-spacing: 0.03em;
		color: var(--fg-secondary);
		margin: 0;
	}

	.band-grid {
		display: grid;
		grid-template-columns: minmax(0, 0.88fr) minmax(0, 1.12fr);
		gap: clamp(28px, 4vw, 64px);
		align-items: start;
	}

	.band-col {
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 34px;
	}

	.podcast-panel {
		background-color: var(--surface);
		padding: clamp(20px, 2.4vw, 28px);
	}

	.panel-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		margin-bottom: 12px;
	}

	.panel-label {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		font-family: var(--font-mono);
		font-size: 9.5px;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--accent-2);
	}

	.podcast-code {
		font-family: var(--font-mono);
		font-size: 10px;
		letter-spacing: 0.04em;
		color: var(--accent-2);
		margin: 0;
	}

	.podcast-title {
		font-family: var(--font-display);
		font-weight: 540;
		font-size: clamp(1.35rem, 2vw, 1.65rem);
		letter-spacing: -0.02em;
		line-height: 1.15;
		color: var(--fg);
		margin: 3px 0 0;
	}

	.section-head {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: 10px 18px;
		margin-bottom: 10px;
	}

	.section-kicker {
		font-family: var(--font-mono);
		font-size: 9.5px;
		letter-spacing: 0.04em;
		color: var(--accent-2);
		margin: 0 0 3px;
	}

	.section-title {
		font-family: var(--font-display);
		font-weight: 520;
		font-size: clamp(1.45rem, 2.1vw, 1.75rem);
		letter-spacing: -0.022em;
		line-height: 1.12;
		color: var(--fg);
		margin: 0;
	}

	.section-link {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		font-size: 12px;
		font-weight: 500;
		color: var(--fg-secondary);
		text-decoration: none;
	}

	.section-link:hover {
		color: var(--fg);
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.lab-list {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.lab-row {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 10px 0;
		border-top: 1px solid var(--border);
		color: inherit;
		text-decoration: none;
		transition: background-color var(--dur-fast) var(--ease-out);
	}

	.lab-row:hover {
		background-color: color-mix(in srgb, var(--surface) 60%, transparent);
	}

	.lab-text {
		min-width: 0;
		flex: 1;
		display: flex;
		flex-direction: column;
	}

	.lab-title {
		font-family: var(--font-display);
		font-weight: 540;
		font-size: 19px;
		letter-spacing: -0.018em;
		line-height: 1.15;
		color: var(--fg);
	}

	.lab-tagline {
		font-size: 12px;
		color: var(--fg-secondary);
	}

	.lab-kind {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-family: var(--font-mono);
		font-size: 9px;
		color: var(--fg-secondary);
		white-space: nowrap;
	}

	.milestones {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.milestones li {
		border-top: 1px solid var(--border);
	}

	.milestone-row {
		display: flex;
		align-items: flex-start;
		gap: 12px;
		min-height: 44px;
		padding: 11px 0;
		cursor: pointer;
	}

	.stats-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 22px 28px;
		border-top: 1px solid var(--border-strong);
		padding-top: 20px;
	}

	.stat {
		min-width: 0;
	}

	.stat-label {
		font-family: var(--font-mono);
		font-size: 9px;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--fg-secondary);
		margin: 0 0 4px;
	}

	.stat-value {
		font-family: var(--font-display);
		font-weight: 540;
		font-size: clamp(1.6rem, 2.2vw, 1.95rem);
		line-height: 1;
		letter-spacing: -0.02em;
		color: var(--fg);
		margin: 0;
		font-variant-numeric: tabular-nums;
	}

	.stat-value span {
		font-size: 0.65em;
		font-weight: 400;
		color: var(--fg-secondary);
	}

	.stat-meta {
		font-size: 11.5px;
		color: var(--fg-secondary);
		margin: 6px 0 0;
	}

	.game-grid {
		display: grid;
		grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
		gap: 18px;
		margin-top: 22px;
		align-items: start;
	}

	/* Loading skeleton */
	.loading-spread .sk {
		background-color: var(--surface-sunken);
		animation: pulse 1.8s ease-in-out infinite;
	}

	.loading-spread .faden-col .sk {
		background-color: var(--surface-sunken);
	}

	.sk-short {
		height: 10px;
		width: 42%;
		margin-bottom: 26px;
	}

	.sk-title {
		height: 62px;
		width: 78%;
		margin-bottom: 10px;
	}

	.sk-title-2 {
		height: 62px;
		width: 58%;
		margin-bottom: 24px;
	}

	.sk-lede {
		height: 84px;
		width: 82%;
		margin-bottom: 30px;
	}

	.sk-block {
		height: 116px;
		width: 72%;
		margin-bottom: 30px;
	}

	.sk-rows {
		height: 110px;
		width: 70%;
	}

	.sk-heading {
		height: 34px;
		width: 55%;
		margin-bottom: 10px;
	}

	.sk-sub {
		height: 16px;
		width: 68%;
		margin-bottom: 26px;
	}

	.sk-row {
		height: 58px;
		width: 100%;
		margin-bottom: 10px;
	}

	@keyframes pulse {
		0%,
		100% {
			opacity: 1;
		}
		50% {
			opacity: 0.55;
		}
	}

	@media (max-width: 1180px) {
		.spread {
			grid-template-columns: minmax(340px, 38vw) minmax(0, 1fr);
		}

		.band-grid,
		.game-grid {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	@media (max-width: 900px) {
		.mobile-timer {
			display: block;
		}

		.spread {
			grid-template-columns: minmax(0, 1fr);
			min-height: 0;
		}

		.left {
			padding: 28px 20px 26px;
		}

		.dateline {
			margin-bottom: 18px;
		}

		.faden-title {
			font-size: 68px;
			margin-bottom: 16px;
		}

		.lede {
			font-size: 18.5px;
			margin-bottom: 24px;
		}

		.next {
			margin-bottom: 26px;
		}

		.today {
			max-width: none;
		}

		.quick-links {
			max-width: none;
		}

		.left-foot {
			padding-top: 28px;
		}

		.faden-col {
			padding: 28px 20px 30px;
		}

		.journey-title {
			font-size: 27px;
		}

		.etappe {
			column-gap: 12px;
			padding: 11px 14px 12px;
			margin: 0 -14px;
		}

		.en {
			font-size: 25px;
		}

		.etappe.now .en {
			font-size: 28px;
		}

		.en-row {
			gap: 9px;
		}

		.enext {
			font-size: 13px;
		}

		.ziel {
			flex-direction: column;
			align-items: flex-start;
			gap: 10px;
			padding: 18px;
		}

		.ziel-title {
			font-size: 24px;
		}

		.ziel-meta {
			text-align: left;
			white-space: normal;
		}

		.under-band {
			padding: 30px 20px 36px;
		}

		.stats-grid {
			gap: 18px 18px;
		}
	}
</style>
