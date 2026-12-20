<script lang="ts">
	import '$lib/styles/faden-workshop.css';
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
	<div class="fw-lab-unavailable" role="alert">
		<p class="fw-kicker">Labor</p>
		<p class="fw-lab-unavailable-title">
			Labor <span class="fw-mono">{labId}</span> ist auf diesem Gerät nicht verfügbar.
		</p>
	</div>
{:else}
	<div
		class="fw-lab-skeleton"
		aria-busy="true"
		aria-label={`Labor ${labId} wird geladen`}
		role="status"
	>
		<span class="fw-meta">Labor {labId} wird geladen…</span>
	</div>
{/if}
