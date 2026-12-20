<script lang="ts">
	import { onMount } from 'svelte';
	import { fmt, getThemePalette, observeThemeChange, setupHiDPICanvas } from './lab-utils';
	import type { LabPalette } from './types';

	let wavelengthNm = $state(550); // 400..700 nm
	let slitSpacingMm = $state(0.25); // 0.1..0.6 mm
	let screenDistM = $state(1.5); // 0.5..3.0 m
	let slitWidthMm = $state(0.05); // single-slit envelope

	// Exact spacing between adjacent interference maxima: Δy = λ·L / d (in mm)
	const fringeSpacingMm = $derived(
		((wavelengthNm * 1e-9 * screenDistM) / (slitSpacingMm * 1e-3)) * 1000
	);

	function wavelengthToHex(nm: number): string {
		let r = 0,
			g = 0,
			b = 0;
		if (nm >= 380 && nm < 440) {
			r = -(nm - 440) / 60;
			b = 1;
		} else if (nm < 490) {
			g = (nm - 440) / 50;
			b = 1;
		} else if (nm < 510) {
			g = 1;
			b = -(nm - 510) / 20;
		} else if (nm < 580) {
			r = (nm - 510) / 70;
			g = 1;
		} else if (nm < 645) {
			r = 1;
			g = -(nm - 645) / 65;
		} else if (nm <= 750) {
			r = 1;
		}
		// Muted archival saturation so it fits the Swiss palette harmoniously
		const mix = (c: number) => Math.round((c * 0.8 + 0.12) * 255);
		return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
	}

	const specColor = $derived(wavelengthToHex(wavelengthNm));

	function intensityAtMm(yMm: number): number {
		const lam = wavelengthNm * 1e-9;
		const d = slitSpacingMm * 1e-3;
		const a = slitWidthMm * 1e-3;
		const L = screenDistM;
		const sinTheta = (yMm * 1e-3) / Math.hypot(L, yMm * 1e-3);
		const alpha = (Math.PI * a * sinTheta) / lam;
		const beta = (Math.PI * d * sinTheta) / lam;
		const env = Math.abs(alpha) < 1e-6 ? 1 : Math.pow(Math.sin(alpha) / alpha, 2);
		const interf = Math.pow(Math.cos(beta), 2);
		return env * interf;
	}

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

			const padL = 36,
				padR = 18,
				padT = 18,
				padB = 34;
			const plotW = w - padL - padR;
			const stripH = 74;
			const graphTop = padT + stripH + 22;
			const graphH = h - graphTop - padB;
			const yRangeMm = 20; // -20 mm to +20 mm on screen

			ctx.fillStyle = palette.bg;
			ctx.fillRect(0, 0, w, h);

			// Top interference fringe screen strip (deep pine, matches the dark screen motif)
			ctx.fillStyle = palette.isDark ? '#06110f' : '#0b1715';
			ctx.fillRect(padL, padT, plotW, stripH);

			const cols = Math.floor(plotW);
			for (let px = 0; px < cols; px++) {
				const yMm = -yRangeMm + (px / cols) * (2 * yRangeMm);
				const inten = intensityAtMm(yMm);
				ctx.fillStyle = specColor;
				ctx.globalAlpha = Math.max(0.03, inten);
				ctx.fillRect(padL + px, padT + 4, 1.5, stripH - 8);
			}
			ctx.globalAlpha = 1;
			ctx.strokeStyle = palette.borderStrong;
			ctx.lineWidth = 1;
			ctx.strokeRect(padL, padT, plotW, stripH);

			ctx.fillStyle = palette.fgSecondary;
			ctx.font = '500 10px "JetBrains Mono Variable", "JetBrains Mono", monospace';
			ctx.textAlign = 'left';
			ctx.fillText('Interferenzmuster auf dem Schirm', padL, padT + stripH + 14);

			// Intensity profile I(y) graph
			ctx.strokeStyle = palette.border;
			ctx.lineWidth = 0.8;
			for (let yMm = -20; yMm <= 20; yMm += 5) {
				const sx = padL + ((yMm + yRangeMm) / (2 * yRangeMm)) * plotW;
				ctx.beginPath();
				ctx.moveTo(sx, graphTop);
				ctx.lineTo(sx, graphTop + graphH);
				ctx.stroke();
				if (yMm % 10 === 0) {
					ctx.fillStyle = palette.fgMuted;
					ctx.textAlign = 'center';
					ctx.fillText(`${yMm} mm`, sx, h - 12);
				}
			}

			// Filled curve
			ctx.beginPath();
			ctx.moveTo(padL, graphTop + graphH);
			for (let px = 0; px <= cols; px++) {
				const yMm = -yRangeMm + (px / cols) * (2 * yRangeMm);
				const inten = intensityAtMm(yMm);
				ctx.lineTo(padL + px, graphTop + graphH - inten * (graphH - 8));
			}
			ctx.lineTo(padL + plotW, graphTop + graphH);
			ctx.closePath();
			ctx.fillStyle = palette.phys + '2E';
			ctx.fill();

			ctx.strokeStyle = palette.phys;
			ctx.lineWidth = 2.2;
			ctx.beginPath();
			for (let px = 0; px <= cols; px++) {
				const yMm = -yRangeMm + (px / cols) * (2 * yRangeMm);
				const inten = intensityAtMm(yMm);
				const sy = graphTop + graphH - inten * (graphH - 8);
				if (px === 0) ctx.moveTo(padL + px, sy);
				else ctx.lineTo(padL + px, sy);
			}
			ctx.stroke();

			// Axes
			ctx.strokeStyle = palette.fgSecondary;
			ctx.lineWidth = 1.2;
			ctx.beginPath();
			ctx.moveTo(padL, graphTop + graphH);
			ctx.lineTo(padL + plotW, graphTop + graphH);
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
		void wavelengthNm;
		void slitSpacingMm;
		void screenDistM;
		void slitWidthMm;
		redrawFn();
	});
