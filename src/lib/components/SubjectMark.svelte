<script lang="ts">
	import { getSubjectMeta } from '$lib/domain/subjects';

	let {
		slug,
		showCode = false,
		size = 'sm'
	}: {
		slug: string | null | undefined;
		showCode?: boolean;
		size?: 'xs' | 'sm' | 'md';
	} = $props();

	const meta = $derived(getSubjectMeta(slug));
	const color = $derived(meta?.colorVar ?? 'var(--fg-muted)');
	const code = $derived(meta?.short ?? '–');
</script>

{#if showCode}
	<span
		class="font-data inline-flex items-center justify-center rounded-[2px] border px-1.5 font-semibold tracking-tight"
		class:text-[10px]={size === 'xs'}
		class:py-0.5={size !== 'md'}
		class:text-[11px]={size === 'sm'}
		class:text-xs={size === 'md'}
		class:py-1={size === 'md'}
		style={`border-color: ${color}; color: ${color};`}
	>
		{code}
	</span>
{:else}
	<span
		class="inline-block shrink-0 rounded-[1px]"
		class:w-2={size === 'xs'}
		class:h-2={size === 'xs'}
		class:w-2.5={size === 'sm'}
		class:h-2.5={size === 'sm'}
		class:w-3={size === 'md'}
		class:h-3={size === 'md'}
		style={`background-color: ${color};`}
		aria-hidden="true"
	></span>
{/if}
