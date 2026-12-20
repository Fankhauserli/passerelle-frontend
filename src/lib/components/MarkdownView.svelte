<script lang="ts">
	import { goto } from '$app/navigation';
	import { renderAcademicMarkdown } from '$lib/markdown/renderer';
	import { renderMermaidBlocks } from '$lib/markdown/mermaid';
	import { themeStore } from '$lib/stores/theme.svelte';
	import { playerStore } from '$lib/stores/player.svelte';
	import { uiStore } from '$lib/stores/ui.svelte';
	import { getApiBaseUrl } from '$lib/config';

	let {
		markdown,
		collapseSolutions = false,
		isProbetest = false,
		compact = false,
		inline = false,
		variant = 'default'
	}: {
		markdown: string;
		collapseSolutions?: boolean;
		isProbetest?: boolean;
		compact?: boolean;
		inline?: boolean;
		variant?: 'default' | 'faden';
	} = $props();

	// Stable per-instance prefix so several MarkdownViews on one page never
	// collide on Mermaid placeholder IDs.
	const uid = $props.id();
	const mermaidIdPrefix = `passerelle-mermaid-${uid.replace(/[^a-zA-Z0-9_-]/g, '')}-`;

	let rootEl = $state<HTMLElement | null>(null);
	let mermaidSvgs = new Map<string, string>();

	const rendered = $derived(
		renderAcademicMarkdown(markdown || '', {
			mediaBaseUrl: getApiBaseUrl(),
			collapseSolutions,
			isProbetest,
			inline,
			mermaidIdPrefix
		})
	);

	const isFaden = $derived(variant === 'faden');

	$effect(() => {
		const el = rootEl;
		const blocks = rendered.mermaidBlocks;
		const theme = themeStore.resolved;
		if (!el || !blocks.length) {
			mermaidSvgs = new Map();
			return;
		}
		void renderMermaidBlocks(el, blocks, theme).then((map) => {
			mermaidSvgs = map;
		});
	});

	$effect(() => {
		const el = rootEl;
		if (!el) return;
		const onImgError = (ev: Event) => {
			const target = ev.target as HTMLElement | null;
			if (!target || target.tagName !== 'IMG') return;
			const fig = target.closest('figure');
			if (fig) fig.style.display = 'none';
			else target.style.display = 'none';
		};
		el.addEventListener('error', onImgError, true);
		return () => el.removeEventListener('error', onImgError, true);
	});

	function handleClick(e: MouseEvent) {
		const target = e.target as HTMLElement | null;
		if (!target) return;

		// Copy LaTeX formula button
		const copyBtn = target.closest('[data-copy-tex]') as HTMLButtonElement | null;
		if (copyBtn) {
			e.preventDefault();
			const tex = copyBtn.dataset.copyTex || '';
			if (tex && typeof navigator !== 'undefined' && navigator.clipboard) {
				void navigator.clipboard
					.writeText(tex)
					.then(() => {
						copyBtn.textContent = 'Kopiert';
						copyBtn.classList.add('copied');
						setTimeout(() => {
							copyBtn.textContent = 'LaTeX';
							copyBtn.classList.remove('copied');
						}, 1400);
					})
					.catch(() => {
						uiStore.toast('Konnte Formel nicht kopieren.', 'error');
					});
			}
			return;
		}

		// Lightbox image embed
		const imgBtn = target.closest('[data-lightbox-src]') as HTMLElement | null;
		if (imgBtn) {
			e.preventDefault();
			uiStore.openLightbox({
				src: imgBtn.dataset.lightboxSrc || '',
				title: imgBtn.dataset.lightboxTitle || 'Grafik'
			});
			return;
		}

		// Mermaid zoom
		const mermaidBtn = target.closest('[data-mermaid-zoom]') as HTMLElement | null;
		if (mermaidBtn) {
			e.preventDefault();
			const id = mermaidBtn.dataset.mermaidZoom || '';
			const svg = mermaidSvgs.get(id);
			if (svg) {
				uiStore.openLightbox({ svg, title: 'Diagramm' });
			}
			return;
		}

		// Embedded MP3 podcast trigger
		const audioBtn = target.closest('[data-audio-file]') as HTMLElement | null;
		if (audioBtn) {
			e.preventDefault();
			const slug = audioBtn.dataset.audioSlug || '';
			const file = audioBtn.dataset.audioFile || '';
			const title = audioBtn.dataset.audioTitle || slug;
			const epMatch = /^(EP\d{2})/i.exec(slug);
			void playerStore.loadAndPlay({
				slug,
				episodeCode: epMatch ? epMatch[1].toUpperCase() : 'EP',
				title,
				audioUrl: `/api/media/audio/${file}`
			});
			return;
		}

		// Internal wikilink SPA navigation
		const link = target.closest('a.wikilink') as HTMLAnchorElement | null;
		if (link && link.getAttribute('href')?.startsWith('/')) {
			e.preventDefault();
			void goto(link.getAttribute('href')!);
		}
	}
</script>

{#if inline}
	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<span
		bind:this={rootEl}
		class={`editorial-inline ${isFaden ? 'faden-inline' : ''}`}
		onclick={handleClick}
	>
		{@html rendered.html}
	</span>
{:else}
	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
	<article
		bind:this={rootEl}
		class={`editorial-prose ${compact ? 'editorial-prose-compact' : ''} ${
			isFaden ? 'faden-prose' : ''
		} ${isFaden && compact ? 'faden-prose-compact' : ''}`}
		onclick={handleClick}
	>
		{@html rendered.html}
	</article>
{/if}
