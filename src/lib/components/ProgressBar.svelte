<script lang="ts">
	let {
		value = 0,
		max = 100,
		color = 'var(--accent)',
		height = 4,
		label = 'Fortschritt'
	}: {
		value: number;
		max?: number;
		color?: string;
		height?: number;
		label?: string;
	} = $props();

	const pct = $derived(max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0);
</script>

<div
	class="w-full overflow-hidden rounded-[1px] bg-[var(--surface-sunken)]"
	style={`height: ${height}px;`}
	role="progressbar"
	aria-label={label}
	aria-valuenow={Math.round(pct)}
	aria-valuemin={0}
	aria-valuemax={100}
>
	<div
		class="h-full origin-left transition-transform duration-200 ease-out"
		style={`transform: scaleX(${(pct / 100).toFixed(4)}); background-color: ${color};`}
	></div>
</div>
