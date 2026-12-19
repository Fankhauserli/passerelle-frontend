<script lang="ts">
	import { Check, Circle, Clock, RotateCcw, AlertTriangle } from '@lucide/svelte';
	import type { BmGap, ChapterStatus } from '$lib/types';
	import { BM_GAP_LABELS, STATUS_LABELS } from '$lib/domain/subjects';

	let {
		status,
		gap
	}: {
		status?: ChapterStatus;
		gap?: BmGap | null;
	} = $props();
</script>

{#if status}
	{@const tone =
		status === 'gemeistert'
			? 'text-[var(--success)] bg-[var(--success-soft)] border-[var(--success)]/35'
			: status === 'in_arbeit'
				? 'text-[var(--info)] bg-[var(--info-soft)] border-[var(--info)]/35'
				: status === 'wiederholen'
					? 'text-[var(--warning)] bg-[var(--warning-soft)] border-[var(--warning)]/35'
					: 'text-[var(--fg-muted)] bg-[var(--surface)] border-[var(--border)]'}
	<span
		class={`inline-flex items-center gap-1 rounded-[2px] border px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${tone}`}
	>
		{#if status === 'gemeistert'}
			<Check size={12} strokeWidth={2} />
		{:else if status === 'in_arbeit'}
			<Clock size={12} strokeWidth={1.8} />
		{:else if status === 'wiederholen'}
			<RotateCcw size={12} strokeWidth={1.8} />
		{:else}
			<Circle size={10} strokeWidth={1.8} />
		{/if}
		{STATUS_LABELS[status]}
	</span>
{:else if gap}
	{@const gapTone =
		gap === 'sehr hoch'
			? 'text-[var(--danger)] bg-[var(--danger-soft)] border-[var(--danger)]/35'
			: gap === 'hoch'
				? 'text-[var(--warning)] bg-[var(--warning-soft)] border-[var(--warning)]/35'
				: 'text-[var(--fg-secondary)] bg-[var(--surface)] border-[var(--border)]'}
	<span
		class={`inline-flex items-center gap-1 rounded-[2px] border px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${gapTone}`}
	>
		{#if gap === 'sehr hoch' || gap === 'hoch'}
			<AlertTriangle size={11} strokeWidth={1.8} />
		{/if}
		{BM_GAP_LABELS[gap]}
	</span>
{/if}