</script>

<div class="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
	<div
		bind:this={wrapEl}
		class="overflow-hidden rounded-[var(--radius-sm)] border border-border bg-bg"
	>
		<canvas bind:this={canvasEl} class="block h-[340px] w-full"></canvas>
	</div>

	<div class="flex flex-col gap-3">
		<div class="space-y-3 rounded-[var(--radius-sm)] border border-border bg-surface p-3 text-xs">
			<label class="grid grid-cols-[1fr_56px] gap-1">
				<span class="text-fg-secondary">Wellenlänge λ</span>
				<span class="text-right font-mono text-fg tabular-nums">{wavelengthNm} nm</span>
				<input
					type="range"
					min="400"
					max="700"
					step="5"
					bind:value={wavelengthNm}
					class="col-span-2 accent-[var(--subject-phys)]"
				/>
			</label>
			<label class="grid grid-cols-[1fr_56px] gap-1">
				<span class="text-fg-secondary">Spaltabstand d</span>
				<span class="text-right font-mono text-fg tabular-nums">{fmt(slitSpacingMm, 2)} mm</span>
				<input
					type="range"
					min="0.1"
					max="0.6"
					step="0.02"
					bind:value={slitSpacingMm}
					class="col-span-2 accent-[var(--subject-phys)]"
				/>
			</label>
			<label class="grid grid-cols-[1fr_56px] gap-1">
				<span class="text-fg-secondary">Schirmabstand L</span>
				<span class="text-right font-mono text-fg tabular-nums">{fmt(screenDistM, 1)} m</span>
				<input
					type="range"
					min="0.5"
					max="3.0"
					step="0.1"
					bind:value={screenDistM}
					class="col-span-2 accent-[var(--accent)]"
				/>
			</label>
			<label class="grid grid-cols-[1fr_56px] gap-1">
				<span class="text-fg-secondary">Spaltbreite a</span>
				<span class="text-right font-mono text-fg tabular-nums">{fmt(slitWidthMm, 2)} mm</span>
				<input
					type="range"
					min="0.02"
					max="0.15"
					step="0.01"
					bind:value={slitWidthMm}
					class="col-span-2 accent-[var(--info)]"
				/>
			</label>
		</div>

		<div
			class="space-y-1.5 rounded-[var(--radius-sm)] border border-border bg-surface-sunken p-3 font-mono text-xs tabular-nums"
		>
			<div class="flex items-center justify-between">
				<span class="text-fg-secondary">Lichtfarbe</span>
				<span
					class="inline-block h-3.5 w-5 rounded-[1px] border border-border-strong"
					style="background-color: {specColor};"
				></span>
			</div>
			<div class="flex justify-between border-t border-border pt-1.5">
				<span class="text-fg-secondary">Maxima-Abstand Δy</span>
				<span class="font-semibold text-accent">{fmt(fringeSpacingMm, 2)} mm</span>
			</div>
			<p class="m-0 pt-1 font-sans text-[11px] leading-relaxed text-fg-secondary">
				Näherung für kleine Winkel: Δy ≈ λ · L / d. Grössere Wellenlänge oder grösserer
				Schirmabstand spreizen die Maxima.
			</p>
		</div>
	</div>
</div>
