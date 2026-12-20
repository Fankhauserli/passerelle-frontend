<script lang="ts">
	import { Download, Eraser, Highlighter, PenTool, Redo2, Trash2, Undo2 } from '@lucide/svelte';
	import type { PaperStyle, SketchScope, SketchStroke } from '$lib/types';
	import { api } from '$lib/api/endpoints';
	import { getOfflineSketch, saveOfflineSketch } from '$lib/api/offline';
	import { themeStore } from '$lib/stores/theme.svelte';
	import { gamificationStore } from '$lib/stores/gamification.svelte';
	import { uiStore } from '$lib/stores/ui.svelte';

	type ToolMode = 'pen' | 'highlighter' | 'eraser';
	type StrokeSize = 's' | 'm' | 'l';

	let {
		scope,
		itemKey,
		title = 'Skizzenblock & Herleitungen',
		height = 380,
		compact = false
	}: {
		scope: SketchScope;
		itemKey: string;
		title?: string;
		height?: number;
		compact?: boolean;
	} = $props();

	const INKS = [
		{ id: 'ink', label: 'Tinte', light: '#0f1518', dark: '#edf1ef', cssVar: 'var(--pencil-ink)' },
		{
			id: 'vermilion',
			label: 'Zinnober',
			light: '#c4161c',
			dark: '#ff6258',
			cssVar: 'var(--pencil-vermilion)'
		},
		{
			id: 'cobalt',
			label: 'Kobalt',
			light: '#1f4e8c',
			dark: '#7ba3d1',
			cssVar: 'var(--pencil-cobalt)'
		},
		{
			id: 'sage',
			label: 'Salbei',
			light: '#1d6b44',
			dark: '#6fb58e',
			cssVar: 'var(--pencil-sage)'
		},
		{
			id: 'ochre',
			label: 'Ocker',
			light: '#8a4d16',
			dark: '#d49b63',
			cssVar: 'var(--pencil-ochre)'
		}
	];

	const SIZE_MAP: Record<StrokeSize, number> = { s: 1.8, m: 3.4, l: 6.2 };

	const PAPER_TEMPLATES: Array<{ id: PaperStyle; label: string }> = [
		{ id: 'blank', label: 'Blanko' },
		{ id: 'dot', label: 'Punktraster' },
		{ id: 'grid', label: 'Karo 5mm' },
		{ id: 'lined', label: 'Liniert' }
	];

	let canvasEl = $state<HTMLCanvasElement | null>(null);
	let containerEl = $state<HTMLDivElement | null>(null);
	let tool = $state<ToolMode>('pen');
	let inkId = $state('ink');
	let strokeSize = $state<StrokeSize>('m');
	let paperStyle = $state<PaperStyle>('dot');
	let palmRejection = $state(false);
	let strokes = $state<SketchStroke[]>([]);
	let redoStack = $state<SketchStroke[]>([]);
	let activeStroke = $state<SketchStroke | null>(null);
	let savingState = $state<'idle' | 'saving' | 'saved' | 'offline'>('idle');
	let reportedSketchXp = false;
	let saveTimer: number | null = null;

	function drawStroke(ctx: CanvasRenderingContext2D, s: SketchStroke, isDark: boolean) {
		if (!s.points.length) return;
		ctx.save();
		ctx.lineCap = 'round';
		ctx.lineJoin = 'round';

		if (s.tool === 'eraser') {
			ctx.globalCompositeOperation = 'destination-out';
			ctx.strokeStyle = 'rgba(0,0,0,1)';
		} else {
			ctx.globalCompositeOperation = 'source-over';
			const ink = INKS.find((i) => i.id === s.color);
			ctx.strokeStyle = ink ? (isDark ? ink.dark : ink.light) : s.color;
			ctx.globalAlpha = s.tool === 'highlighter' ? 0.32 : 1;
		}

		const pts = s.points;
		if (pts.length === 1) {
			const p = pts[0];
			const r = Math.max(0.8, (s.size * (0.55 + (p.p || 0.5) * 0.9)) / 2);
			ctx.fillStyle = ctx.strokeStyle;
			ctx.beginPath();
			ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
			ctx.fill();
			ctx.restore();
			return;
		}

		// Smooth quadratic Bezier segments with pressure-sensitive stroke width
		for (let i = 1; i < pts.length; i++) {
			const prev = pts[i - 1];
			const curr = pts[i];
			const pressure = curr.p > 0 ? curr.p : 0.5;
			const multiplier = s.tool === 'highlighter' ? 3.8 : s.tool === 'eraser' ? 5.2 : 1;
			ctx.lineWidth = Math.max(0.9, s.size * multiplier * (0.55 + pressure * 0.95));

			const midX = (prev.x + curr.x) / 2;
			const midY = (prev.y + curr.y) / 2;
			ctx.beginPath();
			if (i === 1) {
				ctx.moveTo(prev.x, prev.y);
				ctx.lineTo(midX, midY);
			} else {
				const prevPrev = pts[i - 2];
				ctx.moveTo((prevPrev.x + prev.x) / 2, (prevPrev.y + prev.y) / 2);
				ctx.quadraticCurveTo(prev.x, prev.y, midX, midY);
			}
			ctx.stroke();
		}
		ctx.restore();
	}

	function redraw() {
		const canvas = canvasEl;
		if (!canvas) return;
		const ctx = canvas.getContext('2d');
		if (!ctx) return;
		const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
		const width = canvas.clientWidth || 600;
		const h = canvas.clientHeight || height;
		if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(h * dpr)) {
			canvas.width = Math.round(width * dpr);
			canvas.height = Math.round(h * dpr);
		}
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.clearRect(0, 0, width, h);
		const isDark = themeStore.resolved === 'dark';
		for (const s of strokes) drawStroke(ctx, s, isDark);
		if (activeStroke) drawStroke(ctx, activeStroke, isDark);
	}

	$effect(() => {
		// Re-render on stroke, activeStroke, or theme change
		void strokes.length;
		void activeStroke?.points.length;
		void themeStore.resolved;
		redraw();
	});

	$effect(() => {
		if (typeof ResizeObserver === 'undefined' || !containerEl) return;
		const ro = new ResizeObserver(() => redraw());
		ro.observe(containerEl);
		return () => ro.disconnect();
	});

	async function loadSketch(sc: SketchScope, key: string) {
		if (!key) return;
		reportedSketchXp = false;
		try {
			const res = await api.getSketch(sc, key);
			if (res && Array.isArray(res.strokes)) {
				strokes = res.strokes;
				paperStyle = res.paper_style || paperStyle;
				redoStack = [];
				savingState = 'saved';
				return;
			}
		} catch {
			// Fall back to offline cache
		}
		const cached = await getOfflineSketch(sc, key);
		if (cached && Array.isArray(cached.strokes)) {
			strokes = cached.strokes;
			paperStyle = cached.paper_style || paperStyle;
			redoStack = [];
			savingState = 'offline';
		} else {
			strokes = [];
			redoStack = [];
			savingState = 'idle';
		}
	}

	$effect(() => {
		void loadSketch(scope, itemKey);
	});

	function scheduleSave() {
		if (saveTimer !== null) window.clearTimeout(saveTimer);
		savingState = 'saving';
		saveTimer = window.setTimeout(() => {
			void persistNow();
		}, 700);
	}

	async function persistNow() {
		const payload = {
			paper_style: paperStyle,
			strokes: strokes.slice(0, 600)
		};
		await saveOfflineSketch(scope, itemKey, payload);
		try {
			await api.saveSketch(scope, itemKey, payload);
			savingState = 'saved';
			if (!reportedSketchXp && strokes.length > 0) {
				reportedSketchXp = true;
				void gamificationStore.recordEvent('sketch', `${scope}:${itemKey}`);
			}
		} catch {
			savingState = 'offline';
		}
	}

	function eventToPoint(e: PointerEvent) {
		const rect = canvasEl?.getBoundingClientRect();
		if (!rect) return null;
		return {
			x: Math.round((e.clientX - rect.left) * 10) / 10,
			y: Math.round((e.clientY - rect.top) * 10) / 10,
			p: e.pointerType === 'pen' ? e.pressure || 0.5 : 0.55
		};
	}

	function handlePointerDown(e: PointerEvent) {
		// Palm rejection: when enabled, ignore finger touch so user can scroll smoothly with hand
		if (palmRejection && e.pointerType === 'touch') return;
		if (!canvasEl) return;
		e.preventDefault();
		canvasEl.setPointerCapture(e.pointerId);

		// Support Apple Pencil / stylus eraser end or barrel button (button 5 / buttons bitmask 32)
		const isBarrelEraser = e.button === 5 || (e.buttons & 32) !== 0;
		const effectiveTool: ToolMode = isBarrelEraser ? 'eraser' : tool;
		const pt = eventToPoint(e);
		if (!pt) return;

		activeStroke = {
			tool: effectiveTool,
			color: inkId,
			size: SIZE_MAP[strokeSize],
			points: [pt]
		};
	}

	function handlePointerMove(e: PointerEvent) {
		if (!activeStroke) return;
		if (palmRejection && e.pointerType === 'touch') return;
		e.preventDefault();

		// 120Hz ProMotion Apple Pencil coalesced events
		const coalesced = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [e];
		const newPts = coalesced
			.map(eventToPoint)
			.filter((x): x is { x: number; y: number; p: number } => x !== null);
		if (newPts.length > 0) {
			activeStroke = {
				...activeStroke,
				points: [...activeStroke.points, ...newPts]
			};
		}
	}

	function handlePointerUp(e: PointerEvent) {
		if (!activeStroke) return;
		if (canvasEl && canvasEl.hasPointerCapture(e.pointerId)) {
			canvasEl.releasePointerCapture(e.pointerId);
		}
		strokes = [...strokes, activeStroke];
		redoStack = [];
		activeStroke = null;
		scheduleSave();
	}

	function undo() {
		if (strokes.length === 0) return;
		const last = strokes[strokes.length - 1];
		strokes = strokes.slice(0, -1);
		redoStack = [...redoStack, last];
		scheduleSave();
	}

	function redo() {
		if (redoStack.length === 0) return;
		const next = redoStack[redoStack.length - 1];
		redoStack = redoStack.slice(0, -1);
		strokes = [...strokes, next];
		scheduleSave();
	}

	async function clearCanvas() {
		if (strokes.length === 0) return;
		strokes = [];
		redoStack = [];
		await saveOfflineSketch(scope, itemKey, { paper_style: paperStyle, strokes: [] });
		try {
			await api.deleteSketch(scope, itemKey);
			savingState = 'saved';
		} catch {
			savingState = 'offline';
		}
		uiStore.toast('Skizze geleert.', 'info');
	}

	function exportPng() {
		const canvas = canvasEl;
		if (!canvas) return;
		// Composite onto themed paper background before exporting
		const out = document.createElement('canvas');
		out.width = canvas.width;
		out.height = canvas.height;
		const ctx = out.getContext('2d');
		if (!ctx) return;
		ctx.fillStyle = themeStore.resolved === 'dark' ? '#12191d' : '#ffffff';
		ctx.fillRect(0, 0, out.width, out.height);
		ctx.drawImage(canvas, 0, 0);
		const url = out.toDataURL('image/png');
		const a = document.createElement('a');
		a.href = url;
		a.download = `passerelle-skizze-${itemKey.slice(0, 32)}.png`;
		a.click();
		uiStore.toast('Skizze als PNG exportiert.', 'success');
	}
