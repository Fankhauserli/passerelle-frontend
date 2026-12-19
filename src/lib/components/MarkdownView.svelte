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
		isProbetest = false
	}: {
		markdown: string;
		collapseSolutions?: boolean;
		isProbetest?: boolean;
	} = $props();

	let rootEl = $state<HTMLElement | null>(null);
	let mermaidSvgs = new Map<string, string>();

	const rendered = $derived(
		renderAcademicMarkdown(markdown || '', {
			mediaBaseUrl: getApiBaseUrl(),
			collapseSolutions,
			isProbetest
		})
	);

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

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<article bind:this={rootEl} class="editorial-prose" onclick={handleClick}>
	{@html rendered.html}
</article>
