<script lang="ts">
	import { ArrowRight } from '@lucide/svelte';
	import DrillWorkspace from '$lib/components/drill/DrillWorkspace.svelte';
	import { resolveDrillFamily } from '$lib/drills/context';

	let {
		subjectSlug,
		chapterSlug,
		chapterTitle = null
	}: {
		subjectSlug: string | null | undefined;
		chapterSlug: string | null | undefined;
		chapterTitle?: string | null;
	} = $props();

	const familyId = $derived(resolveDrillFamily({ subjectSlug, chapterSlug, chapterTitle }));
</script>

{#if familyId}
	{#key familyId}
		<DrillWorkspace mode="embedded" initialFamily={familyId} />
	{/key}
{:else}
	<div class="chapter-drill-empty">
		<p>Für dieses Kapitel ist kein eigener Drill hinterlegt.</p>
		<a href="/ueben" class="chapter-drill-link">
			Drill-Generator öffnen
			<ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
		</a>
	</div>
{/if}

<style>
	.chapter-drill-empty {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem 1rem;
		width: 100%;
		padding: 1rem 1.15rem;
		background: var(--surface-sunken);
		color: var(--fg-secondary);
	}

	.chapter-drill-empty p {
		margin: 0;
		font-size: 0.875rem;
		line-height: 1.5;
	}

	.chapter-drill-link {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		min-height: 44px;
		padding: 0.55rem 0.9rem;
		background: var(--surface-elevated);
		color: var(--fg);
		font-size: 0.75rem;
		font-weight: 600;
		text-decoration: none;
		transition:
			background-color 140ms ease,
			color 140ms ease;
	}

	.chapter-drill-link:hover {
		background: var(--accent);
		color: var(--accent-fg);
	}
</style>
