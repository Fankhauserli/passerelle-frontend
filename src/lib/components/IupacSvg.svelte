<script lang="ts">
	import type { IupacSpec } from '$lib/drills/types';

	let { spec }: { spec: IupacSpec } = $props();

	const X_STEP = 66;
	const X_OFF = 54;
	const Y_BASE = 94;

	const carbons = $derived(
		Array.from({ length: spec.carbons }, (_, i) => {
			// Number from right for carbonsaeure so COOH is C1 at right? Keep left-to-right C1..Cn for clarity!
			return {
				num: i + 1,
				x: X_OFF + i * X_STEP,
				y: i % 2 === 0 ? Y_BASE : Y_BASE - 24
			};
		})
	);

	const width = $derived(Math.max(300, X_OFF * 2 + (spec.carbons - 1) * X_STEP + 50));
</script>

<figure class="drill-figure iupac-figure">
	<svg
		viewBox={`0 0 ${width} 152`}
		class="iupac-svg"
		role="img"
		aria-label="Skelett- und Strukturformel zur IUPAC-Benennung"
	>
		<!-- Backbone bonds -->
		{#each carbons.slice(0, -1) as c, idx (c.num)}
			{@const next = carbons[idx + 1]}
			{@const isDouble = spec.functionalGroup === 'alken' && spec.fgPos === c.num}
			<line
				class="iupac-bond"
				x1={c.x}
				y1={c.y}
				x2={next.x}
				y2={next.y}
				stroke-width="2.4"
				stroke-linecap="round"
			/>
			{#if isDouble}
				<line
					class="iupac-bond-accent"
					x1={c.x}
					y1={c.y - 6}
					x2={next.x}
					y2={next.y - 6}
					stroke-width="2.2"
					stroke-linecap="round"
				/>
			{/if}
		{/each}

		<!-- Methyl branch -->
		{#if spec.branchPos && carbons[spec.branchPos - 1]}
			{@const bc = carbons[spec.branchPos - 1]}
			<line class="iupac-bond" x1={bc.x} y1={bc.y} x2={bc.x} y2={bc.y + 38} stroke-width="2.2" />
			<text x={bc.x} y={bc.y + 52} text-anchor="middle" class="iupac-label">CH₃</text>
		{/if}

		<!-- Functional group markers -->
		{#if spec.functionalGroup === 'alkohol'}
			{@const c1 = carbons[0]}
			<line
				class="iupac-bond-accent"
				x1={c1.x}
				y1={c1.y}
				x2={c1.x - 26}
				y2={c1.y - 26}
				stroke-width="2.2"
			/>
			<text x={c1.x - 36} y={c1.y - 30} text-anchor="middle" class="iupac-group">OH</text>
		{:else if spec.functionalGroup === 'keton'}
			{@const ck = carbons[(spec.fgPos ?? 2) - 1] ?? carbons[1]}
			<line
				class="iupac-bond-accent"
				x1={ck.x - 3}
				y1={ck.y}
				x2={ck.x - 3}
				y2={ck.y - 34}
				stroke-width="2.2"
			/>
			<line
				class="iupac-bond-accent"
				x1={ck.x + 3}
				y1={ck.y}
				x2={ck.x + 3}
				y2={ck.y - 34}
				stroke-width="2.2"
			/>
			<text x={ck.x} y={ck.y - 40} text-anchor="middle" class="iupac-group">O</text>
		{:else if spec.functionalGroup === 'carbonsaeure'}
			{@const c1 = carbons[0]}
			<line
				class="iupac-bond-accent"
				x1={c1.x - 3}
				y1={c1.y}
				x2={c1.x - 3}
				y2={c1.y - 34}
				stroke-width="2.2"
			/>
			<line
				class="iupac-bond-accent"
				x1={c1.x + 3}
				y1={c1.y}
				x2={c1.x + 3}
				y2={c1.y - 34}
				stroke-width="2.2"
			/>
			<text x={c1.x} y={c1.y - 40} text-anchor="middle" class="iupac-group">O</text>
			<line
				class="iupac-bond-accent"
				x1={c1.x}
				y1={c1.y}
				x2={c1.x - 28}
				y2={c1.y + 22}
				stroke-width="2.2"
			/>
			<text x={c1.x - 36} y={c1.y + 36} text-anchor="middle" class="iupac-group">OH</text>
		{/if}

		<!-- Carbon nodes & indices -->
		{#each carbons as c (c.num)}
			<circle class="iupac-node" cx={c.x} cy={c.y} r="4.5" stroke-width="2" />
			<text x={c.x} y={c.y + (c.num % 2 === 1 ? 19 : -12)} text-anchor="middle" class="iupac-index">
				C{c.num}
			</text>
		{/each}
	</svg>
	<figcaption class="figure-caption">
		Skelettformel mit nummerierten Kohlenstoffatomen (C1…C{spec.carbons})
	</figcaption>
</figure>

<style>
	.drill-figure {
		--fig-accent: var(--accent-2, #38665a);
		display: block;
		width: 100%;
		min-width: 0;
		margin: 1rem 0;
		padding: 1rem;
		background: var(--surface-elevated);
	}

	:global([data-theme='dark']) .drill-figure {
		--fig-accent: var(--accent-2, #9fc9b8);
	}

	.iupac-svg {
		display: block;
		width: 100%;
		max-width: 460px;
		height: auto;
		margin: 0 auto;
	}

	.iupac-svg text {
		font-family: var(--font-mono, 'JetBrains Mono Variable', ui-monospace, monospace);
		fill: var(--fg);
	}

	.iupac-bond {
		stroke: var(--fg);
	}

	.iupac-bond-accent {
		stroke: var(--fig-accent);
	}

	.iupac-node {
		fill: var(--surface-elevated);
		stroke: var(--fg);
	}

	.iupac-label {
		font-size: 12px;
		font-weight: 600;
	}

	.iupac-group {
		fill: var(--fig-accent);
		font-size: 13px;
		font-weight: 700;
	}

	.iupac-index {
		fill: var(--fg-muted);
		font-size: 10px;
	}

	.figure-caption {
		margin: 0.55rem 0 0;
		text-align: center;
		font-family: var(--font-sans, 'Public Sans Variable', system-ui, sans-serif);
		font-size: 0.6875rem;
		line-height: 1.45;
		color: var(--fg-muted);
	}
</style>
