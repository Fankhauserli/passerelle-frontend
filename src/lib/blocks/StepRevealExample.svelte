<script lang="ts">
	import { ChevronRight, Eye, EyeOff } from '@lucide/svelte';
	import MarkdownView from '$lib/components/MarkdownView.svelte';

	let {
		title = 'Musterbeispiel',
		prompt_md,
		steps
	}: {
		title?: string;
		prompt_md?: string;
		steps: string[];
	} = $props();

	let visibleCount = $state(0);
	const allVisible = $derived(visibleCount >= steps.length);
</script>

<article class="my-6 border border-[var(--border-strong)] bg-[var(--surface-elevated)]">
	<header
		class="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-2.5"
	>
		<div class="flex items-center gap-2">
			<span
				class="font-data rounded-[2px] bg-[var(--subject-chem)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--solid-fg)]"
			>
				Beispiel
			</span>
			<h4 class="font-editorial text-base font-semibold text-[var(--fg)]">{title}</h4>
		</div>
		<span class="font-data text-[11px] text-[var(--fg-muted)]">
			{visibleCount} / {steps.length} Schritte
		</span>
	</header>

	{#if prompt_md}
		<div class="border-b border-[var(--border)] px-4 py-3 text-sm">
			<MarkdownView markdown={prompt_md} compact />
		</div>
	{/if}

	{#if visibleCount > 0}
		<ol class="divide-y divide-[var(--border)] px-4">
			{#each steps.slice(0, visibleCount) as step, idx (`step-${idx}`)}
				<li class="grid grid-cols-[28px_1fr] gap-2.5 py-3 text-sm">
					<span
						class="font-data flex h-6 w-6 items-center justify-center rounded-[2px] bg-[var(--surface-sunken)] text-[11px] font-semibold text-[var(--fg)]"
					>
						{idx + 1}
					</span>
					<div class="min-w-0">
						<MarkdownView markdown={step} compact />
					</div>
				</li>
			{/each}
		</ol>
	{/if}

	<footer
		class="flex flex-wrap items-center gap-2 border-t border-[var(--border)] bg-[var(--surface)]/50 px-4 py-2.5"
	>
		{#if !allVisible}
			<button
				type="button"
				class="btn btn-primary min-h-[44px] text-xs md:min-h-[34px]"
				onclick={() => (visibleCount = Math.min(steps.length, visibleCount + 1))}
			>
				<ChevronRight size={14} strokeWidth={2} />
				{visibleCount === 0 ? 'Ersten Schritt zeigen' : 'Nächster Schritt'}
			</button>
			{#if steps.length > 1}
				<button
					type="button"
					class="btn btn-secondary min-h-[44px] text-xs md:min-h-[34px]"
					onclick={() => (visibleCount = steps.length)}
				>
					<Eye size={14} strokeWidth={1.7} /> Alle zeigen
				</button>
			{/if}
		{:else}
			<button
				type="button"
				class="btn btn-secondary min-h-[44px] text-xs md:min-h-[34px]"
				onclick={() => (visibleCount = 0)}
			>
				<EyeOff size={14} strokeWidth={1.7} /> Schritte verbergen
			</button>
		{/if}
	</footer>
</article>
