<script lang="ts">
	import { onMount } from 'svelte';
	import { fmt, getThemePalette, observeThemeChange, setupHiDPICanvas } from './lab-utils';
	import type { LabPalette } from './types';

	let simMode = $state<'ap' | 'lotka'>('ap');

	// Action potential stimulus strength (relative mV boost)
	let stimulusMv = $state(20);
	const triggered = $derived(stimulusMv >= 15); // -70 + 15 = -55 mV threshold

	// Lotka-Volterra parameters
	let growthPrey = $state(1.0); // α
	let predation = $state(0.08); // β
	let deathPred = $state(0.9); // γ
	let efficiency = $state(0.03); // δ

	let wrapEl = $state<HTMLDivElement | null>(null);
	let canvasEl = $state<HTMLCanvasElement | null>(null);
	let redrawFn = () => {};

	function computeAPSeries(stim: number) {
		const pts: Array<{ t: number; v: number; gNa: number; gK: number }> = [];
		const fires = stim >= 15;
		for (let i = 0; i <= 200; i++) {
			const t = (i / 200) * 6.0; // 0..6 ms
			if (!fires) {
				const bump = stim * Math.exp(-Math.pow((t - 1.3) / 0.45, 2));
				pts.push({ t, v: -70 + bump, gNa: 0.04 * (bump / 15), gK: 0.02 });
			} else {
				const gNa = 1.0 * Math.exp(-Math.pow((t - 1.48) / 0.24, 2));
				const gK = 0.85 * Math.exp(-Math.pow((t - 2.18) / 0.62, 2));
				const depol = 104 * Math.exp(-Math.pow((t - 1.62) / 0.28, 2));
				const sub = stim * 0.65 * Math.exp(-Math.pow((t - 1.05) / 0.25, 2));
				const hyper = -14 * Math.exp(-Math.pow((t - 2.75) / 0.68, 2));
				const v = Math.min(35, Math.max(-86, -70 + sub + depol + hyper));
				pts.push({ t, v, gNa, gK });
			}
		}
		return pts;
	}

	function computeLotkaSeries(a: number, b: number, c: number, d: number) {
		let x = 26; // Beute (z.B. Hasen)
		let y = 9; // Räuber (z.B. Füchse)
		const dt = 0.05;
		const steps = 420;
		const out: Array<{ t: number; x: number; y: number }> = [];
		for (let i = 0; i <= steps; i++) {
			out.push({ t: i * dt, x, y });
			const dx = (a * x - b * x * y) * dt;
			const dy = (d * x * y - c * y) * dt;
			x = Math.max(0.5, Math.min(180, x + dx));
			y = Math.max(0.5, Math.min(120, y + dy));
		}
		return out;
	}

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

			const padL = 46,
				padR = 20,
				padT = 22,
				padB = 36;
			const plotW = w - padL - padR;
			const plotH = h - padT - padB;

			ctx.fillStyle = palette.bg;
			ctx.fillRect(0, 0, w, h);

			if (simMode === 'ap') {
				const data = computeAPSeries(stimulusMv);
				const toX = (t: number) => padL + (t / 6.0) * plotW;
				const toY = (v: number) => padT + ((45 - v) / 140) * plotH;

				// Grid & labels
				ctx.strokeStyle = palette.border;
				ctx.lineWidth = 0.8;
				ctx.fillStyle = palette.fgMuted;
				ctx.font = '500 10px "JetBrains Mono Variable", "JetBrains Mono", monospace';
				ctx.textAlign = 'right';
				for (const mv of [-80, -70, -55, -20, 0, 30]) {
					const y = toY(mv);
					ctx.beginPath();
					ctx.moveTo(padL, y);
					ctx.lineTo(w - padR, y);
					ctx.stroke();
					ctx.fillText(`${mv} mV`, padL - 6, y + 3);
				}
				ctx.textAlign = 'center';
				for (let t = 0; t <= 6; t++) {
					ctx.fillText(`${t} ms`, toX(t), h - 14);
				}

				// Threshold line (-55 mV)
				ctx.strokeStyle = palette.warning;
				ctx.lineWidth = 1.2;
				ctx.setLineDash([5, 4]);
				ctx.beginPath();
				ctx.moveTo(padL, toY(-55));
				ctx.lineTo(w - padR, toY(-55));
				ctx.stroke();
				ctx.setLineDash([]);

				// Na+ & K+ conductance curves scaled along bottom
				const gToY = (g: number) => padT + plotH - g * plotH * 0.42;
				ctx.strokeStyle = palette.info;
				ctx.lineWidth = 1.7;
				ctx.beginPath();
				data.forEach((pt, idx) => {
					if (idx === 0) ctx.moveTo(toX(pt.t), gToY(pt.gNa));
					else ctx.lineTo(toX(pt.t), gToY(pt.gNa));
				});
				ctx.stroke();

				ctx.strokeStyle = palette.warning;
				ctx.lineWidth = 1.7;
				ctx.beginPath();
				data.forEach((pt, idx) => {
					if (idx === 0) ctx.moveTo(toX(pt.t), gToY(pt.gK));
					else ctx.lineTo(toX(pt.t), gToY(pt.gK));
				});
				ctx.stroke();

				// Membrane voltage curve
				ctx.strokeStyle = triggered ? palette.accent : palette.bio;
				ctx.lineWidth = 2.8;
				ctx.beginPath();
				data.forEach((pt, idx) => {
					if (idx === 0) ctx.moveTo(toX(pt.t), toY(pt.v));
					else ctx.lineTo(toX(pt.t), toY(pt.v));
				});
				ctx.stroke();
			} else {
				const data = computeLotkaSeries(growthPrey, predation, deathPred, efficiency);
				const tMax = data[data.length - 1]?.t ?? 21;
				const popMax = Math.max(40, ...data.map((d) => Math.max(d.x, d.y))) * 1.1;
				const toX = (t: number) => padL + (t / tMax) * plotW;
				const toY = (val: number) => padT + (1 - val / popMax) * plotH;

				ctx.strokeStyle = palette.border;
				ctx.lineWidth = 0.8;
				ctx.fillStyle = palette.fgMuted;
				ctx.font = '500 10px "JetBrains Mono Variable", "JetBrains Mono", monospace';
				ctx.textAlign = 'right';
				for (let i = 0; i <= 4; i++) {
					const val = (popMax * i) / 4;
					const y = toY(val);
					ctx.beginPath();
					ctx.moveTo(padL, y);
					ctx.lineTo(w - padR, y);
					ctx.stroke();
					ctx.fillText(String(Math.round(val)), padL - 6, y + 3);
				}
				ctx.textAlign = 'center';
				for (let t = 0; t <= tMax; t += 5) {
					ctx.fillText(`${Math.round(t)} a`, toX(t), h - 14);
				}

				// Prey curve
				ctx.strokeStyle = palette.bio;
				ctx.lineWidth = 2.4;
				ctx.beginPath();
				data.forEach((pt, idx) => {
					if (idx === 0) ctx.moveTo(toX(pt.t), toY(pt.x));
					else ctx.lineTo(toX(pt.t), toY(pt.x));
				});
				ctx.stroke();

				// Predator curve
				ctx.strokeStyle = palette.accent;
				ctx.lineWidth = 2.4;
				ctx.beginPath();
				data.forEach((pt, idx) => {
					if (idx === 0) ctx.moveTo(toX(pt.t), toY(pt.y));
					else ctx.lineTo(toX(pt.t), toY(pt.y));
				});
				ctx.stroke();
			}

			// Bottom axis line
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
		void simMode;
		void stimulusMv;
		void growthPrey;
		void predation;
		void deathPred;
		void efficiency;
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
			class="pointer-events-none absolute top-2.5 right-3 flex flex-wrap gap-3 rounded-[var(--radius-sm)] border border-border bg-surface-elevated/95 px-2 py-1 font-mono text-[11px]"
		>
			{#if simMode === 'ap'}
				<span class="flex items-center gap-1">
					<span class="inline-block h-0.5 w-3 bg-accent"></span> U<sub>m</sub>
				</span>
				<span class="flex items-center gap-1">
					<span class="inline-block h-0.5 w-3 bg-info"></span> g(Na⁺)
				</span>
				<span class="flex items-center gap-1">
					<span class="inline-block h-0.5 w-3 bg-warning"></span> g(K⁺)
				</span>
			{:else}
				<span class="flex items-center gap-1">
					<span class="inline-block h-0.5 w-3 bg-[var(--subject-bio)]"></span> Beute
				</span>
				<span class="flex items-center gap-1">
					<span class="inline-block h-0.5 w-3 bg-accent"></span> Räuber
				</span>
			{/if}
		</div>
	</div>

	<div class="flex flex-col gap-3">
		<div class="grid grid-cols-2 gap-1.5" role="group" aria-label="Simulation wählen">
			<button
				type="button"
				class="btn !min-h-[38px] text-xs"
				class:btn-primary={simMode === 'ap'}
				class:btn-secondary={simMode !== 'ap'}
				onclick={() => (simMode = 'ap')}
			>
				Aktionspotential
			</button>
			<button
				type="button"
				class="btn !min-h-[38px] text-xs"
				class:btn-primary={simMode === 'lotka'}
				class:btn-secondary={simMode !== 'lotka'}
				onclick={() => (simMode = 'lotka')}
			>
				Lotka-Volterra
			</button>
		</div>

		{#if simMode === 'ap'}
			<div
				class="space-y-2.5 rounded-[var(--radius-sm)] border border-border bg-surface p-3 text-xs"
			>
				<label class="grid grid-cols-[1fr_54px] gap-1">
					<span class="text-fg-secondary">Reizstärke (ΔmV)</span>
					<span class="text-right font-mono text-fg tabular-nums">+{stimulusMv} mV</span>
					<input
						type="range"
						min="4"
						max="30"
						step="1"
						bind:value={stimulusMv}
						class="col-span-2 accent-[var(--accent)]"
					/>
				</label>
				<div class="flex items-center justify-between border-t border-border pt-2">
					<span class="text-fg-secondary">Status</span>
					<span
						class="font-semibold"
						class:text-accent={triggered}
						class:text-fg-muted={!triggered}
					>
						{triggered ? 'Ausgelöst (≥ −55 mV)' : 'Unterschwellig'}
					</span>
				</div>
				<p class="m-0 leading-relaxed text-fg-secondary">
					Alles-oder-Nichts-Gesetz: Erst ab −55 mV öffnen sich spannungsgesteuerte Na⁺-Kanäle
					schlagartig (Depolarisation bis ca. +30 mV), danach Repolarisation durch K⁺-Ausstrom.
				</p>
			</div>
		{:else}
			<div
				class="space-y-2.5 rounded-[var(--radius-sm)] border border-border bg-surface p-3 text-xs"
			>
				<label class="grid grid-cols-[1fr_44px] gap-1">
					<span class="text-fg-secondary">Beute-Wachstum α</span>
					<span class="text-right font-mono tabular-nums">{fmt(growthPrey)}</span>
					<input
						type="range"
						min="0.4"
						max="1.6"
						step="0.05"
						bind:value={growthPrey}
						class="col-span-2 accent-[var(--subject-bio)]"
					/>
				</label>
				<label class="grid grid-cols-[1fr_44px] gap-1">
					<span class="text-fg-secondary">Frassrate β</span>
					<span class="text-right font-mono tabular-nums">{fmt(predation)}</span>
					<input
						type="range"
						min="0.04"
						max="0.16"
						step="0.01"
						bind:value={predation}
						class="col-span-2 accent-[var(--accent)]"
					/>
				</label>
				<label class="grid grid-cols-[1fr_44px] gap-1">
					<span class="text-fg-secondary">Räuber-Sterberate γ</span>
					<span class="text-right font-mono tabular-nums">{fmt(deathPred)}</span>
					<input
						type="range"
						min="0.4"
						max="1.5"
						step="0.05"
						bind:value={deathPred}
						class="col-span-2 accent-[var(--accent)]"
					/>
				</label>
				<p class="m-0 border-t border-border pt-2 leading-relaxed text-fg-secondary">
					Die Räuber-Population folgt den Beute-Maxima stets phasenverschoben nach (2.
					Lotka-Volterra-Regel: Mittelwerte bleiben konstant).
				</p>
			</div>
		{/if}
	</div>
</div>
