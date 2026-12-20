<script lang="ts">
	import {
		Activity,
		AlertTriangle,
		ArrowRight,
		BookOpen,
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
	import { DEFAULT_EXAM_DATES } from '$lib/domain/subjects';
	import { cleanChapterTitle, cleanPodcastTitle } from '$lib/domain/format';
	import { daysUntil, formatDuration } from '$lib/domain/countdown';
	import { formatGrade } from '$lib/domain/grades';
	import { inferLabIdsForChapter } from '$lib/markdown/studio-parser';
	import type { DashboardResponse, Milestone } from '$lib/types';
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

	let data = $state<DashboardResponse | null>(null);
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

	const resumeChapter = $derived.by(() => {
		if (!data?.continue_reading) return null;
		const clean = cleanChapterTitle(data.continue_reading.title, data.continue_reading.slug);
		const labs = inferLabIdsForChapter(data.continue_reading.slug);
		return {
			...data.continue_reading,
			...clean,
			labId: labs[0] ?? null
		};
	});

	const resumePodcast = $derived.by(() => {
		if (!data?.continue_listening) return null;
		const cleaned = cleanPodcastTitle(
			data.continue_listening.episode_code,
			data.continue_listening.title
		);
		return {
			...data.continue_listening,
			cleanCode: cleaned.code,
			cleanTitle: cleaned.title
		};
	});

	const isResumePodcastPlaying = $derived(
		resumePodcast !== null && playerStore.track?.slug === resumePodcast.slug && playerStore.playing
	);

	const prioritySubject = $derived.by(() => {
		if (!data?.subjects?.length) return null;
		return (
			data.subjects.find((s) => s.bm_gap_summary.toLowerCase().includes('sehr hoch')) ??
			data.subjects[0]
		);
	});

	async function load() {
		loading = true;
		errorMsg = null;
		try {
			data = await api.dashboard();
			void gamificationStore.load(data);
		} catch (err) {
			errorMsg = err instanceof Error ? err.message : 'Dashboard konnte nicht geladen werden.';
		} finally {
			loading = false;
		}
	}

	const firstGuidedStep = $derived(
		gamificationStore.guided?.steps.find((s) => !s.completed) ??
			gamificationStore.guided?.steps[0] ??
			null
	);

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

<div class="mx-auto max-w-[1200px] px-4 py-6 md:px-8 md:py-9">
	<!-- Editorial Masthead + Compact Countdown & Bestehensnorm Pills -->
	<header class="border-b border-[var(--border-strong)] pb-5">
		<div class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
			<div>
				<h1 class="font-editorial text-3xl font-medium tracking-tight text-[var(--fg)] sm:text-4xl">
					Atelier-Übersicht
				</h1>
				<p class="mt-1 text-sm text-[var(--fg-secondary)]">
					Passerelle Sommersession 2027 · Fokus:
					<strong class="font-semibold whitespace-nowrap text-[var(--fg)]">
						Regionalgeografie {data?.exam_dates.regional_geo_focus ??
							DEFAULT_EXAM_DATES.regional_geo_focus}
					</strong>
				</p>
			</div>

			{#if data}
				<div class="flex flex-wrap items-center gap-2">
					<span
						class="font-data inline-flex items-baseline gap-1.5 rounded-[2px] border border-[var(--accent)]/45 bg-[var(--accent-soft)] px-2.5 py-1.5 text-xs"
					>
						<strong class="font-semibold text-[var(--accent)]">
							{Math.max(0, daysUntil(data.exam_dates.written_start))} d
						</strong>
						<span class="text-[var(--fg-secondary)]">Schriftlich</span>
					</span>
					<span
						class="font-data inline-flex items-baseline gap-1.5 rounded-[2px] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs"
					>
						<strong class="font-semibold text-[var(--fg)]">
							{Math.max(0, daysUntil(data.exam_dates.oral_start))} d
						</strong>
						<span class="text-[var(--fg-secondary)]">Mündlich</span>
					</span>
					<span
						class="font-data inline-flex items-baseline gap-1.5 rounded-[2px] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs"
					>
						<strong class="font-semibold text-[var(--fg)]">
							{Math.max(0, daysUntil(data.exam_dates.registration_close))} d
						</strong>
						<span class="text-[var(--fg-secondary)]">Anmeldung</span>
					</span>

					<button
						type="button"
						class={`touch-target font-data inline-flex items-center gap-1.5 rounded-[2px] border px-2.5 py-1.5 text-xs font-medium transition-colors ${
							data.bestehensnorm.passed
								? 'border-[var(--success)]/45 bg-[var(--success-soft)] text-[var(--success)] hover:border-[var(--success)]'
								: 'border-[var(--danger)]/45 bg-[var(--danger-soft)] text-[var(--danger)] hover:border-[var(--danger)]'
						}`}
						onclick={() => (normModalOpen = true)}
					>
						<Calculator size={13} strokeWidth={1.8} />
						<span>
							Bestehensnorm: {formatGrade(data.bestehensnorm.sum)} Pkt ·
							{data.bestehensnorm.passed ? 'Bestanden' : 'Offen'}
						</span>
						<span class="hidden sm:inline">— Simulieren</span>
					</button>

					<div class="hidden md:block">
						<FocusTimer align="right" />
					</div>
				</div>
			{/if}
		</div>
	</header>

	{#if loading}
		<div class="space-y-6 py-8">
			<div class="h-44 animate-pulse rounded-[2px] bg-[var(--surface)]"></div>
			<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{#each [1, 2, 3, 4, 5, 6] as n (n)}
					<div class="h-28 animate-pulse rounded-[2px] bg-[var(--surface)]"></div>
				{/each}
			</div>
		</div>
	{:else if errorMsg}
		<div class="py-8">
			<ErrorState message={errorMsg} onRetry={load} />
		</div>
	{:else if data}
		<!-- Hero: Hand-Holding Guided Study Coach — "Heute für dich bereit" -->
		<section class="mt-6 grid gap-4 lg:grid-cols-[1fr_320px]">
			<div
				class="flex flex-col justify-between border border-t-[3px] border-[var(--border-strong)] border-t-[var(--accent)] bg-[var(--surface-elevated)] p-5 sm:p-6"
			>
				<div>
					<div class="flex flex-wrap items-center justify-between gap-2">
						<p class="font-data text-xs font-semibold text-[var(--accent)]">
							Heute für dich bereit
						</p>
						<button
							type="button"
							class="font-data text-[11px] text-[var(--fg-muted)] underline-offset-2 hover:text-[var(--accent)] hover:underline"
							onclick={() => (gamificationStore.onboardingOpen = true)}
						>
							Plan anpassen
						</button>
					</div>

					<div class="mt-2 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
						<div>
							{#if firstGuidedStep}
								<h2
									class="font-editorial text-2xl leading-tight font-semibold text-[var(--fg)] sm:text-[1.75rem]"
								>
									{firstGuidedStep.title}
								</h2>
								<p class="mt-1 text-sm text-[var(--fg-secondary)]">
									{firstGuidedStep.subtitle}
								</p>
							{:else if resumeChapter}
								<h2
									class="font-editorial text-2xl leading-tight font-semibold text-[var(--fg)] sm:text-[1.75rem]"
								>
									{resumeChapter.title}
								</h2>
							{:else if prioritySubject}
								<h2
									class="font-editorial text-2xl font-semibold text-[var(--fg)] sm:text-[1.75rem]"
								>
									Starte mit {prioritySubject.name}
								</h2>
							{/if}
						</div>

						{#if firstGuidedStep}
							<div class="flex shrink-0 flex-wrap items-center gap-2">
								<SprintDrillModal />
								<a
									href={firstGuidedStep.href}
									class="btn btn-primary shrink-0 !px-5 !py-2.5 text-sm font-semibold"
								>
									Jetzt starten
									<ArrowRight size={16} strokeWidth={2} />
								</a>
							</div>
						{:else if resumeChapter}
							<a
								href={`/kapitel/${encodeURIComponent(resumeChapter.slug)}`}
								class="btn btn-primary shrink-0"
							>
								<BookOpen size={15} strokeWidth={1.8} />
								Weiterlernen
							</a>
						{/if}
					</div>

					<!-- Today's 3 Guided Micro-Steps -->
					{#if gamificationStore.guided && gamificationStore.guided.steps.length > 0}
						<ol class="mt-5 grid gap-2 sm:grid-cols-3">
							{#each gamificationStore.guided.steps as step, idx (step.id)}
								<li>
									<a
										href={step.href}
										class={`group flex h-full flex-col justify-between border p-3 transition-colors ${
											step.completed
												? 'border-[var(--success)]/45 bg-[var(--success-soft)]/50'
												: idx === 0 && !firstGuidedStep?.completed
													? 'border-[var(--accent)]/50 bg-[var(--surface)] hover:border-[var(--accent)]'
													: 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)]'
										}`}
									>
										<div>
											<div class="flex items-center justify-between gap-1">
												<span
													class={`font-data text-[10px] font-semibold ${
														step.completed ? 'text-[var(--success)]' : 'text-[var(--accent)]'
													}`}
												>
													{step.completed ? '✓ Erledigt' : `Schritt ${idx + 1}`}
												</span>
												<span class="font-data text-[10px] text-[var(--fg-muted)]">
													{step.duration_min} Min · +{step.xp_reward} XP
												</span>
											</div>
											<p
												class={`mt-1.5 text-xs leading-snug font-semibold group-hover:text-[var(--accent)] ${
													step.completed
														? 'text-[var(--fg-muted)] line-through'
														: 'text-[var(--fg)]'
												}`}
											>
												{step.title}
											</p>
										</div>
										<span class="font-data mt-2 text-[10px] text-[var(--fg-muted)]">
											{step.reason}
										</span>
									</a>
								</li>
							{/each}
						</ol>
					{/if}
				</div>

				{#if resumeChapter}
					<div
						class="mt-4 flex flex-wrap items-center gap-3 border-t border-[var(--border)] pt-3 text-xs text-[var(--fg-secondary)]"
					>
						<a
							href={`/kapitel/${encodeURIComponent(resumeChapter.slug)}`}
							class="inline-flex items-center gap-1.5 hover:text-[var(--accent)]"
						>
							<SubjectMark slug={resumeChapter.subject_slug} size="xs" />
							<span>
								Zuletzt: <strong>{resumeChapter.title}</strong> ({Math.round(
									resumeChapter.scroll_pct
								)}%)
							</span>
						</a>
						{#if resumeChapter.labId}
							<a
								href={`/labore?lab=${encodeURIComponent(resumeChapter.labId)}`}
								class="inline-flex items-center gap-1 text-[var(--accent)] hover:underline"
							>
								<Box size={12} strokeWidth={1.8} /> 3D-Labor
							</a>
						{/if}
						<a
							href="/ueben"
							class="inline-flex items-center gap-1 text-[var(--accent)] hover:underline"
						>
							Drill-Generator
						</a>
						<a
							href="/probetests/muendlich"
							class="inline-flex items-center gap-1 hover:text-[var(--accent)]"
						>
							Mündlich
						</a>
						<a
							href="/werkzeuge?tab=karten"
							class="ml-auto inline-flex items-center gap-1 hover:text-[var(--accent)]"
						>
							<Layers size={12} strokeWidth={1.7} />
							{data.totals.flashcards_due} Karten fällig
						</a>
					</div>
				{/if}
			</div>

			<!-- Inline Podcast Focus Card -->
			<div
				class="flex flex-col justify-between border border-[var(--border)] bg-[var(--surface)] p-5"
			>
				<div>
					<div class="flex items-center justify-between text-xs text-[var(--fg-muted)]">
						<span class="inline-flex items-center gap-1.5 font-medium">
							<Headphones size={14} strokeWidth={1.7} />
							Weiterhören
						</span>
						{#if resumePodcast}
							<span class="font-data">{formatDuration(resumePodcast.position_seconds)}</span>
						{/if}
					</div>

					{#if resumePodcast}
						<div class="mt-3 flex items-center gap-2">
							<span
								class="font-data rounded-[2px] border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--accent)]"
							>
								{resumePodcast.cleanCode}
							</span>
						</div>
						<h3 class="font-editorial mt-2 text-lg leading-snug font-medium text-[var(--fg)]">
							{resumePodcast.cleanTitle}
						</h3>
						<div class="mt-3">
							<ProgressBar
								value={resumePodcast.position_seconds}
								max={resumePodcast.duration_seconds || 1}
								height={4}
								label="Podcast-Fortschritt"
							/>
						</div>
					{:else}
						<p class="mt-3 text-sm text-[var(--fg-secondary)]">
							25 kompakte Lernpodcasts mit Lina & Alex für unterwegs.
						</p>
					{/if}
				</div>

				<div class="mt-5 flex items-center gap-2">
					{#if resumePodcast}
						<button type="button" class="btn btn-secondary flex-1" onclick={toggleResumePodcast}>
							{#if isResumePodcastPlaying}
								<Pause size={15} strokeWidth={2} /> Pausieren
							{:else}
								<Play size={15} strokeWidth={2} /> Anhören
							{/if}
						</button>
						<a
							href={`/podcasts/${encodeURIComponent(resumePodcast.slug)}`}
							class="btn btn-ghost text-xs"
						>
							Skript
						</a>
					{:else}
						<a href="/podcasts" class="btn btn-secondary w-full">Podcasts öffnen</a>
					{/if}
				</div>
			</div>
		</section>

		<!-- Compact KPI Strip -->
		<section
			class="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-b border-[var(--border)] py-5 lg:grid-cols-4"
		>
			<div>
				<p class="text-xs text-[var(--fg-muted)]">Kapitel gemeistert</p>
				<p class="font-data mt-0.5 text-2xl font-semibold text-[var(--fg)]">
					{data.totals.chapters_mastered}
					<span class="text-sm font-normal text-[var(--fg-muted)]">
						/ {data.totals.chapters_total}
					</span>
				</p>
				<div class="mt-2">
					<ProgressBar
						value={data.totals.chapters_mastered}
						max={data.totals.chapters_total}
						label="Kapitel gemeistert"
					/>
				</div>
			</div>

			<div>
				<p class="text-xs text-[var(--fg-muted)]">Lernziele erledigt</p>
				<p class="font-data mt-0.5 text-2xl font-semibold text-[var(--fg)]">
					{data.totals.objectives_checked}
					<span class="text-sm font-normal text-[var(--fg-muted)]">
						/ {data.totals.objectives_total}
					</span>
				</p>
				<div class="mt-2">
					<ProgressBar
						value={data.totals.objectives_checked}
						max={data.totals.objectives_total}
						color="var(--subject-bio)"
						label="Lernziele erledigt"
					/>
				</div>
			</div>

			<div>
				<p class="text-xs text-[var(--fg-muted)]">Karteikarten & Fehler</p>
				<a
					href="/werkzeuge?tab=karten"
					class="font-data mt-0.5 inline-flex items-baseline gap-2 text-2xl font-semibold text-[var(--fg)] hover:text-[var(--accent)]"
				>
					{data.totals.flashcards_due}
					<span class="text-xs font-normal text-[var(--fg-muted)]">fällig</span>
				</a>
				<p class="mt-1 text-xs text-[var(--fg-muted)]">
					{data.totals.open_errors} offene Fehler
				</p>
			</div>

			<div>
				<p class="text-xs text-[var(--fg-muted)]">Verbleibende Lernzeit</p>
				<p class="font-data mt-0.5 text-2xl font-semibold text-[var(--fg)]">
					{Math.round(data.totals.hours_remaining)} h
				</p>
				<p class="mt-1 text-xs text-[var(--fg-muted)]">
					{data.totals.podcasts_completed} / {data.totals.podcasts_total} Podcasts gehört
				</p>
			</div>
		</section>

		<!-- Interactive 3D- & Simulations-Atelier Spotlight Grid -->
		<section class="mt-10">
			<div class="flex flex-wrap items-baseline justify-between gap-3 pb-3">
				<div>
					<h2 class="font-editorial text-2xl font-semibold text-[var(--fg)]">
						3D- & Simulations-Atelier
					</h2>
					<p class="text-xs text-[var(--fg-secondary)]">
						Begreife komplexe Prüfungsmodelle direkt interaktiv im Browser.
					</p>
				</div>
				<a
					href="/labore"
					class="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
				>
					Alle 12 Labore <ArrowRight size={13} strokeWidth={1.8} />
				</a>
			</div>

			<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
				{#each spotlightLabs as lab (lab.id)}
					<a
						href={`/labore?lab=${encodeURIComponent(lab.id)}`}
						class="group flex items-start justify-between gap-3 border border-[var(--border)] bg-[var(--surface-elevated)] p-4 transition-colors hover:border-[var(--accent)]"
					>
						<div class="min-w-0">
							<div class="flex items-center gap-2">
								<SubjectMark slug={lab.subject} size="xs" />
								<span
									class="font-data inline-flex items-center gap-1 text-[10px] font-medium text-[var(--fg-muted)]"
								>
									{#if lab.kind === '3d'}
										<Box size={11} strokeWidth={1.8} /> 3D
									{:else}
										<Activity size={11} strokeWidth={1.8} /> 2D
									{/if}
								</span>
							</div>
							<h3
								class="font-editorial mt-2 text-lg leading-snug font-semibold text-[var(--fg)] group-hover:text-[var(--accent)]"
							>
								{lab.title}
							</h3>
							<p class="mt-1 text-xs text-[var(--fg-secondary)]">{lab.tagline}</p>
						</div>
						<span
							class="mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)] group-hover:border-[var(--accent)] group-hover:text-[var(--accent)]"
							aria-hidden="true"
						>
							<ArrowRight size={14} strokeWidth={1.8} />
						</span>
					</a>
				{/each}
			</div>
		</section>

		<!-- Clickable Subject Progress Cards -->
		<section class="mt-10">
			<div class="flex flex-wrap items-baseline justify-between gap-3 pb-3">
				<h2 class="font-editorial text-2xl font-semibold text-[var(--fg)]">Deine 8 Fächer</h2>
				<a
					href="/faecher"
					class="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
				>
					Fachübersicht <ArrowRight size={13} strokeWidth={1.8} />
				</a>
			</div>

			<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
				{#each data.subjects as subj (subj.slug)}
					<a
						href={`/faecher/${subj.slug}`}
						class="group flex flex-col justify-between border border-t-2 border-[var(--border)] bg-[var(--surface-elevated)] p-4 transition-colors hover:border-[var(--accent)]"
						style={`border-top-color: var(${subj.accent_token});`}
					>
						<div>
							<div class="flex items-center justify-between gap-2">
								<span
									class="font-editorial flex items-center gap-2 text-lg font-semibold text-[var(--fg)] group-hover:text-[var(--accent)]"
								>
									<SubjectMark slug={subj.slug} size="xs" />
									{subj.name}
								</span>
								<span class="font-data text-xs font-semibold text-[var(--fg)]">
									{subj.progress_pct}%
								</span>
							</div>

							<p class="mt-1.5 flex items-center gap-1 text-[11px] text-[var(--fg-secondary)]">
								{#if subj.bm_gap_summary.toLowerCase().includes('sehr hoch')}
									<AlertTriangle size={11} strokeWidth={1.8} class="text-[var(--danger)]" />
								{/if}
								Gap: {subj.bm_gap_summary}
							</p>
						</div>

						<div class="mt-4">
							<ProgressBar
								value={subj.progress_pct}
								color={`var(${subj.accent_token})`}
								label={`Fortschritt ${subj.name}`}
							/>
							<div
								class="font-data mt-2 flex items-center justify-between text-[11px] text-[var(--fg-muted)]"
							>
								<span>{subj.chapters_mastered}/{subj.chapters_total} Kapitel</span>
								<span>{Math.round(subj.hours_remaining)} h offen</span>
							</div>
						</div>
					</a>
				{/each}
			</div>
		</section>

		<!-- Gamification Strip (Streak, Daily XP Ring, Level) -->
		{#if gamificationStore.guided}
			<section class="mt-4" aria-label="Lernfortschritt und Serie">
				<GamificationStrip state={gamificationStore.guided.gamification} />
			</section>
		{/if}

		<!-- Calm Lower Section: Hauptmeilensteine -->
		<section class="mt-10 border-t border-[var(--border-strong)] pt-6">
			<div class="flex flex-wrap items-baseline justify-between gap-2 pb-3">
				<h2 class="font-editorial text-xl font-semibold text-[var(--fg)]">Hauptmeilensteine</h2>
				<a
					href="/zeitplan"
					class="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] hover:underline"
				>
					<Calendar size={13} strokeWidth={1.7} />
					34-Wochen-Zeitplan
				</a>
			</div>

			<ul class="grid gap-x-8 gap-y-0 border-t border-b border-[var(--border)] md:grid-cols-2">
				{#each data.milestones as m (m.id)}
					<li class="border-b border-[var(--border)] last:border-b-0">
						<label
							class="flex min-h-[44px] cursor-pointer items-start gap-2.5 py-3 text-sm hover:bg-[var(--surface)]/50"
						>
							<input
								type="checkbox"
								checked={m.completed}
								onchange={() => void toggleMilestone(m)}
								class="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent)]"
							/>
							<span class="min-w-0 flex-1">
								<span
									class={m.completed ? 'text-[var(--fg-muted)] line-through' : 'text-[var(--fg)]'}
								>
									{m.title}
								</span>
								{#if m.target_label}
									<span class="font-data mt-0.5 block text-[11px] text-[var(--fg-muted)]">
										{m.target_label}
									</span>
								{/if}
							</span>
							{#if m.completed}
								<Check size={14} strokeWidth={2} class="mt-0.5 shrink-0 text-[var(--success)]" />
							{/if}
						</label>
					</li>
				{/each}
			</ul>
		</section>

		<!-- Consistency Heatmap & Achievements -->
		{#if gamificationStore.guided}
			<section class="mt-10 space-y-4 border-t border-[var(--border-strong)] pt-6">
				<ConsistencyHeatmap days={gamificationStore.guided.gamification.heatmap} />
				<AchievementsGallery achievements={gamificationStore.guided.gamification.achievements} />
			</section>
		{/if}

		<GuidedOnboardingModal dashboard={data} />

		<!-- Expandable Bestehensnorm-Simulator Modal -->
		{#if normModalOpen}
			<div
				class="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1012]/60 p-4"
				role="dialog"
				aria-modal="true"
				aria-label="Bestehensnorm-Simulator"
			>
				<button
					type="button"
					class="fixed inset-0 cursor-default"
					aria-label="Simulator schliessen"
					onclick={() => (normModalOpen = false)}
				></button>
				<div
					use:focusTrap
					class="relative z-10 w-full max-w-lg rounded-[6px] bg-[var(--surface-elevated)] p-6"
					style="box-shadow: var(--shadow-floating);"
				>
					<button
						type="button"
						class="touch-target absolute top-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-[2px] text-[var(--fg-muted)] hover:bg-[var(--surface)] hover:text-[var(--fg)]"
						aria-label="Schliessen"
						onclick={() => (normModalOpen = false)}
					>
						<X size={18} strokeWidth={1.7} />
					</button>
					<BestehensnormWidget initialAreas={data.bestehensnorm.areas} />
					<p class="mt-4 text-xs text-[var(--fg-muted)]">
						Alle drei SBFI-Bedingungen müssen gleichzeitig erfüllt sein: Summe ≥ 20.0, höchstens
						zwei Noten unter 4.0 und keine Note unter 2.0.
					</p>
				</div>
			</div>
		{/if}
	{/if}
</div>
