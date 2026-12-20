<script lang="ts">
	import type { TimelineItem } from './types';
	import MarkdownView from '$lib/components/MarkdownView.svelte';

	let { title, items }: { title?: string; items: TimelineItem[] } = $props();

	let activeIndex = $state(0);
	const active = $derived(items[activeIndex] ?? items[0] ?? null);
</script>

<div class="timeline-plate">
	{#if title}
		<div class="timeline-head">
			<MarkdownView markdown={title} inline variant="faden" /> · {items.length} STATIONEN
		</div>
	{/if}

	<div class="timeline-list">
		{#each items as item, idx (`${idx}-${item.period}`)}
			{@const selected = idx === activeIndex}
			<button
				type="button"
				class={`timeline-item ${selected ? 'is-active' : ''}`}
				aria-pressed={selected}
				onclick={() => (activeIndex = idx)}
			>
				<span class="timeline-period">
					<MarkdownView markdown={item.period} inline variant="faden" />
				</span>
				<span class="timeline-title">
					<MarkdownView markdown={item.title} inline variant="faden" />
				</span>
			</button>
		{/each}
	</div>

	{#if active}
		<div class="timeline-detail" aria-live="polite">
			<div class="timeline-detail-meta">
				<MarkdownView markdown={active.period} inline variant="faden" />
			</div>
			<h4><MarkdownView markdown={active.title} inline variant="faden" /></h4>
			{#if active.detail}
				<MarkdownView markdown={active.detail} compact variant="faden" />
			{/if}
		</div>
	{/if}
</div>
