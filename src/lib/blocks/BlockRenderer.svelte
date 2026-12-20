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

	type FigureBlock = Extract<ContentBlock, { type: 'figure_plate' }>;
	type RenderGroup =
		{ kind: 'block'; block: ContentBlock } | { kind: 'figures'; id: string; blocks: FigureBlock[] };

	let rootEl = $state<HTMLElement | null>(null);
	let mermaidSvgs = new Map<string, string>();

	// Consecutive figure plates become a multi-image plate grid; single figures
	// keep the full-width editorial figure plate treatment.
	const groups = $derived.by((): RenderGroup[] => {
		const out: RenderGroup[] = [];
		for (let i = 0; i < blocks.length; i++) {
			const block = blocks[i];
			if (block.type === 'figure_plate') {
				const figures: FigureBlock[] = [block];
				let j = i + 1;
				while (j < blocks.length && blocks[j].type === 'figure_plate') {
					figures.push(blocks[j] as FigureBlock);
					j++;
				}
				if (figures.length >= 2) {
					out.push({ kind: 'figures', id: `${block.id}-${j}`, blocks: figures });
					i = j - 1;
					continue;
				}
			}
			out.push({ kind: 'block', block });
		}
		return out;
	});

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
		if (k === 'question') return 'ÜBUNG';
		return 'HINWEIS';
	}
</script>

<div bind:this={rootEl} class="block-stream faden-blocks" data-accent={accentVar}>
	{#each groups as group (group.kind === 'block' ? `b-${group.block.id}` : `g-${group.id}`)}
		{#if group.kind === 'figures'}
			<div class="faden-figure-grid">
				{#each group.blocks as fig (fig.id)}
					<FigurePlateShowcase
						filename={fig.filename}
						caption={fig.caption}
						figureNumber={fig.figureNumber}
						layout="grid"
					/>
				{/each}
			</div>
		{:else}
			{@const block = group.block}
			{#if block.type === 'prose'}
				<MarkdownView markdown={block.body_md} variant="faden" />
			{:else if block.type === 'concept_grid'}
				<KeyConceptGrid title={block.title} items={block.items} />
			{:else if block.type === 'comparison_table'}
				<ComparisonMatrix title={block.title} headers={block.headers} rows={block.rows} />
			{:else if block.type === 'timeline'}
				<TimelineBand title={block.title} items={block.items} />
			{:else if block.type === 'formula_plaque'}
				<FormulaPlaque label={block.label} tex={block.tex} />
			{:else if block.type === 'exam_trap'}
				<ExamTrapCard title={block.title} body_md={block.body_md} />
			{:else if block.type === 'quote'}
				<LiteraryQuoteSpread text={block.text} attribution={block.attribution} />
			{:else if block.type === 'figure_plate'}
				<FigurePlateShowcase
					filename={block.filename}
					caption={block.caption}
					figureNumber={block.figureNumber}
				/>
			{:else if block.type === 'worked_example'}
				<StepRevealExample title={block.title} prompt_md={block.prompt_md} steps={block.steps} />
			{:else if block.type === 'mermaid'}
				<figure class="mermaid-plate" data-mermaid-id={block.id}>
					<div class="mermaid-head">
						<span>Mermaid · Diagramm</span>
						<span>{block.caption ? 'Schema' : 'Ablauf'}</span>
					</div>
					<div class="mermaid-body" id={block.id}>
						<span class="sv-label">Diagramm wird gerendert…</span>
					</div>
					<div class="mermaid-caption">
						<span>{block.caption || 'Schematische Darstellung'}</span>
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
					<details class={`obsidian-callout callout-${kind}`}>
						<summary class="obsidian-callout-header">
							<span class="obsidian-callout-badge" aria-hidden="true">{calloutBadge(kind)}</span>
							<span>
								<MarkdownView markdown={block.title || calloutBadge(kind)} inline variant="faden" />
							</span>
						</summary>
						<div class="obsidian-callout-body">
							<MarkdownView markdown={block.body_md} compact variant="faden" />
						</div>
					</details>
				{:else}
					<aside class={`obsidian-callout callout-${kind}`} role="note">
						<div class="obsidian-callout-header">
							<span class="obsidian-callout-badge" aria-hidden="true">{calloutBadge(kind)}</span>
							<span>
								<MarkdownView markdown={block.title || calloutBadge(kind)} inline variant="faden" />
							</span>
						</div>
						<div class="obsidian-callout-body">
							<MarkdownView markdown={block.body_md} compact variant="faden" />
						</div>
					</aside>
				{/if}
			{/if}
		{/if}
	{/each}
</div>
