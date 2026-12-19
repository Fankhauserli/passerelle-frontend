<script lang="ts">
	import {
		BookOpen,
		Calendar,
		Check,
		Headphones,
		Layers,
		Play,
		AlertTriangle
	} from '@lucide/svelte';
	import { api } from '$lib/api/endpoints';
	import { DEFAULT_EXAM_DATES, PRUEFUNGSBEREICHE } from '$lib/domain/subjects';
	import { daysUntil, formatDateCh, formatDuration } from '$lib/domain/countdown';
	import type { DashboardResponse, Milestone } from '$lib/types';
	import SubjectMark from '$lib/components/SubjectMark.svelte';
	import ProgressBar from '$lib/components/ProgressBar.svelte';
	import BestehensnormWidget from '$lib/components/BestehensnormWidget.svelte';
	import ErrorState from '$lib/components/ErrorState.svelte';
	import { playerStore } from '$lib/stores/player.svelte';
	import { uiStore } from '$lib/stores/ui.svelte';

	let data = $state<DashboardResponse | null>(null);
	let loading = $state(true);
	let errorMsg = $state<string | null>(null);

	async function load() {
		loading = true;
		errorMsg = null;
		try {
			data = await api.dashboard();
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

	function playResumePodcast() {
		if (!data?.continue_listening) return;
		const p = data.continue_listening;
		void playerStore.loadAndPlay(
			{
				slug: p.slug,
				episodeCode: p.episode_code,
				title: p.title,
				audioUrl: `/api/media/audio/${encodeURIComponent(p.slug)}.mp3`
			},
			p.position_seconds
		);
	}
</script>

<div class="mx-auto max-w-[1160px] px-4 py-6 md:px-8 md:py-9">
	<!-- Editorial Masthead -->
	<header class="border-b border-[var(--border-strong)] pb-6">
		<div class="flex flex-wrap items-baseline justify-between gap-4">
			<div>
				<h1 class="font-editorial text-3xl font-medium tracking-tight text-[var(--fg)]">
					Atelier-Übersicht
				</h1>
				<p class="mt-1 text-sm text-[var(--fg-secondary)]">
					Ergänzungsprüfung Passerelle Sommersession 2027 · Regionalgeografie:
					<strong class="font-semibold text-[var(--fg)]">
						{data?.exam_dates.regional_geo_focus ?? DEFAULT_EXAM_DATES.regional_geo_focus}
					</strong>
				</p>
			</div>

			{#if data}
				<div
					class="font-data grid w-full grid-cols-3 gap-3 sm:flex sm:w-auto sm:flex-wrap sm:gap-6 sm:text-right"
				>
					<div>
						<div class="text-xl font-semibold text-[var(--accent)] sm:text-2xl">
							{Math.max(0, daysUntil(data.exam_dates.written_start))} d
						</div>
						<div class="text-[11px] leading-tight text-[var(--fg-muted)]">
							Schriftlich
							<span class="hidden sm:inline">({formatDateCh(data.exam_dates.written_start)})</span>
						</div>
					</div>
					<div>
						<div class="text-xl font-semibold text-[var(--fg)] sm:text-2xl">
							{Math.max(0, daysUntil(data.exam_dates.oral_start))} d
						</div>
						<div class="text-[11px] leading-tight text-[var(--fg-muted)]">
							Mündlich
							<span class="hidden sm:inline">({formatDateCh(data.exam_dates.oral_start)})</span>
						</div>
					</div>
					<div>
						<div class="text-xl font-semibold text-[var(--fg-secondary)] sm:text-2xl">
							{Math.max(0, daysUntil(data.exam_dates.registration_close))} d
						</div>
						<div class="text-[11px] leading-tight text-[var(--fg-muted)]">
							Anmeldung
							<span class="hidden sm:inline">
								({formatDateCh(data.exam_dates.registration_close)})
							</span>
						</div>
					</div>
				</div>
			{/if}
		</div>
	</header>

	{#if loading}
		<div class="space-y-6 py-8">
			<div class="h-24 animate-pulse rounded-[2px] bg-[var(--surface)]"></div>
			<div class="grid gap-6 md:grid-cols-2">
				<div class="h-64 animate-pulse rounded-[2px] bg-[var(--surface)]"></div>
				<div class="h-64 animate-pulse rounded-[2px] bg-[var(--surface)]"></div>
			</div>
		</div>
	{:else if errorMsg}
		<div class="py-8">
			<ErrorState message={errorMsg} onRetry={load} />
		</div>
	{:else if data}
		<!-- Core Metrics Strip -->
		<section
			class="grid grid-cols-2 gap-x-6 gap-y-4 border-b border-[var(--border)] py-6 lg:grid-cols-4"
		>
			<div>
				<p class="text-xs text-[var(--fg-muted)]">Kapitel gemeistert</p>
				<p class="font-data mt-1 text-2xl font-semibold text-[var(--fg)]">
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
				<p class="font-data mt-1 text-2xl font-semibold text-[var(--fg)]">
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
				<p class="text-xs text-[var(--fg-muted)]">Fällige Karteikarten</p>
				<a
					href="/werkzeuge?tab=karten"
					class="font-data mt-1 inline-flex items-baseline gap-2 text-2xl font-semibold text-[var(--fg)] hover:text-[var(--accent)]"
				>
					{data.totals.flashcards_due}
					<Layers size={15} strokeWidth={1.7} class="text-[var(--accent)]" />
				</a>
				<p class="mt-1 text-xs text-[var(--fg-muted)]">
					Offene Fehler: {data.totals.open_errors}
				</p>
			</div>

			<div>
				<p class="text-xs text-[var(--fg-muted)]">Verbleibende Lernzeit</p>
				<p class="font-data mt-1 text-2xl font-semibold text-[var(--fg)]">
					{Math.round(data.totals.hours_remaining)} h
				</p>
				<p class="mt-1 text-xs text-[var(--fg-muted)]">
					Podcasts: {data.totals.podcasts_completed} / {data.totals.podcasts_total}
				</p>
			</div>
		</section>

		<!-- Asymmetric Main Grid -->
		<div class="grid gap-10 pt-8 lg:grid-cols-[1fr_340px]">
			<!-- Left Column: Continue + 8 Fächer Progress Matrix -->
			<div class="space-y-10">
				<!-- Resume Cards -->
				{#if data.continue_reading || data.continue_listening}
					<section class="grid gap-4 sm:grid-cols-2">
						{#if data.continue_reading}
							<a
								href={`/kapitel/${encodeURIComponent(data.continue_reading.slug)}`}
								class="group flex min-w-0 flex-col justify-between overflow-hidden border-t border-b border-[var(--border-strong)] bg-[var(--surface)] p-4 hover:border-[var(--accent)]"
							>
								<div class="flex items-center gap-2 text-xs text-[var(--fg-muted)]">
									<BookOpen size={14} strokeWidth={1.7} />
									Weiterlesen
								</div>
								<div class="mt-2 flex min-w-0 items-center gap-2">
									<SubjectMark slug={data.continue_reading.subject_slug} size="xs" />
									<p
										class="font-editorial min-w-0 truncate text-base font-medium text-[var(--fg)] group-hover:text-[var(--accent)]"
									>
										{data.continue_reading.title}
									</p>
								</div>
								<div class="mt-3">
									<ProgressBar value={data.continue_reading.scroll_pct} label="Lesefortschritt" />
								</div>
							</a>
						{/if}

						{#if data.continue_listening}
							<button
								type="button"
								class="group flex min-w-0 flex-col justify-between overflow-hidden border-t border-b border-[var(--border-strong)] bg-[var(--surface)] p-4 text-left hover:border-[var(--accent)]"
								onclick={playResumePodcast}
							>
								<div class="flex items-center justify-between text-xs text-[var(--fg-muted)]">
									<span class="flex items-center gap-2">
										<Headphones size={14} strokeWidth={1.7} />
										Weiterhören
									</span>
									<span class="font-data">
										{formatDuration(data.continue_listening.position_seconds)}
									</span>
								</div>
								<div class="mt-2 flex items-center justify-between gap-2">
									<p
										class="font-editorial truncate text-base font-medium text-[var(--fg)] group-hover:text-[var(--accent)]"
									>
										<span class="font-data mr-1.5 text-xs font-semibold text-[var(--accent)]">
											{data.continue_listening.episode_code}
										</span>
										{data.continue_listening.title}
									</p>
									<span
										class="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-fg)]"
									>
										<Play size={13} strokeWidth={2} class="ml-0.5" />
									</span>
								</div>
								<div class="mt-3">
									<ProgressBar
										value={data.continue_listening.position_seconds}
										max={data.continue_listening.duration_seconds || 1}
										label="Podcast-Fortschritt"
									/>
								</div>
							</button>
						{/if}
					</section>
				{/if}

				<!-- 5 Prüfungsbereiche & 8 Fächer Progress Matrix -->
				<section>
					<div class="flex items-baseline justify-between gap-3 pb-3">
						<h2 class="font-editorial text-xl font-semibold text-[var(--fg)]">
							Prüfungsbereiche & Fächer
						</h2>
						<a href="/faecher" class="text-xs font-medium text-[var(--accent)] hover:underline">
							Alle Fächer
						</a>
					</div>

					<div class="overflow-x-auto border-t border-b border-[var(--border-strong)]">
						<table class="w-full border-collapse text-sm">
							<thead class="bg-[var(--surface)] text-left text-xs text-[var(--fg-secondary)]">
								<tr>
									<th class="px-3 py-2.5 font-semibold">Fach</th>
									<th class="hidden px-3 py-2.5 font-semibold sm:table-cell">BM-Gap</th>
									<th class="px-3 py-2.5 text-right font-semibold">Kapitel</th>
									<th class="px-3 py-2.5 text-right font-semibold">Reststd.</th>
									<th class="w-28 px-3 py-2.5 font-semibold">Stand</th>
								</tr>
							</thead>
							<tbody class="divide-y divide-[var(--border)]">
								{#each data.subjects as subj (subj.slug)}
									<tr class="hover:bg-[var(--surface)]">
										<td class="px-3 py-2.5">
											<a
												href={`/faecher/${subj.slug}`}
												class="flex items-center gap-2.5 font-medium text-[var(--fg)] hover:text-[var(--accent)]"
											>
												<SubjectMark slug={subj.slug} size="sm" />
												<span>{subj.name}</span>
											</a>
										</td>
										<td class="hidden px-3 py-2.5 text-xs text-[var(--fg-secondary)] sm:table-cell">
											<span class="inline-flex items-center gap-1">
												{#if subj.bm_gap_summary.toLowerCase().includes('sehr hoch')}
													<AlertTriangle size={12} strokeWidth={1.8} class="text-[var(--danger)]" />
												{/if}
												{subj.bm_gap_summary}
											</span>
										</td>
										<td class="font-data px-3 py-2.5 text-right text-xs text-[var(--fg)]">
											{subj.chapters_mastered}/{subj.chapters_total}
										</td>
										<td class="font-data px-3 py-2.5 text-right text-xs text-[var(--fg-secondary)]">
											{Math.round(subj.hours_remaining)} h
										</td>
										<td class="px-3 py-2.5">
											<div class="flex items-center gap-2">
												<ProgressBar
													value={subj.progress_pct}
													color={`var(${subj.accent_token})`}
													label={`Fortschritt ${subj.name}`}
												/>
												<span class="font-data w-8 text-right text-[11px] text-[var(--fg-muted)]">
													{subj.progress_pct}%
												</span>
											</div>
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>

					<div class="mt-3 flex flex-wrap gap-2 text-xs text-[var(--fg-muted)]">
						{#each PRUEFUNGSBEREICHE as area (area.key)}
							<span
								class="rounded-[2px] border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5"
							>
								<strong class="font-data text-[var(--fg-secondary)]">{area.short}</strong>
								{area.label}
							</span>
						{/each}
					</div>
				</section>
			</div>

			<!-- Right Column: Bestehensnorm + 8 Hauptmeilensteine -->
			<div class="space-y-8">
				<BestehensnormWidget initialAreas={data.bestehensnorm.areas} />

				<section class="border-t border-[var(--border-strong)] pt-4">
					<div class="flex items-baseline justify-between gap-2 pb-3">
						<h2 class="font-editorial text-lg font-semibold text-[var(--fg)]">Hauptmeilensteine</h2>
						<a
							href="/zeitplan"
							class="inline-flex items-center gap-1 text-xs text-[var(--accent)] hover:underline"
						>
							<Calendar size={12} strokeWidth={1.7} />
							Zeitplan
						</a>
					</div>

					<ul class="divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
						{#each data.milestones as m (m.id)}
							<li>
								<label
									class="flex cursor-pointer items-start gap-2.5 py-2.5 text-sm hover:bg-[var(--surface)]/60"
								>
									<input
										type="checkbox"
										checked={m.completed}
										onchange={() => void toggleMilestone(m)}
										class="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent)]"
									/>
									<span class="min-w-0 flex-1">
										<span
											class={m.completed
												? 'text-[var(--fg-muted)] line-through'
												: 'text-[var(--fg)]'}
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
			</div>
		</div>
	{/if}
</div>
