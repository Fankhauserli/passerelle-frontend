<script lang="ts">
	import { onMount } from 'svelte';
	import { Pause, Play } from '@lucide/svelte';
	import {
		detectWebGLSupport,
		getThemePalette,
		observeThemeChange,
		prefersReducedMotion,
		setupHiDPICanvas
	} from './lab-utils';
	import { attachOrbitDrag, projectPoint, type OrbitState, type Vec3 } from './Canvas3DFallback';
	import type { LabPalette } from './types';

	interface RegionMarker {
		id: string;
		label: string;
		badge: string;
		lat: number;
		lon: number;
		color: string;
		summary: string;
		keyFacts: string[];
	}

	const MARKERS: RegionMarker[] = [
		{
			id: 'china',
			label: 'China',
			badge: 'Fokus 2027',
			lat: 35.0,
			lon: 104.0,
			color: '#C23B22',
			summary: 'Offizielles Schwerpunktthema Regionalgeografie der Passerelle Sommersession 2027.',
			keyFacts: [
				'Ost-West-Disparität: Küstenmegastädte vs. Binnenland & Tibet-Hochland',
				'Monsunklima (Sommerregen im Südosten), Lössplateau & Drei-Schluchten-Staudamm',
				'Wirtschaftswandel («Neue Seidenstrasse»), Demografie (Alterung) & Energiewende'
			]
		},
		{
			id: 'usa',
			label: 'USA',
			badge: 'Vergleichsraum',
			lat: 39.5,
			lon: -98.0,
			color: '#2E527D',
			summary: 'Vergleichsregion für globale Wirtschafts-, Ressourcen- und Klimadynamik.',
			keyFacts: [
				'Sunbelt vs. Rustbelt, Agribusiness (Great Plains) & Silicon Valley',
				'San-Andreas-Transformstörung (Kalifornien) & Yellowstone-Hotspot',
				'Tornados (Tornado Alley), Hurrikan-Entstehung im Golf von Mexiko'
			]
		},
		{
			id: 'ch',
			label: 'Schweiz',
			badge: 'Heimatbezug',
			lat: 46.8,
			lon: 8.2,
			color: '#2F6E4E',
			summary: 'Alpenraum, Wasserschloss Europas, Raumplanung und Transitachsen.',
			keyFacts: [
				'Alpenfaltung: Kollision Eurasische & Afrikanische Platte (Konvergenz)',
				'Gotthard-Basistunnel, Zersiedelung im Mittelland & Gletscherrückgang',
				'Westwindzone, Nordstau / Föhn-Effekt in den Alpen'
			]
		}
	];

	function latLonToVec3(lat: number, lon: number, r: number): Vec3 {
		const phi = ((90 - lat) * Math.PI) / 180;
		const theta = ((lon + 180) * Math.PI) / 180;
		return {
			x: -r * Math.sin(phi) * Math.cos(theta),
			y: r * Math.cos(phi),
			z: r * Math.sin(phi) * Math.sin(theta)
		};
	}

	// Simplified tectonic plate boundary polylines [lat, lon]
	const PLATE_BOUNDARIES: Array<Array<[number, number]>> = [
		// Pacific Ring of Fire (East Asia & Americas)
		[
			[-50, 175],
			[-20, 178],
			[0, 145],
			[22, 122],
			[35, 142],
			[52, 160],
			[58, -155],
			[40, -124],
			[18, -104],
			[-15, -75],
			[-48, -74]
		],
		// Mid-Atlantic Ridge
		[
			[65, -18],
			[45, -28],
			[20, -45],
			[0, -24],
			[-25, -14],
			[-52, -10]
		],
		// Alpine-Himalayan Collision Belt
		[
			[36, -6],
			[46, 8],
			[42, 22],
			[38, 42],
			[30, 68],
			[29, 86],
			[24, 98],
			[5, 102],
			[-8, 118]
		]
	];

	let selectedId = $state('china');
	let showPlates = $state(true);
	let showWinds = $state(true);
	let autoSpin = $state(!prefersReducedMotion());

	const activeMarker = $derived(MARKERS.find((m) => m.id === selectedId) ?? MARKERS[0]);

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
					const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);
					camera.position.set(1.2, 2.2, 6.2);

					const renderer = new THREE.WebGLRenderer({
						canvas: webglCanvasEl,
						antialias: true,
						alpha: true
					});
					renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
					renderer.setSize(w, h);

					const controls = new OrbitControls(camera, renderer.domElement);
					controls.enableDamping = true;
					controls.minDistance = 3.2;
					controls.maxDistance = 12;

					scene.add(new THREE.AmbientLight(0xffffff, 0.8));
					const dir = new THREE.DirectionalLight(0xffffff, 0.7);
					dir.position.set(6, 5, 6);
					scene.add(dir);

					const group = new THREE.Group();
					// Rotate initially to show Eurasia / China
					group.rotation.y = 0.6;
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

						const R = 2.0;
						const sphere = new THREE.Mesh(
							new THREE.SphereGeometry(R, 42, 32),
							new THREE.MeshStandardMaterial({
								color: palette.isDark ? '#1e2c30' : '#dce7e6',
								roughness: 0.85
							})
						);
						group.add(sphere);

						// Graticule lines (equator, tropics, polar circles, meridians)
						const gratMat = new THREE.LineBasicMaterial({
							color: palette.geo,
							transparent: true,
							opacity: 0.28
						});
						for (const lat of [-60, -30, 0, 30, 60]) {
							const pts: import('three').Vector3[] = [];
							for (let lon = -180; lon <= 180; lon += 6) {
								const v = latLonToVec3(lat, lon, R + 0.006);
								pts.push(new THREE.Vector3(v.x, v.y, v.z));
							}
							group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), gratMat));
						}
						for (let lon = -180; lon < 180; lon += 30) {
							const pts: import('three').Vector3[] = [];
							for (let lat = -90; lat <= 90; lat += 6) {
								const v = latLonToVec3(lat, lon, R + 0.006);
								pts.push(new THREE.Vector3(v.x, v.y, v.z));
							}
							group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), gratMat));
						}

						// Tectonic plate boundaries
						if (showPlates) {
							const plateMat = new THREE.LineBasicMaterial({ color: palette.accent });
							for (const line of PLATE_BOUNDARIES) {
								const pts = line.map(([la, lo]) => {
									const v = latLonToVec3(la, lo, R + 0.02);
									return new THREE.Vector3(v.x, v.y, v.z);
								});
								group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), plateMat));
							}
						}

						// Hadley/Coriolis wind belt rings
						if (showWinds) {
							const windBands = [
								{ lat: 15, color: palette.warning }, // NE Trade
								{ lat: -15, color: palette.warning }, // SE Trade
								{ lat: 48, color: palette.info }, // Westerlies N
								{ lat: -48, color: palette.info } // Westerlies S
							];
							for (const wb of windBands) {
								const pts: import('three').Vector3[] = [];
								for (let lon = -180; lon <= 180; lon += 8) {
									const v = latLonToVec3(wb.lat, lon, R + 0.075);
									pts.push(new THREE.Vector3(v.x, v.y, v.z));
								}
								group.add(
									new THREE.Line(
										new THREE.BufferGeometry().setFromPoints(pts),
										new THREE.LineBasicMaterial({
											color: wb.color,
											transparent: true,
											opacity: 0.72
										})
									)
								);
							}
						}

						// Clickable region markers
						for (const m of MARKERS) {
							const isSel = m.id === selectedId;
							const v = latLonToVec3(m.lat, m.lon, R + 0.05);
							const pin = new THREE.Mesh(
								new THREE.SphereGeometry(isSel ? 0.13 : 0.085, 20, 20),
								new THREE.MeshStandardMaterial({ color: m.color })
							);
							pin.position.set(v.x, v.y, v.z);
							group.add(pin);
						}
					};

					redraw();
					let rafId = 0;
					const tick = () => {
						if (disposed) return;
						rafId = requestAnimationFrame(tick);
						if (autoSpin) group.rotation.y += 0.0025;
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
			const orbit: OrbitState = { yaw: -2.2, pitch: 0.42, distance: 6.0 };
			let rafId = 0;

			const draw = () => {
				if (!canvas2dEl || !stageEl) return;
				const w = Math.max(260, stageEl.clientWidth);
				const h = Math.max(300, stageEl.clientHeight);
				const ctx = setupHiDPICanvas(canvas2dEl, w, h);
				if (!ctx) return;

				ctx.fillStyle = palette.bg;
				ctx.fillRect(0, 0, w, h);

				const R = 2.0;
				const fov = Math.min(w, h) * 1.15;
				const center = projectPoint({ x: 0, y: 0, z: 0 }, orbit, w, h, fov);
				const pxR = R * center.scale;

				// Globe disc
				ctx.fillStyle = palette.isDark ? '#1e2c30' : '#dce7e6';
				ctx.strokeStyle = palette.geo;
				ctx.lineWidth = 1.6;
				ctx.beginPath();
				ctx.arc(center.sx, center.sy, pxR, 0, Math.PI * 2);
				ctx.fill();
				ctx.stroke();

				// Graticule
				ctx.strokeStyle = palette.geo + '44';
				ctx.lineWidth = 0.8;
				for (const lat of [-60, -30, 0, 30, 60]) {
					ctx.beginPath();
					let started = false;
					for (let lon = -180; lon <= 180; lon += 6) {
						const p = projectPoint(latLonToVec3(lat, lon, R), orbit, w, h, fov);
						if (p.depth < 0) {
							started = false;
							continue;
						}
						if (!started) {
							ctx.moveTo(p.sx, p.sy);
							started = true;
						} else ctx.lineTo(p.sx, p.sy);
					}
					ctx.stroke();
				}
				for (let lon = -180; lon < 180; lon += 30) {
					ctx.beginPath();
					let started = false;
					for (let lat = -90; lat <= 90; lat += 6) {
						const p = projectPoint(latLonToVec3(lat, lon, R), orbit, w, h, fov);
						if (p.depth < 0) {
							started = false;
							continue;
						}
						if (!started) {
							ctx.moveTo(p.sx, p.sy);
							started = true;
						} else ctx.lineTo(p.sx, p.sy);
					}
					ctx.stroke();
				}

				// Plate boundaries
				if (showPlates) {
					ctx.strokeStyle = palette.accent;
					ctx.lineWidth = 2.0;
					for (const line of PLATE_BOUNDARIES) {
						ctx.beginPath();
						let started = false;
						for (const [la, lo] of line) {
							const p = projectPoint(latLonToVec3(la, lo, R), orbit, w, h, fov);
							if (p.depth < 0) {
								started = false;
								continue;
							}
							if (!started) {
								ctx.moveTo(p.sx, p.sy);
								started = true;
							} else ctx.lineTo(p.sx, p.sy);
						}
						ctx.stroke();
					}
				}

				// Wind belts
				if (showWinds) {
					const bands = [
						{ lat: 15, color: palette.warning },
						{ lat: -15, color: palette.warning },
						{ lat: 48, color: palette.info },
						{ lat: -48, color: palette.info }
					];
					for (const b of bands) {
						ctx.strokeStyle = b.color;
						ctx.lineWidth = 2;
						ctx.setLineDash([6, 4]);
						ctx.beginPath();
						let started = false;
						for (let lon = -180; lon <= 180; lon += 8) {
							const p = projectPoint(latLonToVec3(b.lat, lon, R + 0.04), orbit, w, h, fov);
							if (p.depth < 0) {
								started = false;
								continue;
							}
							if (!started) {
								ctx.moveTo(p.sx, p.sy);
								started = true;
							} else ctx.lineTo(p.sx, p.sy);
						}
						ctx.stroke();
						ctx.setLineDash([]);
					}
				}

				// Markers
				for (const m of MARKERS) {
					const p = projectPoint(latLonToVec3(m.lat, m.lon, R + 0.03), orbit, w, h, fov);
					if (p.depth < -0.1) continue;
					const isSel = m.id === selectedId;
					ctx.fillStyle = m.color;
					ctx.strokeStyle = palette.bg;
					ctx.lineWidth = 2;
					ctx.beginPath();
					ctx.arc(p.sx, p.sy, isSel ? 8 : 5.5, 0, Math.PI * 2);
					ctx.fill();
					ctx.stroke();

					ctx.font = `${isSel ? '600' : '500'} 11px "IBM Plex Sans", sans-serif`;
					const tw = ctx.measureText(m.label).width;
					ctx.fillStyle = palette.surfaceElevated;
					ctx.fillRect(p.sx + 10, p.sy - 9, tw + 8, 18);
					ctx.strokeStyle = isSel ? palette.accent : palette.border;
					ctx.lineWidth = 1;
					ctx.strokeRect(p.sx + 10, p.sy - 9, tw + 8, 18);
					ctx.fillStyle = palette.fg;
					ctx.textAlign = 'left';
					ctx.textBaseline = 'middle';
					ctx.fillText(m.label, p.sx + 14, p.sy);
				}
			};
			redraw = draw;
			const tick = () => {
				if (autoSpin) {
					orbit.yaw += 0.0025;
					draw();
				}
				rafId = requestAnimationFrame(tick);
			};
			draw();
			rafId = requestAnimationFrame(tick);
			const unbind = canvas2dEl ? attachOrbitDrag(canvas2dEl, orbit, draw, 4, 12) : () => {};
			const ro = new ResizeObserver(draw);
			if (stageEl) ro.observe(stageEl);
			cleanupRenderer = () => {
				cancelAnimationFrame(rafId);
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
		void showPlates;
		void showWinds;
		void autoSpin;
		syncRedraw();
	});