</script>

<section
	class="overflow-hidden border border-[var(--border-strong)] bg-[var(--surface-elevated)]"
	aria-label={title}
>
	<!-- Toolbar -->
	<div
		class="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-3 py-2"
	>
		<div class="flex flex-wrap items-center gap-1.5">
			{#if !compact}
				<span class="font-editorial mr-1.5 text-sm font-semibold text-[var(--fg)]">{title}</span>
			{/if}

			<!-- Tool Mode -->
			<div
				class="inline-flex border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-0.5"
			>
				<button
					type="button"
					class={`touch-target inline-flex h-11 w-11 items-center justify-center rounded-[1px] text-xs font-medium md:h-7 md:w-auto md:px-2 ${
						tool === 'pen' ? 'bg-[var(--fg)] text-[var(--bg)]' : 'text-[var(--fg-secondary)]'
					}`}
					onclick={() => (tool = 'pen')}
					aria-label="Stift"
					title="Stift"
				>
					<PenTool size={13} strokeWidth={1.8} />
					<span class="hidden sm:inline">Stift</span>
				</button>
				<button
					type="button"
					class={`touch-target inline-flex h-11 w-11 items-center justify-center rounded-[1px] text-xs font-medium md:h-7 md:w-auto md:px-2 ${
						tool === 'highlighter'
							? 'bg-[var(--fg)] text-[var(--bg)]'
							: 'text-[var(--fg-secondary)]'
					}`}
					onclick={() => (tool = 'highlighter')}
					aria-label="Marker"
					title="Textmarker"
				>
					<Highlighter size={13} strokeWidth={1.8} />
				</button>
				<button
					type="button"
					class={`touch-target inline-flex h-11 w-11 items-center justify-center rounded-[1px] text-xs font-medium md:h-7 md:w-auto md:px-2 ${
						tool === 'eraser' ? 'bg-[var(--fg)] text-[var(--bg)]' : 'text-[var(--fg-secondary)]'
					}`}
					onclick={() => (tool = 'eraser')}
					aria-label="Radierer"
					title="Radierer (oder Pencil-Doppeltipp)"
				>
					<Eraser size={13} strokeWidth={1.8} />
				</button>
			</div>

			<!-- 5 Swiss Editorial Inks -->
			<div class="inline-flex items-center gap-1 px-1" role="group" aria-label="Tintenfarbe">
				{#each INKS as ink (ink.id)}
					<button
						type="button"
						class={`touch-target h-9 w-9 rounded-full border transition-transform md:h-5 md:w-5 ${
							inkId === ink.id
								? 'scale-110 border-[var(--fg)] ring-1 ring-[var(--accent)] ring-offset-1 ring-offset-[var(--surface)]'
								: 'border-[var(--border-strong)]'
						}`}
						style={`background-color: ${ink.cssVar};`}
						aria-label={ink.label}
						title={ink.label}
						onclick={() => {
							inkId = ink.id;
							if (tool === 'eraser') tool = 'pen';
						}}
					></button>
				{/each}
			</div>

			<!-- S / M / L Stroke Size -->
			<div class="inline-flex border border-[var(--border)] bg-[var(--surface-elevated)] p-0.5">
				{#each ['s', 'm', 'l'] as const as sz (sz)}
					<button
						type="button"
						class={`touch-target font-data h-9 w-9 rounded-[1px] text-[11px] font-semibold uppercase md:h-6 md:w-6 md:text-[10px] ${
							strokeSize === sz ? 'bg-[var(--fg)] text-[var(--bg)]' : 'text-[var(--fg-secondary)]'
						}`}
						onclick={() => (strokeSize = sz)}
						title={`Strichstärke ${sz.toUpperCase()}`}
					>
						{sz}
					</button>
				{/each}
			</div>
		</div>

		<div class="flex flex-wrap items-center gap-1.5">
			<!-- Paper Template -->
			<select
				class="field-select !h-7 !min-h-0 !w-auto !py-0 !pr-6 !pl-2 text-[11px]"
				bind:value={paperStyle}
				onchange={() => scheduleSave()}
				aria-label="Papiervorlage"
			>
				{#each PAPER_TEMPLATES as tpl (tpl.id)}
					<option value={tpl.id}>{tpl.label}</option>
				{/each}
			</select>

			<!-- Apple Pencil Palm Rejection Toggle -->
			<button
				type="button"
				class={`touch-target inline-flex h-11 items-center justify-center gap-1 rounded-[2px] border px-2.5 text-[11px] font-medium transition-colors md:h-7 md:px-2 ${
					palmRejection
						? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
						: 'border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--fg-secondary)]'
				}`}
				onclick={() => (palmRejection = !palmRejection)}
				aria-pressed={palmRejection}
				title="Nur Apple Pencil / Stylus zeichnet; Finger scrollen"
			>
				<PenTool size={11} strokeWidth={2} />
				<span class="hidden sm:inline">Nur Pencil</span>
			</button>

			<button
				type="button"
				class="touch-target inline-flex h-11 w-11 items-center justify-center rounded-[2px] border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--fg-secondary)] hover:text-[var(--fg)] disabled:opacity-40 md:h-7 md:w-7"
				disabled={strokes.length === 0}
				onclick={undo}
				aria-label="Rückgängig"
			>
				<Undo2 size={13} strokeWidth={1.8} />
			</button>
			<button
				type="button"
				class="touch-target inline-flex h-11 w-11 items-center justify-center rounded-[2px] border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--fg-secondary)] hover:text-[var(--fg)] disabled:opacity-40 md:h-7 md:w-7"
				disabled={redoStack.length === 0}
				onclick={redo}
				aria-label="Wiederholen"
			>
				<Redo2 size={13} strokeWidth={1.8} />
			</button>
			<button
				type="button"
				class="touch-target inline-flex h-11 w-11 items-center justify-center rounded-[2px] border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--fg-secondary)] hover:text-[var(--fg)] md:h-7 md:w-7"
				onclick={exportPng}
				aria-label="Als PNG exportieren"
				title="Als PNG exportieren"
			>
				<Download size={13} strokeWidth={1.8} />
			</button>
			<button
				type="button"
				class="touch-target inline-flex h-11 w-11 items-center justify-center rounded-[2px] border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--danger)] hover:bg-[var(--danger-soft)] md:h-7 md:w-7"
				onclick={() => void clearCanvas()}
				aria-label="Skizze leeren"
				title="Skizze leeren"
			>
				<Trash2 size={13} strokeWidth={1.8} />
			</button>
		</div>
	</div>

	<!-- Paper Surface -->
	<div
		bind:this={containerEl}
		class={`relative w-full overflow-hidden paper-${paperStyle}`}
		style={`height: ${height}px;`}
	>
		<canvas
			bind:this={canvasEl}
			class={`block h-full w-full cursor-crosshair ${palmRejection ? 'touch-auto' : 'touch-none'}`}
			style={palmRejection ? 'touch-action: pan-y;' : 'touch-action: none;'}
			onpointerdown={handlePointerDown}
			onpointermove={handlePointerMove}
			onpointerup={handlePointerUp}
			onpointercancel={handlePointerUp}
		></canvas>

		{#if strokes.length === 0 && !activeStroke}
			<div
				class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-4 text-center"
			>
				<div
					class="rounded-[2px] border border-[var(--border)]/70 bg-[var(--surface-elevated)]/92 px-4 py-2"
				>
					<p class="font-editorial text-base text-[var(--fg-muted)]">
						Freiraum für Herleitungen, Skizzen & Notizen
					</p>
					<p class="font-data mt-1 text-[11px] text-[var(--fg-muted)]">
						Apple Pencil (120Hz Druckempfindlichkeit) · Maus · Touch
					</p>
				</div>
			</div>
		{/if}
	</div>

	<!-- Status Footer -->
	<div
		class="flex items-center justify-between border-t border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[11px] text-[var(--fg-muted)]"
	>
		<span class="font-data">
			{strokes.length}
			{strokes.length === 1 ? 'Strich' : 'Striche'}
			{#if palmRejection}
				· Palm Rejection aktiv
			{/if}
		</span>
		<span class="font-data">
			{#if savingState === 'saving'}
				Speichert…
			{:else if savingState === 'saved'}
				Gespeichert
			{:else if savingState === 'offline'}
				Lokal gespeichert
			{:else}
				Auto-Save aktiv
			{/if}
		</span>
	</div>
</section>
