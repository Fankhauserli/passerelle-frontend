<script lang="ts">
	import '$lib/styles/faden-workshop.css';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { Activity, ArrowLeft, Box, Play } from '@lucide/svelte';
	import { SUBJECTS } from '$lib/domain/subjects';
	import SubjectMark from '$lib/components/SubjectMark.svelte';
	import LabEmbed from '$lib/components/LabEmbed.svelte';
	import EmptyState from '$lib/components/EmptyState.svelte';

	interface LabCatalogItem {
		id: string;
		title: string;
		subject: string;
		kind: '3d' | '2d';
		summary: string;
		chapterSlugs: string[];
	}

	const registryModules = import.meta.glob<{ LAB_REGISTRY: LabCatalogItem[] }>(
		'/src/lib/labs/registry.ts'
	);

	const fallbackLabs: LabCatalogItem[] = [
		{
			id: 'vec3d',
			title: 'Vektorgeometrie im Raum',
			subject: 'mathematik',
			kind: '3d',
			summary: 'Vektoren a, b, Kreuzprodukt a × b, Winkel & Ebene E interaktiv im Raum.',
			chapterSlugs: ['05_Vektorgeometrie_im_Raum']
		},
		{
			id: 'calculus-plot',
			title: 'Kurvendiskussion & Integral',
			subject: 'mathematik',
			kind: '2d',
			summary: "f(x), f'(x), f''(x) mit beweglicher Tangente und bestimmtem Integral.",
			chapterSlugs: ['03_Differentialrechnung_und_Kurvendiskussion']
		},
		{
			id: 'stochastik-dist',
			title: 'Binomial- & Normalverteilung',
			subject: 'mathematik',
			kind: '2d',
			summary: 'B(n, p)-Histogramm, Normalapproximation und P(X ≤ k).',
			chapterSlugs: ['07_Stochastik_Kombinatorik_und_Wahrscheinlichkeit']
		},
		{
			id: 'lorentz-3d',
			title: 'Lorentzkraft & Bahnkurve',
			subject: 'physik',
			kind: '3d',
			summary: 'Helix-Teilchenbahn im Magnetfeld B mit v- und F-Vektoren.',
			chapterSlugs: ['05_Magnetismus_und_Elektromagnetische_Induktion']
		},
		{
			id: 'wave-optics',
			title: 'Doppelspalt & Wellenoptik',
			subject: 'physik',
			kind: '2d',
			summary: 'Wellenlänge, Spaltabstand und Intensitätsprofil live variieren.',
			chapterSlugs: []
		},
		{
			id: 'vsepr-3d',
			title: 'VSEPR-Molekülgeometrie',
			subject: 'chemie',
			kind: '3d',
			summary: 'CH₄, H₂O, NH₃, CO₂, BF₃, SF₆ mit Bindungswinkeln & Dipolpfeil.',
			chapterSlugs: ['02_Chemische_Bindungen_und_Molekuelgeometrie']
		},
		{
			id: 'titration-lab',
			title: 'Säure-Base-Titration',
			subject: 'chemie',
			kind: '2d',
			summary: 'Titrationskurve, Pufferzone, Äquivalenzpunkt & Indikatorstreifen.',
			chapterSlugs: ['05_Saeuren_Basen_pH_und_Puffer']
		},
		{
			id: 'cell-3d',
			title: 'Tier- & Pflanzenzelle',
			subject: 'biologie',
			kind: '3d',
			summary: 'Interaktives Zellmodell mit anklickbaren Organellen & Prüfungsnotizen.',
			chapterSlugs: ['01_Zellbiologie_und_Biomembranen']
		},
		{
			id: 'dna-3d',
			title: 'DNA-Doppelhelix & Expression',
			subject: 'biologie',
			kind: '3d',
			summary: "Basenpaarung A–T / G–C, 5'→3'-Stränge & Transkription.",
			chapterSlugs: ['03_Molekulargenetik_und_Proteinbiosynthese']
		},
		{
			id: 'bio-sim',
			title: 'Aktionspotential & Räuber-Beute',
			subject: 'biologie',
			kind: '2d',
			summary: 'Na⁺/K⁺-Ionenströme am Axon und Räuber-Beute-Simulation.',
			chapterSlugs: ['06_Nervensystem_Sinnesorgane_und_Hormonsystem']
		},
		{
			id: 'globe-3d',
			title: 'Erde: Tektonik, Wind & China 2027',
			subject: 'geografie',
			kind: '3d',
			summary: 'Plattengrenzen, Passatzirkulation und Marker für China, USA & Schweiz.',
			chapterSlugs: ['08_Regionalgeografie_China_2027_und_USA']
		},
		{
			id: 'epoch-timeline',
			title: 'Epochen-Synchronachse 1789–2027',
			subject: 'geschichte',
			kind: '2d',
			summary: 'Schweizer/Weltgeschichte und literarische Epochen im Vergleich.',
			chapterSlugs: ['04_Schweizer_Geschichte_1848_und_Moderne_Schweiz']
		}
	];

	let labs = $state<LabCatalogItem[]>(fallbackLabs);
	let subjectFilter = $state('');
	let kindFilter = $state<'all' | '3d' | '2d'>('all');
	let activeLabId = $derived<string | null>(page.url.searchParams.get('lab'));

	$effect(() => {
		const loader = registryModules['/src/lib/labs/registry.ts'];
		if (loader) {
			void loader()
				.then((mod) => {
					if (Array.isArray(mod.LAB_REGISTRY) && mod.LAB_REGISTRY.length > 0) {
						labs = mod.LAB_REGISTRY;
					}
				})
				.catch(() => {});
		}
	});

	const filtered = $derived(
		labs.filter((lab) => {
			if (subjectFilter && lab.subject !== subjectFilter) return false;
			if (kindFilter !== 'all' && lab.kind !== kindFilter) return false;
			return true;
		})
	);

	const activeLab = $derived(labs.find((l) => l.id === activeLabId) ?? null);
	const count3d = $derived(labs.filter((l) => l.kind === '3d').length);
	const count2d = $derived(labs.filter((l) => l.kind === '2d').length);

	function subjectName(slug: string): string {
		return SUBJECTS.find((s) => s.slug === slug)?.name ?? slug;
	}

	function openLab(id: string) {
		activeLabId = id;
		void goto(`/labore?lab=${encodeURIComponent(id)}`, { replaceState: true, noScroll: true });
		window.scrollTo({ top: 0, behavior: 'smooth' });
	}

	function closeLab() {
		activeLabId = null;
		void goto('/labore', { replaceState: true, noScroll: true });
	}
