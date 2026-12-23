<script lang="ts">
	import { X, ZoomIn, ZoomOut } from '@lucide/svelte';
	import { uiStore } from '$lib/stores/ui.svelte';
	import { focusTrap } from '$lib/utils/focus-trap';

	let zoom = $state(1);

	function handleKey(e: KeyboardEvent) {
		if (!uiStore.lightbox) return;
		if (e.key === 'Escape') {
			zoom = 1;
			uiStore.closeLightbox();
		}
		if (e.key === '+' || e.key === '=') zoom = Math.min(3, zoom + 0.25);
		if (e.key === '-') zoom = Math.max(0.75, zoom - 0.25);
		if (e.key === '0') zoom = 1;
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
		class="lb-overlay"
		role="dialog"
		aria-modal="true"
		aria-label={uiStore.lightbox.title}
	>
		<div class="lb-bar">
			<h2 class="lb-title">{uiStore.lightbox.title}</h2>
			<div class="lb-controls">
				<button
					type="button"
					class="lb-btn"
					aria-label="Verkleinern"
					onclick={() => (zoom = Math.max(0.75, zoom - 0.25))}
				>
					<ZoomOut size={17} strokeWidth={1.7} />
				</button>
				<span class="lb-zoom" aria-live="polite">{Math.round(zoom * 100)}%</span>
				<button
					type="button"
					class="lb-btn"
					aria-label="Vergrössern"
					onclick={() => (zoom = Math.min(3, zoom + 0.25))}
				>
					<ZoomIn size={17} strokeWidth={1.7} />
				</button>
				<button type="button" class="lb-btn lb-close" aria-label="Schliessen" onclick={close}>
					<X size={19} strokeWidth={1.7} />
				</button>
			</div>
		</div>

		<button type="button" class="lb-stage" aria-label="Lightbox schliessen" onclick={close}>
			{#if uiStore.lightbox.src}
				<img
					src={uiStore.lightbox.src}
					alt={uiStore.lightbox.title}
					class="lb-image"
					style={`transform: scale(${zoom});`}
				/>
			{:else if uiStore.lightbox.svg}
				<div class="lb-svg" style={`transform: scale(${zoom});`}>
					{@html uiStore.lightbox.svg}
				</div>
			{/if}
		</button>
	</div>
{/if}

<style>
	.lb-overlay {
		--lb-bg: var(--topbar-bg);
		--lb-fg: var(--on-deep);
		--lb-muted: var(--on-deep-secondary);
		--lb-border: var(--deep-border);
		--lb-btn: var(--deep-control);
		--lb-btn-hover: var(--deep-control-hover);
		--lb-plate: var(--surface);
		--lb-image-bg: #f7f5eb;
		position: fixed;
		inset: 0;
		z-index: 60;
		display: flex;
		flex-direction: column;
		background-color: var(--lb-bg);
		color: var(--lb-fg);
	}

	:global([data-theme='dark']) .lb-overlay {
		--lb-fg: var(--on-deep);
		--lb-muted: var(--on-deep-secondary);
		--lb-btn-hover: var(--deep-control-hover);
	}

	.lb-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding: 10px 16px;
		padding-top: max(10px, env(safe-area-inset-top));
		border-bottom: 1px solid var(--lb-border);
		flex-shrink: 0;
	}

	.lb-title {
		font-family: 'Newsreader Variable', 'Newsreader', Georgia, serif;
		font-size: 1.1rem;
		font-weight: 520;
		letter-spacing: -0.015em;
		line-height: 1.2;
		margin: 0;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.lb-controls {
		display: flex;
		align-items: center;
		gap: 4px;
		flex-shrink: 0;
	}

	.lb-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 0;
		background-color: var(--lb-btn);
		color: var(--lb-fg);
		cursor: pointer;
		transition: background-color 140ms ease;
	}

	.lb-btn:hover {
		background-color: var(--lb-btn-hover);
	}

	.lb-close {
		margin-left: 8px;
	}

	.lb-zoom {
		font-family: 'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, monospace;
		font-size: 11px;
		min-width: 44px;
		text-align: center;
		color: var(--lb-muted);
	}

	.lb-stage {
		display: flex;
		flex: 1;
		align-items: center;
		justify-content: center;
		width: 100%;
		min-height: 0;
		padding: clamp(14px, 3vw, 32px);
		border: 0;
		background: transparent;
		cursor: zoom-out;
		overflow: auto;
	}

	.lb-image {
		max-width: 100%;
		max-height: 100%;
		object-fit: contain;
		background-color: var(--lb-image-bg);
		transform-origin: center center;
		transition: transform 150ms ease;
	}

	.lb-svg {
		max-width: min(1100px, 92vw);
		padding: clamp(14px, 2.4vw, 26px);
		background-color: var(--lb-plate);
		color: var(--lb-fg);
		transform-origin: center center;
		transition: transform 150ms ease;
	}

	.lb-svg :global(svg) {
		display: block;
		max-width: 100%;
		height: auto;
	}

	@media (max-width: 640px) {
		.lb-bar {
			padding-inline: 12px;
		}

		.lb-title {
			font-size: 0.98rem;
		}

		.lb-controls {
			gap: 2px;
		}

		.lb-close {
			margin-left: 2px;
		}

		.lb-zoom {
			min-width: 38px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.lb-image,
		.lb-svg {
			transition: none;
		}
	}
</style>
