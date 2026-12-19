<script lang="ts">
	import type { ContentBlock } from './types';
	import { renderMermaidBlocks } from '$lib/markdown/mermaid';
	import { themeStore } from '$lib/stores/theme.svelte';
	import { uiStore } from '$lib/stores/ui.svelte';
	import MarkdownView from '$lib/components/MarkdownView.svelte';
	import KeyConceptGrid from './KeyConceptGrid.svelte';
	import ComparisonMatrix from './ComparisonMatrix.svelte';
	import TimelineBand from './TimelineBand.svelte';
	import FormulaPlaque from './FormulaPlaque.svelte';
	import ExamTrapCard from './ExamTrapCard.svelte';
	import LiteraryQuoteSpread from './LiteraryQuoteSpread.svelte';
	import FigurePlateShowcase from './FigurePlateShowcase.svelte';
	import StepRevealExample from './StepRevealExample.svelte';

	let {
		blocks,
		accentVar = 'var(--accent)'
	}: {
		blocks: ContentBlock[];
		accentVar?: string;
	} = $props();

	let rootEl = $state<HTMLElement | null>(null);
	let mermaidSvgs = new Map<string, string>();

	const mermaidItems = $derived(
		blocks
			.filter((b): b is Extract<ContentBlock, { type: 'mermaid' }> => b.type === 'mermaid')
			.map((b) => ({ id: b.id, code: b.code }))
	);

	$effect(() => {
		const el = rootEl;
		const items = mermaidItems;
		const theme = themeStore.resolved;
		if (!el || !items.length) {
			mermaidSvgs = new Map();
			return;
		}
		void renderMermaidBlocks(el, items, theme).then((map) => {
			mermaidSvgs = map;
		});
	});

	function zoomMermaid(id: string, title?: string) {
		const svg = mermaidSvgs.get(id);
		if (svg) {
			uiStore.openLightbox({ svg, title: title || 'Diagramm' });
		}
	}

	function calloutBadge(kind: string): string {
		const k = kind.toLowerCase();
		if (k === 'tip') return 'TIPP';
		if (k === 'abstract') return 'ZUSAMMENFASSUNG';
		if (k === 'info') return 'INFO';
		if (k === 'important') return 'WICHTIG';
		if (k === 'danger') return 'ACHTUNG';
		if (k === 'success') return 'LÖSUNG';
		if (k === 'example') return 'BEISPIEL';
		if (k === 'warning') return 'FALLE';
		return 'HINWEIS';
	}
</script>

<div bind:this={rootEl} class="block-stream space-y-1">
	{#each blocks as block (block.id)}
		{#if block.type === 'prose'}
			<MarkdownView markdown={block.body_md} />
		{:else if block.type === 'concept_grid'}
			<KeyConceptGrid title={block.title} items={block.items} {accentVar} />
		{:else if block.type === 'comparison_table'}
			<ComparisonMatrix title={block.title} headers={block.headers} rows={block.rows} />
		{:else if block.type === 'timeline'}
			<TimelineBand title={block.title} items={block.items} {accentVar} />
		{:else if block.type === 'formula_plaque'}
			<FormulaPlaque label={block.label} tex={block.tex} {accentVar} />
		{:else if block.type === 'exam_trap'}
			<ExamTrapCard title={block.title} body_md={block.body_md} />
		{:else if block.type === 'quote'}
			<LiteraryQuoteSpread text={block.text} attribution={block.attribution} />
		{:else if block.type === 'figure_plate'}
			<FigurePlateShowcase
				filename={block.filename}
				caption={block.caption}
				figureNumber={block.figureNumber}
				{accentVar}
			/>
		{:else if block.type === 'worked_example'}
			<StepRevealExample title={block.title} prompt_md={block.prompt_md} steps={block.steps} />
		{:else if block.type === 'mermaid'}
			<figure class="mermaid-plate my-6" data-mermaid-id={block.id}>
				<div class="mermaid-body" id={block.id}>
					<span class="font-data text-xs text-[var(--fg-muted)]">Diagramm wird gerendert…</span>
				</div>
				<div class="mermaid-caption">
					<span>{block.caption || 'Schema / Diagramm'}</span>
					<button
						type="button"
						class="mermaid-zoom-btn"
						onclick={() => zoomMermaid(block.id, block.caption)}
					>
						Vergrössern
					</button>
				</div>
			</figure>
		{:else if block.type === 'callout'}
			{@const kind = (block.kind || 'note').toLowerCase()}
			{#if block.collapsible}
				<details class={`obsidian-callout callout-${kind} my-5`}>
					<summary class="obsidian-callout-header">
						<span class="obsidian-callout-badge" aria-hidden="true">{calloutBadge(kind)}</span>
						<span>{block.title || calloutBadge(kind)}</span>
					</summary>
					<div class="obsidian-callout-body">
						<MarkdownView markdown={block.body_md} compact />
					</div>
				</details>
			{:else}
				<aside class={`obsidian-callout callout-${kind} my-5`} role="note">
					<div class="obsidian-callout-header">
						<span class="obsidian-callout-badge" aria-hidden="true">{calloutBadge(kind)}</span>
						<span>{block.title || calloutBadge(kind)}</span>
					</div>
					<div class="obsidian-callout-body">
						<MarkdownView markdown={block.body_md} compact />
					</div>
				</aside>
			{/if}
		{/if}
	{/each}
</div>
