<script lang="ts">
	import { Check, ChevronRight, X, Zap } from '@lucide/svelte';
	import { gamificationStore } from '$lib/stores/gamification.svelte';
	import { api } from '$lib/api/endpoints';
	import type { FlashcardItem } from '$lib/types';
	import MarkdownView from './MarkdownView.svelte';
	import { focusTrap } from '$lib/utils/focus-trap';

	let open = $state(false);
	let loading = $state(false);
	let cards = $state<FlashcardItem[]>([]);
	let idx = $state(0);
	let revealed = $state(false);
	let finished = $state(false);

	const fallbackCards: FlashcardItem[] = [
		{
			id: 'sprint-1',
			vault_flashcard_id: null,
			is_vault: false,
			is_custom: false,
			subject_slug: 'mathematik',
			document_slug: null,
			front_markdown: 'Wie lautet die **Kettenregel** für $f(x) = u(v(x))$?',
			back_markdown: "$$f'(x) = u'(v(x)) \\cdot v'(x)$$",
			repetitions: 0,
			interval_days: 1,
			ease_factor: 2.5,
			lapses: 0,
			due_at: null,
			last_reviewed_at: null
		},
		{
			id: 'sprint-2',
			vault_flashcard_id: null,
			is_vault: false,
			is_custom: false,
			subject_slug: 'biologie',
			document_slug: null,
			front_markdown: 'Worin unterscheidet sich **Mitose** von **Meiose** (Zellzahl & Ploidie)?',
			back_markdown:
				'Mitose: 2 diploide, identische Zellen. Meiose: 4 haploide, rekombinierte Zellen.',
			repetitions: 0,
			interval_days: 1,
			ease_factor: 2.5,
			lapses: 0,
			due_at: null,
			last_reviewed_at: null
		},
		{
			id: 'sprint-3',
			vault_flashcard_id: null,
			is_vault: false,
			is_custom: false,
			subject_slug: 'geschichte',
			document_slug: null,
			front_markdown: 'Welches Ereignis führte direkt zur **Bundesverfassung von 1848**?',
			back_markdown: 'Der Sonderbundskrieg (1847) zwischen liberalen und konservativen Kantonen.',
			repetitions: 0,
			interval_days: 1,
			ease_factor: 2.5,
			lapses: 0,
			due_at: null,
			last_reviewed_at: null
		},
		{
			id: 'sprint-4',
			vault_flashcard_id: null,
			is_vault: false,
			is_custom: false,
			subject_slug: 'chemie',
			document_slug: null,
			front_markdown: 'Welcher **pH-Wert** gilt am Halbäquivalenzpunkt einer schwachen Säure?',
			back_markdown: '$$\\text{pH} = \\text{p}K_S$$ (maximale Pufferwirkung).',
			repetitions: 0,
			interval_days: 1,
			ease_factor: 2.5,
			lapses: 0,
			due_at: null,
			last_reviewed_at: null
		},
		{
			id: 'sprint-5',
			vault_flashcard_id: null,
			is_vault: false,
			is_custom: false,
			subject_slug: 'deutsch',
			document_slug: null,
			front_markdown: 'Was ist der Kerngedanke der **Aufklärung** (Kant 1784)?',
			back_markdown:
				'Ausgang des Menschen aus seiner selbst verschuldeten Unmündigkeit (*Sapere aude!*).',
			repetitions: 0,
			interval_days: 1,
			ease_factor: 2.5,
			lapses: 0,
			due_at: null,
			last_reviewed_at: null
		}
	];

	const current = $derived(cards[idx] ?? null);

	async function startSprint() {
		open = true;
		loading = true;
		idx = 0;
		revealed = false;
		finished = false;
		try {
			const res = await api.flashcardsDue({ limit: 5 });
			cards = res.cards.length >= 3 ? res.cards.slice(0, 5) : fallbackCards;
		} catch {
			cards = fallbackCards;
		} finally {
			loading = false;
		}
	}

	async function nextCard() {
		if (!current) return;
		void gamificationStore.recordEvent('flashcard', current.id);
		if (idx + 1 >= cards.length) {
			finished = true;
			const runId =
				typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
					? crypto.randomUUID().slice(0, 8)
					: `${Date.now()}`;
			void gamificationStore.recordEvent(
				'focus_block',
				`sprint-${runId}`,
				'5-Min-Sprint abgeschlossen!'
			);
			return;
		}
		idx += 1;
		revealed = false;
	}
	function handleEsc(e: KeyboardEvent) {
		if (e.key === 'Escape' && open) open = false;
	}
