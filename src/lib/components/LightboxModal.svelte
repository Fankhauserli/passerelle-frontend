<script lang="ts">
	import { X, ZoomIn, ZoomOut } from '@lucide/svelte';
	import { uiStore } from '$lib/stores/ui.svelte';
	import { focusTrap } from '$lib/utils/focus-trap';

	let zoom = $state(1);

	function handleKey(e: KeyboardEvent) {
		if (!uiStore.lightbox) return;
		if (e.key === 'Escape') uiStore.closeLightbox();
		if (e.key === '+') zoom = Math.min(3, zoom + 0.25);
		if (e.key === '-') zoom = Math.max(0.75, zoom - 0.25);
	}

	function close() {
		zoom = 1;
		uiStore.closeLightbox();
	}
</script>

<svelte:window onkeydown={handleKey} />

{#if uiStore.lightbox}
	<div
		use:focusTrap
		class="fixed inset-0 z-50 flex flex-col bg-[#0B1013]/95 text-[#EDF1EF]"
		role="dialog"
		aria-modal="true"
		aria-label={uiStore.lightbox.title}
	>
		<div
			class="flex items-center justify-between gap-4 border-b border-[#29353A] px-4 py-3"
			style="padding-top: max(0.75rem, env(safe-area-inset-top));"
		>
			<h2 class="font-editorial truncate text-base font-medium">{uiStore.lightbox.title}</h2>
			<div class="flex items-center gap-1.5">
				<button
					type="button"
					class="inline-flex h-9 w-9 items-center justify-center rounded-[2px] border border-[#4C5D62] text-[#EDF1EF] hover:bg-[#192227]"
					aria-label="Verkleinern"
					onclick={() => (zoom = Math.max(0.75, zoom - 0.25))}
				>
					<ZoomOut size={16} strokeWidth={1.7} />
				</button>
				<span class="font-data w-12 text-center text-xs">{Math.round(zoom * 100)}%</span>
				<button
					type="button"
					class="inline-flex h-9 w-9 items-center justify-center rounded-[2px] border border-[#4C5D62] text-[#EDF1EF] hover:bg-[#192227]"
					aria-label="Vergrössern"
					onclick={() => (zoom = Math.min(3, zoom + 0.25))}
				>
					<ZoomIn size={16} strokeWidth={1.7} />
				</button>
				<button
					type="button"
					class="ml-2 inline-flex h-9 w-9 items-center justify-center rounded-[2px] border border-[#4C5D62] text-[#EDF1EF] hover:bg-[#192227]"
					aria-label="Schliessen"
					onclick={close}
				>
					<X size={18} strokeWidth={1.7} />
				</button>
			</div>
		</div>

		<button
			type="button"
			class="flex flex-1 cursor-zoom-out items-center justify-center overflow-auto p-6"
			aria-label="Lightbox schliessen"
			onclick={close}
		>
			{#if uiStore.lightbox.src}
				<img
					src={uiStore.lightbox.src}
					alt={uiStore.lightbox.title}
					class="max-h-full max-w-full rounded-[2px] bg-[#FFFFFF] object-contain transition-transform duration-150"
					style={`transform: scale(${zoom}); transform-origin: center;`}
				/>
			{:else if uiStore.lightbox.svg}
				<div
					class="rounded-[2px] bg-[var(--surface-elevated)] p-6 text-[var(--fg)] transition-transform duration-150"
					style={`transform: scale(${zoom}); transform-origin: center;`}
				>
					{@html uiStore.lightbox.svg}
				</div>
			{/if}
		</button>
	</div>
{/if}
