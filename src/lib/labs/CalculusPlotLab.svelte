<script lang="ts">
	import { onMount } from 'svelte';
	import { fmt, getThemePalette, observeThemeChange, setupHiDPICanvas } from './lab-utils';
	import type { LabPalette } from './types';

	interface FnDef {
		id: string;
		label: string;
		formula: string;
		f: (x: number) => number;
		df: (x: number) => number;
		d2f: (x: number) => number;
		defaultX0: number;
		defaultA: number;
		defaultB: number;
	}

	const FUNCTIONS: FnDef[] = [
		{
			id: 'cubic',
			label: 'Kubisch',
			formula: 'f(x) = ¼x³ − x',
			f: (x) => 0.25 * x * x * x - x,
			df: (x) => 0.75 * x * x - 1,
			d2f: (x) => 1.5 * x,
			defaultX0: 1.0,
			defaultA: -2.0,
			defaultB: 2.0
		},
		{
			id: 'quad',
			label: 'Parabel',
			formula: 'f(x) = ½x² − 1.5',
			f: (x) => 0.5 * x * x - 1.5,
			df: (x) => x,
			d2f: () => 1,
			defaultX0: 1.2,
			defaultA: -1.73,
			defaultB: 1.73
		},
		{
			id: 'sin',
			label: 'Sinus',
			formula: 'f(x) = 2·sin(x)',
			f: (x) => 2 * Math.sin(x),
			df: (x) => 2 * Math.cos(x),
			d2f: (x) => -2 * Math.sin(x),
			defaultX0: 0.7,
			defaultA: 0.0,
			defaultB: 3.14
		},
		{
			id: 'exp',
			label: 'Gauss',
			formula: 'f(x) = 2.5·e^(−x²/3)',
			f: (x) => 2.5 * Math.exp((-x * x) / 3),
			df: (x) => (-5 / 3) * x * Math.exp((-x * x) / 3),
			d2f: (x) => ((10 / 9) * x * x - 5 / 3) * Math.exp((-x * x) / 3),
			defaultX0: -1.2,
			defaultA: -1.5,
			defaultB: 1.5
		}
	];

	let fnId = $state('cubic');
	let x0 = $state(1.0);
	let intA = $state(-2.0);
	let intB = $state(2.0);
	let showDf = $state(true);
	let showD2f = $state(false);
	let showTangent = $state(true);
	let showIntegral = $state(true);

	const activeFn = $derived(FUNCTIONS.find((item) => item.id === fnId) ?? FUNCTIONS[0]);

	function selectFn(fn: FnDef) {
		fnId = fn.id;
		x0 = fn.defaultX0;
		intA = fn.defaultA;
		intB = fn.defaultB;
	}

	const fx0 = $derived(activeFn.f(x0));
	const dfx0 = $derived(activeFn.df(x0));
	const d2fx0 = $derived(activeFn.d2f(x0));

	const integralVal = $derived.by(() => {
		const a = Math.min(intA, intB);
		const b = Math.max(intA, intB);
		const n = 200;
		const h = (b - a) / n;
		if (h <= 0) return 0;
		let sum = 0.5 * (activeFn.f(a) + activeFn.f(b));
		for (let i = 1; i < n; i++) {
			sum += activeFn.f(a + i * h);
		}
		return (intA <= intB ? 1 : -1) * sum * h;
	});

	let wrapEl = $state<HTMLDivElement | null>(null);
	let canvasEl = $state<HTMLCanvasElement | null>(null);
	let draggingX0 = false;
	const xMin = -4.2;
	const xMax = 4.2;
	const yMin = -3.4;
	const yMax = 3.4;

	let redrawFn = () => {};

	function clientXToMath(clientX: number): number {
		if (!canvasEl) return x0;
		const rect = canvasEl.getBoundingClientRect();
		const pad = 34;
		const plotW = Math.max(10, rect.width - pad * 2);
		const ratio = (clientX - rect.left - pad) / plotW;
		return Math.max(-3.8, Math.min(3.8, Math.round((xMin + ratio * (xMax - xMin)) * 20) / 20));
	}

	function onPointerDown(e: PointerEvent) {
		draggingX0 = true;
		x0 = clientXToMath(e.clientX);
		(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
	}
	function onPointerMove(e: PointerEvent) {
		if (!draggingX0) return;
		x0 = clientXToMath(e.clientX);
	}
	function onPointerUp(e: PointerEvent) {
		draggingX0 = false;
		(e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
	}

	onMount(() => {
		if (!wrapEl || !canvasEl) return;
		let palette: LabPalette = getThemePalette();
		const stopTheme = observeThemeChange((p) => {
			palette = p;
			draw();
		});

		const draw = () => {
			if (!wrapEl || !canvasEl) return;
			const w = Math.max(280, wrapEl.clientWidth);
			const h = 360;
			const ctx = setupHiDPICanvas(canvasEl, w, h);
			if (!ctx) return;

			const pad = 34;
			const plotW = w - pad * 2;
			const plotH = h - pad * 2;
			const toX = (x: number) => pad + ((x - xMin) / (xMax - xMin)) * plotW;
			const toY = (y: number) => pad + ((yMax - y) / (yMax - yMin)) * plotH;

			ctx.fillStyle = palette.bg;
			ctx.fillRect(0, 0, w, h);

			// Subtle drafting grid
			ctx.strokeStyle = palette.border;
			ctx.lineWidth = 0.8;
			for (let gx = -4; gx <= 4; gx++) {
				const sx = toX(gx);
				ctx.beginPath();
				ctx.moveTo(sx, pad);
				ctx.lineTo(sx, h - pad);
				ctx.stroke();
			}
			for (let gy = -3; gy <= 3; gy++) {
				const sy = toY(gy);
				ctx.beginPath();
				ctx.moveTo(pad, sy);
				ctx.lineTo(w - pad, sy);
				ctx.stroke();
			}

			// Clip plot region
			ctx.save();
			ctx.beginPath();
			ctx.rect(pad, pad, plotW, plotH);
			ctx.clip();

			// Definite integral shading
			if (showIntegral && Math.abs(intB - intA) > 0.02) {
				const a = Math.min(intA, intB);
				const b = Math.max(intA, intB);
				ctx.fillStyle = palette.math + '2B';
				ctx.beginPath();
				ctx.moveTo(toX(a), toY(0));
				const steps = 120;
				for (let i = 0; i <= steps; i++) {
					const x = a + ((b - a) * i) / steps;
					ctx.lineTo(toX(x), toY(activeFn.f(x)));
				}
				ctx.lineTo(toX(b), toY(0));
				ctx.closePath();
				ctx.fill();
			}

			// Axes
			ctx.strokeStyle = palette.fgSecondary;
			ctx.lineWidth = 1.25;
			ctx.beginPath();
			ctx.moveTo(pad, toY(0));
			ctx.lineTo(w - pad, toY(0));
			ctx.moveTo(toX(0), pad);
			ctx.lineTo(toX(0), h - pad);
			ctx.stroke();

			const plotCurve = (
				fn: (x: number) => number,
				color: string,
				width: number,
				dash: number[] = []
			) => {
				ctx.save();
				ctx.strokeStyle = color;
				ctx.lineWidth = width;
				ctx.setLineDash(dash);
				ctx.beginPath();
				const steps = 260;
				for (let i = 0; i <= steps; i++) {
					const x = xMin + ((xMax - xMin) * i) / steps;
					const y = fn(x);
					const sx = toX(x);
					const sy = toY(y);
					if (i === 0) ctx.moveTo(sx, sy);
					else ctx.lineTo(sx, sy);
				}
				ctx.stroke();
				ctx.restore();
			};

			if (showD2f) plotCurve(activeFn.d2f, palette.warning, 1.5, [3, 4]);
			if (showDf) plotCurve(activeFn.df, palette.bio, 1.8, [6, 4]);
			plotCurve(activeFn.f, palette.math, 2.5);

			// Tangent line at x0
			if (showTangent) {
				const tFn = (x: number) => fx0 + dfx0 * (x - x0);
				plotCurve(tFn, palette.accent, 1.8);

				// Point marker
				const px = toX(x0);
				const py = toY(fx0);
				ctx.strokeStyle = palette.accent + '66';
				ctx.setLineDash([3, 3]);
				ctx.beginPath();
				ctx.moveTo(px, toY(0));
				ctx.lineTo(px, py);
				ctx.stroke();
				ctx.setLineDash([]);

				ctx.fillStyle = palette.accent;
				ctx.strokeStyle = palette.bg;
				ctx.lineWidth = 2;
				ctx.beginPath();
				ctx.arc(px, py, 6, 0, Math.PI * 2);
				ctx.fill();
				ctx.stroke();
			}

			ctx.restore();

			// Tick labels
			ctx.fillStyle = palette.fgMuted;
			ctx.font = '500 11px "JetBrains Mono Variable", "JetBrains Mono", monospace';
			ctx.textAlign = 'center';
			for (let gx = -4; gx <= 4; gx += 2) {
				ctx.fillText(String(gx), toX(gx), h - 14);
			}
			ctx.textAlign = 'right';
			for (let gy = -2; gy <= 2; gy += 2) {
				if (gy === 0) continue;
				ctx.fillText(String(gy), pad - 6, toY(gy) + 4);
			}
		};

		redrawFn = draw;
		draw();
		const ro = new ResizeObserver(draw);
		ro.observe(wrapEl);
		return () => {
			stopTheme();
			ro.disconnect();
		};
	});

	$effect(() => {
		void fnId;
		void x0;
		void intA;
		void intB;
		void showDf;
		void showD2f;
		void showTangent;
		void showIntegral;
		redrawFn();
	});
</script>

<div class="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_288px]">
	<div
		bind:this={wrapEl}
		class="relative overflow-hidden rounded-[var(--radius-sm)] border border-border bg-bg"
	>
		<canvas
			bind:this={canvasEl}
			class="block h-[360px] w-full cursor-ew-resize touch-none"
			onpointerdown={onPointerDown}
			onpointermove={onPointerMove}
			onpointerup={onPointerUp}
			onpointercancel={onPointerUp}
		></canvas>
		<div
			class="pointer-events-none absolute top-2.5 left-2.5 rounded-[var(--radius-sm)] border border-border bg-surface-elevated/95 px-2 py-0.5 font-mono text-[11px] text-fg-secondary"
		>
			{activeFn.formula} · Ziehen verschiebt x₀
		</div>
		<div
			class="pointer-events-none absolute bottom-2.5 left-2.5 flex flex-wrap gap-3 rounded-[var(--radius-sm)] border border-border bg-surface-elevated/95 px-2 py-1 font-mono text-[11px]"
		>
			<span class="flex items-center gap-1">
				<span class="inline-block h-0.5 w-3 bg-[var(--subject-math)]"></span> f(x)
			</span>
			{#if showDf}
				<span class="flex items-center gap-1">
					<span class="inline-block h-0.5 w-3 bg-[var(--subject-bio)]"></span> f'(x)
				</span>
			{/if}
			{#if showD2f}
				<span class="flex items-center gap-1">
					<span class="inline-block h-0.5 w-3 bg-warning"></span> f''(x)
				</span>
			{/if}
			{#if showTangent}
				<span class="flex items-center gap-1">
					<span class="inline-block h-0.5 w-3 bg-accent"></span> Tangente
				</span>
			{/if}
		</div>
	</div>

	<div class="flex flex-col gap-3">
		<div class="grid grid-cols-2 gap-1.5" role="group" aria-label="Funktion wählen">
			{#each FUNCTIONS as fn (fn.id)}
				<button
					type="button"
					class="btn !min-h-[36px] text-xs"
					class:btn-primary={fnId === fn.id}
					class:btn-secondary={fnId !== fn.id}
					onclick={() => selectFn(fn)}
				>
					{fn.label}
				</button>
			{/each}
		</div>

		<div class="space-y-2.5 rounded-[var(--radius-sm)] border border-border bg-surface p-3 text-xs">
			<label class="grid grid-cols-[1fr_46px] gap-1">
				<span class="text-fg-secondary">Tangentenpunkt x₀</span>
				<span class="text-right font-mono text-fg tabular-nums">{fmt(x0)}</span>
				<input
					type="range"
					min="-3.5"
					max="3.5"
					step="0.05"
					bind:value={x0}
					class="col-span-2 accent-[var(--accent)]"
				/>
			</label>
			<label class="grid grid-cols-[1fr_46px] gap-1">
				<span class="text-fg-secondary">Untergrenze a</span>
				<span class="text-right font-mono text-fg tabular-nums">{fmt(intA)}</span>
				<input
					type="range"
					min="-3.8"
					max="3.8"
					step="0.1"
					bind:value={intA}
					class="col-span-2 accent-[var(--subject-math)]"
				/>
			</label>
			<label class="grid grid-cols-[1fr_46px] gap-1">
				<span class="text-fg-secondary">Obergrenze b</span>
				<span class="text-right font-mono text-fg tabular-nums">{fmt(intB)}</span>
				<input
					type="range"
					min="-3.8"
					max="3.8"
					step="0.1"
					bind:value={intB}
					class="col-span-2 accent-[var(--subject-math)]"
				/>
			</label>
		</div>

		<div
			class="flex flex-col gap-1.5 rounded-[var(--radius-sm)] border border-border bg-surface p-3 text-xs"
		>
			<label class="flex cursor-pointer items-center gap-2">
				<input type="checkbox" bind:checked={showDf} class="accent-[var(--subject-bio)]" /> 1. Ableitung
				f'(x)
			</label>
			<label class="flex cursor-pointer items-center gap-2">
				<input type="checkbox" bind:checked={showD2f} class="accent-[var(--warning)]" /> 2. Ableitung
				f''(x)
			</label>
			<label class="flex cursor-pointer items-center gap-2">
				<input type="checkbox" bind:checked={showTangent} class="accent-[var(--accent)]" /> Tangente bei
				x₀
			</label>
			<label class="flex cursor-pointer items-center gap-2">
				<input type="checkbox" bind:checked={showIntegral} class="accent-[var(--subject-math)]" /> Integralfläche
				[a, b]
			</label>
		</div>

		<div
			class="space-y-1 rounded-[var(--radius-sm)] border border-border bg-surface-sunken p-3 font-mono text-xs tabular-nums"
		>
			<div class="flex justify-between">
				<span class="text-fg-secondary">f(x₀)</span><span>{fmt(fx0)}</span>
			</div>
			<div class="flex justify-between">
				<span class="text-fg-secondary">f'(x₀) Steigung</span><span class="text-accent">
					{fmt(dfx0)}
				</span>
			</div>
			<div class="flex justify-between">
				<span class="text-fg-secondary">f''(x₀) Krümmung</span><span>{fmt(d2fx0)}</span>
			</div>
			<div class="mt-1 flex justify-between border-t border-border pt-1">
				<span class="text-fg-secondary">∫ₐᵇ f(x) dx</span><span
					class="font-semibold text-[var(--subject-math)]"
				>
					{fmt(integralVal, 3)}
				</span>
			</div>
		</div>
	</div>
</div>
