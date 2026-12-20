<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { Activity, ArrowLeft, Box } from '@lucide/svelte';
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
	let activeLabId = $state<string | null>(page.url.searchParams.get('lab'));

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

	$effect(() => {
		const param = page.url.searchParams.get('lab');
		if (param) {
			activeLabId = param;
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

<div class={`mx-auto max-w-[1200px] py-4 md:px-8 md:py-8 ${activeLab ? 'px-0' : 'px-4'}`}>
	{#if activeLab}
		<!-- Single crisp active-lab header (zero duplicate titles; puts 3D canvas edge-to-edge on mobile!) -->
		<header
			class="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-strong)] px-4 pb-3 md:px-0"
		>
			<div class="flex min-w-0 items-center gap-2.5">
				<button
					type="button"
					class="btn btn-ghost !min-h-[40px] shrink-0 !px-2 text-xs"
					onclick={closeLab}
					aria-label="Alle Labore"
				>
					<ArrowLeft size={16} strokeWidth={1.8} />
					<span class="hidden sm:inline">Alle Labore</span>
				</button>
				<span class="text-[var(--border-strong)]" aria-hidden="true">/</span>
				<SubjectMark slug={activeLab.subject} showCode size="xs" />
				<h1 class="font-editorial truncate text-lg font-semibold text-[var(--fg)] sm:text-2xl">
					{activeLab.title}
				</h1>
			</div>

			{#if activeLab.chapterSlugs[0]}
				<a
					href={`/kapitel/${encodeURIComponent(activeLab.chapterSlugs[0])}`}
					class="btn btn-secondary shrink-0 text-xs"
				>
					Zum Kapitel
				</a>
			{/if}
		</header>

		<LabEmbed labId={activeLab.id} compact />
	{:else}
		<header class="border-b border-[var(--border-strong)] pb-5">
			<h1 class="font-editorial text-3xl font-medium text-[var(--fg)]">
				Interaktive 3D- & Simulations-Labore
			</h1>
			<p class="mt-1 text-sm text-[var(--fg-secondary)]">
				12 interaktive Experimente für Mathematik, Physik, Chemie, Biologie, Geografie und
				Geschichte.
			</p>

			<div class="mt-4 flex flex-wrap items-center gap-2">
				<select
					aria-label="Fach filtern"
					bind:value={subjectFilter}
					class="field-select w-44 text-xs"
				>
					<option value="">Alle Fächer</option>
					{#each SUBJECTS as s (s.slug)}
						<option value={s.slug}>{s.name}</option>
					{/each}
				</select>

				<div class="inline-flex border border-[var(--border-strong)]">
					{#each [{ k: 'all' as const, label: 'Alle (12)' }, { k: '3d' as const, label: '3D-Modelle' }, { k: '2d' as const, label: '2D-Simulationen' }] as opt (opt.k)}
						<button
							type="button"
							class={`touch-target px-3 py-1.5 text-xs font-medium ${
								kindFilter === opt.k
									? 'bg-[var(--accent)] text-[var(--accent-fg)]'
									: 'bg-[var(--surface)] text-[var(--fg-secondary)] hover:text-[var(--fg)]'
							}`}
							onclick={() => (kindFilter = opt.k)}
						>
							{opt.label}
						</button>
					{/each}
				</div>
			</div>
		</header>

		{#if filtered.length === 0}
			<div class="py-8">
				<EmptyState
					title="Keine Labore im gewählten Filter"
					description="Setze den Fach- oder Typ-Filter zurück, um alle 12 Labore zu sehen."
					actionLabel="Filter zurücksetzen"
					onAction={() => {
						subjectFilter = '';
						kindFilter = 'all';
					}}
				/>
			</div>
		{:else}
			<div class="grid gap-4 py-8 sm:grid-cols-2 lg:grid-cols-3">
				{#each filtered as lab (lab.id)}
					<article
						class="flex flex-col justify-between border border-[var(--border)] bg-[var(--surface-elevated)] p-4 transition-colors hover:border-[var(--border-strong)]"
					>
						<div>
							<div class="flex items-center justify-between gap-2">
								<SubjectMark slug={lab.subject} showCode size="xs" />
								<span
									class="font-data inline-flex items-center gap-1 rounded-[2px] border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--fg-secondary)]"
								>
									{#if lab.kind === '3d'}
										<Box size={11} strokeWidth={1.8} /> 3D
									{:else}
										<Activity size={11} strokeWidth={1.8} /> 2D
									{/if}
								</span>
							</div>

							<h2 class="font-editorial mt-3 text-xl font-semibold text-[var(--fg)]">
								{lab.title}
							</h2>
							<p class="mt-1.5 text-xs leading-relaxed text-[var(--fg-secondary)]">
								{lab.summary}
							</p>
						</div>

						<div
							class="mt-5 flex items-center justify-between gap-2 border-t border-[var(--border)] pt-3"
						>
							<button type="button" class="btn btn-primary text-xs" onclick={() => openLab(lab.id)}>
								Starten
							</button>
							{#if lab.chapterSlugs[0]}
								<a
									href={`/kapitel/${encodeURIComponent(lab.chapterSlugs[0])}`}
									class="text-xs text-[var(--fg-muted)] hover:text-[var(--accent)] hover:underline"
								>
									Zum Kapitel
								</a>
							{/if}
						</div>
					</article>
				{/each}
			</div>
		{/if}
	{/if}
</div>
