<script lang="ts">
	import { onMount } from 'svelte';
	import { fmt, getThemePalette, observeThemeChange, setupHiDPICanvas } from './lab-utils';
	import type { LabPalette } from './types';

	let acidKind = $state<'strong' | 'weak'>('weak');
	let pKs = $state(4.76); // Essigsäure
	let volAdded = $state(25.0); // mL NaOH (0.1 M) into 50 mL acid (0.1 M)
	let indicator = $state<'phenolphthalein' | 'bromthymolblau' | 'methylrot'>('phenolphthalein');

	const V_ACID = 50.0;
	const C_ACID = 0.1;
	const C_BASE = 0.1;
	const V_EQ = (V_ACID * C_ACID) / C_BASE; // 50 mL

	function computePH(vBase: number, kind: 'strong' | 'weak', pka: number): number {
		const nAcid = V_ACID * C_ACID;
		const nBase = vBase * C_BASE;
		const vTot = V_ACID + vBase;
		if (kind === 'strong') {
			const diff = (nAcid - nBase) / vTot;
			if (Math.abs(diff) < 1e-6) return 7.0;
			if (diff > 0) return -Math.log10(diff);
			return 14 + Math.log10(-diff);
		}
		// Weak acid + strong base (exact quadratic at start, Henderson-Hasselbalch in buffer, hydrolysis at eq)
		const ka = Math.pow(10, -pka);
		const kw = 1e-14;
		if (vBase <= 0.01) {
			const h = (-ka + Math.sqrt(ka * ka + 4 * ka * C_ACID)) / 2;
			return -Math.log10(Math.max(1e-14, h));
		}
		if (nBase < nAcid - 0.05) {
			return Math.min(13.5, Math.max(0.5, pka + Math.log10(nBase / (nAcid - nBase))));
		}
		if (Math.abs(nBase - nAcid) <= 0.05) {
			const cSalt = nAcid / vTot;
			const kb = kw / ka;
			const oh = (-kb + Math.sqrt(kb * kb + 4 * kb * cSalt)) / 2;
			return 14 + Math.log10(Math.max(1e-14, oh));
		}
		const cExOH = (nBase - nAcid) / vTot;
		return Math.min(13.8, 14 + Math.log10(Math.max(1e-14, cExOH)));
	}

	const currentPH = $derived(computePH(volAdded, acidKind, pKs));
	const eqPH = $derived(computePH(V_EQ, acidKind, pKs));

	// Indicator swatches stay within the cool fog/paper/pine/sage system; labels
	// describe the pH range instead of naming warm hues that are not drawn.
	function indicatorColor(ph: number, ind: typeof indicator): { color: string; label: string } {
		if (ind === 'phenolphthalein') {
			if (ph < 8.2) return { color: '#f1f0e4', label: 'farblos (pH < 8,2)' };
			if (ph < 10.0) return { color: '#c7d8cf', label: 'Umschlag (pH 8,2–10)' };
			return { color: '#356b62', label: 'vollständig umgeschlagen (pH > 10)' };
		}
		if (ind === 'bromthymolblau') {
			if (ph < 6.0) return { color: '#cdbfae', label: 'sauer (pH < 6,0)' };
			if (ph < 7.6) return { color: '#6b6055', label: 'Umschlag (pH 6,0–7,6)' };
			return { color: '#2f5b7a', label: 'basisch (pH > 7,6)' };
		}
		// methylrot
		if (ph < 4.4) return { color: '#356b62', label: 'sauer (pH < 4,4)' };
		if (ph < 6.2) return { color: '#4e5d7a', label: 'Umschlag (pH 4,4–6,2)' };
		return { color: '#356b62', label: 'neutral/basisch (pH > 6,2)' };
	}

	const indInfo = $derived(indicatorColor(currentPH, indicator));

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
				padT = 20,
				padB = 38;
			const plotW = w - padL - padR;
			const plotH = h - padT - padB;
			const vMax = 100;
			const toX = (v: number) => padL + (v / vMax) * plotW;
			const toY = (ph: number) => padT + ((14 - ph) / 14) * plotH;

			ctx.fillStyle = palette.bg;
			ctx.fillRect(0, 0, w, h);

			// Buffer zone highlight for weak acid (pKs ± 1)
			if (acidKind === 'weak') {
				const yTop = toY(Math.min(14, pKs + 1));
				const yBot = toY(Math.max(0, pKs - 1));
				ctx.fillStyle = palette.chem + '1C';
				ctx.fillRect(padL, yTop, toX(V_EQ) - padL, yBot - yTop);
				ctx.fillStyle = palette.chem;
				ctx.font = '500 10px "JetBrains Mono Variable", "JetBrains Mono", monospace';
				ctx.textAlign = 'left';
				ctx.fillText('Pufferbereich (pKs ± 1)', padL + 8, yTop + 13);
			}

			// Grid
			ctx.strokeStyle = palette.border;
			ctx.lineWidth = 0.8;
			ctx.fillStyle = palette.fgMuted;
			ctx.font = '500 10px "JetBrains Mono Variable", "JetBrains Mono", monospace';
			ctx.textAlign = 'right';
			for (let ph = 0; ph <= 14; ph += 2) {
				const y = toY(ph);
				ctx.beginPath();
				ctx.moveTo(padL, y);
				ctx.lineTo(w - padR, y);
				ctx.stroke();
				ctx.fillText(String(ph), padL - 6, y + 3);
			}
			ctx.textAlign = 'center';
			for (let v = 0; v <= 100; v += 25) {
				const x = toX(v);
				ctx.beginPath();
				ctx.moveTo(x, padT);
				ctx.lineTo(x, h - padB);
				ctx.stroke();
				ctx.fillText(`${v} mL`, x, h - 14);
			}

			// Titration curve
			ctx.strokeStyle = palette.chem;
			ctx.lineWidth = 2.6;
			ctx.beginPath();
			for (let i = 0; i <= 250; i++) {
				const v = (i / 250) * vMax;
				const ph = computePH(v, acidKind, pKs);
				const sx = toX(v);
				const sy = toY(ph);
				if (i === 0) ctx.moveTo(sx, sy);
				else ctx.lineTo(sx, sy);
			}
			ctx.stroke();

			// Equivalence point marker
			ctx.strokeStyle = palette.accent + '66';
			ctx.setLineDash([4, 4]);
			ctx.beginPath();
			ctx.moveTo(toX(V_EQ), padT);
			ctx.lineTo(toX(V_EQ), h - padB);
			ctx.stroke();
			ctx.setLineDash([]);

			ctx.fillStyle = palette.accent;
			ctx.strokeStyle = palette.bg;
			ctx.lineWidth = 1.8;
			ctx.beginPath();
			ctx.arc(toX(V_EQ), toY(eqPH), 5.5, 0, Math.PI * 2);
			ctx.fill();
			ctx.stroke();

			// Half-equivalence marker (weak acid)
			if (acidKind === 'weak') {
				ctx.fillStyle = palette.bio;
				ctx.beginPath();
				ctx.arc(toX(V_EQ / 2), toY(pKs), 5, 0, Math.PI * 2);
				ctx.fill();
				ctx.stroke();
			}

			// Current volume marker
			ctx.fillStyle = palette.fg;
			ctx.strokeStyle = palette.bg;
			ctx.lineWidth = 2;
			ctx.beginPath();
			ctx.arc(toX(volAdded), toY(currentPH), 6.5, 0, Math.PI * 2);
			ctx.fill();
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
		void acidKind;
		void pKs;
		void volAdded;
		void indicator;
		redrawFn();
	});
