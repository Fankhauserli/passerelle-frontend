<script lang="ts">
	import MarkdownView from '$lib/components/MarkdownView.svelte';
	import { resolveQuotePresentation } from './quote';

	let {
		text,
		attribution
	}: {
		text: string;
		attribution?: string;
	} = $props();

	const quote = $derived(resolveQuotePresentation(text, attribution));
</script>

{#if quote.text}
	<figure class="literary-quote">
		<blockquote>
			<MarkdownView markdown={quote.text} inline variant="faden" />
		</blockquote>
		{#if quote.attribution}
			<figcaption>
				<span class="quote-attribution-dash" aria-hidden="true">—</span>
				<MarkdownView markdown={quote.attribution} inline variant="faden" />
			</figcaption>
		{/if}
	</figure>
{/if}
