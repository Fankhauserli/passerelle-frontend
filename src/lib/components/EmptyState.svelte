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

<div class="border-t border-[var(--border)] py-12 text-center">
	<p class="font-editorial text-xl font-medium text-[var(--fg)]">{title}</p>
	<p class="mx-auto mt-2 max-w-md text-sm text-[var(--fg-secondary)]">{description}</p>
	{#if actionLabel && actionHref}
		<a href={actionHref} class="btn btn-secondary mt-5">{actionLabel}</a>
	{:else if actionLabel && onAction}
		<button type="button" class="btn btn-secondary mt-5" onclick={onAction}>{actionLabel}</button>
	{/if}
</div>
