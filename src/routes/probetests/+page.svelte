<script lang="ts">
	import { ArrowRight, Calculator, Clock, Mic } from '@lucide/svelte';
	import { api } from '$lib/api/endpoints';
	import { formatCleanTitle } from '$lib/domain/format';
	import { formatGrade } from '$lib/domain/grades';
	import { PRUEFUNGSBEREICHE } from '$lib/domain/subjects';
	import type { ProbetestSummary } from '$lib/types';
	import ErrorState from '$lib/components/ErrorState.svelte';

	let exams = $state<ProbetestSummary[]>([]);
	let loading = $state(true);
	let errorMsg = $state<string | null>(null);

	const route = [
		{ n: 1, label: 'Heute', href: '/' },
		{ n: 2, label: 'Lernen', href: '/faecher' },
		{ n: 3, label: 'Üben', href: '/ueben' },
		{ n: 4, label: 'Prüfen', href: '/probetests' }
	];

	function latestGradeFor(exam: ProbetestSummary): number | null {
		const attempt = exam.latest_attempt;
		const attemptGrade = attempt?.final_grade ?? attempt?.written_grade ?? null;
		if (attemptGrade !== null) return attemptGrade;
		// Defensive fallback for older API payloads that omit latest_attempt.
		if ((exam.attempt_count ?? 0) > 0 && exam.best_grade != null) return exam.best_grade;
		return null;
	}

	const totalAttempts = $derived(exams.reduce((sum, exam) => sum + (exam.attempt_count ?? 0), 0));
	const passedExams = $derived(
		exams.filter((exam) => {
			const grade = latestGradeFor(exam);
			return grade !== null && grade >= 4;
		}).length
	);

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
		class="flex flex-col gap-4 border-b-2 border-[var(--fg)] pb-5 sm:flex-row sm:items-end sm:justify-between"
	>
		<div>
			<p class="text-[11px] font-semibold text-[var(--accent)]">Dein roter Faden · Station 4</p>
			<h1
				class="font-editorial mt-1 text-4xl leading-none font-extrabold text-[var(--fg)] sm:text-5xl"
			>
				Prüfen<span class="sr-only"> – Probetests</span>
			</h1>
			<p class="mt-2 text-sm text-[var(--fg-secondary)]">
				Alle 5 offiziellen SBFI/SMK-Prüfungssimulationen mit Countdown-Timer, versteckten
				Musterlösungen und Schweizer Notenrechner (1.0–6.0).
			</p>
		</div>
		<a href="/probetests/muendlich" class="btn btn-primary shrink-0 text-xs">
			<Mic size={15} strokeWidth={1.8} />
			Mündliche Prüfung simulieren
		</a>
	</header>

	<!-- The red thread: four waypoints, this page is station 4 -->
	<nav aria-label="Roter Faden: Stationen" class="mt-4">
		<ol class="flex flex-wrap items-center gap-y-2 text-xs">
			{#each route as step, i (step.n)}
				<li class="flex items-center">
					<a
						href={step.href}
						aria-current={step.n === 4 ? 'page' : undefined}
						class={`group inline-flex items-center gap-1.5 px-1 py-0.5 ${
							step.n === 4
								? 'text-[var(--fg)]'
								: 'text-[var(--fg-secondary)] hover:text-[var(--fg)]'
						}`}
					>
						<span
							class={`font-editorial flex h-5 w-5 items-center justify-center border-2 text-[10px] font-bold ${
								step.n === 4
									? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
									: 'border-[var(--border-strong)] bg-[var(--bg)] text-[var(--fg-muted)] group-hover:border-[var(--accent)] group-hover:text-[var(--accent)]'
							}`}
						>
							{step.n}
						</span>
						<span class={step.n === 4 ? 'font-semibold' : ''}>{step.label}</span>
					</a>
					{#if i < route.length - 1}
						<span class="mx-1 h-0.5 w-3 bg-[var(--accent)] sm:w-7" aria-hidden="true"></span>
					{/if}
				</li>
			{/each}
		</ol>
	</nav>

	{#if loading}
		<div class="space-y-4 py-8">
			{#each [1, 2, 3] as n (n)}
				<div class="h-28 animate-pulse bg-[var(--surface)]"></div>
			{/each}
		</div>
	{:else if errorMsg}
		<div class="py-8">
			<ErrorState message={errorMsg} onRetry={load} />
		</div>
	{:else}
		<div
			class="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 border-y border-[var(--border)] py-3 text-xs text-[var(--fg-secondary)]"
		>
			<span class="inline-flex items-baseline gap-1.5">
				<strong class="font-editorial text-base font-bold text-[var(--fg)]">
					{exams.length}
				</strong>
				Prüfungsbereiche
			</span>
			<span class="inline-flex items-baseline gap-1.5">
				<strong class="font-editorial text-base font-bold text-[var(--fg)]">
					{totalAttempts}
				</strong>
				Versuche
			</span>
			<span class="inline-flex items-baseline gap-1.5">
				<strong class="font-editorial text-base font-bold text-[var(--fg)]">
					{passedExams}
				</strong>
				bestanden
			</span>
			<span class="inline-flex items-center gap-1.5 text-[var(--fg-muted)] sm:ml-auto">
				<Calculator size={13} strokeWidth={1.8} />
				Bestehensnorm: Schnitt ≥ 4.0, höchstens 2 Noten unter 4.0
			</span>
		</div>

		{#if exams.length === 0}
			<p class="border-b border-[var(--border)] py-8 text-sm text-[var(--fg-muted)]">
				Noch keine Probetests verfügbar.
			</p>
		{:else}
			<ul class="divide-y divide-[var(--border)] border-b border-[var(--border-strong)]">
				{#each exams as exam, idx (exam.slug)}
					{@const title = formatCleanTitle(exam.title, exam.slug)}
					{@const area = PRUEFUNGSBEREICHE.find((item) => item.key === exam.pruefungsbereich)}
					{@const sortOrder = String(exam.sort_order ?? idx + 1).padStart(2, '0')}
					{@const attemptCount = exam.attempt_count ?? 0}
					{@const bestGrade = exam.best_grade ?? null}
					{@const latestGrade = latestGradeFor(exam)}
					{@const passed = latestGrade !== null && latestGrade >= 4}
					<li>
						<article
							class="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
						>
							<div class="min-w-0">
								<div
									class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--fg-muted)]"
								>
									<span class="font-editorial font-bold text-[var(--accent)]">
										{sortOrder}
									</span>
									<span class="h-1 w-1 bg-[var(--border-strong)]" aria-hidden="true"></span>
									<span>{area?.label ?? exam.pruefungsbereich}</span>
									{#if exam.has_oral}
										<span class="hidden sm:inline">· mit mündlicher Prüfung</span>
									{/if}
								</div>
								<a
									href={`/probetests/${encodeURIComponent(exam.slug)}`}
									class="font-editorial mt-1 block text-xl leading-snug font-bold text-[var(--fg)] hover:text-[var(--accent)] sm:text-2xl"
								>
									{title}
								</a>
								<div
									class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[var(--fg-secondary)]"
								>
									<span class="inline-flex items-center gap-1.5">
										<Clock size={13} strokeWidth={1.7} />
										Schriftlich {exam.written_minutes} min
									</span>
									{#if exam.written_max_points}
										<span>{exam.written_max_points} Punkte</span>
									{/if}
									{#if exam.has_oral}
										<span class="inline-flex items-center gap-1.5">
											<Mic size={13} strokeWidth={1.7} />
											Mündlich {exam.oral_prep_minutes ?? 15}+{exam.oral_exam_minutes ?? 15} min
										</span>
									{/if}
									<span>
										{attemptCount}
										{attemptCount === 1 ? 'Versuch' : 'Versuche'}
									</span>
								</div>
							</div>

							<div class="flex shrink-0 items-center justify-between gap-4 sm:justify-end">
								<div class="text-right">
									{#if latestGrade !== null}
										<div
											class={`font-editorial text-2xl leading-none font-bold tabular-nums ${
												passed ? 'text-[var(--success)]' : 'text-[var(--danger)]'
											}`}
										>
											{formatGrade(latestGrade)}
										</div>
										<div
											class={`mt-1 text-[11px] font-semibold ${
												passed ? 'text-[var(--success)]' : 'text-[var(--danger)]'
											}`}
										>
											{passed ? 'Bestanden' : 'Nicht bestanden'}
										</div>
									{:else}
										<div
											class="font-editorial text-2xl leading-none font-bold text-[var(--fg-muted)]"
										>
											–
										</div>
										<div class="mt-1 text-[11px] text-[var(--fg-muted)]">Noch offen</div>
									{/if}
									{#if bestGrade !== null}
										<div class="mt-0.5 text-[11px] text-[var(--fg-muted)]">
											Beste: {formatGrade(bestGrade)}
										</div>
									{/if}
								</div>
								<a
									href={`/probetests/${encodeURIComponent(exam.slug)}`}
									class={`btn shrink-0 ${attemptCount > 0 ? 'btn-secondary' : 'btn-primary'}`}
									aria-label={`${attemptCount > 0 ? 'Probetest wiederholen' : 'Probetest starten'}: ${title}`}
								>
									{attemptCount > 0 ? 'Wiederholen' : 'Starten'}
									<ArrowRight size={15} strokeWidth={1.8} />
								</a>
							</div>
						</article>
					</li>
				{/each}
			</ul>
		{/if}

		<!-- Oral exam simulator: distinct entry below the written mock exams -->
		<section
			class="mt-8 flex flex-col gap-4 border border-t-[3px] border-[var(--border)] border-t-[var(--accent)] bg-[var(--surface-elevated)] p-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
		>
			<div class="min-w-0">
				<p class="text-[11px] font-semibold text-[var(--accent)]">Mündliche Prüfung · SBFI / SMK</p>
				<h2 class="font-editorial mt-1 text-xl font-bold text-[var(--fg)]">
					15 Min Vorbereitung, 15 Min Gespräch
				</h2>
				<p class="mt-1 text-sm text-[var(--fg-secondary)]">
					Simuliere das Prüfungsgespräch mit Timer, Stichwortkarte und SMK-Selbsteinschätzung — für
					Mathematik, Deutsch und Englisch.
				</p>
			</div>
			<a href="/probetests/muendlich" class="btn btn-secondary shrink-0 self-start sm:self-auto">
				<Mic size={15} strokeWidth={1.8} />
				Simulator öffnen
			</a>
		</section>
	{/if}
</div>
