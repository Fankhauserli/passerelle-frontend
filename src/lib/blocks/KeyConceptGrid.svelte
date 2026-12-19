<script lang="ts">
	import type { KeyConceptItem } from './types';
	import MarkdownView from '$lib/components/MarkdownView.svelte';

	let {
		title,
		items,
		accentVar = 'var(--accent)'
	}: {
		title?: string;
		items: KeyConceptItem[];
		accentVar?: string;
	} = $props();
</script>

<div class="my-5">
	{#if title}
		<p
			class="font-data mb-2.5 text-[11px] font-semibold tracking-wider text-[var(--fg-muted)] uppercase"
		>
			{title}
		</p>
	{/if}
	<div class="grid gap-3 sm:grid-cols-2">
		{#each items as item, idx (`${idx}-${item.term}`)}
			<article
				class="group flex flex-col border border-[var(--border)] bg-[var(--surface-elevated)] p-4 transition-colors hover:border-[var(--border-strong)]"
			>
				<div class="mb-2 flex items-baseline justify-between gap-2">
					<h4 class="font-editorial text-[1.06rem] leading-snug font-semibold text-[var(--fg)]">
						{item.term}
					</h4>
					<span
						class="font-data shrink-0 text-[11px] font-semibold opacity-75"
						style={`color: ${accentVar};`}
					>
						{String(idx + 1).padStart(2, '0')}
					</span>
				</div>
				<div class="text-sm leading-relaxed text-[var(--fg-secondary)]">
					<MarkdownView markdown={item.description} compact />
				</div>
			</article>
		{/each}
	</div>
</div>
