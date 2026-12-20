<script lang="ts">
	let {
		text,
		attribution
	}: {
		text: string;
		attribution?: string;
	} = $props();
</script>

<figure class="literary-quote">
	<blockquote>{text}</blockquote>
	{#if attribution}
		<figcaption>— {attribution}</figcaption>
	{/if}
</figure>