</script>

<div class="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_310px]">
	<div
		class="relative min-h-[340px] overflow-hidden border-y border-border bg-bg sm:min-h-[410px] md:rounded-[var(--radius-sm)] md:border"
	>
		<div
			bind:this={stageEl}
			class="h-[340px] w-full cursor-grab touch-none active:cursor-grabbing sm:h-[410px]"
		>
			<canvas bind:this={webglCanvasEl} class="block h-full w-full" class:hidden={mode !== 'webgl'}
			></canvas>
			<canvas bind:this={canvas2dEl} class="block h-full w-full" class:hidden={mode !== 'fallback'}
			></canvas>
		</div>
		<div
			class="pointer-events-none absolute top-2.5 left-2.5 rounded-[var(--radius-sm)] border border-border bg-surface-elevated/95 px-2 py-0.5 font-mono text-[11px] text-fg-secondary"
		>
			{mode === 'webgl' ? 'WebGL 3D' : 'Interaktive 2D-Projektion'} · Globus
		</div>
		<button
			type="button"
			class="btn btn-secondary absolute top-2.5 right-2.5 !min-h-[30px] !px-2.5 !py-1 text-xs"
			onclick={() => (autoSpin = !autoSpin)}
		>
			{#if autoSpin}
				<Pause class="h-3.5 w-3.5" strokeWidth={1.6} /> Stop
			{:else}
				<Play class="h-3.5 w-3.5" strokeWidth={1.6} /> Drehen
			{/if}
		</button>
		<div
			class="pointer-events-none absolute bottom-2.5 left-2.5 flex flex-wrap gap-3 rounded-[var(--radius-sm)] border border-border bg-surface-elevated/95 px-2 py-1 font-mono text-[11px]"
		>
			<span class="flex items-center gap-1">
				<span class="inline-block h-0.5 w-2.5 bg-accent"></span> Plattengrenzen
			</span>
			<span class="flex items-center gap-1">
				<span class="inline-block h-0.5 w-2.5 bg-warning"></span> Passat
			</span>
			<span class="flex items-center gap-1">
				<span class="inline-block h-0.5 w-2.5 bg-info"></span> Westwind
			</span>
		</div>
	</div>

	<div class="flex flex-col gap-3">
		<div class="grid grid-cols-3 gap-1.5" role="group" aria-label="Region wählen">
			{#each MARKERS as m (m.id)}
				<button
					type="button"
					class="btn !min-h-[38px] !px-2 text-xs"
					class:btn-primary={selectedId === m.id}
					class:btn-secondary={selectedId !== m.id}
					onclick={() => (selectedId = m.id)}
				>
					{m.label}
				</button>
			{/each}
		</div>

		<div
			class="flex flex-col gap-1.5 rounded-[var(--radius-sm)] border border-border bg-surface p-3 text-xs"
		>
			<label class="flex cursor-pointer items-center gap-2">
				<input type="checkbox" bind:checked={showPlates} class="accent-[var(--accent)]" />
				<span>Tektonische Plattengrenzen (vereinfacht)</span>
			</label>
			<label class="flex cursor-pointer items-center gap-2">
				<input type="checkbox" bind:checked={showWinds} class="accent-[var(--subject-geo)]" />
				<span>Passat- & Westwindgürtel (Hadley/Coriolis)</span>
			</label>
		</div>

		<div
			class="space-y-2 rounded-[var(--radius-sm)] border border-border bg-surface-sunken p-3 text-xs"
		>
			<div class="flex items-center justify-between border-b border-border pb-1.5">
				<h4 class="font-editorial m-0 text-lg font-semibold text-fg">{activeMarker.label}</h4>
				<span
					class="rounded-[var(--radius-sm)] border border-border bg-surface-elevated px-1.5 py-0.5 font-mono text-[11px] text-fg-secondary"
				>
					{activeMarker.badge}
				</span>
			</div>
			<p class="m-0 text-fg-secondary">{activeMarker.summary}</p>
			<ul class="m-0 list-disc space-y-1.5 pl-4 leading-relaxed text-fg">
				{#each activeMarker.keyFacts as fact (fact)}
					<li>{fact}</li>
				{/each}
			</ul>
		</div>
	</div>
</div>
