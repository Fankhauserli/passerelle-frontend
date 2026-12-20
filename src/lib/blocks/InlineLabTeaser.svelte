<script lang="ts">
	import { Activity, ArrowRight, Box } from '@lucide/svelte';
	import { getLabById } from '$lib/labs/registry';
	import { getSubjectMeta } from '$lib/domain/subjects';

	let {
		labId,
		onLaunch
	}: {
		labId: string;
		onLaunch: (id: string) => void;
	} = $props();

	const meta = $derived(getLabById(labId));
	const subjectName = $derived(getSubjectMeta(meta?.subject)?.name ?? meta?.subject ?? 'Labor');
</script>

{#if meta}
	<aside class="lab-teaser">
		<div class="lab-teaser-main">
			<div class="lab-teaser-kicker">
				{#if meta.kind === '3d'}
					<Box size={12} strokeWidth={1.8} aria-hidden="true" /> Interaktives 3D-Labor
				{:else}
					<Activity size={12} strokeWidth={1.8} aria-hidden="true" /> Interaktive Simulation
				{/if}
				<span aria-hidden="true">·</span>
				<span>{subjectName}</span>
			</div>
			<h4>{meta.title}</h4>
			<p>{meta.summary}</p>
		</div>
		<button type="button" class="faden-btn faden-btn-primary" onclick={() => onLaunch(meta.id)}>
			Ausprobieren
			<ArrowRight size={15} strokeWidth={1.8} aria-hidden="true" />
		</button>
	</aside>
{/if}
