<script lang="ts">
	import { Check, Minus, X } from '@lucide/svelte';
	import MarkdownView from '$lib/components/MarkdownView.svelte';

	let {
		title,
		headers,
		rows
	}: {
		title?: string;
		headers: string[];
		rows: string[][];
	} = $props();

	let hoveredCol = $state<number | null>(null);

	function cellKind(raw: string): 'yes' | 'no' | 'neutral' | 'text' {
		const trimmed = raw.trim();
		if (/^(?:✅|✓|✔|ja\b|yes\b)/i.test(trimmed)) return 'yes';
		if (/^(?:❌|✗|✘|nein\b|no\b)/i.test(trimmed)) return 'no';
		if (/^(?:—|–|-|n\/a)$/i.test(trimmed)) return 'neutral';
		return 'text';
	}

	function stripLeadingSymbol(raw: string): string {
		return raw
			.trim()
			.replace(/^[✅✓✔❌✗✘]\s*/, '')
			.trim();
	}
</script>

<div class="my-6">
	{#if title}
		<p
			class="font-data mb-2 text-[11px] font-semibold tracking-wider text-[var(--fg-muted)] uppercase"
		>
			{title}
		</p>
	{/if}

	<div
		class="relative overflow-x-auto border-t-2 border-b-2 border-[var(--border-strong)] bg-[var(--surface-elevated)]"
	>
		<table class="w-full border-collapse text-left text-sm">
			<thead class="sticky top-0 bg-[var(--surface)]">
				<tr>
					{#each headers as h, ci (`h-${ci}`)}
						<th
							class={`border-b border-[var(--border-strong)] px-3.5 py-2.5 text-xs font-semibold whitespace-nowrap text-[var(--fg)] transition-colors ${
								hoveredCol === ci ? 'bg-[var(--accent-soft)]/50' : ''
							}`}
							onmouseenter={() => (hoveredCol = ci)}
							onmouseleave={() => (hoveredCol = null)}
						>
							<MarkdownView markdown={h} inline />
						</th>
					{/each}
				</tr>
			</thead>
			<tbody class="divide-y divide-[var(--border)]">
				{#each rows as row, ri (`r-${ri}`)}
					<tr class="hover:bg-[var(--surface)]/60">
						{#each row as cell, ci (`c-${ri}-${ci}`)}
							{@const kind = cellKind(cell)}
							{@const rest = stripLeadingSymbol(cell)}
							<td
								class={`px-3.5 py-2.5 align-top transition-colors ${
									ci === 0 ? 'font-medium text-[var(--fg)]' : 'text-[var(--fg-secondary)]'
								} ${hoveredCol === ci ? 'bg-[var(--accent-soft)]/25' : ''}`}
								onmouseenter={() => (hoveredCol = ci)}
								onmouseleave={() => (hoveredCol = null)}
							>
								{#if kind === 'yes'}
									<span class="inline-flex items-center gap-1.5">
										<span
											class="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--success-soft)] text-[var(--success)]"
											aria-label="Ja"
										>
											<Check size={12} strokeWidth={2.4} />
										</span>
										{#if rest}
											<MarkdownView markdown={rest} inline />
										{/if}
									</span>
								{:else if kind === 'no'}
									<span class="inline-flex items-center gap-1.5">
										<span
											class="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--danger-soft)] text-[var(--danger)]"
											aria-label="Nein"
										>
											<X size={12} strokeWidth={2.4} />
										</span>
										{#if rest}
											<MarkdownView markdown={rest} inline />
										{/if}
									</span>
								{:else if kind === 'neutral'}
									<span class="text-[var(--fg-muted)]" aria-label="Nicht zutreffend">
										<Minus size={14} strokeWidth={1.8} />
									</span>
								{:else}
									<MarkdownView markdown={cell} inline />
								{/if}
							</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
	<p class="mt-1.5 text-[11px] text-[var(--fg-muted)] sm:hidden">Tabelle horizontal verschiebbar</p>
</div>
