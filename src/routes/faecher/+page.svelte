<script lang="ts">
	import { Box } from '@lucide/svelte';
	import { api } from '$lib/api/endpoints';
	import type { SubjectSummary } from '$lib/types';
	import SubjectMark from '$lib/components/SubjectMark.svelte';
	import ProgressBar from '$lib/components/ProgressBar.svelte';
	import ErrorState from '$lib/components/ErrorState.svelte';

	let subjects = $state<SubjectSummary[]>([]);
	let loading = $state(true);
	let errorMsg = $state<string | null>(null);
	let failedIllustrations = $state<Record<string, boolean>>({});

	const subjectLabCounts: Record<string, number> = {
		mathematik: 3,
		physik: 2,
		chemie: 2,
		biologie: 3,
		geografie: 1,
		geschichte: 1,
		deutsch: 1
	};

	async function load() {
		loading = true;
		errorMsg = null;
		try {
			subjects = await api.subjects();
		} catch (err) {
			errorMsg = err instanceof Error ? err.message : 'Fächer konnten nicht geladen werden.';
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		void load();
	});
</script>

<div class="mx-auto max-w-[1200px] px-4 py-6 md:px-8 md:py-8">
	<header
		class="flex flex-col gap-4 border-b-2 border-[var(--fg)] pb-5 sm:flex-row sm:items-end sm:justify-between"
	>
		<div>
			<p class="text-[11px] font-semibold text-[var(--accent)]">Dein roter Faden · Station 2</p>
			<h1
				class="font-editorial mt-1 text-4xl leading-none font-extrabold text-[var(--fg)] sm:text-5xl"
			>
				Lernen<span class="sr-only"> – Fächer & Lernmodule</span>
			</h1>
			<p class="mt-2 text-sm text-[var(--fg-secondary)]">
				Fächer & Lernmodule: 8 Prüfungsfächer · 69 interaktive Kapitel mit Lernzielen, Übungen,
				Musterlösungen und 3D-Laboren.
			</p>
		</div>
		<a href="/labore" class="btn btn-secondary shrink-0 self-start text-xs sm:self-auto">
			<Box size={15} strokeWidth={1.8} /> Alle 12 Labore öffnen
		</a>
	</header>

	{#if loading}
		<div class="grid gap-6 py-8 md:grid-cols-2 lg:grid-cols-3">
			{#each [1, 2, 3, 4, 5, 6] as n (n)}
				<div class="h-72 animate-pulse rounded-[2px] bg-[var(--surface)]"></div>
			{/each}
		</div>
	{:else if errorMsg}
		<div class="py-8">
			<ErrorState message={errorMsg} onRetry={load} />
		</div>
	{:else}
		<div class="grid gap-6 py-8 sm:grid-cols-2 xl:grid-cols-4">
			{#each subjects as subj (subj.slug)}
				{@const mastered = subj.chapters.filter((c) => c.status === 'gemeistert').length}
				{@const total = subj.chapters.length}
				{@const hours = subj.chapters.reduce((acc, c) => acc + (c.estimated_hours ?? 0), 0)}
				{@const labCount = subjectLabCounts[subj.slug] ?? 0}
				<a
					href={`/faecher/${subj.slug}`}
					class="group flex flex-col overflow-hidden border-t-[3px] bg-[var(--surface-elevated)] transition-colors hover:bg-[var(--surface)]"
					style={`border-top-color: var(${subj.accent_token});`}
				>
					<!-- Subject illustration: cool plate, quiet hover -->
					<div
						class="editorial-plate-frame relative aspect-[16/9] overflow-hidden border-b border-[var(--border)]"
					>
						{#if !failedIllustrations[subj.slug]}
							<img
								src={`/illustrations/${subj.slug}.png`}
								alt={`Illustration ${subj.name}`}
								loading="eager"
								class="editorial-plate-img h-full w-full object-cover group-hover:scale-[1.03]"
								onerror={() => {
									failedIllustrations = { ...failedIllustrations, [subj.slug]: true };
								}}
							/>
						{:else}
							<div
								class="flex h-full w-full flex-col justify-between p-4"
								style={`border-top: 4px solid var(${subj.accent_token});`}
							>
								<SubjectMark slug={subj.slug} showCode size="md" />
								<span class="font-editorial text-2xl font-medium text-[var(--fg-muted)]">
									{subj.name}
								</span>
							</div>
						{/if}
						{#if labCount > 0}
							<span
								class="font-data absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-elevated)]/95 px-1.5 py-0.5 text-[10px] font-medium text-[var(--fg)]"
							>
								<Box size={10} strokeWidth={1.8} />
								{labCount}
								{labCount === 1 ? 'Labor' : 'Labore'}
							</span>
						{/if}
					</div>

					<div class="flex flex-1 flex-col p-4">
						<div class="flex items-center gap-2">
							<SubjectMark slug={subj.slug} size="xs" />
							<h2
								class="font-editorial text-xl font-bold text-[var(--fg)] group-hover:text-[var(--accent)]"
							>
								{subj.name}
							</h2>
						</div>

						<p class="mt-1 text-xs text-[var(--fg-secondary)]">
							Gap: {subj.bm_gap_summary} · {hours} Std.
						</p>

						<div class="mt-auto pt-4">
							<div
								class="mb-1.5 flex items-center justify-between text-[11px] text-[var(--fg-muted)]"
							>
								<span>Fortschritt</span>
								<span class="font-data">{mastered}/{total} Kapitel</span>
							</div>
							<ProgressBar
								value={mastered}
								max={total}
								color={`var(${subj.accent_token})`}
								label={`Fortschritt ${subj.name}`}
							/>
						</div>
					</div>
				</a>
			{/each}
		</div>
	{/if}
</div>
