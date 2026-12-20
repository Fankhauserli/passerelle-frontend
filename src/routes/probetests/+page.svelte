<script lang="ts">
	import { Clock, FileCheck, Mic } from '@lucide/svelte';
	import { api } from '$lib/api/endpoints';
	import { formatCleanTitle } from '$lib/domain/format';
	import { formatGrade } from '$lib/domain/grades';
	import type { ProbetestSummary } from '$lib/types';
	import ErrorState from '$lib/components/ErrorState.svelte';

	let exams = $state<ProbetestSummary[]>([]);
	let loading = $state(true);
	let errorMsg = $state<string | null>(null);

	async function load() {
		loading = true;
		errorMsg = null;
		try {
			exams = await api.probetests();
		} catch (err) {
			errorMsg = err instanceof Error ? err.message : 'Probetests konnten nicht geladen werden.';
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		void load();
	});
</script>

<div class="mx-auto max-w-[1040px] px-4 py-6 md:px-8 md:py-9">
	<header
		class="flex flex-col gap-4 border-b border-[var(--border-strong)] pb-5 sm:flex-row sm:items-end sm:justify-between"
	>
		<div>
			<h1 class="font-editorial text-3xl font-medium text-[var(--fg)]">Probetests</h1>
			<p class="mt-1 text-sm text-[var(--fg-secondary)]">
				Alle 5 offiziellen SBFI/SMK-Prüfungssimulationen mit Countdown-Timer, versteckten
				Musterlösungen und Schweizer Notenrechner (1.0–6.0).
			</p>
		</div>
		<a href="/probetests/muendlich" class="btn btn-primary shrink-0 text-xs">
			<Mic size={15} strokeWidth={1.8} />
			Mündliche Prüfung simulieren
		</a>
	</header>

	{#if loading}
		<div class="space-y-4 py-8">
			{#each [1, 2, 3] as n (n)}
				<div class="h-28 animate-pulse rounded-[2px] bg-[var(--surface)]"></div>
			{/each}
		</div>
	{:else if errorMsg}
		<div class="py-8">
			<ErrorState message={errorMsg} onRetry={load} />
		</div>
	{:else}
		<div class="divide-y divide-[var(--border)] border-b border-[var(--border-strong)]">
			{#each exams as exam (exam.slug)}
				<article class="flex flex-col gap-4 py-6 sm:flex-row sm:items-center sm:justify-between">
					<div class="min-w-0">
						<a
							href={`/probetests/${encodeURIComponent(exam.slug)}`}
							class="font-editorial text-2xl font-medium text-[var(--fg)] hover:text-[var(--accent)]"
						>
							{formatCleanTitle(exam.title, exam.slug)}
						</a>
						<div
							class="font-data mt-2 flex flex-wrap items-center gap-4 text-xs text-[var(--fg-secondary)]"
						>
							<span class="inline-flex items-center gap-1">
								<Clock size={13} strokeWidth={1.7} />
								Schriftlich {exam.written_minutes} min
							</span>
							{#if exam.written_max_points}
								<span>{exam.written_max_points} Punkte</span>
							{/if}
							{#if exam.has_oral}
								<span class="inline-flex items-center gap-1">
									<Mic size={13} strokeWidth={1.7} />
									Mündlich {exam.oral_prep_minutes ?? 15}+{exam.oral_exam_minutes ?? 15} min
								</span>
							{/if}
							<span>{exam.attempt_count} {exam.attempt_count === 1 ? 'Versuch' : 'Versuche'}</span>
						</div>
					</div>

					<div class="flex shrink-0 items-center gap-4">
						<div class="text-right">
							<div class="font-data text-2xl font-semibold text-[var(--fg)]">
								{formatGrade(exam.best_grade)}
							</div>
							<div class="text-[11px] text-[var(--fg-muted)]">Beste Note</div>
						</div>
						<a href={`/probetests/${encodeURIComponent(exam.slug)}`} class="btn btn-primary">
							<FileCheck size={15} strokeWidth={1.8} />
							Öffnen
						</a>
					</div>
				</article>
			{/each}
		</div>
	{/if}
</div>
