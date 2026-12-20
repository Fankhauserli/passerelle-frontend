<script lang="ts">
	import { getSubjectMeta } from '$lib/domain/subjects';

	let {
		slug,
		showCode = false,
		size = 'sm',
		motif = false
	}: {
		slug: string | null | undefined;
		showCode?: boolean;
		size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
		motif?: boolean;
	} = $props();

	const meta = $derived(getSubjectMeta(slug));
	const color = $derived(meta?.colorVar ?? 'var(--fg-muted)');
	const code = $derived(meta?.short ?? '–');
	const key = $derived((slug ?? '').toLowerCase());
</script>

{#if motif}
	<span
		class="subject-motif"
		class:subject-motif-xs={size === 'xs'}
		class:subject-motif-sm={size === 'sm'}
		class:subject-motif-md={size === 'md'}
		class:subject-motif-lg={size === 'lg'}
		class:subject-motif-xl={size === 'xl'}
		style={`color: ${color};`}
		aria-hidden="true"
	>
		<svg
			viewBox="0 0 48 48"
			fill="none"
			stroke="currentColor"
			stroke-width="1.5"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			{#if key === 'mathematik'}
				<!-- Funktionsgraph mit Tangente -->
				<path d="M8 8v32h32" />
				<path d="M11 35c1.5-14 6-22 13-22s12 8 13 22" />
				<path d="M15 25l11-11" />
				<path d="M33 8v4M39 8v4" />
			{:else if key === 'physik'}
				<!-- Welle mit Feldlinien -->
				<path d="M5 27c3.2-13 6.4-13 9.6 0s6.4 13 9.6 0 6.4-13 9.6 0 4.8 9.75 8.6 6.5" />
				<path d="M9 12v9M6 16.5h6" />
				<path d="M35 9c3 1 3 5 0 6M40 7c4 2 4 8 0 10" />
			{:else if key === 'chemie'}
				<!-- Benzolring mit Bindungen -->
				<path d="M24 13l9.5 5.5v11L24 35l-9.5-5.5v-11L24 13Z" />
				<path d="M24 18l5 3v6l-5 3" />
				<path d="M24 13V7M33.5 18.5h6M14.5 29.5H9M33.5 29.5h5" />
			{:else if key === 'biologie'}
				<!-- Zelle mit Kern und Organelle -->
				<path d="M24 6c9 0 16 7 15.5 16C39 31.5 32 42 23 42S7.5 33 8 23 14.5 6 24 6Z" />
				<circle cx="21" cy="21" r="4.5" />
				<ellipse cx="30.5" cy="31" rx="4.5" ry="2.2" transform="rotate(-24 30.5 31)" />
				<path d="M14 31c1.5 2 3.2 3.6 5.2 4.8M31 13.5c1.8 1 3.4 2.4 4.6 4.2" />
			{:else if key === 'geschichte'}
				<!-- Klassischer Portikus -->
				<path d="M8 18 24 8l16 10H8Z" />
				<path d="M12 42h24M13 22v16M21 22v16M27 22v16M35 22v16" />
				<path d="M10.5 22h6M18.5 22h5M24.5 22h5M32.5 22h5" />
			{:else if key === 'geografie'}
				<!-- Höhenlinien mit Kompassnadel -->
				<path d="M24 9c8 0 15 5.5 15 13s-6 17-15 17S9 31 9 22 16 9 24 9Z" />
				<path d="M24 15c5 0 9 3.2 9 8s-4 10-9 10-9-5-9-10 4-8 9-8Z" />
				<path d="M24 21c2.5 0 4 1.6 4 4s-1.8 5-4 5-4-2.5-4-5 1.5-4 4-4Z" />
				<path d="M39 6l4 11-4-3-4 3 4-11Z" />
			{:else if key === 'deutsch'}
				<!-- Aufgeschlagenes Buch -->
				<path d="M24 15c-4-3-9-4-15-3v23c6-1 11 0 15 3 4-3 9-4 15-3V12c-6-1-11 0-15 3Z" />
				<path d="M24 15v23" />
				<path
					d="M13 20c3 0 5.5.5 7.5 1.5M13 26c3 0 5.5.5 7.5 1.5M27.5 21.5c2-1 5-1.5 7.5-1.5M27.5 27.5c2-1 5-1.5 7.5-1.5"
				/>
			{:else if key === 'englisch'}
				<!-- Dialogblasen mit Typografie -->
				<path d="M7 9h24v17H19l-6 5v-5H7V9Z" />
				<path d="M25 23h16v12h-5v4l-5-4h-6V23Z" />
				<text
					x="12"
					y="24"
					fill="currentColor"
					stroke="none"
					style="font-family: var(--font-display); font-size: 12px; font-style: italic;"
				>
					Aa
				</text>
				<path d="M31 28h6M31 32h4" />
			{:else}
				<path d="M24 8l16 16-16 16L8 24 24 8Z" />
			{/if}
		</svg>
	</span>
{:else if showCode}
	<span
		class="font-data inline-flex items-center justify-center rounded-[2px] border px-1.5 font-semibold tracking-tight"
		class:text-[10px]={size === 'xs'}
		class:py-0.5={size !== 'md' && size !== 'lg' && size !== 'xl'}
		class:text-[11px]={size === 'sm'}
		class:text-xs={size === 'md' || size === 'lg' || size === 'xl'}
		class:py-1={size === 'md' || size === 'lg' || size === 'xl'}
		style={`border-color: ${color}; color: ${color};`}
	>
		{code}
	</span>
{:else}
	<span
		class="inline-block shrink-0"
		class:w-2={size === 'xs'}
		class:h-2={size === 'xs'}
		class:w-2.5={size === 'sm'}
		class:h-2.5={size === 'sm'}
		class:w-3={size === 'md'}
		class:h-3={size === 'md'}
		class:w-4={size === 'lg'}
		class:h-4={size === 'lg'}
		class:w-5={size === 'xl'}
		class:h-5={size === 'xl'}
		style={`background-color: ${color};`}
		aria-hidden="true"
	></span>
{/if}

<style>
	.subject-motif {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	.subject-motif svg {
		width: 100%;
		height: 100%;
		display: block;
	}

	.subject-motif-xs {
		width: 1.25rem;
		height: 1.25rem;
	}

	.subject-motif-sm {
		width: 1.75rem;
		height: 1.75rem;
	}

	.subject-motif-md {
		width: 2.75rem;
		height: 2.75rem;
	}

	.subject-motif-lg {
		width: 3.75rem;
		height: 3.75rem;
	}

	.subject-motif-xl {
		width: clamp(4rem, 7vw, 5.5rem);
		height: clamp(4rem, 7vw, 5.5rem);
	}
</style>
