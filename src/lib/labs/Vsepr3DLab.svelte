<script lang="ts">
	import { onMount } from 'svelte';
	import {
		detectWebGLSupport,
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

	interface MoleculeDef {
		id: string;
		formula: string;
		name: string;
		geometry: string;
		axNotation: string;
		angle: string;
		polar: boolean;
		dipoleNote: string;
		centerEl: string;
		centerColor: string;
		bonds: Array<{ el: string; color: string; r: number; pos: Vec3 }>;
		lonePairs: Vec3[];
		dipole: Vec3 | null;
	}

	const MOLECULES: MoleculeDef[] = [
		{
			id: 'ch4',
			formula: 'CH₄',
			name: 'Methan',
			geometry: 'Tetraedrisch',
			axNotation: 'AX₄',
			angle: '109.5°',
			polar: false,
			dipoleNote: 'Symmetrisch — Einzeldipole heben sich auf (unpolar).',
			centerEl: 'C',
			centerColor: '#4A4640',
			bonds: [
				{ el: 'H', color: '#E8E4DC', r: 0.28, pos: { x: 1.0, y: 1.0, z: 1.0 } },
				{ el: 'H', color: '#E8E4DC', r: 0.28, pos: { x: -1.0, y: -1.0, z: 1.0 } },
				{ el: 'H', color: '#E8E4DC', r: 0.28, pos: { x: -1.0, y: 1.0, z: -1.0 } },
				{ el: 'H', color: '#E8E4DC', r: 0.28, pos: { x: 1.0, y: -1.0, z: -1.0 } }
			],
			lonePairs: [],
			dipole: null
		},
		{
			id: 'h2o',
			formula: 'H₂O',
			name: 'Wasser',
			geometry: 'Gewinkelt',
			axNotation: 'AX₂E₂',
			angle: '104.5°',
			polar: true,
			dipoleNote:
				'Stark polar: 2 freie Elektronenpaare am O-Atom drücken den H–O–H-Winkel zusammen.',
			centerEl: 'O',
			centerColor: '#C23B22',
			bonds: [
				{ el: 'H', color: '#E8E4DC', r: 0.28, pos: { x: 1.25, y: -0.96, z: 0 } },
				{ el: 'H', color: '#E8E4DC', r: 0.28, pos: { x: -1.25, y: -0.96, z: 0 } }
			],
			lonePairs: [
				{ x: 0, y: 0.95, z: 1.05 },
				{ x: 0, y: 0.95, z: -1.05 }
			],
			dipole: { x: 0, y: 1.85, z: 0 }
		},
		{
			id: 'nh3',
			formula: 'NH₃',
			name: 'Ammoniak',
			geometry: 'Trigonal-pyramidal',
			axNotation: 'AX₃E',
			angle: '107°',
			polar: true,
			dipoleNote: 'Polar: 1 freies Elektronenpaar am N-Atom erzeugt eine Pyramidenform.',
			centerEl: 'N',
			centerColor: '#2E527D',
			bonds: [
				{ el: 'H', color: '#E8E4DC', r: 0.28, pos: { x: 1.48, y: -0.58, z: 0 } },
				{ el: 'H', color: '#E8E4DC', r: 0.28, pos: { x: -0.74, y: -0.58, z: 1.28 } },
				{ el: 'H', color: '#E8E4DC', r: 0.28, pos: { x: -0.74, y: -0.58, z: -1.28 } }
			],
			lonePairs: [{ x: 0, y: 1.38, z: 0 }],
			dipole: { x: 0, y: 1.8, z: 0 }
		},
		{
			id: 'co2',
			formula: 'CO₂',
			name: 'Kohlenstoffdioxid',
			geometry: 'Linear',
			axNotation: 'AX₂',
			angle: '180°',
			polar: false,
			dipoleNote: 'Polare C=O-Bindungen, aber lineares Molekül → Gesamtdipol = 0 (unpolar).',
			centerEl: 'C',
			centerColor: '#4A4640',
			bonds: [
				{ el: 'O', color: '#C23B22', r: 0.42, pos: { x: 1.75, y: 0, z: 0 } },
				{ el: 'O', color: '#C23B22', r: 0.42, pos: { x: -1.75, y: 0, z: 0 } }
			],
			lonePairs: [],
			dipole: null
		},
		{
			id: 'bf3',
			formula: 'BF₃',
			name: 'Bortrifluorid',
			geometry: 'Trigonal-planar',
			axNotation: 'AX₃',
			angle: '120°',
			polar: false,
			dipoleNote: 'Ebenes, symmetrisches Molekül → Gesamtdipol = 0 (unpolar).',
			centerEl: 'B',
			centerColor: '#8F5A2B',
			bonds: [
				{ el: 'F', color: '#2F6E4E', r: 0.38, pos: { x: 1.65, y: 0, z: 0 } },
				{ el: 'F', color: '#2F6E4E', r: 0.38, pos: { x: -0.825, y: 0, z: 1.43 } },
				{ el: 'F', color: '#2F6E4E', r: 0.38, pos: { x: -0.825, y: 0, z: -1.43 } }
			],
			lonePairs: [],
			dipole: null
		},
		{
			id: 'sf6',
			formula: 'SF₆',
			name: 'Schwefelhexafluorid',
			geometry: 'Oktaedrisch',
			axNotation: 'AX₆',
			angle: '90° / 180°',
			polar: false,
			dipoleNote: 'Hochsymmetrisches Oktaeder (6 Bindungspaare) → unpolar.',
			centerEl: 'S',
			centerColor: '#B58A28',
			bonds: [
				{ el: 'F', color: '#2F6E4E', r: 0.36, pos: { x: 1.65, y: 0, z: 0 } },
				{ el: 'F', color: '#2F6E4E', r: 0.36, pos: { x: -1.65, y: 0, z: 0 } },
				{ el: 'F', color: '#2F6E4E', r: 0.36, pos: { x: 0, y: 1.65, z: 0 } },
				{ el: 'F', color: '#2F6E4E', r: 0.36, pos: { x: 0, y: -1.65, z: 0 } },
				{ el: 'F', color: '#2F6E4E', r: 0.36, pos: { x: 0, y: 0, z: 1.65 } },
				{ el: 'F', color: '#2F6E4E', r: 0.36, pos: { x: 0, y: 0, z: -1.65 } }
			],
			lonePairs: [],
			dipole: null
		}
	];

	let selectedId = $state('h2o');
	let showLonePairs = $state(true);
	let showDipole = $state(true);
	const mol = $derived(MOLECULES.find((m) => m.id === selectedId) ?? MOLECULES[0]);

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
					const h = Math.max(280, stageEl.clientHeight);
					const scene = new THREE.Scene();
					const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);
					camera.position.set(0.8, 1.8, 5.4);

					const renderer = new THREE.WebGLRenderer({
						canvas: webglCanvasEl,
						antialias: true,
						alpha: true
					});
					renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
					renderer.setSize(w, h);

					const controls = new OrbitControls(camera, renderer.domElement);
					controls.enableDamping = true;
					controls.minDistance = 2.8;
					controls.maxDistance = 12;

					scene.add(new THREE.AmbientLight(0xffffff, 0.72));
					const key = new THREE.DirectionalLight(0xffffff, 0.85);
					key.position.set(5, 7, 6);
					scene.add(key);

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

						// Central atom
						const centerMesh = new THREE.Mesh(
							new THREE.SphereGeometry(0.46, 32, 32),
							new THREE.MeshStandardMaterial({ color: mol.centerColor, roughness: 0.35 })
						);
						group.add(centerMesh);

						// Bonds & ligand atoms
						for (const bond of mol.bonds) {
							const target = new THREE.Vector3(bond.pos.x, bond.pos.y, bond.pos.z);
							const len = target.length();
							const cyl = new THREE.Mesh(
								new THREE.CylinderGeometry(0.085, 0.085, len, 16),
								new THREE.MeshStandardMaterial({ color: palette.borderStrong, roughness: 0.45 })
							);
							cyl.position.copy(target.clone().multiplyScalar(0.5));
							cyl.quaternion.setFromUnitVectors(
								new THREE.Vector3(0, 1, 0),
								target.clone().normalize()
							);
							group.add(cyl);

							const atom = new THREE.Mesh(
								new THREE.SphereGeometry(bond.r, 28, 28),
								new THREE.MeshStandardMaterial({ color: bond.color, roughness: 0.35 })
							);
							atom.position.copy(target);
							group.add(atom);
						}

						// Lone pairs as subtle translucent double lobes
						if (showLonePairs) {
							for (const lp of mol.lonePairs) {
								const dir = new THREE.Vector3(lp.x, lp.y, lp.z);
								const lobe = new THREE.Mesh(
									new THREE.SphereGeometry(0.38, 20, 20),
									new THREE.MeshStandardMaterial({
										color: palette.chem,
										transparent: true,
										opacity: 0.32,
										roughness: 0.6
									})
								);
								lobe.scale.set(0.85, 1.35, 0.85);
								lobe.position.copy(dir.clone().multiplyScalar(0.95));
								lobe.quaternion.setFromUnitVectors(
									new THREE.Vector3(0, 1, 0),
									dir.clone().normalize()
								);
								group.add(lobe);
							}
						}

						// Net dipole arrow
						if (showDipole && mol.dipole) {
							const dv = new THREE.Vector3(mol.dipole.x, mol.dipole.y, mol.dipole.z);
							const arrow = new THREE.ArrowHelper(
								dv.clone().normalize(),
								new THREE.Vector3(0, -0.35, 0),
								dv.length(),
								new THREE.Color(palette.accent).getHex(),
								0.38,
								0.18
							);
							group.add(arrow);
						}
					};

					redraw();

					let rafId = 0;
					const tick = () => {
						if (disposed) return;
						rafId = requestAnimationFrame(tick);
						group.rotation.y += 0.0025;
						controls.update();
						renderer.render(scene, camera);
					};
					rafId = requestAnimationFrame(tick);

					const ro = new ResizeObserver(() => {
						if (!stageEl || disposed) return;
						const nw = Math.max(240, stageEl.clientWidth);
						const nh = Math.max(280, stageEl.clientHeight);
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
			const orbit: OrbitState = { yaw: 0.45, pitch: 0.25, distance: 6.2 };
			const draw = () => {
				if (!canvas2dEl || !stageEl) return;
				const w = Math.max(260, stageEl.clientWidth);
				const h = Math.max(280, stageEl.clientHeight);
				const ctx = setupHiDPICanvas(canvas2dEl, w, h);
				if (!ctx) return;

				ctx.fillStyle = palette.bg;
				ctx.fillRect(0, 0, w, h);

				const fov = Math.min(w, h) * 1.15;
				const origin = projectPoint({ x: 0, y: 0, z: 0 }, orbit, w, h, fov);

				type DrawItem = { depth: number; run: () => void };
				const queue: DrawItem[] = [];

				// Center atom
				queue.push({
					depth: origin.depth,
					run: () => {
						const r = 0.46 * origin.scale;
						ctx.fillStyle = mol.centerColor;
						ctx.strokeStyle = palette.fg;
						ctx.lineWidth = 1.5;
						ctx.beginPath();
						ctx.arc(origin.sx, origin.sy, r, 0, Math.PI * 2);
						ctx.fill();
						ctx.stroke();
						ctx.fillStyle = '#faf8f3';
						ctx.font = '600 13px "IBM Plex Sans", sans-serif';
						ctx.textAlign = 'center';
						ctx.textBaseline = 'middle';
						ctx.fillText(mol.centerEl, origin.sx, origin.sy);
					}
				});

				// Bonds & atoms
				for (const bond of mol.bonds) {
					const pt = projectPoint(bond.pos, orbit, w, h, fov);
					queue.push({
						depth: (origin.depth + pt.depth) * 0.5 - 0.1,
						run: () => {
							ctx.strokeStyle = palette.borderStrong;
							ctx.lineWidth = 6;
							ctx.lineCap = 'round';
							ctx.beginPath();
							ctx.moveTo(origin.sx, origin.sy);
							ctx.lineTo(pt.sx, pt.sy);
							ctx.stroke();
						}
					});
					queue.push({
						depth: pt.depth,
						run: () => {
							const r = bond.r * pt.scale;
							ctx.fillStyle = bond.color;
							ctx.strokeStyle = palette.fg;
							ctx.lineWidth = 1.2;
							ctx.beginPath();
							ctx.arc(pt.sx, pt.sy, r, 0, Math.PI * 2);
							ctx.fill();
							ctx.stroke();
							ctx.fillStyle = bond.el === 'H' ? '#1a1917' : '#faf8f3';
							ctx.font = '600 11px "IBM Plex Sans", sans-serif';
							ctx.textAlign = 'center';
							ctx.textBaseline = 'middle';
							ctx.fillText(bond.el, pt.sx, pt.sy);
						}
					});
				}

				if (showLonePairs) {
					for (const lp of mol.lonePairs) {
						const pt = projectPoint(lp, orbit, w, h, fov);
						queue.push({
							depth: pt.depth,
							run: () => {
								const r = 0.34 * pt.scale;
								ctx.fillStyle = palette.chem + '45';
								ctx.strokeStyle = palette.chem;
								ctx.lineWidth = 1.2;
								ctx.setLineDash([4, 3]);
								ctx.beginPath();
								ctx.arc(pt.sx, pt.sy, r, 0, Math.PI * 2);
								ctx.fill();
								ctx.stroke();
								ctx.setLineDash([]);
								ctx.fillStyle = palette.fg;
								ctx.beginPath();
								ctx.arc(pt.sx - 4, pt.sy, 2.2, 0, Math.PI * 2);
								ctx.arc(pt.sx + 4, pt.sy, 2.2, 0, Math.PI * 2);
								ctx.fill();
							}
						});
					}
				}

				queue.sort((a, b) => a.depth - b.depth);
				for (const item of queue) item.run();

				if (showDipole && mol.dipole) {
					const end = projectPoint(mol.dipole, orbit, w, h, fov);
					drawArrow2D(
						ctx,
						origin.sx,
						origin.sy + 14,
						end.sx,
						end.sy,
						palette.accent,
						2.8,
						'μ',
						palette.bg
					);
				}
			};
			redraw = draw;
			draw();
			const unbind = canvas2dEl ? attachOrbitDrag(canvas2dEl, orbit, draw, 3.6, 12) : () => {};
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
		void selectedId;
		void showLonePairs;
		void showDipole;
		syncRedraw();
	});
