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
	<div
		class="flex flex-wrap items-center justify-between gap-3 border border-[var(--border)] bg-[var(--surface)] px-4 py-3"
	>
		<p class="text-sm text-[var(--fg-secondary)]">
			Für dieses Kapitel ist kein eigener Drill hinterlegt.
		</p>
		<a href="/ueben" class="btn btn-secondary touch-target text-xs">
			Drill-Generator öffnen
			<ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
		</a>
	</div>
{/if}
