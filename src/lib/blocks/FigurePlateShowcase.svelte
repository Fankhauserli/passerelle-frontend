<script lang="ts">
	import { ZoomIn } from '@lucide/svelte';
	import { getApiBaseUrl } from '$lib/config';
	import { uiStore } from '$lib/stores/ui.svelte';

	let {
		filename,
		caption,
		figureNumber,
		accentVar = 'var(--accent)'
	}: {
		filename: string;
		caption: string;
		figureNumber?: number;
		accentVar?: string;
	} = $props();

	let broken = $state(false);
	const src = $derived(`${getApiBaseUrl()}/api/media/diagrams/${encodeURIComponent(filename)}`);
	const isPhoto = $derived(/^foto[_-]/i.test(filename) || /\.jpe?g$/i.test(filename));
</script>

{#if !broken}
	<figure
		class="my-7 overflow-hidden border border-[var(--border-strong)] bg-[var(--surface-elevated)]"
	>
		<div class="h-[3px] w-full" style={`background-color: ${accentVar};`} aria-hidden="true"></div>
		<button
			type="button"
			class={`group relative block w-full cursor-zoom-in ${isPhoto ? 'bg-[var(--surface-sunken)]' : 'editorial-plate-frame p-3 sm:p-4'}`}
			onclick={() => uiStore.openLightbox({ src, title: caption })}
		>
			<img
				{src}
				alt={caption}
				loading="lazy"
				class={`max-h-[480px] w-full object-contain transition-transform duration-300 group-hover:scale-[1.01] ${isPhoto ? '' : 'editorial-plate-img'}`}
				onerror={() => (broken = true)}
			/>
			<span
				class="font-data absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-elevated)]/95 px-2 py-1 text-[10px] font-medium text-[var(--fg)]"
			>
				<ZoomIn size={12} strokeWidth={1.8} /> Vergrössern
			</span>
		</button>
		<figcaption
			class="flex flex-wrap items-baseline justify-between gap-2 border-t border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-xs text-[var(--fg-secondary)]"
		>
			<span>
				{#if figureNumber}
					<strong class="font-data mr-1.5 font-semibold text-[var(--fg)]">
						Abb. {figureNumber}
					</strong>
				{/if}
				{caption}
			</span>
		</figcaption>
	</figure>
{/if}
