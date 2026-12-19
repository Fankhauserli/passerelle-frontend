<script lang="ts">
	import { AlertTriangle } from '@lucide/svelte';
	import MarkdownView from '$lib/components/MarkdownView.svelte';

	let {
		title = 'Prüfungsfalle',
		body_md
	}: {
		title?: string;
		body_md: string;
	} = $props();
</script>

<aside
	class="my-6 grid overflow-hidden border border-[var(--accent)]/45 bg-[var(--accent-soft)]/55 sm:grid-cols-[164px_1fr]"
	role="note"
>
	<div
		class="flex items-center gap-2 border-b border-[var(--accent)]/30 bg-[var(--accent)] px-4 py-2.5 text-[#FAF8F3] sm:flex-col sm:items-start sm:justify-center sm:border-r sm:border-b-0 sm:py-4"
	>
		<AlertTriangle size={18} strokeWidth={2} class="shrink-0" />
		<div>
			<span class="font-data block text-[10px] font-medium tracking-wider uppercase opacity-90">
				Achtung Prüfung
			</span>
			<span class="font-editorial block text-sm leading-tight font-semibold">{title}</span>
		</div>
	</div>
	<div class="px-4 py-3.5 text-sm leading-relaxed text-[var(--fg)]">
		<MarkdownView markdown={body_md} compact />
	</div>
</aside>
