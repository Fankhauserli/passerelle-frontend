<script lang="ts">
	import '$lib/styles/faden-workshop.css';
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
	class="fw-lab-frame"
	class:fw-lab-expanded={expanded}
	aria-label={meta ? `Labor: ${meta.title}` : 'Interaktives Labor'}
>
	{#if meta && !compact}
		<header class="fw-lab-frame-head">
			<div class="fw-lab-frame-meta">
				<span class="fw-lab-frame-dot" style="background-color: {accentColor};" aria-hidden="true"
				></span>
				<span class="fw-lab-frame-subject">{SUBJECT_LABELS[meta.subject] ?? meta.subject}</span>
				<span class="fw-kindtag">
					{#if meta.kind === '3d'}
						<Box size={12} strokeWidth={1.6} /> 3D-Labor
					{:else}
						<Activity size={12} strokeWidth={1.6} /> 2D-Simulation
					{/if}
				</span>
			</div>

			<div class="fw-lab-frame-title-row">
				<div class="fw-lab-frame-title-wrap">
					<h3 class="fw-lab-frame-title">{meta.title}</h3>
					<p class="fw-lab-frame-summary">{meta.summary}</p>
				</div>

				<button
					type="button"
					class="btn btn-secondary fw-lab-expand-btn"
					onclick={() => (expanded = !expanded)}
					aria-label={expanded ? 'Kompakte Ansicht' : 'Vollbildansicht umschalten'}
				>
					{#if expanded}
						<Minimize2 size={14} strokeWidth={1.6} />
						<span>Kompakt</span>
					{:else}
						<Maximize2 size={14} strokeWidth={1.6} />
						<span>Erweitern</span>
					{/if}
				</button>
			</div>
		</header>
	{/if}

	<div class="fw-lab-frame-body">
		{#if loading}
			<div class="fw-lab-state" role="status">
				<RotateCw size={15} strokeWidth={1.6} class="fw-spin" aria-hidden="true" />
				<span>Labor wird geladen…</span>
			</div>
		{:else if errorMsg}
			<div class="fw-lab-error" role="alert">
				<AlertCircle size={16} strokeWidth={1.6} aria-hidden="true" />
				<span>{errorMsg}</span>
			</div>
		{:else if LoadedComponent}
			{@const ActiveLab = LoadedComponent}
			<ActiveLab />
		{/if}
	</div>

	{#if meta?.examHint}
		<footer class="fw-lab-frame-foot">
			<strong>Prüfungshinweis:</strong>
			{meta.examHint}
		</footer>
	{/if}
</section>
