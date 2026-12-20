<script lang="ts">
	import { onMount } from 'svelte';
	import {
		detectWebGLSupport,
		getThemePalette,
		observeThemeChange,
		setupHiDPICanvas
	} from './lab-utils';
	import { attachOrbitDrag, projectPoint, type OrbitState, type Vec3 } from './Canvas3DFallback';
	import type { LabPalette } from './types';

	interface OrganelleDef {
		id: string;
		name: string;
		kind: 'both' | 'plant' | 'animal';
		color: string;
		pos: Vec3;
		rx: number;
		ry: number;
		rz: number;
		role: string;
		examNote: string;
	}

	const ORGANELLES: OrganelleDef[] = [
		{
			id: 'nucleus',
			name: 'Zellkern (Nucleus)',
			kind: 'both',
			color: '#6B4C7A',
			pos: { x: -0.55, y: 0.1, z: 0 },
			rx: 0.85,
			ry: 0.85,
			rz: 0.85,
			role: 'Steuerzentrale mit genomischer DNA & Kernporen',
			examNote:
				'Doppelmembran! Transkription findet hier statt; mRNA verlässt den Kern durch Kernporen zur Translation im Cytoplasma.'
		},
		{
			id: 'mito',
			name: 'Mitochondrien',
			kind: 'both',
			color: '#C23B22',
			pos: { x: 1.25, y: 0.65, z: 0.65 },
			rx: 0.56,
			ry: 0.28,
			rz: 0.28,
			role: 'Zellatmung & ATP-Produktion («Kraftwerke»)',
			examNote:
				'Endosymbiontentheorie: eigene ringförmige DNA, Doppelmembran, 70S-Ribosomen. Stark gefaltete Innenmembran (Cristae) vergrössert Oberfläche.'
		},
		{
			id: 'er',
			name: 'Endoplasmatisches Retikulum',
			kind: 'both',
			color: '#2E527D',
			pos: { x: -0.55, y: -0.95, z: 0.72 },
			rx: 0.92,
			ry: 0.25,
			rz: 0.52,
			role: 'Raues ER: Proteinbiosynthese · Glattes ER: Lipidsynthese',
			examNote:
				'Direkt an die äussere Kernmembran angeschlossen. Membrangebundene Ribosomen bilden sekretorische & Membranproteine.'
		},
		{
			id: 'golgi',
			name: 'Golgi-Apparat',
			kind: 'both',
			color: '#8F5A2B',
			pos: { x: 0.85, y: -0.78, z: -0.55 },
			rx: 0.65,
			ry: 0.22,
			rz: 0.42,
			role: 'Modifikation, Sortierung & Vesikelversand',
			examNote:
				'Cis-Seite nimmt Vesikel vom ER auf; Trans-Seite schnürt fertige Lysosomen oder Sekretvesikel ab.'
		},
		{
			id: 'centriole',
			name: 'Zentriolen / Lysosomen',
			kind: 'animal',
			color: '#5E4D6B',
			pos: { x: 1.15, y: 0.12, z: -0.85 },
			rx: 0.34,
			ry: 0.34,
			rz: 0.34,
			role: 'Spindelapparat (Mitose) bzw. intrazellulärer Abbau',
			examNote:
				'Nur in tierischen Zellen typisch ausgeprägt. Lysosomen enthalten saure Hydrolasen (pH ≈ 5) zum Abbau.'
		},
		{
			id: 'chloroplast',
			name: 'Chloroplasten',
			kind: 'plant',
			color: '#2F6E4E',
			pos: { x: 1.48, y: 0.28, z: -0.78 },
			rx: 0.58,
			ry: 0.32,
			rz: 0.32,
			role: 'Fotosynthese (Licht- & Dunkelreaktion)',
			examNote:
				'Nur in Pflanzenzellen! Doppelmembran, Thylakoidstapel (Grana), eigene DNA (Endosymbiontentheorie). Wandelt CO₂ + H₂O in Glucose + O₂ um.'
		},
		{
			id: 'vacuole',
			name: 'Zentralvakuole',
			kind: 'plant',
			color: '#1E6B7B',
			pos: { x: 0.45, y: 0.25, z: -0.15 },
			rx: 0.95,
			ry: 0.82,
			rz: 0.72,
			role: 'Turgordruck, Wasser- & Stoffspeicher',
			examNote:
				'Bis zu 90 % des Pflanzenzellvolumens. Begrenzt durch den Tonoplast; hält krautige Pflanzen durch Osmose straff.'
		}
	];

	let cellType = $state<'animal' | 'plant'>('plant');
	let selectedOrgId = $state('nucleus');

	const visibleOrganelles = $derived(
		ORGANELLES.filter((o) => o.kind === 'both' || o.kind === cellType)
	);
	const activeOrg = $derived(
		visibleOrganelles.find((o) => o.id === selectedOrgId) ?? visibleOrganelles[0]
	);

	$effect(() => {
		if (!visibleOrganelles.some((o) => o.id === selectedOrgId)) {
			selectedOrgId = visibleOrganelles[0].id;
		}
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
					camera.position.set(1.2, 2.2, 7.6);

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
					controls.maxDistance = 14;

					scene.add(new THREE.AmbientLight(0xffffff, 0.72));
					const dir = new THREE.DirectionalLight(0xffffff, 0.8);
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

						// Outer cell wall / plasma membrane
						const outerGeo =
							cellType === 'plant'
								? new THREE.BoxGeometry(5.1, 3.3, 3.3)
								: new THREE.SphereGeometry(2.45, 32, 24);
						const outerMat = new THREE.MeshStandardMaterial({
							color: cellType === 'plant' ? palette.bio : palette.borderStrong,
							transparent: true,
							opacity: 0.14,
							wireframe: false,
							depthWrite: false
						});
						const outerMesh = new THREE.Mesh(outerGeo, outerMat);
						if (cellType === 'animal') outerMesh.scale.set(1.1, 0.85, 0.88);
						group.add(outerMesh);

						const wire = new THREE.LineSegments(
							new THREE.EdgesGeometry(outerGeo),
							new THREE.LineBasicMaterial({
								color: cellType === 'plant' ? palette.bio : palette.borderStrong,
								transparent: true,
								opacity: 0.45
							})
						);
						if (cellType === 'animal') wire.scale.set(1.1, 0.85, 0.88);
						group.add(wire);

						for (const org of visibleOrganelles) {
							const isActive = org.id === selectedOrgId;
							const geo = new THREE.SphereGeometry(1, 24, 18);
							const mat = new THREE.MeshStandardMaterial({
								color: org.color,
								transparent: org.id === 'vacuole',
								opacity: org.id === 'vacuole' ? (isActive ? 0.65 : 0.34) : isActive ? 1 : 0.72,
								emissive: isActive ? new THREE.Color(org.color) : new THREE.Color(0x000000),
								emissiveIntensity: isActive ? 0.25 : 0,
								roughness: 0.4
							});
							const mesh = new THREE.Mesh(geo, mat);
							mesh.position.set(org.pos.x, org.pos.y, org.pos.z);
							mesh.scale.set(org.rx, org.ry, org.rz);
							group.add(mesh);

							if (isActive) {
								const ring = new THREE.LineSegments(
									new THREE.EdgesGeometry(
										new THREE.BoxGeometry(org.rx * 2.15, org.ry * 2.15, org.rz * 2.15)
									),
									new THREE.LineBasicMaterial({ color: palette.accent })
								);
								ring.position.copy(mesh.position);
								group.add(ring);
							}
						}
					};

					redraw();
					let rafId = 0;
					const tick = () => {
						if (disposed) return;
						rafId = requestAnimationFrame(tick);
						group.rotation.y += 0.002;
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
			const orbit: OrbitState = { yaw: 0.35, pitch: 0.24, distance: 7.8 };
			const draw = () => {
				if (!canvas2dEl || !stageEl) return;
				const w = Math.max(260, stageEl.clientWidth);
				const h = Math.max(300, stageEl.clientHeight);
				const ctx = setupHiDPICanvas(canvas2dEl, w, h);
				if (!ctx) return;

				ctx.fillStyle = palette.bg;
				ctx.fillRect(0, 0, w, h);

				const fov = Math.min(w, h) * 1.1;

				// Cell envelope silhouette
				ctx.save();
				ctx.strokeStyle = cellType === 'plant' ? palette.bio : palette.borderStrong;
				ctx.fillStyle = (cellType === 'plant' ? palette.bio : palette.borderStrong) + '18';
				ctx.lineWidth = cellType === 'plant' ? 3 : 2;
				if (cellType === 'plant') {
					ctx.beginPath();
					ctx.roundRect(w * 0.14, h * 0.18, w * 0.72, h * 0.64, 18);
					ctx.fill();
					ctx.stroke();
				} else {
					ctx.beginPath();
					ctx.ellipse(w * 0.5, h * 0.5, w * 0.36, h * 0.33, 0, 0, Math.PI * 2);
					ctx.fill();
					ctx.stroke();
				}
				ctx.restore();

				const items = visibleOrganelles.map((org) => {
					const pt = projectPoint(org.pos, orbit, w, h, fov);
					return { org, pt };
				});
				items.sort((a, b) => a.pt.depth - b.pt.depth);

				for (const { org, pt } of items) {
					const isActive = org.id === selectedOrgId;
					const rx = Math.max(10, org.rx * pt.scale * 0.92);
					const ry = Math.max(8, org.ry * pt.scale * 0.92);
					ctx.save();
					ctx.fillStyle = org.color + (org.id === 'vacuole' ? '55' : isActive ? 'EE' : 'B0');
					ctx.strokeStyle = isActive ? palette.accent : palette.fg;
					ctx.lineWidth = isActive ? 2.5 : 1.1;
					ctx.beginPath();
					ctx.ellipse(pt.sx, pt.sy, rx, ry, 0, 0, Math.PI * 2);
					ctx.fill();
					ctx.stroke();

					if (isActive) {
						ctx.fillStyle = palette.bg;
						ctx.font = '600 11px "IBM Plex Sans", sans-serif';
						const lbl = org.name;
						const tw = ctx.measureText(lbl).width;
						ctx.fillRect(pt.sx - tw / 2 - 5, pt.sy - ry - 22, tw + 10, 18);
						ctx.strokeStyle = palette.accent;
						ctx.lineWidth = 1;
						ctx.strokeRect(pt.sx - tw / 2 - 5, pt.sy - ry - 22, tw + 10, 18);
						ctx.fillStyle = palette.fg;
						ctx.textAlign = 'center';
						ctx.textBaseline = 'middle';
						ctx.fillText(lbl, pt.sx, pt.sy - ry - 13);
					}
					ctx.restore();
				}
			};
			redraw = draw;
			draw();
			const unbind = canvas2dEl ? attachOrbitDrag(canvas2dEl, orbit, draw, 4.8, 14) : () => {};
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
		void cellType;
		void selectedOrgId;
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
			{mode === 'webgl' ? 'WebGL 3D' : 'Interaktive 2D-Projektion'} · {cellType === 'plant'
				? 'Pflanzenzelle'
				: 'Tierzelle'}
		</div>
	</div>

	<div class="flex flex-col gap-3">
		<div class="grid grid-cols-2 gap-1.5" role="group" aria-label="Zelltyp wählen">
			<button
				type="button"
				class="btn !min-h-[38px] text-xs"
				class:btn-primary={cellType === 'plant'}
				class:btn-secondary={cellType !== 'plant'}
				onclick={() => (cellType = 'plant')}
			>
				Pflanzenzelle
			</button>
			<button
				type="button"
				class="btn !min-h-[38px] text-xs"
				class:btn-primary={cellType === 'animal'}
				class:btn-secondary={cellType !== 'animal'}
				onclick={() => (cellType = 'animal')}
			>
				Tierzelle
			</button>
		</div>

		<div class="space-y-1 rounded-[var(--radius-sm)] border border-border bg-surface p-2">
			<span class="block px-1.5 pb-1 text-[11px] font-medium text-fg-secondary">
				Organellen auswählen
			</span>
			{#each visibleOrganelles as org (org.id)}
				<button
					type="button"
					class="flex w-full cursor-pointer items-center gap-2 rounded-[var(--radius-sm)] border px-2.5 py-2 text-left text-xs transition-colors"
					class:bg-surface-elevated={selectedOrgId === org.id}
					class:border-accent={selectedOrgId === org.id}
					class:border-transparent={selectedOrgId !== org.id}
					class:hover:bg-surface-sunken={selectedOrgId !== org.id}
					onclick={() => (selectedOrgId = org.id)}
				>
					<span
						class="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
						style="background-color: {org.color};"
					></span>
					<span class="flex-1 font-medium text-fg">{org.name}</span>
					{#if org.kind !== 'both'}
						<span class="font-mono text-[10px] text-fg-muted">
							{org.kind === 'plant' ? 'Pflanze' : 'Tier'}
						</span>
					{/if}
				</button>
			{/each}
		</div>

		{#if activeOrg}
			<div
				class="space-y-1.5 rounded-[var(--radius-sm)] border border-border bg-surface-sunken p-3 text-xs"
			>
				<h4 class="font-editorial m-0 text-base font-semibold text-fg">{activeOrg.name}</h4>
				<p class="m-0 font-medium text-fg">{activeOrg.role}</p>
				<p class="m-0 border-t border-border pt-1.5 leading-relaxed text-fg-secondary">
					{activeOrg.examNote}
				</p>
			</div>
		{/if}
	</div>
</div>
