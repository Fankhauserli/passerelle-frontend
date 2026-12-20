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

	const currentGuidedIdx = $derived(
		gamificationStore.guided?.steps.findIndex((s) => !s.completed) ?? -1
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

<div class="mx-auto max-w-[1200px] px-4 py-6 md:px-8 md:py-8">
	<!-- Masthead: where you are, how long is left, and the one status that matters -->
	<header
		class="flex flex-col gap-5 border-b-2 border-[var(--fg)] pb-5 lg:flex-row lg:items-end lg:justify-between"
	>
		<div class="min-w-0">
			<p class="text-[11px] font-semibold text-[var(--accent)]">
				Passerelle 2027 · Sommersession SBFI / SMK
			</p>
			<div class="mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1">
				<h1
					class="font-editorial text-4xl leading-none font-extrabold text-[var(--fg)] sm:text-5xl"
				>
					Heute<span class="sr-only"> – Atelier-Übersicht</span>
				</h1>
				<p class="text-sm text-[var(--fg-secondary)]">
					Fokus:
					<strong class="font-semibold whitespace-nowrap text-[var(--fg)]">
						Regionalgeografie {data?.exam_dates.regional_geo_focus ??
							DEFAULT_EXAM_DATES.regional_geo_focus}
					</strong>
				</p>
			</div>
		</div>

		{#if data}
			<div class="flex flex-wrap items-center gap-x-5 gap-y-3">
				<div class="flex items-baseline gap-4">
					<span class="inline-flex items-baseline gap-1.5 whitespace-nowrap">
						<strong class="font-editorial text-xl font-bold text-[var(--accent)] tabular-nums">
							{Math.max(0, daysUntil(data.exam_dates.written_start))}&nbsp;d
						</strong>
						<span class="text-[11px] text-[var(--fg-muted)]">Schriftlich</span>
					</span>
					<span class="inline-flex items-baseline gap-1.5 whitespace-nowrap">
						<strong class="font-editorial text-xl font-bold text-[var(--fg)] tabular-nums">
							{Math.max(0, daysUntil(data.exam_dates.oral_start))}&nbsp;d
						</strong>
						<span class="text-[11px] text-[var(--fg-muted)]">Mündlich</span>
					</span>
					<span class="inline-flex items-baseline gap-1.5 whitespace-nowrap">
						<strong class="font-editorial text-xl font-bold text-[var(--fg)] tabular-nums">
							{Math.max(0, daysUntil(data.exam_dates.registration_close))}&nbsp;d
						</strong>
						<span class="text-[11px] text-[var(--fg-muted)]">Anmeldung</span>
					</span>
				</div>

				<button
					type="button"
					class={`btn btn-secondary text-xs ${
						data.bestehensnorm.passed ? '!border-[var(--success)]' : '!border-[var(--danger)]'
					}`}
					onclick={() => (normModalOpen = true)}
				>
					<Calculator
						size={14}
						strokeWidth={1.8}
						class={data.bestehensnorm.passed ? 'text-[var(--success)]' : 'text-[var(--danger)]'}
					/>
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
	</header>

	{#if loading}
		<div class="space-y-6 py-8">
			<div class="h-56 animate-pulse bg-[var(--surface)]"></div>
			<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{#each [1, 2, 3, 4, 5, 6] as n (n)}
					<div class="h-28 animate-pulse bg-[var(--surface)]"></div>
				{/each}
			</div>
		</div>
	{:else if errorMsg}
		<div class="py-8">
			<ErrorState message={errorMsg} onRetry={load} />
		</div>
	{:else if data}
		<!-- The red thread: one guided route for today -->
		<section
			class="mt-6 border border-t-[4px] border-[var(--border)] border-t-[var(--accent)] bg-[var(--surface-elevated)]"
		>
			<div class="grid lg:grid-cols-[minmax(0,1fr)_290px]">
				<div class="p-5 sm:p-6">
					<div class="flex flex-wrap items-center justify-between gap-2">
						<p class="inline-flex items-center gap-2 text-xs font-semibold text-[var(--accent)]">
							<span class="inline-block h-2 w-2 bg-[var(--accent)]" aria-hidden="true"></span>
							Heute für dich bereit
						</p>
						<button
							type="button"
							class="text-[11px] font-medium text-[var(--fg-muted)] underline-offset-2 hover:text-[var(--fg)] hover:underline"
							onclick={() => (gamificationStore.onboardingOpen = true)}
						>
							Plan anpassen
						</button>
					</div>

					<div class="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
						<div class="min-w-0">
							{#if firstGuidedStep}
								<h2
									class="font-editorial text-3xl leading-[1.05] font-bold text-[var(--fg)] sm:text-4xl"
								>
									{firstGuidedStep.title}
								</h2>
								<p class="mt-2 text-sm text-[var(--fg-secondary)]">
									{firstGuidedStep.subtitle}
								</p>
							{:else if resumeChapter}
								<h2 class="font-editorial text-3xl leading-tight font-bold text-[var(--fg)]">
									{resumeChapter.title}
								</h2>
							{:else if prioritySubject}
								<h2 class="font-editorial text-3xl leading-tight font-bold text-[var(--fg)]">
									Starte mit {prioritySubject.name}
								</h2>
							{/if}
						</div>

						<div class="flex shrink-0 flex-wrap items-center gap-2">
							{#if firstGuidedStep}
								<SprintDrillModal />
								<a
									href={firstGuidedStep.href}
									class="btn btn-primary shrink-0 !px-5 !py-2.5 text-sm font-semibold"
								>
									Jetzt starten
									<ArrowRight size={16} strokeWidth={2} />
								</a>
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
					</div>

					<!-- Today's route: waypoints strung on one red line -->
					{#if gamificationStore.guided && gamificationStore.guided.steps.length > 0}
						<ol class="relative mt-6 grid gap-4 sm:grid-cols-3 sm:gap-3">
							<span
								class="pointer-events-none absolute top-[13px] right-3 left-3 hidden h-0.5 bg-[var(--accent)] sm:block"
								aria-hidden="true"
							></span>
							{#each gamificationStore.guided.steps as step, idx (step.id)}
								{@const isCurrent = !step.completed && idx === currentGuidedIdx}
								<li class="relative">
									<a
										href={step.href}
										class={`group block h-full border-t border-[var(--border)] bg-[var(--surface)] p-3 transition-colors sm:border-t-0 sm:bg-transparent sm:p-0 ${
											isCurrent ? 'border-[var(--accent)]' : ''
										}`}
									>
										<span class="relative z-10 flex items-center justify-between gap-2">
											<span
												class={`font-editorial flex h-7 w-7 shrink-0 items-center justify-center border-2 text-xs font-bold ${
													step.completed
														? 'border-[var(--success)] bg-[var(--success)] text-[var(--surface-elevated)]'
														: isCurrent
															? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
															: 'border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--fg-muted)]'
												}`}
											>
												{#if step.completed}
													<Check size={14} strokeWidth={2.6} />
												{:else}
													{idx + 1}
												{/if}
											</span>
											<span
												class="bg-[var(--surface)] pl-2 text-[11px] whitespace-nowrap text-[var(--fg-muted)] sm:bg-[var(--surface-elevated)]"
											>
												{step.duration_min} Min · +{step.xp_reward} XP
											</span>
										</span>
										<span
											class={`mt-2 block text-[11px] font-semibold ${
												step.completed
													? 'text-[var(--success)]'
													: isCurrent
														? 'text-[var(--accent)]'
														: 'text-[var(--fg-muted)]'
											}`}
										>
											{step.completed
												? 'Erledigt'
												: isCurrent
													? 'Jetzt dran'
													: `Schritt ${idx + 1}`}
										</span>
										<span
											class={`mt-1 block text-sm leading-snug font-semibold group-hover:text-[var(--accent)] ${
												step.completed
													? 'text-[var(--fg-secondary)] line-through'
													: 'text-[var(--fg)]'
											}`}
										>
											{step.title}
										</span>
										<span class="mt-1 block text-xs text-[var(--fg-secondary)]">
											{step.subtitle}
										</span>
										<span class="mt-1.5 block text-[11px] text-[var(--fg-muted)]">
											{step.reason}
										</span>
									</a>
								</li>
							{/each}
						</ol>
					{/if}

					{#if resumeChapter}
						<div
							class="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[var(--border)] pt-3 text-xs text-[var(--fg-secondary)]"
						>
							<a
								href={`/kapitel/${encodeURIComponent(resumeChapter.slug)}`}
								class="inline-flex items-center gap-1.5 hover:text-[var(--fg)]"
							>
								<SubjectMark slug={resumeChapter.subject_slug} size="xs" />
								<span>
									Zuletzt: <strong class="font-semibold">{resumeChapter.title}</strong>
									({Math.round(resumeChapter.scroll_pct)}%)
								</span>
							</a>
							{#if resumeChapter.labId}
								<a
									href={`/labore?lab=${encodeURIComponent(resumeChapter.labId)}`}
									class="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline"
								>
									<Box size={12} strokeWidth={1.8} /> 3D-Labor
								</a>
							{/if}
							<a
								href="/ueben"
								class="inline-flex items-center gap-1 font-medium text-[var(--fg)] hover:text-[var(--accent)] hover:underline"
							>
								Drill-Generator
							</a>
							<a
								href="/probetests/muendlich"
								class="inline-flex items-center gap-1 hover:text-[var(--fg)]"
							>
								Mündlich
							</a>
							<a
								href="/werkzeuge?tab=karten"
								class="ml-auto inline-flex items-center gap-1 hover:text-[var(--fg)]"
							>
								<Layers size={12} strokeWidth={1.7} />
								{data.totals.flashcards_due} Karten fällig
							</a>
						</div>
					{/if}
				</div>

				<!-- Podcast: keep listening without leaving the route -->
				<div
					class="flex flex-col justify-between border-t border-[var(--border)] p-5 lg:border-t-0 lg:border-l"
				>
					<div>
						<div
							class="flex items-center justify-between text-[11px] font-semibold text-[var(--fg-muted)]"
						>
							<span class="inline-flex items-center gap-1.5">
								<Headphones size={13} strokeWidth={1.8} />
								Weiterhören
							</span>
							{#if resumePodcast}
								<span class="font-data">{formatDuration(resumePodcast.position_seconds)}</span>
							{/if}
						</div>

						{#if resumePodcast}
							<p class="mt-3 text-[11px] font-semibold text-[var(--accent)]">
								{resumePodcast.cleanCode}
							</p>
							<h3 class="font-editorial mt-1 text-lg leading-snug font-semibold text-[var(--fg)]">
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
			</div>
		</section>

		<!-- Flat progress strip: your stand on the route -->
		<section
			class="mt-8 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-[var(--border)] pt-5 lg:grid-cols-4"
		>
			<div>
				<p class="text-xs text-[var(--fg-muted)]">Kapitel gemeistert</p>
				<p class="font-editorial mt-1 text-3xl font-bold text-[var(--fg)] tabular-nums">
					{data.totals.chapters_mastered}
					<span class="text-sm font-medium text-[var(--fg-muted)]">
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
				<p class="font-editorial mt-1 text-3xl font-bold text-[var(--fg)] tabular-nums">
					{data.totals.objectives_checked}
					<span class="text-sm font-medium text-[var(--fg-muted)]">
						/ {data.totals.objectives_total}
					</span>
				</p>
				<div class="mt-2">
					<ProgressBar
						value={data.totals.objectives_checked}
						max={data.totals.objectives_total}
						label="Lernziele erledigt"
					/>
				</div>
			</div>

			<div>
				<p class="text-xs text-[var(--fg-muted)]">Karteikarten & Fehler</p>
				<a
					href="/werkzeuge?tab=karten"
					class="font-editorial mt-1 inline-flex items-baseline gap-2 text-3xl font-bold text-[var(--fg)] tabular-nums hover:text-[var(--accent)]"
				>
					{data.totals.flashcards_due}
					<span class="text-xs font-medium text-[var(--fg-muted)]">fällig</span>
				</a>
				<p class="mt-1 text-xs text-[var(--fg-muted)]">
					{data.totals.open_errors} offene Fehler
				</p>
			</div>

			<div>
				<p class="text-xs text-[var(--fg-muted)]">Verbleibende Lernzeit</p>
				<p class="font-editorial mt-1 text-3xl font-bold text-[var(--fg)] tabular-nums">
					{Math.round(data.totals.hours_remaining)} h
				</p>
				<p class="mt-1 text-xs text-[var(--fg-muted)]">
					{data.totals.podcasts_completed} / {data.totals.podcasts_total} Podcasts gehört
				</p>
			</div>
		</section>

		<!-- 3D- & Simulations-Atelier -->
		<section class="mt-10">
			<div
				class="flex flex-wrap items-baseline justify-between gap-3 border-b border-[var(--border)] pb-3"
			>
				<div>
					<h2 class="font-editorial text-2xl font-bold text-[var(--fg)]">
						3D- & Simulations-Atelier
					</h2>
					<p class="mt-0.5 text-xs text-[var(--fg-secondary)]">
						Begreife komplexe Prüfungsmodelle direkt interaktiv im Browser.
					</p>
				</div>
				<a
					href="/labore"
					class="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
				>
					Alle 12 Labore <ArrowRight size={13} strokeWidth={1.9} />
				</a>
			</div>

			<div class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
				{#each spotlightLabs as lab (lab.id)}
					<a
						href={`/labore?lab=${encodeURIComponent(lab.id)}`}
						class="group flex items-start justify-between gap-3 bg-[var(--surface-elevated)] p-4 transition-colors hover:bg-[var(--surface)]"
					>
						<div class="min-w-0">
							<div class="flex items-center gap-2">
								<SubjectMark slug={lab.subject} size="xs" />
								<span
									class="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--fg-muted)]"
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
						<ArrowRight
							size={16}
							strokeWidth={1.8}
							class="mt-1 shrink-0 text-[var(--fg-muted)] transition-colors group-hover:text-[var(--accent)]"
						/>
					</a>
				{/each}
			</div>
		</section>

		<!-- Subjects: eight signposts -->
		<section class="mt-10">
			<div
				class="flex flex-wrap items-baseline justify-between gap-3 border-b border-[var(--border)] pb-3"
			>
				<h2 class="font-editorial text-2xl font-bold text-[var(--fg)]">Deine 8 Fächer</h2>
				<a
					href="/faecher"
					class="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
				>
					Fachübersicht <ArrowRight size={13} strokeWidth={1.9} />
				</a>
			</div>

			<div class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
				{#each data.subjects as subj (subj.slug)}
					<a
						href={`/faecher/${subj.slug}`}
						class="group flex flex-col justify-between border-t-[3px] bg-[var(--surface-elevated)] p-4 transition-colors hover:bg-[var(--surface)]"
						style={`border-top-color: var(${subj.accent_token});`}
					>
						<div>
							<div class="flex items-center justify-between gap-2">
								<span
									class="font-editorial flex items-center gap-2 text-lg font-bold text-[var(--fg)] group-hover:text-[var(--accent)]"
								>
									<SubjectMark slug={subj.slug} size="xs" />
									{subj.name}
								</span>
								<span class="font-editorial text-sm font-bold text-[var(--fg)] tabular-nums">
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
								class="mt-2 flex items-center justify-between text-[11px] text-[var(--fg-muted)]"
							>
								<span>{subj.chapters_mastered}/{subj.chapters_total} Kapitel</span>
								<span>{Math.round(subj.hours_remaining)} h offen</span>
							</div>
						</div>
					</a>
				{/each}
			</div>
		</section>

		<!-- Gamification: streak, heatmap, achievements -->
		{#if gamificationStore.guided}
			<section class="mt-10 border-t-[2px] border-[var(--fg)] pt-5">
				<GamificationStrip state={gamificationStore.guided.gamification} />
				<div class="mt-4 space-y-4">
					<ConsistencyHeatmap days={gamificationStore.guided.gamification.heatmap} />
					<AchievementsGallery achievements={gamificationStore.guided.gamification.achievements} />
				</div>
			</section>
		{/if}

		<!-- Milestones -->
		<section class="mt-10 border-t border-[var(--border)] pt-5">
			<div class="flex flex-wrap items-baseline justify-between gap-2 pb-3">
				<h2 class="font-editorial text-xl font-bold text-[var(--fg)]">Hauptmeilensteine</h2>
				<a
					href="/zeitplan"
					class="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:underline"
				>
					<Calendar size={13} strokeWidth={1.8} />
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
									<span class="mt-0.5 block text-[11px] text-[var(--fg-muted)]">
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

		<GuidedOnboardingModal dashboard={data} />

		<!-- Bestehensnorm-Simulator modal -->
		{#if normModalOpen}
			<div
				class="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1012]/60 p-4"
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
					class="relative z-10 w-full max-w-lg border-t-[4px] border-[var(--accent)] bg-[var(--surface-elevated)] p-6"
					style="box-shadow: var(--shadow-floating);"
				>
					<button
						type="button"
						class="touch-target absolute top-3 right-3 inline-flex h-9 w-9 items-center justify-center text-[var(--fg-muted)] hover:bg-[var(--surface)] hover:text-[var(--fg)]"
						aria-label="Schliessen"
						onclick={() => (normModalOpen = false)}
					>
						<X size={18} strokeWidth={1.8} />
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
