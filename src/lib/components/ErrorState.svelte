<script lang="ts">
	import { AlertCircle, RefreshCw } from '@lucide/svelte';

	let {
		title = 'Daten konnten nicht geladen werden',
		message,
		onRetry
	}: {
		title?: string;
		message: string;
		onRetry?: () => void;
	} = $props();
</script>

<div
	class="border-l-[3px] border-[var(--danger)] bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--fg)]"
	role="alert"
>
	<div class="flex items-start gap-2.5">
		<AlertCircle size={18} strokeWidth={1.7} class="mt-0.5 shrink-0 text-[var(--danger)]" />
		<div class="min-w-0 flex-1">
			<p class="font-semibold text-[var(--danger)]">{title}</p>
			<p class="mt-0.5 text-[var(--fg-secondary)]">{message}</p>
			{#if onRetry}
				<button type="button" class="btn btn-secondary mt-3 text-xs" onclick={onRetry}>
					<RefreshCw size={14} strokeWidth={1.7} />
					Erneut versuchen
				</button>
			{/if}
		</div>
	</div>
</div>
