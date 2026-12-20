<script lang="ts">
	import type { TimelineItem } from './types';
	import MarkdownView from '$lib/components/MarkdownView.svelte';

	let {
		title,
		items,
		accentVar = 'var(--subject-gs)'
	}: {
		title?: string;
		items: TimelineItem[];
		accentVar?: string;
	} = $props();

	let activeIndex = $state(0);
	let railEl = $state<HTMLDivElement | null>(null);
	let hasOverflow = $state(false);
	const active = $derived(items[activeIndex] ?? items[0] ?? null);

	$effect(() => {
		const el = railEl;
		if (!el) return;
		const check = () => {
			hasOverflow = el.scrollWidth > el.clientWidth + 4;
		};
		check();
		const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(check) : null;
		ro?.observe(el);
		return () => ro?.disconnect();
	});

	function plain(s: string): string {
		return (s || '')
			.replace(/\*\*([^*]+)\*\*/g, '$1')
			.replace(/\*([^*]+)\*/g, '$1')
			.trim();
	}
</script>

<div
	class="my-6 border-t border-b border-[var(--border-strong)] bg-[var(--surface-elevated)] p-4 sm:p-5"
>
	{#if title}
		<p
			class="font-data mb-3 text-[11px] font-semibold tracking-wider text-[var(--fg-muted)] uppercase"
		>
			{title}
		</p>
	{/if}

	<!-- Horizontal Scrollable Era Rail with right-edge scroll fade (only when overflowing) -->
	<div class="relative">
		<div
			bind:this={railEl}
			class={`relative overflow-x-auto pb-3 ${hasOverflow ? 'pr-8' : ''}`}
			role="tablist"
			aria-label={title || 'Zeitachse'}
		>
			<div class="relative flex min-w-max items-stretch gap-3">
				<div
					class="pointer-events-none absolute top-[14px] right-4 left-4 h-[2px] bg-[var(--border-strong)]"
					aria-hidden="true"
				></div>

				{#each items as item, idx (`${idx}-${item.period}`)}
					{@const selected = idx === activeIndex}
					<button
						type="button"
						role="tab"
						aria-selected={selected}
						class={`group relative flex max-w-[200px] min-w-[140px] flex-col items-start rounded-[2px] px-2 pt-0 pb-2 text-left transition-colors ${
							selected ? 'text-[var(--fg)]' : 'text-[var(--fg-secondary)] hover:text-[var(--fg)]'
						}`}
						onclick={() => (activeIndex = idx)}
					>
						<span
							class={`mb-2 inline-flex h-7 items-center rounded-[2px] border px-2 font-mono text-[11px] font-semibold transition-colors ${
								selected
									? 'border-transparent text-[var(--solid-fg)]'
									: 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--fg-secondary)] group-hover:border-[var(--accent)]'
							}`}
							style={selected ? `background-color: ${accentVar};` : ''}
						>
							{plain(item.period)}
						</span>
						<span
							class={`font-editorial text-sm leading-snug ${selected ? 'font-semibold' : 'font-medium'}`}
						>
							{plain(item.title)}
						</span>
					</button>
				{/each}
			</div>
		</div>
		{#if hasOverflow}
			<div
				class="pointer-events-none absolute top-0 right-0 bottom-3 flex w-10 items-start justify-end bg-gradient-to-l from-[var(--surface-elevated)] to-transparent pt-1.5 pr-1 text-[11px] text-[var(--fg-muted)]"
				aria-hidden="true"
			>
				→
			</div>
		{/if}
	</div>

	<!-- Active Era Detail Card -->
	{#if active}
		<div
			class="mt-2 border-l-[3px] bg-[var(--surface)] px-4 py-3"
			style={`border-left-color: ${accentVar};`}
		>
			<div class="flex flex-wrap items-baseline gap-2">
				<span class="font-data text-xs font-semibold" style={`color: ${accentVar};`}>
					{plain(active.period)}
				</span>
				<h4 class="font-editorial text-base font-semibold text-[var(--fg)]">
					{plain(active.title)}
				</h4>
			</div>
			{#if active.detail}
				<div class="mt-1.5 text-sm leading-relaxed text-[var(--fg-secondary)]">
					<MarkdownView markdown={active.detail} compact />
				</div>
			{/if}
		</div>
	{/if}
</div>
