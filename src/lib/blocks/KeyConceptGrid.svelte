<script lang="ts">
	import type { KeyConceptItem } from './types';
	import MarkdownView from '$lib/components/MarkdownView.svelte';

	let { title, items }: { title?: string; items: KeyConceptItem[] } = $props();
</script>

<div>
	{#if title}
		<div class="stage-kicker"><MarkdownView markdown={title} inline variant="faden" /></div>
	{/if}
	<div class="concept-grid">
		{#each items as item, idx (`${idx}-${item.term}`)}
			<article class="concept-card">
				<div class="concept-card-head">
					<h4 class="concept-term">
						<MarkdownView markdown={item.term} inline variant="faden" />
					</h4>
					<span class="concept-num">{String(idx + 1).padStart(2, '0')}</span>
				</div>
				<div class="concept-body">
					<MarkdownView markdown={item.description} compact variant="faden" />
				</div>
			</article>
		{/each}
	</div>
</div>
