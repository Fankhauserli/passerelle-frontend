<script lang="ts">
	let {
		title,
		description,
		actionLabel,
		actionHref,
		onAction
	}: {
		title: string;
		description: string;
		actionLabel?: string;
		actionHref?: string;
		onAction?: () => void;
	} = $props();
</script>

<div class="border-t border-b border-[var(--border)] py-10 text-center">
	<p class="font-editorial text-lg font-medium text-[var(--fg)]">{title}</p>
	<p class="mx-auto mt-1.5 max-w-md text-sm text-[var(--fg-secondary)]">{description}</p>
	{#if actionLabel && actionHref}
		<a href={actionHref} class="btn btn-secondary mt-4">{actionLabel}</a>
	{:else if actionLabel && onAction}
		<button type="button" class="btn btn-secondary mt-4" onclick={onAction}>{actionLabel}</button>
	{/if}
</div>
