<script lang="ts">
	import katex from 'katex';
	import { Check, Copy } from '@lucide/svelte';

	let {
		label,
		tex,
		accentVar = 'var(--subject-math)'
	}: {
		label?: string;
		tex: string;
		accentVar?: string;
	} = $props();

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

<figure
	class="formula-plaque relative my-6 overflow-hidden border border-[var(--border-strong)] bg-[var(--surface-sunken)]"
>
	<div
		class="flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5"
	>
		<span
			class="font-data flex items-center gap-2 text-[11px] font-medium text-[var(--fg-secondary)]"
		>
			<span
				class="inline-block h-2 w-2 rounded-[1px]"
				style={`background-color: ${accentVar};`}
				aria-hidden="true"
			></span>
			{label || 'Formel'}
		</span>
		<button
			type="button"
			class="font-data inline-flex items-center gap-1 rounded-[2px] border border-[var(--border)] bg-[var(--surface-elevated)] px-2 py-0.5 text-[10px] font-medium text-[var(--fg-secondary)] hover:border-[var(--accent)] hover:text-[var(--fg)]"
			onclick={() => void copyLatex()}
			aria-label="LaTeX-Quelltext kopieren"
		>
			{#if copied}
				<Check size={11} strokeWidth={2.2} class="text-[var(--success)]" />
				<span class="text-[var(--success)]">Kopiert</span>
			{:else}
				<Copy size={11} strokeWidth={1.8} />
				LaTeX
			{/if}
		</button>
	</div>

	<div class="overflow-x-auto px-4 py-5 text-center">
		{@html html}
	</div>
</figure>
