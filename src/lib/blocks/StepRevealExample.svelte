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

<article class="worked-example">
	<header class="worked-head">
		<div>
			<div class="worked-kicker">MUSTERBEISPIEL · SCHRITT FÜR SCHRITT</div>
			<h4><MarkdownView markdown={title} inline variant="faden" /></h4>
		</div>
		<span class="worked-count">{visibleCount} / {steps.length} SCHRITTE</span>
	</header>

	{#if prompt_md}
		<div class="worked-prompt">
			<MarkdownView markdown={prompt_md} compact variant="faden" />
		</div>
	{/if}

	{#if visibleCount > 0}
		<ol class="worked-steps">
			{#each steps.slice(0, visibleCount) as step, idx (`step-${idx}`)}
				<li class="worked-step">
					<span class="worked-step-num">{String(idx + 1).padStart(2, '0')}</span>
					<div>
						<MarkdownView markdown={step} compact variant="faden" />
					</div>
				</li>
			{/each}
		</ol>
	{/if}

	<footer class="worked-foot">
		{#if !allVisible}
			<button
				type="button"
				class="faden-btn faden-btn-primary faden-btn-sm"
				onclick={() => (visibleCount = Math.min(steps.length, visibleCount + 1))}
			>
				<ChevronRight size={14} strokeWidth={2} aria-hidden="true" />
				{visibleCount === 0 ? 'Ersten Schritt zeigen' : 'Nächster Schritt'}
			</button>
			{#if steps.length > 1}
				<button
					type="button"
					class="faden-btn faden-btn-sm"
					onclick={() => (visibleCount = steps.length)}
				>
					<Eye size={14} strokeWidth={1.7} aria-hidden="true" /> Alle zeigen
				</button>
			{/if}
		{:else}
			<button type="button" class="faden-btn faden-btn-sm" onclick={() => (visibleCount = 0)}>
				<EyeOff size={14} strokeWidth={1.7} aria-hidden="true" /> Schritte verbergen
			</button>
		{/if}
	</footer>
</article>
