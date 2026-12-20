<script lang="ts">
	interface TimelineEntry {
		id: string;
		track: 'history' | 'literature';
		start: number;
		end: number;
		title: string;
		summary: string;
		keyFacts: string[];
		authorsOrActors: string;
	}

	const ENTRIES: TimelineEntry[] = [
		{
			id: 'fr-rev',
			track: 'history',
			start: 1789,
			end: 1815,
			title: 'Französische Revolution & Helvetik',
			summary: 'Menschen- & Bürgerrechte, Ende des Ancien Régime, Napoleon & Wiener Kongress.',
			keyFacts: [
				'1789: Sturm auf die Bastille, Erklärung der Menschenrechte',
				'1798: Helvetische Republik; 1803: Mediationsakte',
				'1815: Wiener Kongress & «immerwährende Neutralität» der Schweiz'
			],
			authorsOrActors: 'Robespierre, Napoleon, Metternich'
		},
		{
			id: 'lit-klassik',
			track: 'literature',
			start: 1786,
			end: 1805,
			title: 'Weimarer Klassik',
			summary: 'Ideal der Humanität, Harmonie von Gefühl & Verstand, ausgewogene Formen.',
			keyFacts: [
				'Reaktion auf Chaos der Französischen Revolution durch «ästhetische Erziehung»',
				'Strenge Versmasse, Blankvers im Drama'
			],
			authorsOrActors: 'Goethe (Faust I), Schiller (Wilhelm Tell)'
		},
		{
			id: 'lit-romantik',
			track: 'literature',
			start: 1795,
			end: 1835,
			title: 'Romantik',
			summary:
				'Gegenbewegung zur Industrialisierung/Vernunft: Sehnsucht, Natur, Nacht, Fantastisches.',
			keyFacts: [
				'Symbol der «Blauen Blume», Ironie & Fragment',
				'Schwarze Romantik: Unbewusstes & Doppelgänger'
			],
			authorsOrActors: 'Eichendorff, Novalis, E. T. A. Hoffmann'
		},
		{
			id: 'ch-1848',
			track: 'history',
			start: 1815,
			end: 1871,
			title: 'Industrialisierung & Bundesstaat 1848',
			summary: 'Restauration, Sonderbundskrieg, moderne Schweiz 1848 & Deutsche Reichsgründung.',
			keyFacts: [
				'1847: Sonderbundskrieg (konservativ vs. liberal-radikal)',
				'1848: Bundesverfassung — Bundesstaat statt Staatenbund',
				'1874: Totalrevision mit fakultativem Gesetzesreferendum'
			],
			authorsOrActors: 'Alfred Escher, Guillaume-Henri Dufour, Bismarck'
		},
		{
			id: 'lit-realismus',
			track: 'literature',
			start: 1848,
			end: 1898,
			title: 'Poetischer Realismus',
			summary:
				'Bürgerliche Alltagswelt, Verklärung des Alltags, psychologische Figurendarstellung.',
			keyFacts: [
				'Novellen & Gesellschaftsromane als Leitgattungen',
				'Starke Schweizer Tradition (Dorf- & Kleinstadtchroniken)'
			],
			authorsOrActors: 'Gottfried Keller, Conrad Ferdinand Meyer, Theodor Fontane'
		},
		{
			id: 'ww1',
			track: 'history',
			start: 1880,
			end: 1918,
			title: 'Imperialismus & Erster Weltkrieg',
			summary: 'Bündnissysteme, Wettrüsten, Stellungskrieg & Landesstreik 1918 in der Schweiz.',
			keyFacts: [
				'1914–1918: Erster industrialisierter Massenkrieg (Verdun, Somme)',
				'1917: Russische Revolution',
				'1918: Schweizer Landesstreik → Einführung Proporzwahlrecht'
			],
			authorsOrActors: 'Wilhelm II., Lenin, Robert Grimm'
		},
		{
			id: 'lit-expr',
			track: 'literature',
			start: 1910,
			end: 1925,
			title: 'Expressionismus',
			summary: '«Ästhetik des Hässlichen», Großstadtkritik, Sprachzertrümmerung & Kriegsangst.',
			keyFacts: [
				'Reihungsstil, Neologismen, dunkle Farbmetaphorik',
				'Bruch mit bürgerlicher Moral & Vätergeneration'
			],
			authorsOrActors: 'Georg Heym, Georg Trakl, Franz Kafka (Umfeld)'
		},
		{
			id: 'ww2',
			track: 'history',
			start: 1919,
			end: 1945,
			title: 'Zwischenkriegszeit, NS & II. Weltkrieg',
			summary: 'Weltwirtschaftskrise, Totalitarismus, Holocaust & Geistige Landesverteidigung.',
			keyFacts: [
				'1929: Börsencrash → Massenarbeitslosigkeit',
				'1933: Machtübertragung an Hitler; 1939–1945: II. Weltkrieg & Shoah',
				'Schweiz: Réduit-Strategie, Flüchtlingspolitik, Bergier-Bericht'
			],
			authorsOrActors: 'Hitler, Churchill, Henri Guisan'
		},
		{
			id: 'lit-exil',
			track: 'literature',
			start: 1933,
			end: 1965,
			title: 'Exilliteratur & Nachkriegsliteratur',
			summary: 'Aufarbeitung der Schuld, Kahlschlag/Trümmerliteratur & Schweizer Parabeldramen.',
			keyFacts: [
				'1947: Gruppe 47 als Forum der demokratischen Neuorientierung',
				'Wissenschafts- & Kapitalismuskritik im Kalten Krieg'
			],
			authorsOrActors: 'Bertolt Brecht, Friedrich Dürrenmatt, Max Frisch, Anna Seghers'
		},
		{
			id: 'cold-war',
			track: 'history',
			start: 1945,
			end: 1991,
			title: 'Kalter Krieg & Dekolonisation',
			summary: 'Bipolare Weltordnung (USA/UdSSR), Kubakrise, Frauenstimmrecht CH 1971, Mauerfall.',
			keyFacts: [
				'1949: NATO / DDR / BRD; 1962: Kubakrise',
				'1971: Eidgenössisches Frauenstimmrecht in der Schweiz',
				'1989: Mauerfall; 1991: Zerfall der Sowjetunion'
			],
			authorsOrActors: 'Kennedy, Gorbatschow, Elisabeth Kopp'
		},
		{
			id: 'modern',
			track: 'history',
			start: 1991,
			end: 2027,
			title: 'Globalisierung, Europa & Gegenwart',
			summary: 'EU-Erweiterung, Bilaterale Verträge CH–EU, Digitalisierung & Aufstieg Chinas.',
			keyFacts: [
				'1992: EWR-Nein der Schweiz → Bilateraler Weg',
				'2002: UNO-Beitritt der Schweiz; 2022: Zeitenwende in Europa',
				'Multipolarität (USA / EU / China) & Klimapolitik bis 2027'
			],
			authorsOrActors: 'EU, UNO, WTO, Globale Akteure'
		}
	];

	const START_YEAR = 1785;
	const END_YEAR = 2027;
	const SPAN = END_YEAR - START_YEAR;

	let filter = $state<'all' | 'history' | 'literature'>('all');
	let selectedId = $state('ch-1848');

	const visibleHistory = $derived(
		filter === 'literature' ? [] : ENTRIES.filter((e) => e.track === 'history')
	);
	const visibleLit = $derived(
		filter === 'history' ? [] : ENTRIES.filter((e) => e.track === 'literature')
	);
	const activeEntry = $derived(ENTRIES.find((e) => e.id === selectedId) ?? ENTRIES[0]);

	function leftPct(year: number): number {
		return ((year - START_YEAR) / SPAN) * 100;
	}
	function widthPct(start: number, end: number): number {
		return Math.max(2.5, ((end - start) / SPAN) * 100);
	}
