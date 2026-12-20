<script lang="ts">
	import { onMount } from 'svelte';
	import { RotateCcw } from '@lucide/svelte';
	import {
		clamp,
		detectWebGLSupport,
		fmt,
		getThemePalette,
		observeThemeChange,
		setupHiDPICanvas
	} from './lab-utils';
	import { attachOrbitDrag, drawArrow2D, projectPoint, type OrbitState } from './Canvas3DFallback';
	import type { LabPalette } from './types';

	let ax = $state(2.5);
	let ay = $state(1.0);
	let az = $state(1.5);
	let bx = $state(-1.0);
	let by = $state(2.5);
	let bz = $state(1.0);
	let showCross = $state(true);
	let showPlane = $state(true);
	let showParallelogram = $state(true);

	const cross = $derived({
		x: ay * bz - az * by,
		y: az * bx - ax * bz,
		z: ax * by - ay * bx
	});
	const lenA = $derived(Math.hypot(ax, ay, az));
	const lenB = $derived(Math.hypot(bx, by, bz));
	const lenCross = $derived(Math.hypot(cross.x, cross.y, cross.z));
	const dot = $derived(ax * bx + ay * by + az * bz);
	const angleDeg = $derived.by(() => {
		const denom = lenA * lenB;
		if (denom < 1e-6) return 0;
		return (Math.acos(clamp(dot / denom, -1, 1)) * 180) / Math.PI;
	});

	let stageEl = $state<HTMLDivElement | null>(null);
	let webglCanvasEl = $state<HTMLCanvasElement | null>(null);
	let canvas2dEl = $state<HTMLCanvasElement | null>(null);
	let mode = $state<'webgl' | 'fallback'>('fallback');
	let renderTrigger = $state(0);

	function resetVectors() {
		ax = 2.5;
		ay = 1.0;
		az = 1.5;
		bx = -1.0;
		by = 2.5;
		bz = 1.0;
		showCross = true;
		showPlane = true;
		showParallelogram = true;
		renderTrigger += 1;
	}

	onMount(() => {
		const container = stageEl;
		if (!container) return;

		let palette: LabPalette = getThemePalette();
		const stopTheme = observeThemeChange((p) => {
			palette = p;
			redraw();
		});

		let cleanupRenderer = () => {};
		let redraw = () => {};

		if (detectWebGLSupport()) {
			mode = 'webgl';
			let disposed = false;

			Promise.all([import('three'), import('three/examples/jsm/controls/OrbitControls.js')])
				.then(([THREE, { OrbitControls }]) => {
					if (disposed || !stageEl || !webglCanvasEl) return;

					const width = Math.max(260, stageEl.clientWidth);
					const height = Math.max(280, stageEl.clientHeight);
					const scene = new THREE.Scene();
					const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
					camera.position.set(6.8, 5.2, 7.6);

					const renderer = new THREE.WebGLRenderer({
						canvas: webglCanvasEl,
						antialias: true,
						alpha: true
					});
					renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
					renderer.setSize(width, height);

					const controls = new OrbitControls(camera, renderer.domElement);
					controls.enableDamping = true;
					controls.dampingFactor = 0.08;
					controls.minDistance = 4;
					controls.maxDistance = 18;

					const ambient = new THREE.AmbientLight(0xffffff, 0.72);
					const dir = new THREE.DirectionalLight(0xffffff, 0.65);
					dir.position.set(6, 10, 8);
					scene.add(ambient, dir);

					const dynamicGroup = new THREE.Group();
					scene.add(dynamicGroup);

					let gridHelper = new THREE.GridHelper(10, 10, 0x888888, 0xc8c3b8);
					scene.add(gridHelper);

					function disposeGroup(group: import('three').Group) {
						while (group.children.length > 0) {
							const child = group.children[0];
							group.remove(child);
							if ('geometry' in child && child.geometry) {
								(child.geometry as import('three').BufferGeometry).dispose();
							}
							if ('material' in child && child.material) {
								const m = child.material;
								if (Array.isArray(m)) m.forEach((mm) => mm.dispose());
								else (m as import('three').Material).dispose();
							}
						}
					}

					function makeAxisLine(
						from: [number, number, number],
						to: [number, number, number],
						color: string
					) {
						const geom = new THREE.BufferGeometry().setFromPoints([
							new THREE.Vector3(...from),
							new THREE.Vector3(...to)
						]);
						const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.6 });
						return new THREE.Line(geom, mat);
					}

					function makeArrowMesh(vx: number, vy: number, vz: number, color: string) {
						const vec = new THREE.Vector3(vx, vz, -vy); // math Z-up -> Three Y-up
						const len = vec.length();
						if (len < 1e-4) return null;
						const dirVec = vec.clone().normalize();
						return new THREE.ArrowHelper(
							dirVec,
							new THREE.Vector3(0, 0, 0),
							len,
							new THREE.Color(color).getHex(),
							Math.min(0.45, len * 0.25),
							0.16
						);
					}

					redraw = () => {
						if (disposed) return;
						scene.background = new THREE.Color(palette.bg);
						scene.remove(gridHelper);
						gridHelper.geometry.dispose();
						(gridHelper.material as import('three').Material).dispose();
						gridHelper = new THREE.GridHelper(
							10,
							10,
							new THREE.Color(palette.borderStrong).getHex(),
							new THREE.Color(palette.border).getHex()
						);
						scene.add(gridHelper);

						disposeGroup(dynamicGroup);

						// Coordinate axes (math x, y, z)
						dynamicGroup.add(makeAxisLine([-4.5, 0, 0], [4.5, 0, 0], palette.fgMuted));
						dynamicGroup.add(makeAxisLine([0, 0, 4.5], [0, 0, -4.5], palette.fgMuted));
						dynamicGroup.add(makeAxisLine([0, -3.5, 0], [0, 4.5, 0], palette.fgMuted));

						const vA = new THREE.Vector3(ax, az, -ay);
						const vB = new THREE.Vector3(bx, bz, -by);

						const arrowA = makeArrowMesh(ax, ay, az, palette.math);
						const arrowB = makeArrowMesh(bx, by, bz, palette.bio);
						if (arrowA) dynamicGroup.add(arrowA);
						if (arrowB) dynamicGroup.add(arrowB);

						// Tip spheres
						const sGeo = new THREE.SphereGeometry(0.11, 16, 16);
						const sA = new THREE.Mesh(
							sGeo,
							new THREE.MeshStandardMaterial({ color: palette.math })
						);
						sA.position.copy(vA);
						dynamicGroup.add(sA);
						const sB = new THREE.Mesh(
							sGeo.clone(),
							new THREE.MeshStandardMaterial({ color: palette.bio })
						);
						sB.position.copy(vB);
						dynamicGroup.add(sB);

						// Cross product (scaled gently if huge)
						const cScale = lenCross > 5 ? 5 / lenCross : 1;
						if (showCross && lenCross > 1e-4) {
							const arrowC = makeArrowMesh(
								cross.x * cScale,
								cross.y * cScale,
								cross.z * cScale,
								palette.accent
							);
							if (arrowC) dynamicGroup.add(arrowC);
						}

						// Parallelogram spanned by a and b
						if (showParallelogram && lenCross > 1e-4) {
							const pGeo = new THREE.BufferGeometry();
							const vAB = vA.clone().add(vB);
							const verts = new Float32Array([
								0,
								0,
								0,
								vA.x,
								vA.y,
								vA.z,
								vAB.x,
								vAB.y,
								vAB.z,
								0,
								0,
								0,
								vAB.x,
								vAB.y,
								vAB.z,
								vB.x,
								vB.y,
								vB.z
							]);
							pGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
							pGeo.computeVertexNormals();
							const pMat = new THREE.MeshBasicMaterial({
								color: palette.math,
								transparent: true,
								opacity: 0.2,
								side: THREE.DoubleSide
							});
							dynamicGroup.add(new THREE.Mesh(pGeo, pMat));
						}

						// Extended plane E through origin
						if (showPlane && lenCross > 1e-4) {
							const n = new THREE.Vector3(cross.x, cross.z, -cross.y).normalize();
							const u = new THREE.Vector3(ax, az, -ay);
							if (u.length() < 1e-4) u.set(1, 0, 0);
							u.normalize();
							const w = new THREE.Vector3().crossVectors(n, u).normalize();
							const s = 4.2;
							const c1 = u.clone().multiplyScalar(s).add(w.clone().multiplyScalar(s));
							const c2 = u.clone().multiplyScalar(-s).add(w.clone().multiplyScalar(s));
							const c3 = u.clone().multiplyScalar(-s).add(w.clone().multiplyScalar(-s));
							const c4 = u.clone().multiplyScalar(s).add(w.clone().multiplyScalar(-s));
							const plGeo = new THREE.BufferGeometry();
							plGeo.setAttribute(
								'position',
								new THREE.BufferAttribute(
									new Float32Array([
										c1.x,
										c1.y,
										c1.z,
										c2.x,
										c2.y,
										c2.z,
										c3.x,
										c3.y,
										c3.z,
										c1.x,
										c1.y,
										c1.z,
										c3.x,
										c3.y,
										c3.z,
										c4.x,
										c4.y,
										c4.z
									]),
									3
								)
							);
							const plMat = new THREE.MeshBasicMaterial({
								color: palette.accent,
								transparent: true,
								opacity: 0.08,
								side: THREE.DoubleSide,
								depthWrite: false
							});
							dynamicGroup.add(new THREE.Mesh(plGeo, plMat));
						}

						renderer.render(scene, camera);
					};

					redraw();

					let rafId = 0;
					const tick = () => {
						if (disposed) return;
						rafId = requestAnimationFrame(tick);
						controls.update();
						renderer.render(scene, camera);
					};
					rafId = requestAnimationFrame(tick);

					const ro = new ResizeObserver(() => {
						if (!stageEl || disposed) return;
						const w = Math.max(240, stageEl.clientWidth);
						const h = Math.max(280, stageEl.clientHeight);
						camera.aspect = w / h;
						camera.updateProjectionMatrix();
						renderer.setSize(w, h);
					});
					ro.observe(stageEl);

					cleanupRenderer = () => {
						disposed = true;
						cancelAnimationFrame(rafId);
						ro.disconnect();
						controls.dispose();
						disposeGroup(dynamicGroup);
						gridHelper.geometry.dispose();
						(gridHelper.material as import('three').Material).dispose();
						renderer.dispose();
					};
				})
				.catch(() => {
					mode = 'fallback';
					startFallback();
				});
		} else {
			startFallback();
		}

		function startFallback() {
			const orbit: OrbitState = { yaw: 0.72, pitch: 0.42, distance: 10.5 };
			const drawFallback = () => {
				if (!canvas2dEl || !stageEl) return;
				const w = Math.max(260, stageEl.clientWidth);
				const h = Math.max(280, stageEl.clientHeight);
				const ctx = setupHiDPICanvas(canvas2dEl, w, h);
				if (!ctx) return;

				ctx.fillStyle = palette.bg;
				ctx.fillRect(0, 0, w, h);

				const toThree = (x: number, y: number, z: number) => ({ x, y: z, z: -y });
				const p = (x: number, y: number, z: number) =>
					projectPoint(toThree(x, y, z), orbit, w, h, Math.min(w, h) * 1.15);

				// Reference grid on z=0 plane
				ctx.strokeStyle = palette.border;
				ctx.lineWidth = 0.8;
				for (let i = -4; i <= 4; i++) {
					const a1 = p(i, -4, 0),
						a2 = p(i, 4, 0);
					ctx.beginPath();
					ctx.moveTo(a1.sx, a1.sy);
					ctx.lineTo(a2.sx, a2.sy);
					ctx.stroke();
					const b1 = p(-4, i, 0),
						b2 = p(4, i, 0);
					ctx.beginPath();
					ctx.moveTo(b1.sx, b1.sy);
					ctx.lineTo(b2.sx, b2.sy);
					ctx.stroke();
				}

				// Plane E
				if (showPlane && lenCross > 1e-4) {
					const uLen = lenA > 1e-4 ? lenA : 1;
					const ux = ax / uLen,
						uy = ay / uLen,
						uz = az / uLen;
					const nx = cross.x / lenCross,
						ny = cross.y / lenCross,
						nz = cross.z / lenCross;
					const wx = ny * uz - nz * uy,
						wy = nz * ux - nx * uz,
						wz = nx * uy - ny * ux;
					const s = 3.8;
					const pts = [
						p(ux * s + wx * s, uy * s + wy * s, uz * s + wz * s),
						p(-ux * s + wx * s, -uy * s + wy * s, -uz * s + wz * s),
						p(-ux * s - wx * s, -uy * s - wy * s, -uz * s - wz * s),
						p(ux * s - wx * s, uy * s - wy * s, uz * s - wz * s)
					];
					ctx.fillStyle = palette.accent + '18';
					ctx.strokeStyle = palette.accent + '55';
					ctx.lineWidth = 1;
					ctx.beginPath();
					ctx.moveTo(pts[0].sx, pts[0].sy);
					pts.slice(1).forEach((pt) => ctx.lineTo(pt.sx, pt.sy));
					ctx.closePath();
					ctx.fill();
					ctx.stroke();
				}

				// Parallelogram
				if (showParallelogram && lenCross > 1e-4) {
					const o = p(0, 0, 0);
					const pa = p(ax, ay, az);
					const pab = p(ax + bx, ay + by, az + bz);
					const pb = p(bx, by, bz);
					ctx.fillStyle = palette.math + '2E';
					ctx.strokeStyle = palette.math + '99';
					ctx.lineWidth = 1;
					ctx.beginPath();
					ctx.moveTo(o.sx, o.sy);
					ctx.lineTo(pa.sx, pa.sy);
					ctx.lineTo(pab.sx, pab.sy);
					ctx.lineTo(pb.sx, pb.sy);
					ctx.closePath();
					ctx.fill();
					ctx.stroke();
				}

				// Axes
				const o = p(0, 0, 0);
				drawArrow2D(ctx, o.sx, o.sy, p(4.2, 0, 0).sx, p(4.2, 0, 0).sy, palette.fgMuted, 1, 'x');
				drawArrow2D(ctx, o.sx, o.sy, p(0, 4.2, 0).sx, p(0, 4.2, 0).sy, palette.fgMuted, 1, 'y');
				drawArrow2D(ctx, o.sx, o.sy, p(0, 0, 4.2).sx, p(0, 0, 4.2).sy, palette.fgMuted, 1, 'z');

				// Vectors a, b, a×b
				const pa = p(ax, ay, az);
				const pb = p(bx, by, bz);
				drawArrow2D(ctx, o.sx, o.sy, pa.sx, pa.sy, palette.math, 2.8, 'a', palette.bg);
				drawArrow2D(ctx, o.sx, o.sy, pb.sx, pb.sy, palette.bio, 2.8, 'b', palette.bg);
				if (showCross && lenCross > 1e-4) {
					const cScale = lenCross > 4.5 ? 4.5 / lenCross : 1;
					const pc = p(cross.x * cScale, cross.y * cScale, cross.z * cScale);
					drawArrow2D(ctx, o.sx, o.sy, pc.sx, pc.sy, palette.accent, 2.8, 'a×b', palette.bg);
				}

				ctx.fillStyle = palette.fg;
				ctx.beginPath();
				ctx.arc(o.sx, o.sy, 3.5, 0, Math.PI * 2);
				ctx.fill();
			};

			redraw = drawFallback;
			drawFallback();
			const unbind = canvas2dEl
				? attachOrbitDrag(canvas2dEl, orbit, drawFallback, 5, 18)
				: () => {};
			const ro = new ResizeObserver(drawFallback);
			if (stageEl) ro.observe(stageEl);

			cleanupRenderer = () => {
				unbind();
				ro.disconnect();
			};
		}

		// Sync effect hook via local closure
		syncRedraw = () => redraw();

		return () => {
			stopTheme();
			cleanupRenderer();
		};
	});

	let syncRedraw = () => {};

	$effect(() => {
		// Subscribe to all reactive lab parameters
		void ax;
		void ay;
		void az;
		void bx;
		void by;
		void bz;
		void showCross;
		void showPlane;
		void showParallelogram;
		void renderTrigger;
		syncRedraw();
	});
