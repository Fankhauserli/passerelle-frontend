<script lang="ts">
	import { onMount } from 'svelte';
	import {
		detectWebGLSupport,
		fmt,
		getThemePalette,
		observeThemeChange,
		setupHiDPICanvas
	} from './lab-utils';
	import {
		attachOrbitDrag,
		drawArrow2D,
		projectPoint,
		type OrbitState,
		type Vec3
	} from './Canvas3DFallback';
	import type { LabPalette } from './types';

	let chargeSign = $state<1 | -1>(1);
	let speed = $state(2.0);
	let pitchDeg = $state(22); // angle relative to plane perpendicular to B
	let bField = $state(1.2);

	const qMag = 1;
	const mass = 1;
	const vPerp = $derived(speed * Math.cos((pitchDeg * Math.PI) / 180));
	const vPar = $derived(speed * Math.sin((pitchDeg * Math.PI) / 180));
	const omega = $derived((chargeSign * qMag * bField) / mass);
	const radius = $derived(
		Math.abs(bField) < 0.05 ? 99 : (mass * vPerp) / (qMag * Math.abs(bField))
	);
	const forceMag = $derived(qMag * vPerp * Math.abs(bField));

	const trajectory = $derived.by(() => {
		const pts: Vec3[] = [];
		const steps = 160;
		const dt = 0.06;
		const rVis = Math.min(2.4, radius);
		const safeOmega = Math.abs(omega) < 0.05 ? 0.05 * chargeSign : omega;
		for (let i = 0; i < steps; i++) {
			const t = i * dt;
			const x = rVis * Math.sin(safeOmega * t);
			const z = rVis * (Math.cos(safeOmega * t) - 1) * -1;
			const y = (vPar * t - 2.2) * 0.65;
			pts.push({ x, y, z: z - rVis });
		}
		return pts;
	});

	let stageEl = $state<HTMLDivElement | null>(null);
	let webglCanvasEl = $state<HTMLCanvasElement | null>(null);
	let canvas2dEl = $state<HTMLCanvasElement | null>(null);
	let mode = $state<'webgl' | 'fallback'>('fallback');
	let syncRedraw = () => {};

	onMount(() => {
		if (!stageEl) return;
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
					const w = Math.max(260, stageEl.clientWidth);
					const h = Math.max(300, stageEl.clientHeight);
					const scene = new THREE.Scene();
					const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
					camera.position.set(5.4, 3.6, 6.8);

					const renderer = new THREE.WebGLRenderer({
						canvas: webglCanvasEl,
						antialias: true,
						alpha: true
					});
					renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
					renderer.setSize(w, h);

					const controls = new OrbitControls(camera, renderer.domElement);
					controls.enableDamping = true;
					controls.minDistance = 4;
					controls.maxDistance = 16;

					scene.add(new THREE.AmbientLight(0xffffff, 0.78));
					const dir = new THREE.DirectionalLight(0xffffff, 0.7);
					dir.position.set(6, 9, 8);
					scene.add(dir);

					const group = new THREE.Group();
					scene.add(group);

					const clearGroup = () => {
						while (group.children.length > 0) {
							const ch = group.children[0];
							group.remove(ch);
							if ('geometry' in ch && ch.geometry)
								(ch.geometry as import('three').BufferGeometry).dispose();
							if ('material' in ch && ch.material) {
								const m = ch.material;
								if (Array.isArray(m)) m.forEach((mm) => mm.dispose());
								else (m as import('three').Material).dispose();
							}
						}
					};

					redraw = () => {
						if (disposed) return;
						scene.background = new THREE.Color(palette.bg);
						clearGroup();

						// Homogeneous B-field arrows pointing +Y
						const bHex = new THREE.Color(palette.info).getHex();
						for (const gx of [-2.2, 0, 2.2]) {
							for (const gz of [-2.2, 0, 2.2]) {
								const bArrow = new THREE.ArrowHelper(
									new THREE.Vector3(0, 1, 0),
									new THREE.Vector3(gx, -2.2, gz),
									4.4,
									bHex,
									0.32,
									0.14
								);
								group.add(bArrow);
							}
						}

						// Helical trajectory line
						const pts = trajectory.map((p) => new THREE.Vector3(p.x, p.y, p.z));
						const tGeo = new THREE.BufferGeometry().setFromPoints(pts);
						const tMat = new THREE.LineBasicMaterial({ color: palette.phys });
						group.add(new THREE.Line(tGeo, tMat));

						// Particle at origin sample (start of path)
						const p0 = pts[10] ?? pts[0];
						const pNext = pts[11] ?? p0;
						const particle = new THREE.Mesh(
							new THREE.SphereGeometry(0.19, 20, 20),
							new THREE.MeshStandardMaterial({
								color: chargeSign > 0 ? palette.accent : palette.math
							})
						);
						particle.position.copy(p0);
						group.add(particle);

						const vDir = pNext.clone().sub(p0).normalize();
						group.add(
							new THREE.ArrowHelper(
								vDir,
								p0,
								1.35,
								new THREE.Color(palette.bio).getHex(),
								0.32,
								0.15
							)
						);

						// F = q(v × B) where B is (0, 1, 0)
						const fVec = vDir
							.clone()
							.cross(new THREE.Vector3(0, 1, 0))
							.multiplyScalar(chargeSign);
						if (fVec.length() > 0.05) {
							group.add(
								new THREE.ArrowHelper(
									fVec.normalize(),
									p0,
									1.35,
									new THREE.Color(palette.accent).getHex(),
									0.32,
									0.15
								)
							);
						}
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
						const nw = Math.max(240, stageEl.clientWidth);
						const nh = Math.max(300, stageEl.clientHeight);
						camera.aspect = nw / nh;
						camera.updateProjectionMatrix();
						renderer.setSize(nw, nh);
					});
					ro.observe(stageEl);

					cleanupRenderer = () => {
						disposed = true;
						cancelAnimationFrame(rafId);
						ro.disconnect();
						controls.dispose();
						clearGroup();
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
			const orbit: OrbitState = { yaw: 0.65, pitch: 0.35, distance: 8.8 };
			const draw = () => {
				if (!canvas2dEl || !stageEl) return;
				const w = Math.max(260, stageEl.clientWidth);
				const h = Math.max(300, stageEl.clientHeight);
				const ctx = setupHiDPICanvas(canvas2dEl, w, h);
				if (!ctx) return;

				ctx.fillStyle = palette.bg;
				ctx.fillRect(0, 0, w, h);
				const fov = Math.min(w, h) * 1.1;

				// B-field lines
				for (const gx of [-2.2, 0, 2.2]) {
					for (const gz of [-2.2, 0, 2.2]) {
						const a = projectPoint({ x: gx, y: -2.2, z: gz }, orbit, w, h, fov);
						const b = projectPoint({ x: gx, y: 2.2, z: gz }, orbit, w, h, fov);
						drawArrow2D(ctx, a.sx, a.sy, b.sx, b.sy, palette.info + '66', 1.1);
					}
				}

				// Trajectory helix
				ctx.strokeStyle = palette.phys;
				ctx.lineWidth = 2.4;
				ctx.beginPath();
				trajectory.forEach((pt, idx) => {
					const pr = projectPoint(pt, orbit, w, h, fov);
					if (idx === 0) ctx.moveTo(pr.sx, pr.sy);
					else ctx.lineTo(pr.sx, pr.sy);
				});
				ctx.stroke();

				// Sample particle + v, B, F vectors
				const p0 = trajectory[10] ?? trajectory[0];
				const p1 = trajectory[11] ?? p0;
				const s0 = projectPoint(p0, orbit, w, h, fov);
				const dx = p1.x - p0.x,
					dy = p1.y - p0.y,
					dz = p1.z - p0.z;
				const dLen = Math.hypot(dx, dy, dz) || 1;
				const vx = dx / dLen,
					vy = dy / dLen,
					vz = dz / dLen;
				const sv = projectPoint(
					{ x: p0.x + vx * 1.4, y: p0.y + vy * 1.4, z: p0.z + vz * 1.4 },
					orbit,
					w,
					h,
					fov
				);
				drawArrow2D(ctx, s0.sx, s0.sy, sv.sx, sv.sy, palette.bio, 2.6, 'v', palette.bg);

				const fx = -vz * chargeSign,
					fz = vx * chargeSign;
				const fLen = Math.hypot(fx, fz);
				if (fLen > 0.05) {
					const sf = projectPoint(
						{ x: p0.x + (fx / fLen) * 1.4, y: p0.y, z: p0.z + (fz / fLen) * 1.4 },
						orbit,
						w,
						h,
						fov
					);
					drawArrow2D(ctx, s0.sx, s0.sy, sf.sx, sf.sy, palette.accent, 2.6, 'F', palette.bg);
				}

				ctx.fillStyle = chargeSign > 0 ? palette.accent : palette.math;
				ctx.strokeStyle = palette.bg;
				ctx.lineWidth = 2;
				ctx.beginPath();
				ctx.arc(s0.sx, s0.sy, 7, 0, Math.PI * 2);
				ctx.fill();
				ctx.stroke();
			};
			redraw = draw;
			draw();
			const unbind = canvas2dEl ? attachOrbitDrag(canvas2dEl, orbit, draw, 4.5, 16) : () => {};
			const ro = new ResizeObserver(draw);
			if (stageEl) ro.observe(stageEl);
			cleanupRenderer = () => {
				unbind();
				ro.disconnect();
			};
		}

		syncRedraw = () => redraw();
		return () => {
			stopTheme();
			cleanupRenderer();
		};
	});

	$effect(() => {
		void chargeSign;
		void speed;
		void pitchDeg;
		void bField;
		syncRedraw();
	});
