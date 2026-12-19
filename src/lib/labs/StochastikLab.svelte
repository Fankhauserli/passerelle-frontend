<script lang="ts">
	import { onMount } from 'svelte';
	import { fmt, getThemePalette, observeThemeChange, setupHiDPICanvas } from './lab-utils';
	import type { LabPalette } from './types';

	let n = $state(24);
	let p = $state(0.45);
	let kMax = $state(12);
	let showNormal = $state(true);

	$effect(() => {
		if (kMax > n) kMax = n;
	});

	function logGamma(z: number): number {
		// Lanczos approximation (clean, overflow-free binomial coefficients)
		const pArr = [
			676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
			12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7
		];
		if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
		let x = 0.99999999999980993;
		const z1 = z - 1;
		for (let i = 0; i < pArr.length; i++) x += pArr[i] / (z1 + i + 1);
		const t = z1 + pArr.length - 0.5;
		return 0.5 * Math.log(2 * Math.PI) + (z1 + 0.5) * Math.log(t) - t + Math.log(x);
	}

	function binomPMF(trials: number, prob: number, k: number): number {
		if (k < 0 || k > trials) return 0;
		if (prob <= 0) return k === 0 ? 1 : 0;
		if (prob >= 1) return k === trials ? 1 : 0;
		const logC = logGamma(trials + 1) - logGamma(k + 1) - logGamma(trials - k + 1);
		return Math.exp(logC + k * Math.log(prob) + (trials - k) * Math.log(1 - prob));
	}

	const mu = $derived(n * p);
	const sigma = $derived(Math.sqrt(n * p * (1 - p)));
	const laplaceOk = $derived(sigma > 3);
	const probs = $derived(Array.from({ length: n + 1 }, (_, k) => binomPMF(n, p, k)));
	const cumProb = $derived(probs.slice(0, kMax + 1).reduce((s, v) => s + v, 0));

	let wrapEl = $state<HTMLDivElement | null>(null);
	let canvasEl = $state<HTMLCanvasElement | null>(null);
	let redrawFn = () => {};

	onMount(() => {
		if (!wrapEl || !canvasEl) return;
		let palette: LabPalette = getThemePalette();
		const stopTheme = observeThemeChange((pl) => {
			palette = pl;
			draw();
		});

		const draw = () => {
			if (!wrapEl || !canvasEl) return;
			const w = Math.max(280, wrapEl.clientWidth);
			const h = 340;
			const ctx = setupHiDPICanvas(canvasEl, w, h);
			if (!ctx) return;

			const padL = 42,
				padR = 20,
				padT = 24,
				padB = 38;
			const plotW = w - padL - padR;
			const plotH = h - padT - padB;
			const maxProb = Math.max(0.05, ...probs) * 1.18;

			ctx.fillStyle = palette.bg;
			ctx.fillRect(0, 0, w, h);

			// Horizontal guide rules
			ctx.strokeStyle = palette.border;
			ctx.lineWidth = 0.8;
			ctx.fillStyle = palette.fgMuted;
			ctx.font = '500 10px "JetBrains Mono Variable", "JetBrains Mono", monospace';
			ctx.textAlign = 'right';
			for (let i = 0; i <= 4; i++) {
				const val = (maxProb * i) / 4;
				const y = padT + plotH - (val / maxProb) * plotH;
				ctx.beginPath();
				ctx.moveTo(padL, y);
				ctx.lineTo(w - padR, y);
				ctx.stroke();
				ctx.fillText(`${(val * 100).toFixed(0)}%`, padL - 6, y + 3);
			}

			// Histogram bars
			const barSlot = plotW / (n + 1);
			const barW = Math.max(2, barSlot * 0.78);
			for (let k = 0; k <= n; k++) {
				const x = padL + k * barSlot + (barSlot - barW) * 0.5;
				const bh = (probs[k] / maxProb) * plotH;
				const y = padT + plotH - bh;
				const inCum = k <= kMax;
				ctx.fillStyle = inCum ? palette.math + 'CC' : palette.borderStrong + '66';
				ctx.fillRect(x, y, barW, bh);
				if (inCum) {
					ctx.strokeStyle = palette.math;
					ctx.lineWidth = 0.8;
					ctx.strokeRect(x, y, barW, bh);
				}

				const labelStep = n > 30 ? 5 : n > 16 ? 2 : 1;
				if (k % labelStep === 0 || k === n) {
					ctx.fillStyle = palette.fgMuted;
					ctx.textAlign = 'center';
					ctx.fillText(String(k), x + barW / 2, h - 14);
				}
			}

			// Normal approximation curve overlay
			if (showNormal && sigma > 0.25) {
				ctx.strokeStyle = palette.accent;
				ctx.lineWidth = 2.2;
				ctx.beginPath();
				const steps = 200;
				for (let i = 0; i <= steps; i++) {
					const xVal = -0.5 + ((n + 1) * i) / steps;
					const pdf =
						(1 / (sigma * Math.sqrt(2 * Math.PI))) *
						Math.exp(-0.5 * Math.pow((xVal - mu) / sigma, 2));
					const sx = padL + (xVal + 0.5) * barSlot;
					const sy = padT + plotH - (pdf / maxProb) * plotH;
					if (i === 0) ctx.moveTo(sx, sy);
					else ctx.lineTo(sx, sy);
				}
				ctx.stroke();
			}

			// Baseline
			ctx.strokeStyle = palette.fgSecondary;
			ctx.lineWidth = 1.2;
			ctx.beginPath();
			ctx.moveTo(padL, padT + plotH);
			ctx.lineTo(w - padR, padT + plotH);
			ctx.stroke();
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
		void n;
		void p;
		void kMax;
		void showNormal;
		redrawFn();
	});
</script>

<div class="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
	<div
		bind:this={wrapEl}
		class="relative overflow-hidden rounded-[var(--radius-sm)] border border-border bg-bg"
	>
		<canvas bind:this={canvasEl} class="block h-[340px] w-full"></canvas>
		<div
			class="pointer-events-none absolute top-2.5 right-2.5 flex flex-wrap gap-3 rounded-[var(--radius-sm)] border border-border bg-surface-elevated/95 px-2 py-1 font-mono text-[11px]"
		>
			<span class="flex items-center gap-1">
				<span class="inline-block h-2.5 w-2.5 bg-[var(--subject-math)]"></span> P(X ≤ {kMax})
			</span>
			{#if showNormal}
				<span class="flex items-center gap-1">
					<span class="inline-block h-0.5 w-3 bg-accent"></span> N(μ, σ)
				</span>
			{/if}
		</div>
	</div>

	<div class="flex flex-col gap-3">
		<div class="space-y-3 rounded-[var(--radius-sm)] border border-border bg-surface p-3 text-xs">
			<label class="grid grid-cols-[1fr_44px] gap-1">
				<span class="text-fg-secondary">Versuche n</span>
				<span class="text-right font-mono text-fg tabular-nums">{n}</span>
				<input
					type="range"
					min="4"
					max="50"
					step="1"
					bind:value={n}
					class="col-span-2 accent-[var(--subject-math)]"
				/>
			</label>
			<label class="grid grid-cols-[1fr_44px] gap-1">
				<span class="text-fg-secondary">Trefferquote p</span>
				<span class="text-right font-mono text-fg tabular-nums">{fmt(p, 2)}</span>
				<input
					type="range"
					min="0.05"
					max="0.95"
					step="0.01"
					bind:value={p}
					class="col-span-2 accent-[var(--subject-math)]"
				/>
			</label>
			<label class="grid grid-cols-[1fr_44px] gap-1">
				<span class="text-fg-secondary">Grenze k für P(X ≤ k)</span>
				<span class="text-right font-mono text-fg tabular-nums">{kMax}</span>
				<input
					type="range"
					min="0"
					max={n}
					step="1"
					bind:value={kMax}
					class="col-span-2 accent-[var(--accent)]"
				/>
			</label>
			<label class="flex cursor-pointer items-center gap-2 pt-1">
				<input type="checkbox" bind:checked={showNormal} class="accent-[var(--accent)]" />
				<span>Normalapproximation N(μ, σ)</span>
			</label>
		</div>

		<div
			class="space-y-1.5 rounded-[var(--radius-sm)] border border-border bg-surface-sunken p-3 font-mono text-xs tabular-nums"
		>
			<div class="flex justify-between">
				<span class="text-fg-secondary">μ = n·p</span><span>{fmt(mu)}</span>
			</div>
			<div class="flex justify-between">
				<span class="text-fg-secondary">σ = √(np(1−p))</span><span>{fmt(sigma)}</span>
			</div>
			<div class="flex justify-between">
				<span class="text-fg-secondary">Laplace (σ &gt; 3)</span>
				<span
					class:text-success={laplaceOk}
					class:text-warning={!laplaceOk}
					class="font-sans font-medium"
				>
					{laplaceOk ? 'Erfüllt' : 'Nicht erfüllt'}
				</span>
			</div>
			<div class="mt-1 flex justify-between border-t border-border pt-1.5">
				<span class="text-fg-secondary">P(X ≤ {kMax})</span>
				<span class="font-semibold text-accent">{fmt(cumProb * 100, 2)} %</span>
			</div>
		</div>
	</div>
</div>
