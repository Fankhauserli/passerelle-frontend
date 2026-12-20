<script lang="ts">
	import { RefreshCw } from '@lucide/svelte';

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
	class="border-l-2 border-[var(--danger)] bg-[var(--danger-soft)] px-5 py-4 text-sm text-[var(--fg)]"
	role="alert"
>
	<div class="flex items-start gap-3">
		<span
			class="font-data mt-0.5 shrink-0 text-[10px] tracking-[0.08em] text-[var(--danger)] uppercase"
			aria-hidden="true"
		>
			Fehler
		</span>
		<div class="min-w-0 flex-1">
			<p class="font-editorial text-lg leading-snug font-semibold text-[var(--fg)]">{title}</p>
			<p class="mt-1 text-sm text-[var(--fg-secondary)]">{message}</p>
			{#if onRetry}
				<button type="button" class="btn btn-secondary mt-3 text-xs" onclick={onRetry}>
					<RefreshCw size={14} strokeWidth={1.7} />
					Erneut versuchen
				</button>
			{/if}
		</div>
	</div>
</div>
