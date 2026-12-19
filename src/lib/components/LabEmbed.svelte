<script lang="ts">
	import type { Component } from 'svelte';

	let { labId, compact = false }: { labId: string; compact?: boolean } = $props();

	const hostModules = import.meta.glob<{
		default: Component<{ labId: string; compact?: boolean }>;
	}>('/src/lib/labs/LabHost.svelte');

	let HostComponent = $state<Component<{ labId: string; compact?: boolean }> | null>(null);
	let unavailable = $state(false);

	$effect(() => {
		const loader = hostModules['/src/lib/labs/LabHost.svelte'];
		if (!loader) {
			unavailable = true;
			return;
		}
		void loader()
			.then((mod) => {
				HostComponent = mod.default;
			})
			.catch(() => {
				unavailable = true;
			});
	});
</script>

{#if HostComponent}
	<HostComponent {labId} {compact} />
{:else if unavailable}
	<div
		class="border border-[var(--border)] bg-[var(--surface)] px-4 py-8 text-center text-sm text-[var(--fg-secondary)]"
	>
		Labor <span class="font-data font-medium text-[var(--fg)]">{labId}</span> wird geladen…
	</div>
{:else}
	<div
		class="h-72 animate-pulse rounded-[2px] border border-[var(--border)] bg-[var(--surface)]"
	></div>
{/if}
