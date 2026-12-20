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

<figure class="my-4 border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-4">
	<svg
		viewBox={`0 0 ${width} 152`}
		class="mx-auto block h-auto w-full max-w-[460px]"
		role="img"
		aria-label="Skelett- und Strukturformel zur IUPAC-Benennung"
	>
		<!-- Backbone bonds -->
		{#each carbons.slice(0, -1) as c, idx (c.num)}
			{@const next = carbons[idx + 1]}
			{@const isDouble = spec.functionalGroup === 'alken' && spec.fgPos === c.num}
			<line
				x1={c.x}
				y1={c.y}
				x2={next.x}
				y2={next.y}
				stroke="var(--fg)"
				stroke-width="2.4"
				stroke-linecap="round"
			/>
			{#if isDouble}
				<line
					x1={c.x}
					y1={c.y - 6}
					x2={next.x}
					y2={next.y - 6}
					stroke="var(--accent)"
					stroke-width="2.2"
					stroke-linecap="round"
				/>
			{/if}
		{/each}

		<!-- Methyl branch -->
		{#if spec.branchPos && carbons[spec.branchPos - 1]}
			{@const bc = carbons[spec.branchPos - 1]}
			<line x1={bc.x} y1={bc.y} x2={bc.x} y2={bc.y + 38} stroke="var(--fg)" stroke-width="2.2" />
			<text
				x={bc.x}
				y={bc.y + 52}
				text-anchor="middle"
				class="font-data fill-[var(--fg)] text-[12px] font-semibold"
			>
				CH₃
			</text>
		{/if}

		<!-- Functional group markers -->
		{#if spec.functionalGroup === 'alkohol'}
			{@const c1 = carbons[0]}
			<line
				x1={c1.x}
				y1={c1.y}
				x2={c1.x - 26}
				y2={c1.y - 26}
				stroke="var(--accent)"
				stroke-width="2.2"
			/>
			<text
				x={c1.x - 36}
				y={c1.y - 30}
				text-anchor="middle"
				class="font-data fill-[var(--accent)] text-[13px] font-bold"
			>
				OH
			</text>
		{:else if spec.functionalGroup === 'keton'}
			{@const ck = carbons[(spec.fgPos ?? 2) - 1] ?? carbons[1]}
			<line
				x1={ck.x - 3}
				y1={ck.y}
				x2={ck.x - 3}
				y2={ck.y - 34}
				stroke="var(--accent)"
				stroke-width="2.2"
			/>
			<line
				x1={ck.x + 3}
				y1={ck.y}
				x2={ck.x + 3}
				y2={ck.y - 34}
				stroke="var(--accent)"
				stroke-width="2.2"
			/>
			<text
				x={ck.x}
				y={ck.y - 40}
				text-anchor="middle"
				class="font-data fill-[var(--accent)] text-[13px] font-bold"
			>
				O
			</text>
		{:else if spec.functionalGroup === 'carbonsaeure'}
			{@const c1 = carbons[0]}
			<line
				x1={c1.x - 3}
				y1={c1.y}
				x2={c1.x - 3}
				y2={c1.y - 34}
				stroke="var(--accent)"
				stroke-width="2.2"
			/>
			<line
				x1={c1.x + 3}
				y1={c1.y}
				x2={c1.x + 3}
				y2={c1.y - 34}
				stroke="var(--accent)"
				stroke-width="2.2"
			/>
			<text
				x={c1.x}
				y={c1.y - 40}
				text-anchor="middle"
				class="font-data fill-[var(--accent)] text-[13px] font-bold"
			>
				O
			</text>
			<line
				x1={c1.x}
				y1={c1.y}
				x2={c1.x - 28}
				y2={c1.y + 22}
				stroke="var(--accent)"
				stroke-width="2.2"
			/>
			<text
				x={c1.x - 36}
				y={c1.y + 36}
				text-anchor="middle"
				class="font-data fill-[var(--accent)] text-[13px] font-bold"
			>
				OH
			</text>
		{/if}

		<!-- Carbon nodes & indices -->
		{#each carbons as c (c.num)}
			<circle
				cx={c.x}
				cy={c.y}
				r="4.5"
				fill="var(--surface-elevated)"
				stroke="var(--fg)"
				stroke-width="2"
			/>
			<text
				x={c.x}
				y={c.y + (c.num % 2 === 1 ? 19 : -12)}
				text-anchor="middle"
				class="font-data fill-[var(--fg-muted)] text-[10px]"
			>
				C{c.num}
			</text>
		{/each}
	</svg>
	<figcaption class="mt-2 text-center text-[11px] text-[var(--fg-muted)]">
		Skelettformel mit nummerierten Kohlenstoffatomen (C1…C{spec.carbons})
	</figcaption>
</figure>
