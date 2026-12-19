<script lang="ts">
	import { Activity, ArrowRight, Box } from '@lucide/svelte';
	import { getLabById } from '$lib/labs/registry';
	import SubjectMark from '$lib/components/SubjectMark.svelte';

	let {
		labId,
		onLaunch
	}: {
		labId: string;
		onLaunch: (id: string) => void;
	} = $props();

	const meta = $derived(getLabById(labId));
</script>

{#if meta}
	<aside
		class="my-7 flex flex-col gap-4 border border-l-[4px] border-[var(--accent)]/45 border-l-[var(--accent)] bg-[var(--surface-elevated)] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
	>
		<div class="min-w-0">
			<div class="mb-1.5 flex items-center gap-2">
				<SubjectMark slug={meta.subject} size="xs" />
				<span
					class="font-data inline-flex items-center gap-1 text-[10px] font-semibold tracking-wider text-[var(--accent)] uppercase"
				>
					{#if meta.kind === '3d'}
						<Box size={11} strokeWidth={1.8} /> Interaktives 3D-Labor
					{:else}
						<Activity size={11} strokeWidth={1.8} /> Interaktive Simulation
					{/if}
				</span>
			</div>
			<h4 class="font-editorial text-lg font-semibold text-[var(--fg)]">{meta.title}</h4>
			<p class="mt-0.5 max-w-xl text-xs leading-relaxed text-[var(--fg-secondary)]">
				{meta.summary}
			</p>
		</div>
		<button type="button" class="btn btn-primary shrink-0" onclick={() => onLaunch(meta.id)}>
			Ausprobieren <ArrowRight size={15} strokeWidth={1.8} />
		</button>
	</aside>
{/if}