</script>

<div class="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
	<div
		class="relative min-h-[320px] overflow-hidden border-y border-border bg-bg sm:min-h-[390px] md:rounded-[var(--radius-sm)] md:border"
	>
		<div
			bind:this={stageEl}
			class="h-[320px] w-full cursor-grab touch-none active:cursor-grabbing sm:h-[390px]"
		>
			<canvas bind:this={webglCanvasEl} class="block h-full w-full" class:hidden={mode !== 'webgl'}
			></canvas>
			<canvas bind:this={canvas2dEl} class="block h-full w-full" class:hidden={mode !== 'fallback'}
			></canvas>
		</div>
		<div
			class="pointer-events-none absolute top-2.5 left-2.5 rounded-[var(--radius-sm)] border border-border bg-surface-elevated/95 px-2 py-0.5 font-mono text-[11px] text-fg-secondary"
		>
			{mode === 'webgl' ? 'WebGL 3D' : 'Interaktive 2D-Projektion'} · Ziehen zum Drehen
		</div>
	</div>

	<div class="flex flex-col gap-3">
		<div class="grid grid-cols-3 gap-1.5" role="group" aria-label="Molekül wählen">
			{#each MOLECULES as m (m.id)}
				<button
					type="button"
					class="btn !min-h-[38px] !px-2 font-mono text-xs"
					class:btn-primary={selectedId === m.id}
					class:btn-secondary={selectedId !== m.id}
					onclick={() => (selectedId = m.id)}
				>
					{m.formula}
				</button>
			{/each}
		</div>

		<div
			class="flex flex-col gap-1.5 rounded-[var(--radius-sm)] border border-border bg-surface p-3 text-xs"
		>
			<label class="flex cursor-pointer items-center gap-2">
				<input type="checkbox" bind:checked={showLonePairs} class="accent-[var(--subject-chem)]" />
				<span>Freie Elektronenpaare anzeigen</span>
			</label>
			<label class="flex cursor-pointer items-center gap-2">
				<input type="checkbox" bind:checked={showDipole} class="accent-[var(--accent)]" />
				<span>Gesamtdipol-Vektor μ</span>
			</label>
		</div>

		<div
			class="space-y-2 rounded-[var(--radius-sm)] border border-border bg-surface-sunken p-3 text-xs"
		>
			<div class="flex items-baseline justify-between border-b border-border pb-1.5">
				<span class="font-editorial text-lg font-semibold text-fg">{mol.formula} — {mol.name}</span>
				<span class="font-mono text-fg-secondary">{mol.axNotation}</span>
			</div>
			<div class="flex justify-between">
				<span class="text-fg-secondary">Raumstruktur</span><span class="font-medium text-fg">
					{mol.geometry}
				</span>
			</div>
			<div class="flex justify-between">
				<span class="text-fg-secondary">Bindungswinkel</span><span
					class="font-mono text-fg tabular-nums"
				>
					{mol.angle}
				</span>
			</div>
			<div class="flex justify-between">
				<span class="text-fg-secondary">Polarität</span>
				<span class="font-medium" class:text-accent={mol.polar} class:text-success={!mol.polar}>
					{mol.polar ? 'Polar (Dipol)' : 'Unpolar'}
				</span>
			</div>
			<p class="m-0 border-t border-border pt-1 leading-relaxed text-fg-secondary">
				{mol.dipoleNote}
			</p>
		</div>
	</div>
</div>
