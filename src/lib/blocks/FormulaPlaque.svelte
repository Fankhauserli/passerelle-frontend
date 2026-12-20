<script lang="ts">
	import katex from 'katex';
	import { Check, Copy } from '@lucide/svelte';

	let { label, tex }: { label?: string; tex: string } = $props();

	let copied = $state(false);

	const html = $derived.by(() => {
		try {
			return katex.renderToString(tex, {
				displayMode: true,
				throwOnError: false,
				strict: 'ignore',
				trust: false,
				output: 'htmlAndMathml'
			});
		} catch {
			return tex;
		}
	});

	async function copyLatex() {
		if (!tex || typeof navigator === 'undefined' || !navigator.clipboard) return;
		try {
			await navigator.clipboard.writeText(tex);
			copied = true;
			setTimeout(() => (copied = false), 1500);
		} catch {
			// Clipboard denied
		}
	}
</script>

<figure class="formula-plaque">
	<div class="formula-head">
		<span class="formula-label">{label || 'Formel'}</span>
		<button
			type="button"
			class="formula-copy"
			onclick={() => void copyLatex()}
			aria-label="LaTeX-Quelltext kopieren"
		>
			{#if copied}
				<Check size={11} strokeWidth={2.2} aria-hidden="true" />
				<span>Kopiert</span>
			{:else}
				<Copy size={11} strokeWidth={1.8} aria-hidden="true" />
				<span>LaTeX</span>
			{/if}
		</button>
	</div>

	<div class="formula-body">
		{@html html}
	</div>
</figure>