</script>

<div class="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_288px]">
	<div
		bind:this={wrapEl}
		class="relative overflow-hidden rounded-[var(--radius-sm)] border border-border bg-bg"
	>
		<canvas bind:this={canvasEl} class="block h-[340px] w-full"></canvas>
		<div
			class="pointer-events-none absolute right-3 bottom-2.5 flex flex-wrap gap-3 rounded-[var(--radius-sm)] border border-border bg-surface-elevated/95 px-2 py-1 font-mono text-[11px]"
		>
			<span class="flex items-center gap-1">
				<span class="inline-block h-2.5 w-2.5 rounded-full bg-accent"></span> ÄP (50 mL)
			</span>
			{#if acidKind === 'weak'}
				<span class="flex items-center gap-1">
					<span class="inline-block h-2.5 w-2.5 rounded-full bg-[var(--subject-bio)]"></span> Halb-ÄP
					(pH = pKs)
				</span>
			{/if}
		</div>
	</div>

	<div class="flex flex-col gap-3">
		<div class="grid grid-cols-2 gap-1.5" role="group" aria-label="Säuretyp">
			<button
				type="button"
				class="btn !min-h-[38px] text-xs"
				class:btn-primary={acidKind === 'strong'}
				class:btn-secondary={acidKind !== 'strong'}
				onclick={() => (acidKind = 'strong')}
			>
				Stark (HCl)
			</button>
			<button
				type="button"
				class="btn !min-h-[38px] text-xs"
				class:btn-primary={acidKind === 'weak'}
				class:btn-secondary={acidKind !== 'weak'}
				onclick={() => (acidKind = 'weak')}
			>
				Schwach (HA)
			</button>
		</div>

		<div class="space-y-3 rounded-[var(--radius-sm)] border border-border bg-surface p-3 text-xs">
			<label class="grid grid-cols-[1fr_54px] gap-1">
				<span class="text-fg-secondary">Zugabe NaOH (0.1 M)</span>
				<span class="text-right font-mono text-fg tabular-nums">{fmt(volAdded, 1)} mL</span>
				<input
					type="range"
					min="0"
					max="100"
					step="0.5"
					bind:value={volAdded}
					class="col-span-2 accent-[var(--subject-chem)]"
				/>
			</label>
			{#if acidKind === 'weak'}
				<label class="grid grid-cols-[1fr_46px] gap-1">
					<span class="text-fg-secondary">pKs-Wert der Säure</span>
					<span class="text-right font-mono text-fg tabular-nums">{fmt(pKs)}</span>
					<input
						type="range"
						min="2.5"
						max="7.5"
						step="0.05"
						bind:value={pKs}
						class="col-span-2 accent-[var(--subject-bio)]"
					/>
				</label>
			{/if}
			<label class="block space-y-1">
				<span class="text-fg-secondary">Indikator</span>
				<select bind:value={indicator} class="field-select py-1.5 text-xs">
					<option value="phenolphthalein">Phenolphthalein (8.2–10.0)</option>
					<option value="bromthymolblau">Bromthymolblau (6.0–7.6)</option>
					<option value="methylrot">Methylrot (4.4–6.2)</option>
				</select>
			</label>
		</div>

		<div
			class="space-y-2 rounded-[var(--radius-sm)] border border-border bg-surface-sunken p-3 text-xs"
		>
			<div class="flex justify-between font-mono tabular-nums">
				<span class="text-fg-secondary">Aktueller pH-Wert</span>
				<span class="text-base font-semibold text-fg">{fmt(currentPH)}</span>
			</div>
			<div class="flex justify-between font-mono tabular-nums">
				<span class="text-fg-secondary">pH am Äquivalenzpunkt</span>
				<span class="font-semibold text-accent">{fmt(eqPH)}</span>
			</div>
			<div class="flex items-center gap-2 border-t border-border pt-1.5">
				<span
					class="inline-block h-6 w-6 shrink-0 rounded-[var(--radius-sm)] border border-border-strong"
					style="background-color: {indInfo.color};"
					aria-hidden="true"
				></span>
				<span class="leading-snug text-fg-secondary">
					<strong class="text-fg">Indikatorfarbe:</strong>
					{indInfo.label}
				</span>
			</div>
		</div>
	</div>
</div>