</script>

<svelte:window onkeydown={handleEsc} />

<button type="button" class="btn btn-secondary text-xs" onclick={() => void startSprint()}>
	<Zap size={14} strokeWidth={1.8} class="text-[var(--accent)]" />
	5-Min-Sprint
</button>

{#if open}
	<div
		use:focusTrap
		class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
		role="dialog"
		aria-modal="true"
		aria-label="5-Minuten-Sprint"
	>
		<div
			class="w-full max-w-lg rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-6"
			style="box-shadow: var(--shadow-floating);"
		>
			<div class="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-3">
				<div>
					<p class="font-data text-xs font-semibold text-[var(--accent)]">5-Minuten-Sprint</p>
					<h2 class="font-editorial text-xl font-semibold text-[var(--fg)]">
						Schnelle Wiederholung unterwegs
					</h2>
				</div>
				<button
					type="button"
					class="touch-target inline-flex h-10 w-10 items-center justify-center rounded-[2px] text-[var(--fg-secondary)] hover:bg-[var(--surface)]"
					onclick={() => (open = false)}
					aria-label="Schliessen"
				>
					<X size={18} strokeWidth={1.7} />
				</button>
			</div>

			{#if loading}
				<p class="py-10 text-center text-sm text-[var(--fg-muted)]">Karten werden geladen…</p>
			{:else if finished}
				<div class="py-6 text-center">
					<span
						class="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--success-soft)] text-[var(--success)]"
					>
						<Check size={24} strokeWidth={2.2} />
					</span>
					<h3 class="font-editorial text-2xl font-semibold text-[var(--fg)]">Sprint erledigt</h3>
					<p class="mt-1 text-sm text-[var(--fg-secondary)]">
						5 Karten aktiv wiederholt — dein Gehirn verankert die Verbindungen.
					</p>
					<button type="button" class="btn btn-primary mt-5" onclick={() => (open = false)}>
						Zurück zum Atelier
					</button>
				</div>
			{:else if current}
				<div class="mb-3 flex items-center justify-between text-xs text-[var(--fg-muted)]">
					<span class="font-data">Karte {idx + 1} / {cards.length}</span>
					<span class="font-data capitalize">{current.subject_slug ?? 'Passerelle'}</span>
				</div>

				<div class="min-h-[140px] border border-[var(--border-strong)] bg-[var(--surface)] p-5">
					<MarkdownView markdown={current.front_markdown} compact />
					{#if revealed}
						<div class="mt-4 border-t border-[var(--border)] pt-3">
							<p class="font-data mb-1 text-[11px] font-semibold text-[var(--success)]">Antwort</p>
							<MarkdownView markdown={current.back_markdown} compact />
						</div>
					{/if}
				</div>

				<div class="mt-4 flex justify-end gap-2">
					{#if !revealed}
						<button type="button" class="btn btn-primary" onclick={() => (revealed = true)}>
							Antwort zeigen
						</button>
					{:else}
						<button type="button" class="btn btn-primary" onclick={() => void nextCard()}>
							{idx + 1 >= cards.length ? 'Sprint abschliessen' : 'Nächste Karte'}
							<ChevronRight size={15} strokeWidth={2} />
						</button>
					{/if}
				</div>
			{/if}
		</div>
	</div>
{/if}
