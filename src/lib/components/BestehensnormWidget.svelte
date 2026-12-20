<script lang="ts">
	import { Check, Minus, X } from '@lucide/svelte';
	import { evaluateBestehensnorm, formatGrade } from '$lib/domain/grades';
	import type { BestehensnormArea } from '$lib/types';

	let {
		initialAreas,
		title = 'Bestehensnorm-Simulator',
		hasAttempts = false
	}: {
		initialAreas: BestehensnormArea[];
		title?: string;
		/** Whether any real Probetest attempt exists; defaults to neutral "offen". */
		hasAttempts?: boolean;
	} = $props();

	let areas = $state<BestehensnormArea[]>([]);
	let edited = $state(false);

	$effect(() => {
		if (initialAreas.length > 0 && areas.length === 0) {
			areas = initialAreas.map((a) => ({ ...a }));
		}
	});

	const result = $derived(evaluateBestehensnorm(areas));
	const showNeutral = $derived(!hasAttempts && !edited);
	const gradeOptions = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6];

	function updateGrade(index: number, next: number) {
		edited = true;
		areas = areas.map((a, i) => (i === index ? { ...a, grade: next } : a));
	}
</script>

<section>
	<div class="flex flex-wrap items-baseline justify-between gap-2 pb-3">
		<h2 class="font-editorial text-2xl leading-tight font-semibold text-[var(--fg)]">{title}</h2>
		{#if showNeutral}
			<span
				class="font-data inline-flex items-center gap-1.5 bg-[var(--surface-sunken)] px-2 py-0.5 text-[11px] font-medium text-[var(--fg-secondary)]"
			>
				<Minus size={13} strokeWidth={2.2} aria-hidden="true" />
				Noch offen
			</span>
		{:else}
			<span
				class={`font-data inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-medium ${
					result.passed
						? 'bg-[var(--success-soft)] text-[var(--success)]'
						: 'bg-[var(--danger-soft)] text-[var(--danger)]'
				}`}
			>
				{#if result.passed}
					<Check size={13} strokeWidth={2.2} aria-hidden="true" />
					Bestanden
				{:else}
					<X size={13} strokeWidth={2.2} aria-hidden="true" />
					Nicht bestanden
				{/if}
			</span>
		{/if}
	</div>

	{#if showNeutral}
		<p
			class="font-data -mt-1 mb-3 text-[10px] leading-relaxed tracking-[0.02em] text-[var(--fg-secondary)]"
		>
			Noch keine Prüfung absolviert — Startwerte für die Simulation.
		</p>
	{/if}

	<div class="border-t border-[var(--border)]">
		{#each areas as area, i (area.area)}
			<div class="flex items-center justify-between gap-3 border-b border-[var(--border)] py-2.5">
				<span class="min-w-0 truncate text-sm text-[var(--fg)]">{area.label}</span>
				<select
					aria-label={`Note ${area.label}`}
					class="font-data field-select w-24 text-right text-sm"
					value={area.grade}
					onchange={(e) => updateGrade(i, Number((e.currentTarget as HTMLSelectElement).value))}
				>
					{#each gradeOptions as g (g)}
						<option value={g}>{g.toFixed(1)}</option>
					{/each}
				</select>
			</div>
		{/each}
	</div>

	<div class="mt-5 grid grid-cols-3 gap-4">
		<div>
			<div class="font-editorial text-3xl leading-none font-medium text-[var(--fg)] tabular-nums">
				{formatGrade(result.sum)}
			</div>
			<div class="font-data mt-1.5 text-[10px] tracking-[0.03em] text-[var(--fg-secondary)]">
				Summe (≥ 20.0)
			</div>
		</div>
		<div>
			<div
				class={`font-editorial text-3xl leading-none font-medium tabular-nums ${
					result.below_4_count <= 2 ? 'text-[var(--fg)]' : 'text-[var(--danger)]'
				}`}
			>
				{result.below_4_count} / 2
			</div>
			<div class="font-data mt-1.5 text-[10px] tracking-[0.03em] text-[var(--fg-secondary)]">
				Unter 4.0
			</div>
		</div>
		<div>
			<div
				class={`font-editorial text-3xl leading-none font-medium tabular-nums ${
					result.min_grade >= 2.0 ? 'text-[var(--fg)]' : 'text-[var(--danger)]'
				}`}
			>
				{formatGrade(result.min_grade)}
			</div>
			<div class="font-data mt-1.5 text-[10px] tracking-[0.03em] text-[var(--fg-secondary)]">
				Tiefste (≥ 2.0)
			</div>
		</div>
	</div>
</section>