</script>

<div class="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_288px]">
	<div
		class="relative min-h-[340px] overflow-hidden border-y border-border bg-bg sm:min-h-[400px] md:rounded-[var(--radius-sm)] md:border"
	>
		<div
			bind:this={stageEl}
			class="h-[340px] w-full cursor-grab touch-none active:cursor-grabbing sm:h-[400px]"
		>
			<canvas bind:this={webglCanvasEl} class="block h-full w-full" class:hidden={mode !== 'webgl'}
			></canvas>
			<canvas bind:this={canvas2dEl} class="block h-full w-full" class:hidden={mode !== 'fallback'}
			></canvas>
		</div>
		<div
			class="pointer-events-none absolute top-2.5 left-2.5 rounded-[var(--radius-sm)] border border-border bg-surface-elevated/95 px-2 py-0.5 font-mono text-[11px] text-fg-secondary"
		>
			{mode === 'webgl' ? 'WebGL 3D' : 'Interaktive 2D-Projektion'} · F = q(v × B)
		</div>
		<div
			class="pointer-events-none absolute bottom-2.5 left-2.5 flex flex-wrap gap-3 rounded-[var(--radius-sm)] border border-border bg-surface-elevated/95 px-2 py-1 font-mono text-[11px]"
		>
			<span class="flex items-center gap-1">
				<span class="inline-block h-0.5 w-2.5 bg-info"></span> B-Feld
			</span>
			<span class="flex items-center gap-1">
				<span class="inline-block h-0.5 w-2.5 bg-[var(--subject-bio)]"></span> v
			</span>
			<span class="flex items-center gap-1">
				<span class="inline-block h-0.5 w-2.5 bg-accent"></span> F<sub>L</sub>
			</span>
		</div>
	</div>

	<div class="flex flex-col gap-3">
		<div class="grid grid-cols-2 gap-1.5" role="group" aria-label="Ladungsvorzeichen">
			<button
				type="button"
				class="btn !min-h-[38px] font-mono text-xs"
				class:btn-primary={chargeSign === 1}
				class:btn-secondary={chargeSign !== 1}
				onclick={() => (chargeSign = 1)}
			>
				+q (Proton)
			</button>
			<button
				type="button"
				class="btn !min-h-[38px] font-mono text-xs"
				class:btn-primary={chargeSign === -1}
				class:btn-secondary={chargeSign !== -1}
				onclick={() => (chargeSign = -1)}
			>
				−q (Elektron)
			</button>
		</div>

		<div class="space-y-3 rounded-[var(--radius-sm)] border border-border bg-surface p-3 text-xs">
			<label class="grid grid-cols-[1fr_48px] gap-1.5">
				<span class="text-fg-secondary">Geschwindigkeit v</span>
				<span class="text-right font-mono text-fg tabular-nums">{fmt(speed, 1)}</span>
				<input
					type="range"
					min="0.6"
					max="3.2"
					step="0.1"
					bind:value={speed}
					class="col-span-2 accent-[var(--subject-bio)]"
				/>
			</label>
			<label class="grid grid-cols-[1fr_48px] gap-1.5">
				<span class="text-fg-secondary">Magnetfeldstärke B</span>
				<span class="text-right font-mono text-fg tabular-nums">{fmt(bField, 1)} T</span>
				<input
					type="range"
					min="0.4"
					max="2.5"
					step="0.1"
					bind:value={bField}
					class="col-span-2 accent-[var(--info)]"
				/>
			</label>
			<label class="grid grid-cols-[1fr_48px] gap-1.5">
				<span class="text-fg-secondary">Steigungswinkel α (v zu ⊥B)</span>
				<span class="text-right font-mono text-fg tabular-nums">{pitchDeg}°</span>
				<input
					type="range"
					min="0"
					max="60"
					step="2"
					bind:value={pitchDeg}
					class="col-span-2 accent-[var(--accent)]"
				/>
			</label>
		</div>

		<div
			class="space-y-1 rounded-[var(--radius-sm)] border border-border bg-surface-sunken p-3 font-mono text-xs tabular-nums"
		>
			<div class="flex justify-between">
				<span class="text-fg-secondary">v⊥ / v∥</span><span>{fmt(vPerp)} / {fmt(vPar)}</span>
			</div>
			<div class="flex justify-between">
				<span class="text-fg-secondary">Lorentzkraft |F<sub>L</sub>|</span><span
					class="font-semibold text-accent"
				>
					{fmt(forceMag)}
				</span>
			</div>
			<div class="flex justify-between">
				<span class="text-fg-secondary">Bahnradius r</span><span>{fmt(radius)}</span>
			</div>
			<div class="mt-1 flex justify-between border-t border-border pt-1">
				<span class="text-fg-secondary">Bahnform</span><span class="font-sans font-medium">
					{pitchDeg === 0 ? 'Kreisbahn' : 'Schraubenlinie'}
				</span>
			</div>
		</div>
	</div>
</div>
