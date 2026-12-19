<script lang="ts">
	let {
		text,
		attribution
	}: {
		text: string;
		attribution?: string;
	} = $props();
</script>

<figure class="my-8 border-t border-b border-[var(--border-strong)] py-6 sm:px-6">
	<div class="relative pl-8 sm:pl-12">
		<span
			class="font-editorial pointer-events-none absolute -top-4 left-0 text-6xl leading-none font-normal text-[var(--accent)]/60 select-none sm:-top-5 sm:text-7xl"
			aria-hidden="true"
		>
			«
		</span>
		<blockquote
			class="font-editorial text-xl leading-relaxed font-normal text-[var(--fg)] italic sm:text-2xl"
		>
			{text}
		</blockquote>
	</div>
	{#if attribution}
		<figcaption
			class="mt-3 flex items-center gap-2.5 pl-8 text-xs font-medium text-[var(--fg-secondary)] sm:pl-12"
		>
			<span class="inline-block h-[1px] w-6 bg-[var(--accent)]" aria-hidden="true"></span>
			<span>{attribution}</span>
		</figcaption>
	{/if}
</figure>
