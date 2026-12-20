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
	import { attachOrbitDrag, projectPoint, type OrbitState } from './Canvas3DFallback';
	import type { LabPalette } from './types';

	type Base = 'A' | 'T' | 'G' | 'C';

	const COMPLEMENT: Record<Base, Base> = { A: 'T', T: 'A', G: 'C', C: 'G' };
	const RNA_COMPLEMENT: Record<Base, string> = { A: 'U', T: 'A', G: 'C', C: 'G' };
	const CODON_TABLE: Record<string, string> = {
		AUG: 'Met (Start)',
		UUU: 'Phe',
		UUC: 'Phe',
		UUA: 'Leu',
		UUG: 'Leu',
		CUU: 'Leu',
		CUC: 'Leu',
		CUA: 'Leu',
		CUG: 'Leu',
		AUU: 'Ile',
		AUC: 'Ile',
		AUA: 'Ile',
		GUU: 'Val',
		GUC: 'Val',
		GUA: 'Val',
		GUG: 'Val',
		UCU: 'Ser',
		UCC: 'Ser',
		UCA: 'Ser',
		UCG: 'Ser',
		CCU: 'Pro',
		CCC: 'Pro',
		CCA: 'Pro',
		CCG: 'Pro',
		ACU: 'Thr',
		ACC: 'Thr',
		ACA: 'Thr',
		ACG: 'Thr',
		GCU: 'Ala',
		GCC: 'Ala',
		GCA: 'Ala',
		GCG: 'Ala',
		UAU: 'Tyr',
		UAC: 'Tyr',
		UAA: 'Stop',
		UAG: 'Stop',
		CAU: 'His',
		CAC: 'His',
		CAA: 'Gln',
		CAG: 'Gln',
		AAU: 'Asn',
		AAC: 'Asn',
		AAA: 'Lys',
		AAG: 'Lys',
		GAU: 'Asp',
		GAC: 'Asp',
		GAA: 'Glu',
		GAG: 'Glu',
		UGU: 'Cys',
		UGC: 'Cys',
		UGA: 'Stop',
		UGG: 'Trp',
		CGU: 'Arg',
		CGC: 'Arg',
		CGA: 'Arg',
		CGG: 'Arg',
		AGU: 'Ser',
		AGC: 'Ser',
		AGA: 'Arg',
		AGG: 'Arg',
		GGU: 'Gly',
		GGC: 'Gly',
		GGA: 'Gly',
		GGG: 'Gly'
	};

	const PRESETS = [
		{ label: 'Start-Sequenz', seq: 'TACGGACTTGCTATT' },
		{ label: 'GC-reich', seq: 'TACGCGCGCGGCACT' },
		{ label: 'AT-reich', seq: 'TACAATATTAAGATT' }
	];

	let templateSeq = $state('TACGGACTTGCTATT');
	let autoRotate = $state(!prefersReducedMotion());

	const cleanTemplate = $derived(
		templateSeq
			.toUpperCase()
			.replace(/[^ATGC]/g, '')
			.slice(0, 18) || 'TACGGACTTGCTATT'
	);
	const codingStrand = $derived(
		cleanTemplate
			.split('')
			.map((b) => COMPLEMENT[b as Base])
			.join('')
	);
	const mrna = $derived(
		cleanTemplate
			.split('')
			.map((b) => RNA_COMPLEMENT[b as Base])
			.join('')
	);
	const codons = $derived.by(() => {
		const out: Array<{ triplet: string; aa: string }> = [];
		for (let i = 0; i + 2 < mrna.length; i += 3) {
			const triplet = mrna.slice(i, i + 3);
			out.push({ triplet, aa: CODON_TABLE[triplet] ?? '?' });
		}
		return out;
	});

	let stageEl = $state<HTMLDivElement | null>(null);
	let webglCanvasEl = $state<HTMLCanvasElement | null>(null);
	let canvas2dEl = $state<HTMLCanvasElement | null>(null);
	let mode = $state<'webgl' | 'fallback'>('fallback');
	let syncRedraw = () => {};

	const BASE_COLORS: Record<Base, string> = {
		A: '#C23B22',
		T: '#2E527D',
		G: '#2F6E4E',
		C: '#8F5A2B'
	};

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
					camera.position.set(0, 0.4, 9.2);

					const renderer = new THREE.WebGLRenderer({
						canvas: webglCanvasEl,
						antialias: true,
						alpha: true
					});
					renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
					renderer.setSize(w, h);

					const controls = new OrbitControls(camera, renderer.domElement);
					controls.enableDamping = true;
					controls.minDistance = 4.5;
					controls.maxDistance = 16;

					scene.add(new THREE.AmbientLight(0xffffff, 0.72));
					const light = new THREE.DirectionalLight(0xffffff, 0.85);
					light.position.set(5, 8, 8);
					scene.add(light);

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

						const seq = cleanTemplate;
						const count = seq.length;
						const radius = 1.45;
						const stepY = 0.42;
						const startY = ((count - 1) * stepY) / 2;

						const sGeo = new THREE.SphereGeometry(0.19, 16, 16);
						const b1Mat = new THREE.MeshStandardMaterial({ color: palette.fg, roughness: 0.45 });
						const b2Mat = new THREE.MeshStandardMaterial({ color: palette.bio, roughness: 0.45 });

						for (let i = 0; i < count; i++) {
							const b1 = seq[i] as Base;
							const b2 = COMPLEMENT[b1];
							const ang = i * 0.62;
							const y = startY - i * stepY;
							const p1 = new THREE.Vector3(Math.cos(ang) * radius, y, Math.sin(ang) * radius);
							const p2 = new THREE.Vector3(-Math.cos(ang) * radius, y, -Math.sin(ang) * radius);

							const n1 = new THREE.Mesh(sGeo, b1Mat);
							n1.position.copy(p1);
							group.add(n1);

							const n2 = new THREE.Mesh(sGeo, b2Mat);
							n2.position.copy(p2);
							group.add(n2);

							// Two half-rungs colored by base identity
							const dir = p2.clone().sub(p1).normalize();
							const halfLen = radius - 0.12;
							const mid1 = p1.clone().add(dir.clone().multiplyScalar(halfLen * 0.5));
							const mid2 = p2.clone().sub(dir.clone().multiplyScalar(halfLen * 0.5));

							const r1 = new THREE.Mesh(
								new THREE.CylinderGeometry(0.065, 0.065, halfLen, 10),
								new THREE.MeshStandardMaterial({ color: BASE_COLORS[b1] })
							);
							r1.position.copy(mid1);
							r1.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
							group.add(r1);

							const r2 = new THREE.Mesh(
								new THREE.CylinderGeometry(0.065, 0.065, halfLen, 10),
								new THREE.MeshStandardMaterial({ color: BASE_COLORS[b2] })
							);
							r2.position.copy(mid2);
							r2.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
							group.add(r2);
						}
					};

					redraw();

					let rafId = 0;
					const tick = () => {
						if (disposed) return;
						rafId = requestAnimationFrame(tick);
						if (autoRotate) group.rotation.y += 0.008;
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
			const orbit: OrbitState = { yaw: 0.3, pitch: 0.12, distance: 9.2 };
			let rafId = 0;

			const draw = () => {
				if (!canvas2dEl || !stageEl) return;
				const w = Math.max(260, stageEl.clientWidth);
				const h = Math.max(300, stageEl.clientHeight);
				const ctx = setupHiDPICanvas(canvas2dEl, w, h);
				if (!ctx) return;

				ctx.fillStyle = palette.bg;
				ctx.fillRect(0, 0, w, h);

				const seq = cleanTemplate;
				const count = seq.length;
				const radius = 1.5;
				const stepY = 0.43;
				const startY = ((count - 1) * stepY) / 2;
				const fov = Math.min(w, h) * 1.15;

				const items: Array<{ depth: number; run: () => void }> = [];
				for (let i = 0; i < count; i++) {
					const b1 = seq[i] as Base;
					const b2 = COMPLEMENT[b1];
					const ang = i * 0.62;
					const y = startY - i * stepY;
					const p1 = projectPoint(
						{ x: Math.cos(ang) * radius, y, z: Math.sin(ang) * radius },
						orbit,
						w,
						h,
						fov
					);
					const p2 = projectPoint(
						{ x: -Math.cos(ang) * radius, y, z: -Math.sin(ang) * radius },
						orbit,
						w,
						h,
						fov
					);
					const mx = (p1.sx + p2.sx) * 0.5;
					const my = (p1.sy + p2.sy) * 0.5;

					items.push({
						depth: (p1.depth + p2.depth) * 0.5,
						run: () => {
							ctx.lineWidth = 4.5;
							ctx.lineCap = 'round';
							ctx.strokeStyle = BASE_COLORS[b1];
							ctx.beginPath();
							ctx.moveTo(p1.sx, p1.sy);
							ctx.lineTo(mx, my);
							ctx.stroke();

							ctx.strokeStyle = BASE_COLORS[b2];
							ctx.beginPath();
							ctx.moveTo(mx, my);
							ctx.lineTo(p2.sx, p2.sy);
							ctx.stroke();

							ctx.fillStyle = palette.bg;
							ctx.beginPath();
							ctx.arc(mx, my, 2.5, 0, Math.PI * 2);
							ctx.fill();
						}
					});

					items.push({
						depth: p1.depth + 0.05,
						run: () => {
							ctx.fillStyle = palette.fg;
							ctx.beginPath();
							ctx.arc(p1.sx, p1.sy, 6.2, 0, Math.PI * 2);
							ctx.fill();
						}
					});
					items.push({
						depth: p2.depth + 0.05,
						run: () => {
							ctx.fillStyle = palette.bio;
							ctx.beginPath();
							ctx.arc(p2.sx, p2.sy, 6.2, 0, Math.PI * 2);
							ctx.fill();
						}
					});
				}
				items.sort((a, b) => a.depth - b.depth);
				for (const item of items) item.run();
			};

			redraw = draw;
			const tick = () => {
				if (autoRotate) {
					orbit.yaw += 0.008;
					draw();
				}
				rafId = requestAnimationFrame(tick);
			};
			draw();
			rafId = requestAnimationFrame(tick);
			const unbind = canvas2dEl ? attachOrbitDrag(canvas2dEl, orbit, draw, 5, 16) : () => {};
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
		void cleanTemplate;
		void autoRotate;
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
			{mode === 'webgl' ? 'WebGL 3D' : 'Interaktive 2D-Projektion'} · 5′ → 3′
		</div>
		<button
			type="button"
			class="btn btn-secondary absolute top-2.5 right-2.5 !min-h-[30px] !px-2.5 !py-1 text-xs"
			onclick={() => (autoRotate = !autoRotate)}
		>
			{#if autoRotate}
				<Pause class="h-3.5 w-3.5" strokeWidth={1.6} /> Stop
			{:else}
				<Play class="h-3.5 w-3.5" strokeWidth={1.6} /> Drehen
			{/if}
		</button>
		<div
			class="pointer-events-none absolute bottom-2.5 left-2.5 flex flex-wrap gap-3 rounded-[var(--radius-sm)] border border-border bg-surface-elevated/95 px-2 py-1 font-mono text-[11px]"
		>
			<span class="flex items-center gap-1">
				<span class="inline-block h-2.5 w-2.5 rounded-full bg-[#C23B22]"></span> A
			</span>
			<span class="flex items-center gap-1">
				<span class="inline-block h-2.5 w-2.5 rounded-full bg-[#2E527D]"></span> T
			</span>
			<span class="flex items-center gap-1">
				<span class="inline-block h-2.5 w-2.5 rounded-full bg-[#2F6E4E]"></span> G
			</span>
			<span class="flex items-center gap-1">
				<span class="inline-block h-2.5 w-2.5 rounded-full bg-[#8F5A2B]"></span> C
			</span>
		</div>
	</div>

	<div class="flex flex-col gap-3">
		<div class="space-y-2 rounded-[var(--radius-sm)] border border-border bg-surface p-3">
			<label for="dna-seq-input" class="block text-xs font-semibold text-fg">
				Codogener DNA-Strang (3′ → 5′, A/T/G/C)
			</label>
			<input
				id="dna-seq-input"
				type="text"
				bind:value={templateSeq}
				maxlength={18}
				class="field-input font-mono text-xs tracking-widest uppercase"
				placeholder="TACGGACTTGCTATT"
			/>
			<div class="flex flex-wrap gap-1.5">
				{#each PRESETS as preset (preset.label)}
					<button
						type="button"
						class="btn btn-secondary !min-h-[28px] !px-2 !py-0.5 text-[11px]"
						onclick={() => (templateSeq = preset.seq)}
					>
						{preset.label}
					</button>
				{/each}
			</div>
		</div>

		<div
			class="space-y-2 rounded-[var(--radius-sm)] border border-border bg-surface-sunken p-3 font-mono text-xs"
		>
			<div>
				<span class="mb-0.5 block text-[11px] text-fg-secondary">Codogener Strang (3′ → 5′)</span>
				<span class="tracking-widest text-fg">{cleanTemplate}</span>
			</div>
			<div>
				<span class="mb-0.5 block text-[11px] text-fg-secondary">Codierender Strang (5′ → 3′)</span>
				<span class="tracking-widest text-[var(--subject-bio)]">{codingStrand}</span>
			</div>
			<div class="border-t border-border pt-2">
				<span class="mb-0.5 block text-[11px] text-fg-secondary">
					Transkribierte mRNA (5′ → 3′)
				</span>
				<span class="font-semibold tracking-widest text-accent">{mrna}</span>
			</div>
		</div>

		<div class="rounded-[var(--radius-sm)] border border-border bg-surface p-3">
			<span class="mb-2 block text-xs font-semibold text-fg">Translation (Aminosäurekette)</span>
			<div class="flex flex-wrap gap-1.5">
				{#each codons as c, i (i)}
					<div
						class="rounded-[var(--radius-sm)] border border-border bg-surface-elevated px-2 py-1 text-center font-mono text-[11px]"
					>
						<div class="text-fg-muted">{c.triplet}</div>
						<div class="font-semibold text-fg">{c.aa}</div>
					</div>
				{/each}
			</div>
		</div>
	</div>
</div>