</script>

<div class="space-y-4">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<div class="flex gap-1.5" role="group" aria-label="Zeitebene filtern">
			<button
				type="button"
				class="btn !min-h-[34px] !px-3 text-xs"
				class:btn-primary={filter === 'all'}
				class:btn-secondary={filter !== 'all'}
				onclick={() => (filter = 'all')}
			>
				Synchron (beide)
			</button>
			<button
				type="button"
				class="btn !min-h-[34px] !px-3 text-xs"
				class:btn-primary={filter === 'history'}
				class:btn-secondary={filter !== 'history'}
				onclick={() => (filter = 'history')}
			>
				Geschichte
			</button>
			<button
				type="button"
				class="btn !min-h-[34px] !px-3 text-xs"
				class:btn-primary={filter === 'literature'}
				class:btn-secondary={filter !== 'literature'}
				onclick={() => (filter = 'literature')}
			>
				Literatur
			</button>
		</div>
		<span class="font-mono text-xs text-fg-muted">1789 – 2027 · Eintrag anklicken</span>
	</div>

	<div class="overflow-x-auto rounded-[var(--radius-sm)] border border-border bg-bg p-4">
		<div class="min-w-[680px] space-y-5">
			<!-- Year ruler -->
			<div class="relative h-5 border-b border-border-strong font-mono text-[11px] text-fg-muted">
				{#each [1789, 1848, 1900, 1918, 1945, 1989, 2027] as yr (yr)}
					<span
						class="absolute bottom-1 -translate-x-1/2 tabular-nums"
						style="left: {leftPct(yr)}%;"
					>
						{yr}
					</span>
				{/each}
			</div>

			{#if visibleHistory.length > 0}
				<div class="space-y-1.5">
					<span class="block text-xs font-medium text-fg-secondary">
						Schweizer & Weltgeschichte
					</span>
					<div class="relative h-12 rounded-[var(--radius-sm)] border border-border bg-surface">
						{#each visibleHistory as item (item.id)}
							<button
								type="button"
								class="absolute top-1.5 bottom-1.5 cursor-pointer truncate rounded-[2px] border px-2 text-left text-[11px] font-medium transition-colors"
								style="left: {leftPct(item.start)}%; width: {widthPct(
									item.start,
									item.end
								)}%; background-color: {selectedId === item.id
									? 'var(--subject-gs)'
									: 'color-mix(in srgb, var(--subject-gs) 22%, var(--surface-elevated))'}; color: {selectedId ===
								item.id
									? 'var(--accent-fg)'
									: 'var(--fg)'}; border-color: {selectedId === item.id
									? 'var(--accent)'
									: 'var(--subject-gs)'};"
								title="{item.title} ({item.start}–{item.end})"
								onclick={() => (selectedId = item.id)}
							>
								{item.title}
							</button>
						{/each}
					</div>
				</div>
			{/if}

			{#if visibleLit.length > 0}
				<div class="space-y-1.5">
					<span class="block text-xs font-medium text-fg-secondary">Deutsche Literaturepochen</span>
					<div class="relative h-12 rounded-[var(--radius-sm)] border border-border bg-surface">
						{#each visibleLit as item (item.id)}
							<button
								type="button"
								class="absolute top-1.5 bottom-1.5 cursor-pointer truncate rounded-[2px] border px-2 text-left text-[11px] font-medium transition-colors"
								style="left: {leftPct(item.start)}%; width: {widthPct(
									item.start,
									item.end
								)}%; background-color: {selectedId === item.id
									? 'var(--subject-de)'
									: 'color-mix(in srgb, var(--subject-de) 20%, var(--surface-elevated))'}; color: {selectedId ===
								item.id
									? 'var(--accent-fg)'
									: 'var(--fg)'}; border-color: {selectedId === item.id
									? 'var(--accent)'
									: 'var(--subject-de)'};"
								title="{item.title} ({item.start}–{item.end})"
								onclick={() => (selectedId = item.id)}
							>
								{item.title}
							</button>
						{/each}
					</div>
				</div>
			{/if}
		</div>
	</div>

	{#if activeEntry}
		<div
			class="grid grid-cols-1 gap-4 rounded-[var(--radius-sm)] border border-border bg-surface-sunken p-4 md:grid-cols-[minmax(0,1fr)_240px]"
		>
			<div class="space-y-2">
				<div class="flex flex-wrap items-center gap-2">
					<span
						class="inline-block h-2.5 w-2.5 rounded-[1px]"
						style="background-color: {activeEntry.track === 'history'
							? 'var(--subject-gs)'
							: 'var(--subject-de)'};"
					></span>
					<span class="text-xs font-medium text-fg-secondary">
						{activeEntry.track === 'history' ? 'Geschichte' : 'Deutsche Literatur'}
					</span>
					<span class="font-mono text-xs font-semibold text-accent tabular-nums">
						{activeEntry.start}–{activeEntry.end}
					</span>
				</div>
				<h4 class="font-editorial m-0 text-xl font-semibold text-fg">{activeEntry.title}</h4>
				<p class="m-0 text-sm text-fg-secondary">{activeEntry.summary}</p>
				<ul class="m-0 list-disc space-y-1 pt-1 pl-4 text-xs text-fg sm:text-sm">
					{#each activeEntry.keyFacts as fact (fact)}
						<li>{fact}</li>
					{/each}
				</ul>
			</div>
			<div
				class="flex flex-col justify-between gap-2 border-t border-border pt-3 text-xs md:border-t-0 md:border-l md:pt-0 md:pl-4"
			>
				<div>
					<span class="mb-1 block font-medium text-fg-secondary">
						{activeEntry.track === 'history' ? 'Zentrale Akteure' : 'Leitautor:innen'}
					</span>
					<p class="font-editorial m-0 text-base text-fg">{activeEntry.authorsOrActors}</p>
				</div>
				<div class="leading-snug text-fg-muted">
					Tipp: Vergleiche in der mündlichen Prüfung die gleichzeitige historische Epoche und deren
					literarische Reaktion.
				</div>
			</div>
		</div>
	{/if}
</div>
