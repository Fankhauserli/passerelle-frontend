<script lang="ts">
	import { Check, X } from '@lucide/svelte';
	import { evaluateBestehensnorm, formatGrade } from '$lib/domain/grades';
	import type { BestehensnormArea } from '$lib/types';

	let {
		initialAreas,
		title = 'Bestehensnorm-Simulator'
	}: {
		initialAreas: BestehensnormArea[];
		title?: string;
	} = $props();

	let areas = $state<BestehensnormArea[]>([]);

	$effect(() => {
		if (initialAreas.length > 0 && areas.length === 0) {
			areas = initialAreas.map((a) => ({ ...a }));
		}
	});

	const result = $derived(evaluateBestehensnorm(areas));
	const gradeOptions = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6];

	function updateGrade(index: number, next: number) {
		areas = areas.map((a, i) => (i === index ? { ...a, grade: next } : a));
	}
</script>

<section class="border-t border-[var(--border-strong)] pt-4">
	<div class="flex flex-wrap items-baseline justify-between gap-2 pb-3">
		<h2 class="font-editorial text-lg font-semibold text-[var(--fg)]">{title}</h2>
		<span
			class={`inline-flex items-center gap-1.5 rounded-[2px] border px-2 py-0.5 text-xs font-semibold ${
				result.passed
					? 'border-[var(--success)]/40 bg-[var(--success-soft)] text-[var(--success)]'
					: 'border-[var(--danger)]/40 bg-[var(--danger-soft)] text-[var(--danger)]'
			}`}
		>
			{#if result.passed}
				<Check size={13} strokeWidth={2.2} />
				Bestanden
			{:else}
				<X size={13} strokeWidth={2.2} />
				Nicht bestanden
			{/if}
		</span>
	</div>

	<div class="divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
		{#each areas as area, i (area.area)}
			<div class="flex items-center justify-between gap-3 py-2.5">
				<span class="min-w-0 truncate text-sm text-[var(--fg)]">{area.label}</span>
				<select
					aria-label={`Note ${area.label}`}
					class="font-data w-20 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-2 py-1 text-right text-sm font-medium text-[var(--fg)]"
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

	<div class="mt-3 grid grid-cols-3 gap-3 text-center">
		<div>
			<div class="font-data text-lg font-semibold text-[var(--fg)]">
				{formatGrade(result.sum)}
			</div>
			<div class="text-[11px] text-[var(--fg-muted)]">Summe (≥ 20.0)</div>
		</div>
		<div>
			<div
				class={`font-data text-lg font-semibold ${
					result.below_4_count <= 2 ? 'text-[var(--fg)]' : 'text-[var(--danger)]'
				}`}
			>
				{result.below_4_count} / 2
			</div>
			<div class="text-[11px] text-[var(--fg-muted)]">Unter 4.0</div>
		</div>
		<div>
			<div
				class={`font-data text-lg font-semibold ${
					result.min_grade >= 2.0 ? 'text-[var(--fg)]' : 'text-[var(--danger)]'
				}`}
			>
				{formatGrade(result.min_grade)}
			</div>
			<div class="text-[11px] text-[var(--fg-muted)]">Tiefste (≥ 2.0)</div>
		</div>
	</div>
</section>
