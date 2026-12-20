<script lang="ts">
	import type { PedigreeNode, PedigreeSpec } from '$lib/drills/types';

	let { spec }: { spec: PedigreeSpec } = $props();

	const GEN_Y: Record<number, number> = { 1: 42, 2: 122, 3: 202 };
	const SIZE = 30;
	const X_STEP = 96;
	const X_OFF = 64;

	function pos(node: PedigreeNode): { x: number; y: number } {
		return { x: X_OFF + node.col * X_STEP, y: GEN_Y[node.gen] ?? 42 };
	}

	const nodeMap = $derived.by(() => {
		const out: Record<string, PedigreeNode> = {};
		for (const n of spec.nodes) out[n.id] = n;
		return out;
	});

	const hasGen3 = $derived(spec.nodes.some((n) => n.gen === 3));
	const viewH = $derived(hasGen3 ? 250 : 176);

	const couples = $derived.by(() => {
		const list: Array<{ a: PedigreeNode; b: PedigreeNode; midX: number; y: number }> = [];
		for (const a of spec.nodes) {
			if (a.partner && nodeMap[a.partner]) {
				const b = nodeMap[a.partner];
				const pa = pos(a);
				const pb = pos(b);
				list.push({ a, b, midX: (pa.x + pb.x) / 2, y: pa.y });
			}
		}
		return list;
	});

	const childGroups = $derived.by(() => {
		const map: Record<string, { parents: [string, string]; children: PedigreeNode[] }> = {};
		for (const n of spec.nodes) {
			if (!n.parents) continue;
			const key = `${n.parents[0]}+${n.parents[1]}`;
			if (!map[key]) map[key] = { parents: n.parents, children: [] };
			map[key].children.push(n);
		}
		return Object.values(map);
	});
</script>

<figure class="my-4 border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-4">
	<svg
		viewBox={`0 0 380 ${viewH}`}
		class="mx-auto block h-auto w-full max-w-[440px]"
		role="img"
		aria-label="Stammbaum zur Erbganganalyse"
	>
		<!-- Generation labels -->
		{#each hasGen3 ? [1, 2, 3] : [1, 2] as g (g)}
			<text
				x="14"
				y={GEN_Y[g] + 5}
				class="font-data fill-[var(--fg-muted)] text-[12px] font-semibold"
			>
				{g === 1 ? 'I' : g === 2 ? 'II' : 'III'}
			</text>
		{/each}

		<!-- Partner horizontal connectors -->
		{#each couples as c (`${c.a.id}-${c.b.id}`)}
			{@const pa = pos(c.a)}
			{@const pb = pos(c.b)}
			<line x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} stroke="var(--fg)" stroke-width="2" />
		{/each}

		<!-- Parent -> children connectors -->
		{#each childGroups as grp (`${grp.parents[0]}-${grp.parents[1]}`)}
			{@const p1 = nodeMap[grp.parents[0]]}
			{@const p2 = nodeMap[grp.parents[1]]}
			{#if p1 && p2 && grp.children.length > 0}
				{@const midX = (pos(p1).x + pos(p2).x) / 2}
				{@const parentY = pos(p1).y}
				{@const childY = pos(grp.children[0]).y}
				{@const barY = (parentY + childY) / 2}
				{@const xs = [...grp.children.map((ch) => pos(ch).x), midX]}
				<line x1={midX} y1={parentY} x2={midX} y2={barY} stroke="var(--fg)" stroke-width="2" />
				<line
					x1={Math.min(...xs)}
					y1={barY}
					x2={Math.max(...xs)}
					y2={barY}
					stroke="var(--fg)"
					stroke-width="2"
				/>
				{#each grp.children as ch (ch.id)}
					{@const pc = pos(ch)}
					<line x1={pc.x} y1={barY} x2={pc.x} y2={pc.y} stroke="var(--fg)" stroke-width="2" />
				{/each}
			{/if}
		{/each}

		<!-- Individual nodes -->
		{#each spec.nodes as n (n.id)}
			{@const p = pos(n)}
			{#if n.sex === 'M'}
				<rect
					x={p.x - SIZE / 2}
					y={p.y - SIZE / 2}
					width={SIZE}
					height={SIZE}
					fill={n.affected ? 'var(--accent)' : 'var(--surface-elevated)'}
					stroke="var(--fg)"
					stroke-width="2.2"
				/>
			{:else}
				<circle
					cx={p.x}
					cy={p.y}
					r={SIZE / 2}
					fill={n.affected ? 'var(--accent)' : 'var(--surface-elevated)'}
					stroke="var(--fg)"
					stroke-width="2.2"
				/>
			{/if}
			<text
				x={p.x}
				y={p.y + SIZE / 2 + 14}
				text-anchor="middle"
				class="font-data fill-[var(--fg-secondary)] text-[10px] font-medium"
			>
				{n.id}
			</text>
		{/each}
	</svg>
	<figcaption class="mt-2 flex flex-wrap justify-center gap-4 text-[11px] text-[var(--fg-muted)]">
		<span>□ Männlich (gesund)</span>
		<span>○ Weiblich (gesund)</span>
		<span class="font-medium text-[var(--accent)]">■/● Merkmalsträger</span>
	</figcaption>
</figure>
