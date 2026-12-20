<script lang="ts">
	import { ZoomIn } from '@lucide/svelte';
	import { getApiBaseUrl } from '$lib/config';
	import { uiStore } from '$lib/stores/ui.svelte';

	let {
		filename,
		caption,
		figureNumber,
		layout = 'plate'
	}: {
		filename: string;
		caption: string;
		figureNumber?: number;
		layout?: 'plate' | 'grid';
	} = $props();

	let broken = $state(false);
	const src = $derived(`${getApiBaseUrl()}/api/media/diagrams/${encodeURIComponent(filename)}`);
	const isPhoto = $derived(/^foto[_-]/i.test(filename) || /^photo[_-]/i.test(filename));
	const figLabel = $derived(
		figureNumber ? `Abb. ${String(figureNumber).padStart(2, '0')}` : 'Grafik'
	);
</script>

{#if !broken}
	<figure class={`figure-plate ${layout === 'grid' ? 'is-grid' : ''}`}>
		<div class="figure-plate-head">
			<span>{figLabel} · {isPhoto ? 'Fotografie' : 'Grafik'}</span>
			<span>Zoom</span>
		</div>
		<button
			type="button"
			class="figure-media"
			aria-label={`${caption} vergrössern`}
			onclick={() => uiStore.openLightbox({ src, title: caption })}
		>
			<img
				{src}
				alt={caption}
				loading="lazy"
				class={isPhoto ? 'faden-photo-img' : 'faden-diagram-img'}
				onerror={() => (broken = true)}
			/>
		</button>
		<figcaption class="figure-caption">
			<span>
				{#if figureNumber}
					<span class="fig-num">Abb. {figureNumber}</span>
				{/if}
				{caption}
			</span>
			<span class="faden-zoom-label">
				<ZoomIn size={12} strokeWidth={1.8} aria-hidden="true" />
				Vergrössern
			</span>
		</figcaption>
	</figure>
{/if}
