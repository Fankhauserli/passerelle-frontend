<script lang="ts">
	import type { Component } from 'svelte';
	import { Box, Activity, RotateCw, AlertCircle, Maximize2, Minimize2 } from '@lucide/svelte';
	import { getLabById } from './registry';

	interface Props {
		labId: string;
		compact?: boolean;
	}

	let { labId, compact = false }: Props = $props();

	type LabLoader = () => Promise<{ default: Component }>;

	const LOADERS: Record<string, LabLoader> = {
		vec3d: () => import('./Vector3DLab.svelte'),
		'vsepr-3d': () => import('./Vsepr3DLab.svelte'),
		'dna-3d': () => import('./DnaHelix3DLab.svelte'),
		'cell-3d': () => import('./Cell3DLab.svelte'),
		'globe-3d': () => import('./EarthGlobe3DLab.svelte'),
		'lorentz-3d': () => import('./Lorentz3DLab.svelte'),
		'calculus-plot': () => import('./CalculusPlotLab.svelte'),
		'stochastik-dist': () => import('./StochastikLab.svelte'),
		'titration-lab': () => import('./TitrationLab.svelte'),
		'wave-optics': () => import('./WaveOpticsLab.svelte'),
		'bio-sim': () => import('./BioSimLab.svelte'),
		'epoch-timeline': () => import('./EpochTimelineLab.svelte')
	};

	const SUBJECT_COLOR_VARS: Record<string, string> = {
		mathematik: 'var(--subject-math)',
		physik: 'var(--subject-phys)',
		chemie: 'var(--subject-chem)',
		biologie: 'var(--subject-bio)',
		geschichte: 'var(--subject-gs)',
		geografie: 'var(--subject-geo)',
		deutsch: 'var(--subject-de)',
		englisch: 'var(--subject-en)'
	};

	const SUBJECT_LABELS: Record<string, string> = {
		mathematik: 'Mathematik',
		physik: 'Physik',
		chemie: 'Chemie',
		biologie: 'Biologie',
		geschichte: 'Geschichte',
		geografie: 'Geografie',
		deutsch: 'Deutsch',
		englisch: 'Englisch'
	};

	const meta = $derived(getLabById(labId));
	let LoadedComponent = $state<Component | null>(null);
	let loading = $state(false);
	let errorMsg = $state<string | null>(null);
	let expanded = $state(false);

	$effect(() => {
		const id = labId;
		const loader = LOADERS[id];
		LoadedComponent = null;
		errorMsg = null;
		if (!loader) {
			loading = false;
			errorMsg = `Unbekanntes Labor: «${id}».`;
			return;
		}
		let cancelled = false;
		loading = true;
		loader()
			.then((mod) => {
				if (cancelled) return;
				LoadedComponent = mod.default;
			})
			.catch((err: unknown) => {
				if (cancelled) return;
				errorMsg =
					err instanceof Error
						? `Labor konnte nicht geladen werden: ${err.message}`
						: 'Labor konnte nicht geladen werden.';
			})
			.finally(() => {
				if (!cancelled) loading = false;
			});
		return () => {
			cancelled = true;
		};
	});

	const accentColor = $derived(
		meta ? (SUBJECT_COLOR_VARS[meta.subject] ?? 'var(--accent)') : 'var(--accent)'
	);
</script>

<section
	class="lab-frame overflow-hidden border-y border-border bg-surface-elevated md:rounded-[var(--radius-sm)] md:border"
	class:lab-expanded={expanded}
	aria-label={meta ? `Labor: ${meta.title}` : 'Interaktives Labor'}
>
	{#if meta && !compact}
		<header
			class="flex flex-wrap items-start justify-between gap-3 border-b border-border bg-surface px-4 py-3 sm:px-5"
		>
			<div class="min-w-0 flex-1">
				<div class="mb-1 flex flex-wrap items-center gap-2 text-xs text-fg-secondary">
					<span
						class="inline-block h-2.5 w-2.5 shrink-0 rounded-[1px]"
						style="background-color: {accentColor};"
						aria-hidden="true"
					></span>
					<span class="font-medium text-fg">{SUBJECT_LABELS[meta.subject] ?? meta.subject}</span>
					<span
						class="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-border bg-surface-elevated px-1.5 py-0.5 font-mono text-[11px] tracking-wider text-fg-secondary uppercase"
					>
						{#if meta.kind === '3d'}
							<Box class="h-3 w-3" strokeWidth={1.6} />
							3D-Labor
						{:else}
							<Activity class="h-3 w-3" strokeWidth={1.6} />
							2D-Simulation
						{/if}
					</span>
				</div>
				<h3 class="font-editorial m-0 text-lg leading-snug font-semibold text-fg sm:text-xl">
					{meta.title}
				</h3>
				<p class="mt-1 mb-0 max-w-prose text-xs text-fg-secondary sm:text-sm">
					{meta.summary}
				</p>
			</div>

			<button
				type="button"
				class="btn btn-secondary !min-h-[36px] shrink-0 !px-2.5 !py-1.5 text-xs"
				onclick={() => (expanded = !expanded)}
				aria-label={expanded ? 'Kompakte Ansicht' : 'Vollbildansicht umschalten'}
			>
				{#if expanded}
					<Minimize2 class="h-3.5 w-3.5" strokeWidth={1.6} />
					<span class="hidden sm:inline">Kompakt</span>
				{:else}
					<Maximize2 class="h-3.5 w-3.5" strokeWidth={1.6} />
					<span class="hidden sm:inline">Erweitern</span>
				{/if}
			</button>
		</header>
	{/if}

	<div class="p-3 sm:p-5">
		{#if loading}
			<div class="flex items-center justify-center gap-2.5 py-20 text-sm text-fg-muted">
				<RotateCw class="h-4 w-4 animate-spin" strokeWidth={1.6} />
				<span>Labor wird geladen…</span>
			</div>
		{:else if errorMsg}
			<div
				class="flex items-start gap-3 rounded-[var(--radius-sm)] border border-danger bg-danger-soft p-4 text-sm text-danger"
				role="alert"
			>
				<AlertCircle class="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.6} />
				<span>{errorMsg}</span>
			</div>
		{:else if LoadedComponent}
			{@const ActiveLab = LoadedComponent}
			<ActiveLab />
		{/if}
	</div>

	{#if meta?.examHint}
		<footer
			class="border-t border-border bg-surface-sunken px-4 py-2.5 text-xs text-fg-secondary sm:px-5"
		>
			<strong class="font-semibold text-fg">Prüfungshinweis:</strong>
			{meta.examHint}
		</footer>
	{/if}
</section>

<style>
	.lab-expanded {
		position: fixed;
		inset: 12px;
		z-index: 60;
		overflow-y: auto;
		box-shadow: var(--shadow-floating);
	}
	@media (max-width: 767px) {
		.lab-expanded {
			inset: 0;
			border-radius: 0;
		}
	}
</style>