</script>

<div class="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_288px]">
	<div
		class="relative min-h-[320px] overflow-hidden border-y border-border bg-bg sm:min-h-[400px] md:rounded-[var(--radius-sm)] md:border"
	>
		<div
			bind:this={stageEl}
			class="h-[320px] w-full cursor-grab touch-none active:cursor-grabbing sm:h-[400px]"
		>
			<canvas bind:this={webglCanvasEl} class="block h-full w-full" class:hidden={mode !== 'webgl'}
			></canvas>
			<canvas bind:this={canvas2dEl} class="block h-full w-full" class:hidden={mode !== 'fallback'}
			></canvas>
		</div>
		<div
			class="pointer-events-none absolute top-2.5 left-2.5 flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-border bg-surface-elevated/95 px-2 py-0.5 font-mono text-[11px] text-fg-secondary"
		>
			<span>{mode === 'webgl' ? 'WebGL 3D' : 'Interaktive 2D-Projektion'}</span>
			<span>· Ziehen zum Drehen</span>
		</div>
		<div
			class="pointer-events-none absolute bottom-2.5 left-2.5 flex flex-wrap gap-3 rounded-[var(--radius-sm)] border border-border bg-surface-elevated/95 px-2 py-1 font-mono text-[11px]"
		>
			<span class="flex items-center gap-1">
				<span class="inline-block h-0.5 w-2.5 bg-[var(--subject-math)]"></span> a
			</span>
			<span class="flex items-center gap-1">
				<span class="inline-block h-0.5 w-2.5 bg-[var(--subject-bio)]"></span> b
			</span>
			{#if showCross}
				<span class="flex items-center gap-1">
					<span class="inline-block h-0.5 w-2.5 bg-accent"></span> a × b
				</span>
			{/if}
		</div>
	</div>

	<div class="flex flex-col gap-3">
		<div class="space-y-2.5 rounded-[var(--radius-sm)] border border-border bg-surface p-3">
			<div class="flex items-center justify-between">
				<span class="text-xs font-semibold text-fg">Vektor a</span>
				<button
					type="button"
					class="btn btn-ghost !min-h-[28px] !px-2 !py-0.5 text-xs"
					onclick={resetVectors}
					aria-label="Zurücksetzen"
				>
					<RotateCcw class="h-3.5 w-3.5" strokeWidth={1.6} /> Reset
				</button>
			</div>
			{#each [{ id: 'ax', sym: 'a', sub: 'x', get: () => ax, set: (v: number) => (ax = v) }, { id: 'ay', sym: 'a', sub: 'y', get: () => ay, set: (v: number) => (ay = v) }, { id: 'az', sym: 'a', sub: 'z', get: () => az, set: (v: number) => (az = v) }] as ctrl (ctrl.id)}
				<label class="grid grid-cols-[26px_1fr_38px] items-center gap-2 text-xs">
					<span class="font-mono text-fg-secondary">{ctrl.sym}<sub>{ctrl.sub}</sub></span>
					<input
						type="range"
						min="-3.5"
						max="3.5"
						step="0.5"
						value={ctrl.get()}
						oninput={(e) => ctrl.set(Number((e.currentTarget as HTMLInputElement).value))}
						class="accent-[var(--subject-math)]"
					/>
					<span class="text-right font-mono text-fg tabular-nums">{fmt(ctrl.get(), 1)}</span>
				</label>
			{/each}
		</div>

		<div class="space-y-2.5 rounded-[var(--radius-sm)] border border-border bg-surface p-3">
			<span class="block text-xs font-semibold text-fg">Vektor b</span>
			{#each [{ id: 'bx', sym: 'b', sub: 'x', get: () => bx, set: (v: number) => (bx = v) }, { id: 'by', sym: 'b', sub: 'y', get: () => by, set: (v: number) => (by = v) }, { id: 'bz', sym: 'b', sub: 'z', get: () => bz, set: (v: number) => (bz = v) }] as ctrl (ctrl.id)}
				<label class="grid grid-cols-[26px_1fr_38px] items-center gap-2 text-xs">
					<span class="font-mono text-fg-secondary">{ctrl.sym}<sub>{ctrl.sub}</sub></span>
					<input
						type="range"
						min="-3.5"
						max="3.5"
						step="0.5"
						value={ctrl.get()}
						oninput={(e) => ctrl.set(Number((e.currentTarget as HTMLInputElement).value))}
						class="accent-[var(--subject-bio)]"
					/>
					<span class="text-right font-mono text-fg tabular-nums">{fmt(ctrl.get(), 1)}</span>
				</label>
			{/each}
		</div>

		<div
			class="flex flex-col gap-1.5 rounded-[var(--radius-sm)] border border-border bg-surface p-3 text-xs"
		>
			<label class="flex cursor-pointer items-center gap-2">
				<input type="checkbox" bind:checked={showCross} class="accent-[var(--accent)]" />
				<span>Kreuzprodukt a × b anzeigen</span>
			</label>
			<label class="flex cursor-pointer items-center gap-2">
				<input
					type="checkbox"
					bind:checked={showParallelogram}
					class="accent-[var(--subject-math)]"
				/>
				<span>Parallelogramm (Fläche = |a × b|)</span>
			</label>
			<label class="flex cursor-pointer items-center gap-2">
				<input type="checkbox" bind:checked={showPlane} class="accent-[var(--accent)]" />
				<span>Aufgespannte Ebene E</span>
			</label>
		</div>

		<div
			class="space-y-1 rounded-[var(--radius-sm)] border border-border bg-surface-sunken p-3 font-mono text-xs tabular-nums"
		>
			<div class="flex justify-between">
				<span class="text-fg-secondary">|a| / |b|</span><span>{fmt(lenA)} / {fmt(lenB)}</span>
			</div>
			<div class="flex justify-between">
				<span class="text-fg-secondary">a · b</span><span>{fmt(dot)}</span>
			</div>
			<div class="flex justify-between">
				<span class="text-fg-secondary">∠(a, b)</span><span>{fmt(angleDeg, 1)}°</span>
			</div>
			<div class="flex justify-between">
				<span class="text-fg-secondary">a × b</span><span>
					({fmt(cross.x, 1)}, {fmt(cross.y, 1)}, {fmt(cross.z, 1)})
				</span>
			</div>
			<div class="mt-1 flex justify-between border-t border-border pt-1">
				<span class="text-fg-secondary">Fläche |a × b|</span><span
					class="font-semibold text-accent"
				>
					{fmt(lenCross)}
				</span>
			</div>
		</div>
	</div>
</div>