</script>

<div class="fw-page fw-labore" class:fw-labore--active={Boolean(activeLab)}>
	{#if activeLab}
		<!-- Single crisp active-lab header; LabEmbed sits directly below so the 3D stage stays edge-to-edge on mobile. -->
		<header class="fw-lab-head">
			<div class="fw-lab-head-top">
				<button
					type="button"
					class="btn btn-ghost fw-lab-back"
					onclick={closeLab}
					aria-label="Alle Labore"
				>
					<ArrowLeft size={16} strokeWidth={1.8} />
					<span>Alle Labore</span>
				</button>
				<div class="fw-lab-crumbs fw-meta">
					<SubjectMark slug={activeLab.subject} showCode size="xs" />
					<span>{subjectName(activeLab.subject)}</span>
					<span aria-hidden="true">/</span>
					<span>{activeLab.kind === '3d' ? '3D-Modell' : '2D-Simulation'}</span>
				</div>
			</div>

			<div class="fw-lab-head-main">
				<div class="fw-lab-title-wrap">
					<h1 class="fw-h1 fw-lab-h1">{activeLab.title}</h1>
					<p class="fw-lab-summary">{activeLab.summary}</p>
				</div>

				<div class="fw-lab-head-actions">
					<span class="fw-kindtag">
						{#if activeLab.kind === '3d'}
							<Box size={12} strokeWidth={1.8} /> 3D-Modell
						{:else}
							<Activity size={12} strokeWidth={1.8} /> 2D-Simulation
						{/if}
					</span>
					{#if activeLab.chapterSlugs[0]}
						<a
							href={`/kapitel/${encodeURIComponent(activeLab.chapterSlugs[0])}`}
							class="btn btn-secondary"
						>
							Zum Kapitel
						</a>
					{/if}
				</div>
			</div>
		</header>

		<LabEmbed labId={activeLab.id} compact />
	{:else}
		<div class="fw-split fw-labore-split">
			<aside class="fw-rail fw-labore-rail" aria-label="Labore-Übersicht">
				<div>
					<p class="fw-kicker">Werkstatt · 3D & Simulation</p>
					<h1 class="fw-h1 fw-labore-h1">Interaktive <em>Labore.</em></h1>
				</div>

				<p class="fw-lede">
					{labs.length} Experimente für Mathematik, Physik, Chemie, Biologie, Geografie und Geschichte
					— Modelle und Simulationen zum Anfassen.
				</p>

				<div class="fw-labore-stats" aria-label="Labore nach Typ">
					<div>
						<b>{labs.length}</b>
						<span>Labore</span>
					</div>
					<div>
						<b>{count3d}</b>
						<span>3D-Modelle</span>
					</div>
					<div>
						<b>{count2d}</b>
						<span>2D-Simulationen</span>
					</div>
				</div>

				<div class="fw-labore-filters">
					<div>
						<label for="lab-subject" class="field-label">Fach</label>
						<select
							id="lab-subject"
							aria-label="Fach filtern"
							bind:value={subjectFilter}
							class="field-select"
						>
							<option value="">Alle Fächer</option>
							{#each SUBJECTS as s (s.slug)}
								<option value={s.slug}>{s.name}</option>
							{/each}
						</select>
					</div>

					<div>
						<span class="field-label" id="lab-kind-label">Typ</span>
						<div class="fw-segmented" role="group" aria-labelledby="lab-kind-label">
							{#each [{ k: 'all' as const, label: `Alle (${labs.length})` }, { k: '3d' as const, label: '3D-Modelle' }, { k: '2d' as const, label: '2D-Simulationen' }] as opt (opt.k)}
								<button
									type="button"
									aria-pressed={kindFilter === opt.k}
									class="fw-seg-btn"
									class:is-active={kindFilter === opt.k}
									onclick={() => (kindFilter = opt.k)}
								>
									{opt.label}
								</button>
							{/each}
						</div>
					</div>

					<p class="fw-meta">{filtered.length} von {labs.length} Laboren</p>
				</div>

				<p class="fw-meta fw-labore-note">
					Tipp: Jedes Labor hat einen eigenen Link — auch aus dem Kapitel heraus.
				</p>
			</aside>

			<main class="fw-main fw-labore-main" aria-label="Laborkatalog">
				<div class="fw-section-head">
					<div>
						<p class="fw-kicker">Katalog</p>
						<h2 class="fw-h2">Experimente <em>im Raum.</em></h2>
					</div>
					<p class="fw-meta">{filtered.length} von {labs.length} Laboren</p>
				</div>

				{#if filtered.length === 0}
					<div class="fw-empty">
						<EmptyState
							title="Keine Labore im gewählten Filter"
							description="Setze den Fach- oder Typ-Filter zurück, um alle Labore zu sehen."
							actionLabel="Filter zurücksetzen"
							onAction={() => {
								subjectFilter = '';
								kindFilter = 'all';
							}}
						/>
					</div>
				{:else}
					<ol class="fw-lab-list">
						{#each filtered as lab, i (lab.id)}
							{@const meta = SUBJECTS.find((s) => s.slug === lab.subject)}
							<li class="fw-lab-row">
								<div class="fw-lab-row-index" aria-hidden="true">
									{String(i + 1).padStart(2, '0')}
								</div>
								<div class="fw-lab-row-body">
									<div class="fw-lab-row-meta">
										<SubjectMark slug={lab.subject} showCode size="xs" />
										<span>{meta?.name ?? lab.subject}</span>
										<span class="fw-dot" aria-hidden="true">·</span>
										<span>{lab.kind === '3d' ? '3D-Modell' : '2D-Simulation'}</span>
									</div>
									<h3 class="fw-lab-row-title">{lab.title}</h3>
									<p class="fw-lab-row-summary">{lab.summary}</p>
								</div>
								<div class="fw-lab-row-actions">
									<button
										type="button"
										class="btn btn-primary"
										aria-label={`${lab.title} starten`}
										onclick={() => openLab(lab.id)}
									>
										<Play size={13} strokeWidth={1.8} />
										Starten
									</button>
									{#if lab.chapterSlugs[0]}
										<a
											href={`/kapitel/${encodeURIComponent(lab.chapterSlugs[0])}`}
											class="btn btn-ghost"
										>
											Zum Kapitel
										</a>
									{/if}
								</div>
							</li>
						{/each}
					</ol>
				{/if}
			</main>
		</div>
	{/if}
</div>
