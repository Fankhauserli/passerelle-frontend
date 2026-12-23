<script lang="ts">
	import { Download, Eraser, Highlighter, PenTool, Redo2, Trash2, Undo2 } from '@lucide/svelte';
	import type { PaperStyle, SketchScope, SketchStroke } from '$lib/types';
	import { api } from '$lib/api/endpoints';
	import { getOfflineOwner, getOfflineSketch, saveOfflineSketch } from '$lib/api/offline';
	import { sessionStore } from '$lib/auth/session.svelte';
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
		compact = false,
		ephemeral = false,
		emptyTitle = 'Freiraum für Herleitungen, Skizzen & Notizen',
		emptySubtitle = 'Apple Pencil, Maus oder Touch'
	}: {
		scope: SketchScope;
		itemKey: string;
		title?: string;
		height?: number | 'fill';
		compact?: boolean;
		/** Temporary scratchpad: never loads/saves to the API or offline cache. */
		ephemeral?: boolean;
		emptyTitle?: string;
		emptySubtitle?: string;
	} = $props();

	const INKS = [
		{ id: 'ink', label: 'Tinte', light: '#0E2D2B', dark: '#F1ECDF', cssVar: 'var(--pencil-ink)' },
		{
			id: 'sage',
			label: 'Salbei',
			light: '#38665a',
			dark: '#9FC9B8',
			cssVar: 'var(--pencil-sage)'
		},
		{
			id: 'cobalt',
			label: 'Kobalt',
			light: '#1F4E6B',
			dark: '#9BB6D6',
			cssVar: 'var(--pencil-cobalt)'
		},
		{
			id: 'petrol',
			label: 'Petrol',
			light: '#2E6B75',
			dark: '#8CC3CC',
			cssVar: 'var(--pencil-petrol)'
		},
		{
			id: 'slate',
			label: 'Schiefer',
			light: '#4E5D7A',
			dark: '#AAB7D0',
			cssVar: 'var(--pencil-slate)'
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
			const ink = INKS.find((i) => i.id === s.color) ?? INKS[0];
			ctx.strokeStyle = isDark ? ink.dark : ink.light;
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
		const h = canvas.clientHeight || (typeof height === 'number' ? height : 380);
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

	function canUseOfflineCache(): boolean {
		const owner = getOfflineOwner();
		const userId = sessionStore.user?.id;
		// Require an authenticated session that matches the recorded cache owner.
		return Boolean(owner && userId && userId === owner);
	}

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
		const cached = canUseOfflineCache() ? await getOfflineSketch(sc, key) : null;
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
		if (ephemeral) {
			strokes = [];
			redoStack = [];
			savingState = 'idle';
			return;
		}
		// Wait for the auth refresh to reconcile/clear the offline cache owner first.
		if (sessionStore.loading) return;
		void loadSketch(scope, itemKey);
	});

	function scheduleSave() {
		if (ephemeral) return;
		if (saveTimer !== null) window.clearTimeout(saveTimer);
		savingState = 'saving';
		saveTimer = window.setTimeout(() => {
			void persistNow();
		}, 700);
	}

	async function persistNow() {
		if (ephemeral) return;
		const payload = {
			paper_style: paperStyle,
			strokes: strokes.slice(0, 600)
		};
		if (canUseOfflineCache()) {
			await saveOfflineSketch(scope, itemKey, payload);
		}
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
		if (ephemeral) {
			uiStore.toast('Skizze geleert.', 'info');
			return;
		}
		if (canUseOfflineCache()) {
			await saveOfflineSketch(scope, itemKey, { paper_style: paperStyle, strokes: [] });
		}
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
		const computed =
			typeof window !== 'undefined'
				? getComputedStyle(document.documentElement).getPropertyValue('--surface-elevated').trim()
				: '';
		ctx.fillStyle = computed || (themeStore.resolved === 'dark' ? '#15231F' : '#F7F5EB');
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

<section class="pencil-root" class:is-fill={height === 'fill'} aria-label={title}>
	<!-- Toolbar -->
	<div class="pencil-toolbar">
		<div class="pencil-toolbar-main">
			{#if !compact}
				<span class="pencil-title">{title}</span>
			{/if}

			<!-- Tool Mode -->
			<div class="pencil-group" role="group" aria-label="Werkzeug">
				<button
					type="button"
					class:is-active={tool === 'pen'}
					class="pencil-tool-btn touch-target"
					onclick={() => (tool = 'pen')}
					aria-label="Stift"
					aria-pressed={tool === 'pen'}
					title="Stift"
				>
					<PenTool size={13} strokeWidth={1.8} aria-hidden="true" />
					<span>Stift</span>
				</button>
				<button
					type="button"
					class:is-active={tool === 'highlighter'}
					class="pencil-tool-btn touch-target"
					onclick={() => (tool = 'highlighter')}
					aria-label="Marker"
					aria-pressed={tool === 'highlighter'}
					title="Textmarker"
				>
					<Highlighter size={13} strokeWidth={1.8} aria-hidden="true" />
					<span>Marker</span>
				</button>
				<button
					type="button"
					class:is-active={tool === 'eraser'}
					class="pencil-tool-btn touch-target"
					onclick={() => (tool = 'eraser')}
					aria-label="Radierer"
					aria-pressed={tool === 'eraser'}
					title="Radierer (oder Pencil-Doppeltipp)"
				>
					<Eraser size={13} strokeWidth={1.8} aria-hidden="true" />
					<span>Radierer</span>
				</button>
			</div>

			<!-- 5 Tinted Inks -->
			<div class="pencil-inks" role="group" aria-label="Tintenfarbe">
				{#each INKS as ink (ink.id)}
					<button
						type="button"
						class:is-active={inkId === ink.id}
						class="pencil-ink touch-target"
						aria-label={ink.label}
						aria-pressed={inkId === ink.id}
						title={ink.label}
						onclick={() => {
							inkId = ink.id;
							if (tool === 'eraser') tool = 'pen';
						}}
					>
						<span class="pencil-ink-dot" style={`background-color: ${ink.cssVar};`}></span>
					</button>
				{/each}
			</div>

			<!-- S / M / L Stroke Size -->
			<div class="pencil-group" role="group" aria-label="Strichstärke">
				{#each ['s', 'm', 'l'] as const as sz (sz)}
					<button
						type="button"
						class:is-active={strokeSize === sz}
						class="pencil-size-btn font-data touch-target"
						aria-label={`Strichstärke ${sz.toUpperCase()}`}
						aria-pressed={strokeSize === sz}
						onclick={() => (strokeSize = sz)}
						title={`Strichstärke ${sz.toUpperCase()}`}
					>
						{sz}
					</button>
				{/each}
			</div>
		</div>

		<div class="pencil-toolbar-actions">
			<!-- Paper Template -->
			<select
				class="pencil-select font-data"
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
				class:is-active={palmRejection}
				class="pencil-pill touch-target"
				onclick={() => (palmRejection = !palmRejection)}
				aria-pressed={palmRejection}
				aria-label="Nur Pencil"
				title="Nur Apple Pencil / Stylus zeichnet; Finger scrollen"
			>
				<PenTool size={11} strokeWidth={2} aria-hidden="true" />
				<span>Nur Pencil</span>
			</button>

			<button
				type="button"
				class="pencil-icon-btn touch-target"
				disabled={strokes.length === 0}
				onclick={undo}
				aria-label="Rückgängig"
				title="Rückgängig"
			>
				<Undo2 size={13} strokeWidth={1.8} aria-hidden="true" />
			</button>
			<button
				type="button"
				class="pencil-icon-btn touch-target"
				disabled={redoStack.length === 0}
				onclick={redo}
				aria-label="Wiederholen"
				title="Wiederholen"
			>
				<Redo2 size={13} strokeWidth={1.8} aria-hidden="true" />
			</button>
			<button
				type="button"
				class="pencil-icon-btn touch-target"
				onclick={exportPng}
				aria-label="Als PNG exportieren"
				title="Als PNG exportieren"
			>
				<Download size={13} strokeWidth={1.8} aria-hidden="true" />
			</button>
			<button
				type="button"
				class="pencil-icon-btn pencil-clear touch-target"
				onclick={() => void clearCanvas()}
				aria-label="Skizze leeren"
				title="Skizze leeren"
			>
				<Trash2 size={13} strokeWidth={1.8} aria-hidden="true" />
			</button>
		</div>
	</div>

	<!-- Paper Surface -->
	<div
		bind:this={containerEl}
		data-paper={paperStyle}
		class="pencil-canvas-wrap"
		style={height === 'fill' ? undefined : `height: ${height}px;`}
	>
		<canvas
			bind:this={canvasEl}
			class="pencil-canvas"
			class:is-palm={palmRejection}
			style={palmRejection ? 'touch-action: pan-y;' : 'touch-action: none;'}
			onpointerdown={handlePointerDown}
			onpointermove={handlePointerMove}
			onpointerup={handlePointerUp}
			onpointercancel={handlePointerUp}
		></canvas>

		{#if strokes.length === 0 && !activeStroke}
			<div class="pencil-empty">
				<div class="pencil-empty-inner">
					<p class="pencil-empty-title">{emptyTitle}</p>
					<p class="pencil-empty-sub font-data">{emptySubtitle}</p>
				</div>
			</div>
		{/if}
	</div>

	<!-- Status Footer -->
	<div class="pencil-footer font-data">
		<span class="pencil-status">
			<span>{strokes.length} {strokes.length === 1 ? 'Strich' : 'Striche'}</span>
			{#if palmRejection}
				<span>Palm Rejection aktiv</span>
			{/if}
		</span>
		{#if ephemeral}
			<span class="pencil-save">Wird pro Karte geleert</span>
		{:else}
			<span class="pencil-save" class:is-saved={savingState === 'saved'}>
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
		{/if}
	</div>
</section>

<style>
	.pencil-root {
		--pencil-ink: #0e2d2b;
		--pencil-sage: #38665a;
		--pencil-cobalt: #1f4e6b;
		--pencil-petrol: #2e6b75;
		--pencil-slate: #4e5d7a;
		--pc-sage: var(--accent-2, #38665a);
		--pc-muted: color-mix(in srgb, var(--fg-muted) 72%, var(--fg));
		display: block;
		width: 100%;
		min-width: 0;
		background: var(--surface-elevated);
		color: var(--fg);
		font-family: var(--font-sans, 'Public Sans Variable', system-ui, sans-serif);
	}

	.pencil-root.is-fill {
		display: flex;
		flex-direction: column;
		height: 100%;
		min-height: 0;
	}

	.pencil-root.is-fill .pencil-toolbar,
	.pencil-root.is-fill .pencil-footer {
		flex: 0 0 auto;
	}

	.pencil-root.is-fill .pencil-canvas-wrap {
		flex: 1 1 0;
		height: auto !important;
		min-height: 220px;
	}

	:global([data-theme='dark']) .pencil-root {
		--pencil-ink: #f1ecdf;
		--pencil-sage: #9fc9b8;
		--pencil-cobalt: #9bb6d6;
		--pencil-petrol: #8cc3cc;
		--pencil-slate: #aab7d0;
		--pc-sage: var(--accent-2, #9fc9b8);
	}

	.pencil-toolbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.45rem 0.75rem;
		padding: 0.5rem 0.65rem;
		background: var(--surface-sunken);
		min-width: 0;
	}

	.pencil-toolbar-main,
	.pencil-toolbar-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem;
		min-width: 0;
	}

	.pencil-title {
		margin-right: 0.35rem;
		font-family: var(--font-serif, var(--font-display, 'Newsreader Variable', Georgia, serif));
		font-size: 1rem;
		font-weight: 560;
		letter-spacing: -0.015em;
		color: var(--fg);
	}

	.pencil-group {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 2px;
		padding: 2px;
		background: var(--surface);
		min-width: 0;
	}

	.pencil-tool-btn,
	.pencil-size-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.3rem;
		min-height: 44px;
		min-width: 44px;
		padding: 0.25rem 0.5rem;
		border: 0;
		border-radius: 0;
		background: transparent;
		color: var(--fg-secondary);
		font-family: var(--font-sans, 'Public Sans Variable', system-ui, sans-serif);
		font-size: 0.6875rem;
		font-weight: 550;
		cursor: pointer;
		transition:
			background-color 140ms ease,
			color 140ms ease;
	}

	.pencil-tool-btn:hover,
	.pencil-size-btn:hover {
		color: var(--fg);
		background: var(--surface-sunken);
	}

	.pencil-tool-btn.is-active,
	.pencil-size-btn.is-active {
		background: var(--accent);
		color: var(--accent-fg);
	}

	.pencil-size-btn {
		font-family: var(--font-mono, 'JetBrains Mono Variable', ui-monospace, monospace);
		font-size: 0.625rem;
		text-transform: uppercase;
		padding: 0.25rem 0.42rem;
	}

	.pencil-inks {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		padding: 0 0.2rem;
	}

	.pencil-ink {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		min-width: 44px;
		min-height: 44px;
		padding: 0;
		border: 0;
		border-radius: 0;
		background: transparent;
		cursor: pointer;
	}

	.pencil-ink-dot {
		display: block;
		width: 26px;
		height: 26px;
		border: 1px solid var(--border-strong);
		border-radius: 0;
		transition: transform 120ms ease;
	}

	.pencil-ink:hover .pencil-ink-dot {
		transform: scale(1.08);
	}

	.pencil-ink.is-active {
		outline: 2px solid var(--accent);
		outline-offset: -2px;
	}

	.pencil-select {
		min-height: 44px;
		max-width: 100%;
		padding: 0.25rem 0.5rem;
		border: 1px solid var(--border-strong);
		border-radius: 0;
		background: var(--surface-elevated);
		color: var(--fg);
		font-family: var(--font-mono, 'JetBrains Mono Variable', ui-monospace, monospace);
		font-size: 0.6875rem;
	}

	.pencil-select:focus {
		outline: 2px solid var(--accent);
		outline-offset: 0;
		border-color: var(--accent);
	}

	.pencil-pill {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.3rem;
		min-height: 44px;
		padding: 0.25rem 0.55rem;
		border: 1px solid var(--border);
		border-radius: 0;
		background: var(--surface-elevated);
		color: var(--fg-secondary);
		font-size: 0.6875rem;
		font-weight: 550;
		cursor: pointer;
		transition:
			background-color 140ms ease,
			color 140ms ease,
			border-color 140ms ease;
	}

	.pencil-pill:hover {
		color: var(--fg);
		border-color: var(--border-strong);
	}

	.pencil-pill.is-active {
		border-color: transparent;
		background: var(--accent-soft);
		color: var(--accent);
	}

	.pencil-icon-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		min-width: 44px;
		min-height: 44px;
		padding: 0;
		border: 1px solid transparent;
		border-radius: 0;
		background: var(--surface-elevated);
		color: var(--fg-secondary);
		cursor: pointer;
		transition:
			background-color 140ms ease,
			color 140ms ease;
	}

	.pencil-icon-btn:hover:not(:disabled) {
		background: var(--surface);
		color: var(--fg);
	}

	.pencil-icon-btn:disabled {
		opacity: 0.35;
		cursor: not-allowed;
	}

	.pencil-clear:hover {
		background: var(--surface-sunken);
		color: var(--fg);
	}

	.pencil-canvas-wrap {
		position: relative;
		width: 100%;
		min-width: 0;
		overflow: hidden;
		background-color: var(--surface-elevated);
	}

	.pencil-canvas-wrap[data-paper='dot'] {
		background-image: radial-gradient(
			color-mix(in srgb, var(--border-strong) 78%, transparent) 1.1px,
			transparent 1.1px
		);
		background-size: 20px 20px;
	}

	.pencil-canvas-wrap[data-paper='grid'] {
		background-image:
			linear-gradient(
				to right,
				color-mix(in srgb, var(--border) 78%, transparent) 1px,
				transparent 1px
			),
			linear-gradient(
				to bottom,
				color-mix(in srgb, var(--border) 78%, transparent) 1px,
				transparent 1px
			);
		background-size: 20px 20px;
	}

	.pencil-canvas-wrap[data-paper='lined'] {
		background-image: linear-gradient(
			to bottom,
			transparent 27px,
			color-mix(in srgb, var(--border) 85%, transparent) 28px
		);
		background-size: 100% 28px;
	}

	.pencil-canvas {
		display: block;
		width: 100%;
		height: 100%;
		cursor: crosshair;
		background: transparent;
	}

	.pencil-canvas.is-palm {
		cursor: default;
	}

	.pencil-empty {
		pointer-events: none;
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 1rem;
		text-align: center;
	}

	.pencil-empty-inner {
		max-width: 92%;
		padding: 0.65rem 1rem;
		background: color-mix(in srgb, var(--surface) 90%, transparent);
	}

	.pencil-empty-title {
		margin: 0;
		font-family: var(--font-serif, var(--font-display, 'Newsreader Variable', Georgia, serif));
		font-size: 0.98rem;
		font-weight: 460;
		letter-spacing: -0.01em;
		color: var(--pc-muted);
	}

	.pencil-empty-sub {
		margin: 0.25rem 0 0;
		font-family: var(--font-mono, 'JetBrains Mono Variable', ui-monospace, monospace);
		font-size: 0.59375rem;
		color: var(--pc-muted);
	}

	.pencil-footer {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.25rem 0.9rem;
		padding: 0.4rem 0.65rem;
		background: var(--surface-sunken);
		color: var(--pc-muted);
		font-family: var(--font-mono, 'JetBrains Mono Variable', ui-monospace, monospace);
		font-size: 0.59375rem;
	}

	.pencil-status {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 0.25rem 0.75rem;
	}

	.pencil-save.is-saved {
		color: var(--pc-sage);
	}

	@media (max-width: 767px), (pointer: coarse) {
		.pencil-tool-btn,
		.pencil-size-btn {
			min-height: 44px;
			min-width: 44px;
		}

		.pencil-ink {
			width: 44px;
			height: 44px;
			min-width: 44px;
			min-height: 44px;
		}

		.pencil-select {
			min-height: 44px;
			font-size: 0.75rem;
		}

		.pencil-pill {
			min-height: 44px;
		}

		.pencil-icon-btn {
			width: 44px;
			height: 44px;
			min-width: 44px;
			min-height: 44px;
		}

		.pencil-toolbar {
			padding: 0.5rem;
		}

		.pencil-toolbar-main,
		.pencil-toolbar-actions {
			gap: 0.35rem;
		}

		.pencil-empty-title {
			font-size: 0.9rem;
		}
	}
</style>
