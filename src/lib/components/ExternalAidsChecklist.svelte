<script lang="ts">
	import { Check, ExternalLink } from '@lucide/svelte';

	interface AidItem {
		id: string;
		title: string;
		detail: string;
		href?: string;
		linkLabel?: string;
	}

	const AIDS: AidItem[] = [
		{
			id: 'sbfi-richtlinien',
			title: 'SBFI Richtlinien 2023 (PDF)',
			detail: 'Verbindliche Prüfungsziele, Stoffabgrenzung & Gewichtung aller 5 Bereiche.',
			href: 'https://www.sbfi.admin.ch/sbfi/de/home/bildung/maturitaet/berufsmaturitaet/passerelle.html',
			linkLabel: 'sbfi.admin.ch'
		},
		{
			id: 'pflichtlektuere',
			title: 'Offizielle Pflichtlektüren 2027 (DE & EN)',
			detail: 'Vom SBFI für die Sommersession 2027 veröffentlichte Werkliste beschaffen & lesen.'
		},
		{
			id: 'fundamentum',
			title: 'Formelsammlung Fundamentum (DMK / Orell Füssli)',
			detail: 'Offiziell zugelassenes Nachschlagewerk für Mathematik, Physik & Chemie.'
		},
		{
			id: 'weltatlas',
			title: 'Schweizer Weltatlas (aktuelle Auflage)',
			detail: 'Zugelassen für Geografie — Kartenarbeit & Regionalgeografie China früh üben.'
		},
		{
			id: 'taschenrechner',
			title: 'Zugelassener Taschenrechner (ohne CAS)',
			detail: 'z. B. TI-30X Pro MathPrint oder Casio fx-991EX sicher im Schlaf beherrschen.'
		},
		{
			id: 'alte-smk',
			title: 'Alte originale SMK-/Passerelle-Prüfungen',
			detail: 'Mindestens 2–3 komplette alte Prüfungsserien unter Echtzeitbedingungen lösen.'
		}
	];

	const STORAGE_KEY = 'passerelle.external_aids';
	let checked = $state<Record<string, boolean>>({});

	$effect(() => {
		if (typeof window === 'undefined') return;
		try {
			const raw = window.localStorage.getItem(STORAGE_KEY);
			if (raw) checked = JSON.parse(raw) as Record<string, boolean>;
		} catch {
			// Ignore storage errors
		}
	});

	function toggle(id: string) {
		const next = { ...checked, [id]: !checked[id] };
		checked = next;
		if (typeof window !== 'undefined') {
			try {
				window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
			} catch {
				// Ignore
			}
		}
	}

	const doneCount = $derived(AIDS.filter((a) => checked[a.id]).length);
</script>

<section class="bg-[var(--surface-sunken)] p-5 sm:p-6">
	<div class="mb-3 flex flex-wrap items-baseline justify-between gap-2 pb-3">
		<div>
			<p class="font-data text-[10px] tracking-[0.06em] text-[var(--accent-2)] uppercase">
				Werkstatt · Vorbereitung
			</p>
			<h2 class="font-editorial mt-1 text-2xl leading-tight font-semibold text-[var(--fg)]">
				Externe Pflicht-Hilfsmittel
			</h2>
			<p class="mt-1 max-w-xl text-xs leading-relaxed text-[var(--fg-secondary)]">
				Ehrliche Checkliste der offiziellen Unterlagen, die ausserhalb der App benötigt werden.
			</p>
		</div>
		<span class="font-data text-xs font-medium text-[var(--fg-secondary)]">
			{doneCount} / {AIDS.length} bereit
		</span>
	</div>

	<ul>
		{#each AIDS as aid (aid.id)}
			{@const isDone = Boolean(checked[aid.id])}
			<li class="flex items-start gap-3 border-t border-[var(--border)] py-3">
				<label class="flex min-h-[44px] flex-1 cursor-pointer items-start gap-3 md:min-h-0">
					<input
						type="checkbox"
						checked={isDone}
						onchange={() => toggle(aid.id)}
						class="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent)]"
					/>
					<span class="min-w-0 flex-1">
						<span
							class={`block text-sm font-medium ${
								isDone ? 'text-[var(--fg-muted)] line-through' : 'text-[var(--fg)]'
							}`}
						>
							{aid.title}
						</span>
						<span class="mt-0.5 block text-xs leading-relaxed text-[var(--fg-secondary)]">
							{aid.detail}
						</span>
					</span>
				</label>
				{#if aid.href}
					<a
						href={aid.href}
						target="_blank"
						rel="noopener noreferrer"
						class="touch-target font-data inline-flex shrink-0 items-center gap-1.5 border border-[var(--border-strong)] px-2.5 py-1 text-[11px] font-medium text-[var(--fg)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--surface)]"
					>
						{aid.linkLabel || 'Öffnen'}
						<ExternalLink size={12} strokeWidth={1.8} />
					</a>
				{:else if isDone}
					<Check size={15} strokeWidth={2.2} class="mt-1 shrink-0 text-[var(--success)]" />
				{/if}
			</li>
		{/each}
	</ul>
</section>
