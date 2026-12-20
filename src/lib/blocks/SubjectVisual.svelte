<script lang="ts">
	import type { TimelineItem } from './types';
	import { resolveSubjectVisual } from './subject-visuals';

	let {
		subjectSlug,
		chapterSlug,
		chapterTitle,
		headings,
		timelineItems = []
	}: {
		subjectSlug: string | null | undefined;
		chapterSlug: string;
		chapterTitle: string;
		headings: string[];
		timelineItems?: TimelineItem[];
	} = $props();

	const resolved = $derived(
		resolveSubjectVisual({ subjectSlug, chapterSlug, chapterTitle, headings, timelineItems })
	);

	const dramaSteps = [
		{ num: '01', title: 'Exposition', note: 'Ausgangslage' },
		{ num: '02', title: 'Steigerung', note: 'Konflikt' },
		{ num: '03', title: 'Höhepunkt', note: 'Umschwung' },
		{ num: '04', title: 'Retardation', note: 'Verzögerung' },
		{ num: '05', title: 'Lösung', note: 'Katastrophe' }
	];

	const oralMinutes = [
		{ min: '2', title: 'Einstieg', note: 'Werk und Leitfrage', flex: '1.4 1 0' },
		{ min: '3', title: 'Kurzvorstellung', note: 'Inhalt und Figuren', flex: '2 1 0' },
		{ min: '6', title: 'Analyse', note: 'Form, Sprache, Deutung', flex: '4 1 0' },
		{ min: '4', title: 'Diskussion', note: 'Fragen und Abwägung', flex: '2.6 1 0' }
	];

	const grammarRows = [
		{ label: 'Past', cells: ['went', 'was going', 'had gone'] },
		{ label: 'Present', cells: ['goes', 'is going', 'has gone'] },
		{ label: 'Future', cells: ['will go', 'will be going', 'will have gone'] }
	];
</script>

{#if resolved}
	<figure
		class={`faden-plate sv-plate sv-${resolved.kind}`}
		aria-labelledby={`sv-title-${resolved.kind}`}
	>
		<div class="sv-head">
			<span class="sv-accent">FACHTAFEL · {resolved.subjectName.toUpperCase()}</span>
			<span>{resolved.label.toUpperCase()} · {resolved.meta}</span>
		</div>

		<figcaption class="sv-body">
			<div class="sv-art">
				{#if resolved.kind === 'math-differential'}
					<svg
						class="sv-svg"
						viewBox="0 0 440 270"
						role="img"
						aria-labelledby={`sv-svg-${resolved.kind}`}
					>
						<title id={`sv-svg-${resolved.kind}`}>{resolved.title}</title>
						<path
							class="sv-grid"
							d="M40 60 H405 M40 110 H405 M40 160 H405 M40 210 H405 M100 36 V232 M160 36 V232 M220 36 V232 M280 36 V232 M340 36 V232"
						/>
						<path class="sv-axis" d="M40 232 H408 M40 232 V32" />
						<path class="sv-axis sv-dash" d="M40 200 H405" />
						<path
							class="sv-accent-line"
							d="M50 116 C 100 116 120 48 170 48 C 220 48 240 112 290 112 C 330 112 355 78 390 66"
						/>
						<path class="sv-ink sv-dash" d="M84 120 L158 48" />
						<circle cx="121" cy="84" r="4" class="sv-accent-fill" />
						<text x="66" y="104" class="sv-serif">f(x)</text>
						<text x="112" y="44" class="sv-label">TANGENTE</text>
						<text x="172" y="42" class="sv-label">P</text>
						<path
							class="sv-ink"
							d="M50 172 C 100 160 140 182 170 200 C 200 220 230 224 270 222 C 320 220 350 214 392 212"
						/>
						<text x="352" y="242" class="sv-serif">f′(x)</text>
						<text x="408" y="224" class="sv-label">x</text>
					</svg>
				{:else if resolved.kind === 'math-integral'}
					<svg
						class="sv-svg"
						viewBox="0 0 440 260"
						role="img"
						aria-labelledby={`sv-svg-${resolved.kind}`}
					>
						<title id={`sv-svg-${resolved.kind}`}>{resolved.title}</title>
						<path
							class="sv-grid"
							d="M50 70 H405 M50 120 H405 M50 170 H405 M110 35 V218 M170 35 V218 M230 35 V218 M290 35 V218 M350 35 V218"
						/>
						<path class="sv-axis" d="M50 220 H410 M50 220 V32" />
						<path
							class="sv-area"
							d="M120 220 L120 172 C 150 138 175 90 215 90 C 260 90 290 140 330 152 L330 220 Z"
						/>
						<path
							class="sv-accent-line"
							d="M56 192 C 120 186 150 86 215 86 C 275 86 300 150 382 140"
						/>
						<path class="sv-accent-line-thin sv-dash" d="M120 220 V172 M330 220 V152" />
						<circle cx="120" cy="220" r="3" class="sv-accent-fill" />
						<circle cx="330" cy="220" r="3" class="sv-accent-fill" />
						<text x="112" y="242" class="sv-label">a</text>
						<text x="324" y="242" class="sv-label">b</text>
						<text x="292" y="126" class="sv-serif">f(x)</text>
						<text x="182" y="42" class="sv-label">F(b) − F(a)</text>
					</svg>
				{:else if resolved.kind === 'math-vectors'}
					<svg
						class="sv-svg"
						viewBox="0 0 440 270"
						role="img"
						aria-labelledby={`sv-svg-${resolved.kind}`}
					>
						<title id={`sv-svg-${resolved.kind}`}>{resolved.title}</title>
						<defs>
							<marker
								id="sv-arw-vec"
								viewBox="0 0 8 8"
								refX="6"
								refY="4"
								markerWidth="6"
								markerHeight="6"
								orient="auto"
							>
								<path d="M0 0 L8 4 L0 8 Z" class="sv-ink-fill" />
							</marker>
							<marker
								id="sv-arw-vec-accent"
								viewBox="0 0 8 8"
								refX="6"
								refY="4"
								markerWidth="6"
								markerHeight="6"
								orient="auto"
							>
								<path d="M0 0 L8 4 L0 8 Z" class="sv-accent-fill" />
							</marker>
						</defs>
						<path class="sv-axis" d="M120 220 H404 M120 220 V38" />
						<path class="sv-axis sv-dash" d="M120 220 L52 252" marker-end="url(#sv-arw-vec)" />
						<text x="406" y="236" class="sv-label">x</text>
						<text x="128" y="46" class="sv-label">y</text>
						<text x="44" y="254" class="sv-label">z</text>
						<path class="sv-sheet-fill sv-ink-thin" d="M108 150 L300 94 L386 160 L190 216 Z" />
						<path class="sv-ink" d="M130 205 L318 144" marker-end="url(#sv-arw-vec)" />
						<path
							class="sv-accent-line"
							d="M130 205 L246 94"
							marker-end="url(#sv-arw-vec-accent)"
						/>
						<path
							class="sv-accent-line-thin sv-dash"
							d="M236 150 L236 70"
							marker-end="url(#sv-arw-vec-accent)"
						/>
						<text x="266" y="128" class="sv-serif">a</text>
						<text x="212" y="84" class="sv-serif">b</text>
						<text x="246" y="64" class="sv-serif">n</text>
						<text x="350" y="180" class="sv-serif">E</text>
					</svg>
				{:else if resolved.kind === 'math-stochastic'}
					<svg
						class="sv-svg"
						viewBox="0 0 440 260"
						role="img"
						aria-labelledby={`sv-svg-${resolved.kind}`}
					>
						<title id={`sv-svg-${resolved.kind}`}>{resolved.title}</title>
						<path
							class="sv-grid"
							d="M40 90 H405 M40 140 H405 M40 190 H405 M120 40 V222 M210 40 V222 M300 40 V222"
						/>
						<path class="sv-axis" d="M40 222 H408 M40 222 V32" />
						<path
							class="sv-accent-wash"
							d="M160 222 C 174 198 188 110 210 58 C 232 110 246 198 260 222 Z"
						/>
						<path
							class="sv-accent-line"
							d="M52 222 C 112 222 138 58 210 58 C 282 58 308 222 368 222"
						/>
						<path class="sv-ink sv-dash" d="M210 222 V58" />
						<path class="sv-axis sv-dash" d="M145 222 V182 M275 222 V182" />
						<text x="204" y="48" class="sv-serif">μ</text>
						<text x="128" y="178" class="sv-label">μ−σ</text>
						<text x="260" y="178" class="sv-label">μ+σ</text>
						<text x="332" y="248" class="sv-serif">P(a ≤ X ≤ b)</text>
					</svg>
				{:else if resolved.kind === 'math-trig'}
					<svg
						class="sv-svg"
						viewBox="0 0 440 260"
						role="img"
						aria-labelledby={`sv-svg-${resolved.kind}`}
					>
						<title id={`sv-svg-${resolved.kind}`}>{resolved.title}</title>
						<path class="sv-ink-thin" d="M130 62 A 78 78 0 1 1 129.9 62 Z" />
						<path class="sv-axis" d="M40 140 H225 M130 45 V235" />
						<path class="sv-accent-line" d="M130 140 L180 80" />
						<path class="sv-accent-line-thin sv-dash" d="M180 80 V140 M130 140 H180" />
						<path class="sv-ink-thin" d="M162 140 A 32 32 0 0 0 151 115" />
						<text x="160" y="132" class="sv-serif">φ</text>
						<text x="184" y="112" class="sv-label">sin φ</text>
						<text x="146" y="156" class="sv-label">cos φ</text>
						<circle cx="180" cy="80" r="3.5" class="sv-accent-fill" />
						<path class="sv-axis" d="M245 140 H420 M245 82 V198" />
						<path
							class="sv-accent-line"
							d="M245 140 C 258 72 272 72 285 140 C 298 208 312 208 325 140 C 338 72 352 72 365 140 C 375 190 385 190 395 140"
						/>
						<path class="sv-axis sv-dash" d="M245 140 H420" />
						<text x="392" y="212" class="sv-label">2π</text>
					</svg>
				{:else if resolved.kind === 'math-growth'}
					<svg
						class="sv-svg"
						viewBox="0 0 440 260"
						role="img"
						aria-labelledby={`sv-svg-${resolved.kind}`}
					>
						<title id={`sv-svg-${resolved.kind}`}>{resolved.title}</title>
						<path
							class="sv-grid"
							d="M55 70 H405 M55 120 H405 M55 170 H405 M120 35 V218 M185 35 V218 M250 35 V218 M315 35 V218 M380 35 V218"
						/>
						<path class="sv-axis" d="M55 220 H410 M55 220 V32" />
						<rect x="78" y="198" width="24" height="22" class="sv-data-bar" />
						<rect x="138" y="184" width="24" height="36" class="sv-data-bar" />
						<rect x="198" y="166" width="24" height="54" class="sv-data-bar" />
						<rect x="258" y="140" width="24" height="80" class="sv-data-bar" />
						<rect x="318" y="104" width="24" height="116" class="sv-data-bar" />
						<path class="sv-accent-line" d="M58 212 C 150 208 232 186 352 44" />
						<text x="356" y="40" class="sv-serif">aₙ</text>
						<text x="398" y="238" class="sv-label">n</text>
						<text x="74" y="242" class="sv-label">q &gt; 1</text>
					</svg>
				{:else if resolved.kind === 'math-functions'}
					<svg
						class="sv-svg"
						viewBox="0 0 440 260"
						role="img"
						aria-labelledby={`sv-svg-${resolved.kind}`}
					>
						<title id={`sv-svg-${resolved.kind}`}>{resolved.title}</title>
						<path
							class="sv-grid"
							d="M45 70 H405 M45 115 H405 M45 160 H405 M105 35 V220 M165 35 V220 M225 35 V220 M285 35 V220 M345 35 V220"
						/>
						<path class="sv-axis" d="M45 175 H408 M220 32 V225" />
						<path class="sv-ink" d="M70 212 L380 72" />
						<path class="sv-accent-line" d="M90 212 Q 225 12 360 212" />
						<circle cx="151" cy="156" r="4" class="sv-accent-fill" />
						<circle cx="299" cy="108" r="4" class="sv-accent-fill" />
						<text x="330" y="98" class="sv-serif">f(x)</text>
						<text x="86" y="196" class="sv-serif">g(x)</text>
						<text x="160" y="146" class="sv-label">S₁</text>
						<text x="306" y="98" class="sv-label">S₂</text>
					</svg>
				{:else if resolved.kind === 'phys-mechanics'}
					<svg
						class="sv-svg"
						viewBox="0 0 440 260"
						role="img"
						aria-labelledby={`sv-svg-${resolved.kind}`}
					>
						<title id={`sv-svg-${resolved.kind}`}>{resolved.title}</title>
						<defs>
							<marker
								id="sv-arw-mech"
								viewBox="0 0 8 8"
								refX="6"
								refY="4"
								markerWidth="6"
								markerHeight="6"
								orient="auto"
							>
								<path d="M0 0 L8 4 L0 8 Z" class="sv-ink-fill" />
							</marker>
							<marker
								id="sv-arw-mech-a"
								viewBox="0 0 8 8"
								refX="6"
								refY="4"
								markerWidth="6"
								markerHeight="6"
								orient="auto"
							>
								<path d="M0 0 L8 4 L0 8 Z" class="sv-accent-fill" />
							</marker>
						</defs>
						<path class="sv-axis" d="M45 225 H405" />
						<path class="sv-sheet-fill sv-ink-thin" d="M60 225 L370 225 L370 120 Z" />
						<path class="sv-ink-thin" d="M108 225 A 48 48 0 0 1 105.5 209.6" />
						<text x="114" y="214" class="sv-label">α</text>
						<rect
							x="182"
							y="156"
							width="56"
							height="34"
							transform="rotate(-18.7 210 173)"
							class="sv-shape"
						/>
						<path class="sv-ink" d="M210 173 V230" marker-end="url(#sv-arw-mech)" />
						<path class="sv-ink" d="M210 173 L194 128" marker-end="url(#sv-arw-mech)" />
						<path class="sv-accent-line" d="M210 173 L158 190" marker-end="url(#sv-arw-mech-a)" />
						<text x="218" y="224" class="sv-serif">F_G</text>
						<text x="166" y="122" class="sv-serif">F_N</text>
						<text x="128" y="198" class="sv-serif">F_H</text>
					</svg>
				{:else if resolved.kind === 'phys-thermo'}
					<svg
						class="sv-svg"
						viewBox="0 0 440 260"
						role="img"
						aria-labelledby={`sv-svg-${resolved.kind}`}
					>
						<title id={`sv-svg-${resolved.kind}`}>{resolved.title}</title>
						<path
							class="sv-grid"
							d="M70 80 H400 M70 130 H400 M70 180 H400 M130 40 V228 M200 40 V228 M270 40 V228 M340 40 V228"
						/>
						<path class="sv-axis" d="M70 228 H404 M70 228 V36" />
						<path class="sv-ink-thin sv-dash" d="M100 208 C 170 100 240 66 372 58" />
						<path class="sv-area" d="M120 196 L170 96 L330 78 L300 170 Z" />
						<text x="46" y="48" class="sv-serif">p</text>
						<text x="398" y="246" class="sv-serif">V</text>
						<text x="210" y="72" class="sv-label">T = konst.</text>
						<text x="206" y="140" class="sv-serif">W</text>
					</svg>
				{:else if resolved.kind === 'phys-electro'}
					<svg
						class="sv-svg"
						viewBox="0 0 440 260"
						role="img"
						aria-labelledby={`sv-svg-${resolved.kind}`}
					>
						<title id={`sv-svg-${resolved.kind}`}>{resolved.title}</title>
						<defs>
							<marker
								id="sv-arw-el"
								viewBox="0 0 8 8"
								refX="6"
								refY="4"
								markerWidth="6"
								markerHeight="6"
								orient="auto"
							>
								<path d="M0 0 L8 4 L0 8 Z" class="sv-accent-fill" />
							</marker>
						</defs>
						<path
							class="sv-accent-line-thin"
							d="M138 130 C 180 58 260 58 302 130"
							marker-end="url(#sv-arw-el)"
						/>
						<path
							class="sv-accent-line-thin"
							d="M140 140 C 190 104 250 104 300 140"
							marker-end="url(#sv-arw-el)"
						/>
						<path
							class="sv-accent-line-thin"
							d="M140 140 C 190 176 250 176 300 140"
							marker-end="url(#sv-arw-el)"
						/>
						<path
							class="sv-accent-line-thin"
							d="M138 150 C 180 222 260 222 302 150"
							marker-end="url(#sv-arw-el)"
						/>
						<circle cx="120" cy="140" r="19" class="sv-charge-pos" />
						<circle cx="320" cy="140" r="19" class="sv-charge-neg" />
						<text x="115" y="145" class="sv-serif-strong">+</text>
						<text x="317" y="146" class="sv-serif-strong">−</text>
						<circle cx="220" cy="140" r="7" class="sv-accent-fill" />
						<path class="sv-ink" d="M227 140 H272" marker-end="url(#sv-arw-el)" />
						<path class="sv-accent-line" d="M220 133 V86" marker-end="url(#sv-arw-el)" />
						<text x="278" y="132" class="sv-serif">v</text>
						<text x="228" y="84" class="sv-serif">F_L</text>
						<text x="196" y="188" class="sv-serif">q</text>
					</svg>
				{:else if resolved.kind === 'phys-waves'}
					<svg
						class="sv-svg"
						viewBox="0 0 440 260"
						role="img"
						aria-labelledby={`sv-svg-${resolved.kind}`}
					>
						<title id={`sv-svg-${resolved.kind}`}>{resolved.title}</title>
						<defs>
							<marker
								id="sv-arw-wv"
								viewBox="0 0 8 8"
								refX="6"
								refY="4"
								markerWidth="6"
								markerHeight="6"
								orient="auto"
							>
								<path d="M0 0 L8 4 L0 8 Z" class="sv-ink-fill" />
							</marker>
						</defs>
						<path class="sv-axis" d="M45 150 H410 M55 70 V230" />
						<path class="sv-axis sv-dash" d="M55 150 H405" />
						<path
							class="sv-accent-line"
							d="M55 150 C 75 70 95 70 115 150 C 135 230 155 230 175 150 C 195 70 215 70 235 150 C 255 230 275 230 295 150 C 315 70 335 70 355 150 C 372 215 386 215 400 150"
						/>
						<path
							class="sv-ink sv-dash"
							d="M70 150 V79"
							marker-start="url(#sv-arw-wv)"
							marker-end="url(#sv-arw-wv)"
						/>
						<path
							class="sv-ink"
							d="M115 236 H235"
							marker-start="url(#sv-arw-wv)"
							marker-end="url(#sv-arw-wv)"
						/>
						<text x="52" y="76" class="sv-serif">A</text>
						<text x="168" y="252" class="sv-serif">λ</text>
						<text x="398" y="240" class="sv-label">x</text>
					</svg>
				{:else if resolved.kind === 'phys-optics'}
					<svg
						class="sv-svg"
						viewBox="0 0 440 260"
						role="img"
						aria-labelledby={`sv-svg-${resolved.kind}`}
					>
						<title id={`sv-svg-${resolved.kind}`}>{resolved.title}</title>
						<defs>
							<marker
								id="sv-arw-opt"
								viewBox="0 0 8 8"
								refX="6"
								refY="4"
								markerWidth="6"
								markerHeight="6"
								orient="auto"
							>
								<path d="M0 0 L8 4 L0 8 Z" class="sv-accent-fill" />
							</marker>
						</defs>
						<path class="sv-axis" d="M35 150 H410" />
						<path
							class="sv-sheet-fill sv-ink"
							d="M220 54 C 238 96 238 204 220 246 C 202 204 202 96 220 54 Z"
						/>
						<path
							class="sv-accent-line-thin"
							d="M120 95 H220 L287 187"
							marker-end="url(#sv-arw-opt)"
						/>
						<path class="sv-accent-line-thin" d="M120 95 L287 187" marker-end="url(#sv-arw-opt)" />
						<path class="sv-ink" d="M120 150 V95" marker-end="url(#sv-arw-opt)" />
						<path class="sv-accent-line" d="M287 150 V187" marker-end="url(#sv-arw-opt)" />
						<circle cx="180" cy="150" r="3" class="sv-accent-fill" />
						<circle cx="260" cy="150" r="3" class="sv-accent-fill" />
						<text x="172" y="172" class="sv-serif">F</text>
						<text x="254" y="172" class="sv-serif">F′</text>
						<text x="104" y="136" class="sv-serif">G</text>
						<text x="296" y="162" class="sv-serif">B</text>
					</svg>
				{:else if resolved.kind === 'phys-optics-wave'}
					<svg
						class="sv-svg"
						viewBox="0 0 440 260"
						role="img"
						aria-labelledby={`sv-svg-${resolved.kind}`}
					>
						<title id={`sv-svg-${resolved.kind}`}>{resolved.title}</title>
						<rect x="118" y="28" width="10" height="70" class="sv-shape" />
						<rect x="118" y="112" width="10" height="36" class="sv-shape" />
						<rect x="118" y="162" width="10" height="70" class="sv-shape" />
						<path
							class="sv-accent-line-thin"
							d="M130 105 Q 250 70 378 62 M130 105 Q 250 105 378 128 M130 105 Q 250 140 378 194"
						/>
						<path
							class="sv-ink-thin"
							d="M130 155 Q 250 120 378 130 M130 155 Q 250 155 378 194 M130 155 Q 250 190 378 220"
						/>
						<rect x="382" y="28" width="12" height="204" class="sv-shape" />
						<rect x="398" y="60" width="30" height="8" class="sv-accent-fill" />
						<rect x="398" y="118" width="18" height="8" class="sv-ink-fill" />
						<rect x="398" y="176" width="30" height="8" class="sv-accent-fill" />
						<path class="sv-axis sv-dash" d="M60 105 H118 M60 155 H118" />
						<text x="34" y="108" class="sv-label">S₁</text>
						<text x="34" y="158" class="sv-label">S₂</text>
						<text x="396" y="250" class="sv-label">SCHIRM</text>
						<text x="230" y="50" class="sv-serif">Δs = k · λ</text>
					</svg>
				{:else if resolved.kind === 'phys-quantum'}
					<svg
						class="sv-svg"
						viewBox="0 0 440 260"
						role="img"
						aria-labelledby={`sv-svg-${resolved.kind}`}
					>
						<title id={`sv-svg-${resolved.kind}`}>{resolved.title}</title>
						<path
							class="sv-grid"
							d="M65 90 H400 M65 140 H400 M65 190 H400 M150 40 V220 M260 40 V220 M350 40 V220"
						/>
						<path class="sv-axis" d="M65 220 H404 M65 220 V32" />
						<path
							class="sv-accent-line"
							d="M70 62 C 112 116 128 134 160 152 C 218 182 288 198 390 204"
						/>
						<path class="sv-ink sv-dash" d="M160 152 V220 M260 184 V220" />
						<path class="sv-axis sv-dash" d="M65 106 H160 M65 184 H260" />
						<text x="58" y="58" class="sv-serif">N₀</text>
						<text x="44" y="108" class="sv-label">N₀/2</text>
						<text x="44" y="186" class="sv-label">N₀/4</text>
						<text x="150" y="240" class="sv-label">T½</text>
						<text x="248" y="240" class="sv-label">2 T½</text>
						<text x="330" y="204" class="sv-serif">N(t)</text>
					</svg>
				{:else if resolved.kind === 'chem-atom'}
					<svg
						class="sv-svg"
						viewBox="0 0 440 260"
						role="img"
						aria-labelledby={`sv-svg-${resolved.kind}`}
					>
						<title id={`sv-svg-${resolved.kind}`}>{resolved.title}</title>
						<circle cx="150" cy="135" r="98" class="sv-ink-thin sv-dash" />
						<circle cx="150" cy="135" r="72" class="sv-ink-thin" />
						<circle cx="150" cy="135" r="46" class="sv-ink-thin" />
						<circle cx="150" cy="135" r="20" class="sv-nucleus" />
						<circle cx="196" cy="135" r="4" class="sv-accent-fill" />
						<circle cx="104" cy="135" r="4" class="sv-accent-fill" />
						<circle cx="150" cy="73" r="4" class="sv-accent-fill" />
						<circle cx="150" cy="197" r="4" class="sv-accent-fill" />
						<circle cx="201" cy="82" r="4" class="sv-accent-fill" />
						<circle cx="99" cy="82" r="4" class="sv-accent-fill" />
						<circle cx="201" cy="188" r="4" class="sv-accent-fill" />
						<circle cx="99" cy="188" r="4" class="sv-accent-fill" />
						<circle cx="230" cy="72" r="4" class="sv-accent-fill" />
						<circle cx="248" cy="135" r="4" class="sv-accent-fill" />
						<circle cx="70" cy="98" r="4" class="sv-accent-fill" />
						<text x="128" y="172" class="sv-label">KERN</text>
						<text x="196" y="108" class="sv-label">K · 2e⁻</text>
						<text x="244" y="94" class="sv-label">L · 8e⁻</text>
						<text x="252" y="158" class="sv-label">M</text>
						<path class="sv-accent-line-thin" d="M264 172 H242" />
						<text x="272" y="176" class="sv-serif">Valenz</text>
						<text x="272" y="198" class="sv-label">äusserste Schale</text>
					</svg>
				{:else if resolved.kind === 'chem-bonding'}
					<svg
						class="sv-svg"
						viewBox="0 0 440 260"
						role="img"
						aria-labelledby={`sv-svg-${resolved.kind}`}
					>
						<title id={`sv-svg-${resolved.kind}`}>{resolved.title}</title>
						<path
							class="sv-ink"
							d="M200 118 V66 M174 150 L118 112 M226 150 L286 176 M198 162 L170 206"
						/>
						<path class="sv-ink-thin sv-dash" d="M200 118 V66" />
						<circle cx="200" cy="140" r="24" class="sv-charge-pos" />
						<circle cx="200" cy="52" r="16" class="sv-shape" />
						<circle cx="100" cy="104" r="16" class="sv-shape" />
						<circle cx="300" cy="184" r="16" class="sv-shape" />
						<circle cx="162" cy="216" r="16" class="sv-shape" />
						<text x="196" y="146" class="sv-serif-strong">C</text>
						<text x="196" y="58" class="sv-serif-strong">H</text>
						<text x="96" y="110" class="sv-serif-strong">H</text>
						<text x="296" y="190" class="sv-serif-strong">H</text>
						<text x="158" y="222" class="sv-serif-strong">H</text>
						<path class="sv-accent-line-thin" d="M222 130 A 30 30 0 0 0 219 154" />
						<text x="268" y="92" class="sv-serif">109,5°</text>
						<text x="40" y="236" class="sv-label">TETRAEDER · VIER BINDUNGSPAARE</text>
					</svg>
				{:else if resolved.kind === 'chem-equilibrium'}
					<svg
						class="sv-svg"
						viewBox="0 0 440 260"
						role="img"
						aria-labelledby={`sv-svg-${resolved.kind}`}
					>
						<title id={`sv-svg-${resolved.kind}`}>{resolved.title}</title>
						<path
							class="sv-grid"
							d="M65 80 H400 M65 130 H400 M65 180 H400 M150 40 V228 M250 40 V228 M350 40 V228"
						/>
						<path class="sv-axis" d="M65 228 H404 M65 228 V36" />
						<path class="sv-ink-thin" d="M78 170 H135 M330 198 H392" />
						<path
							class="sv-accent-line"
							d="M78 170 C 140 170 160 68 202 68 C 238 68 250 150 286 186 C 304 200 322 198 360 198"
						/>
						<path
							class="sv-ink-thin sv-dash"
							d="M78 170 C 138 170 158 112 202 112 C 238 112 250 172 286 190 C 304 198 322 198 360 198"
						/>
						<text x="32" y="46" class="sv-serif">E</text>
						<text x="392" y="246" class="sv-label">Reaktionsverlauf</text>
						<text x="76" y="186" class="sv-serif">Edukte</text>
						<text x="336" y="216" class="sv-serif">Produkte</text>
						<text x="220" y="62" class="sv-label">E_A</text>
						<text x="292" y="148" class="sv-label">Katalysator</text>
						<text x="218" y="230" class="sv-label">ΔH</text>
					</svg>
				{:else if resolved.kind === 'chem-acids'}
					<svg
						class="sv-svg"
						viewBox="0 0 440 260"
						role="img"
						aria-labelledby={`sv-svg-${resolved.kind}`}
					>
						<title id={`sv-svg-${resolved.kind}`}>{resolved.title}</title>
						<g>
							{#each Array.from({ length: 15 }, (_, i) => i) as value (value)}
								<rect
									x={40 + value * 24}
									y="46"
									width="24"
									height="30"
									class={value === 7
										? 'sv-accent-fill'
										: value < 7
											? 'sv-accent-wash'
											: 'sv-sheet-fill'}
								/>
								<text
									x={52 + value * 24}
									y="65"
									text-anchor="middle"
									class={value === 7 ? 'sv-label' : 'sv-label'}
								>
									{value}
								</text>
							{/each}
						</g>
						<text x="40" y="94" class="sv-label">SAUER</text>
						<text x="196" y="94" class="sv-label">NEUTRAL</text>
						<text x="356" y="94" class="sv-label">BASISCH</text>
						<path class="sv-axis" d="M70 238 H404 M70 238 V132" />
						<path
							class="sv-accent-line"
							d="M78 230 C 150 228 230 224 270 194 C 286 178 292 152 300 138 C 328 134 360 134 395 136"
						/>
						<path class="sv-accent-line-thin sv-dash" d="M294 176 V238" />
						<text x="298" y="160" class="sv-label">Äquivalenzpunkt</text>
						<text x="48" y="148" class="sv-serif">pH</text>
						<text x="388" y="252" class="sv-label">V</text>
					</svg>
				{:else if resolved.kind === 'chem-redox'}
					<svg
						class="sv-svg"
						viewBox="0 0 440 260"
						role="img"
						aria-labelledby={`sv-svg-${resolved.kind}`}
					>
						<title id={`sv-svg-${resolved.kind}`}>{resolved.title}</title>
						<defs>
							<marker
								id="sv-arw-redox"
								viewBox="0 0 8 8"
								refX="6"
								refY="4"
								markerWidth="6"
								markerHeight="6"
								orient="auto"
							>
								<path d="M0 0 L8 4 L0 8 Z" class="sv-accent-fill" />
							</marker>
						</defs>
						<rect x="60" y="112" width="118" height="108" class="sv-sheet-fill sv-ink-thin" />
						<rect x="264" y="112" width="118" height="108" class="sv-sheet-fill sv-ink-thin" />
						<rect x="68" y="164" width="102" height="48" class="sv-accent-wash" />
						<rect x="272" y="164" width="102" height="48" class="sv-accent-wash" />
						<rect x="108" y="66" width="14" height="126" class="sv-ink-fill" />
						<rect x="318" y="66" width="14" height="126" class="sv-ink-fill" />
						<path class="sv-accent-line" d="M115 62 V36 H325 V62" marker-end="url(#sv-arw-redox)" />
						<path class="sv-ink-thin sv-dash" d="M164 128 C 186 78 256 78 278 128" />
						<text x="200" y="30" class="sv-serif">e⁻</text>
						<text x="200" y="98" class="sv-label">Salzbrücke</text>
						<text x="84" y="242" class="sv-label">ANODE · OXIDATION</text>
						<text x="280" y="242" class="sv-label">KATHODE · REDUKTION</text>
						<text x="90" y="154" class="sv-serif">−</text>
						<text x="300" y="154" class="sv-serif">+</text>
					</svg>
				{:else if resolved.kind === 'chem-organic'}
					<svg
						class="sv-svg"
						viewBox="0 0 440 260"
						role="img"
						aria-labelledby={`sv-svg-${resolved.kind}`}
					>
						<title id={`sv-svg-${resolved.kind}`}>{resolved.title}</title>
						<path
							class="sv-sheet-fill sv-ink"
							d="M100 100 L145 74 L190 100 L190 150 L145 176 L100 150 Z"
						/>
						<path class="sv-accent-line-thin" d="M112 108 L144 90 L178 108" />
						<path class="sv-accent-line-thin" d="M112 142 L144 160 L178 142" />
						<text x="128" y="146" class="sv-serif">C₆H₆</text>
						<path class="sv-ink" d="M268 148 L306 120 L344 148 L382 120" />
						<text x="258" y="166" class="sv-label">C</text>
						<text x="300" y="112" class="sv-label">C</text>
						<text x="340" y="166" class="sv-label">O</text>
						<text x="386" y="122" class="sv-label">H</text>
						<text x="292" y="186" class="sv-label">–OH · ALKOHOL</text>
						<text x="86" y="212" class="sv-label">AROMATISCHER RING</text>
						<text x="258" y="212" class="sv-label">FUNKTIONELLE GRUPPE</text>
					</svg>
				{:else if resolved.kind === 'bio-cell'}
					<svg
						class="sv-svg"
						viewBox="0 0 440 260"
						role="img"
						aria-labelledby={`sv-svg-${resolved.kind}`}
					>
						<title id={`sv-svg-${resolved.kind}`}>{resolved.title}</title>
						<ellipse cx="190" cy="132" rx="150" ry="104" class="sv-sheet-fill sv-ink" />
						<ellipse cx="190" cy="132" rx="139" ry="93" class="sv-ink-thin" />
						<circle cx="148" cy="116" r="38" class="sv-charge-pos" />
						<circle cx="148" cy="116" r="13" class="sv-accent-fill" />
						<path
							class="sv-accent-line-thin"
							d="M188 108 C 212 92 236 112 258 96 C 274 84 292 98 306 94"
						/>
						<path class="sv-accent-line-thin" d="M192 148 C 218 136 240 158 264 146" />
						<ellipse
							cx="250"
							cy="176"
							rx="34"
							ry="15"
							transform="rotate(-16 250 176)"
							class="sv-shape"
						/>
						<path class="sv-accent-line-thin" d="M224 180 Q 236 168 248 180 Q 260 192 274 174" />
						<circle cx="232" cy="92" r="4" class="sv-ink-fill" />
						<circle cx="244" cy="82" r="4" class="sv-ink-fill" />
						<circle cx="222" cy="108" r="4" class="sv-ink-fill" />
						<text x="126" y="120" class="sv-label">KERN</text>
						<text x="286" y="182" class="sv-label">MITO</text>
						<text x="300" y="130" class="sv-label">ER</text>
						<text x="58" y="64" class="sv-label">BIOMEMBRAN</text>
						<text x="304" y="76" class="sv-label">RIBOSOMEN</text>
					</svg>
				{:else if resolved.kind === 'bio-metabolism'}
					<svg
						class="sv-svg"
						viewBox="0 0 440 260"
						role="img"
						aria-labelledby={`sv-svg-${resolved.kind}`}
					>
						<title id={`sv-svg-${resolved.kind}`}>{resolved.title}</title>
						<path
							class="sv-sheet-fill sv-ink"
							d="M46 74 C 82 48 132 48 168 74 L168 96 C 142 102 142 146 168 152 L168 184 C 132 212 82 212 46 184 Z"
						/>
						<path class="sv-accent-line-thin" d="M112 98 L112 152" />
						<ellipse cx="128" cy="126" rx="22" ry="16" class="sv-accent-wash sv-accent-line-thin" />
						<text x="58" y="232" class="sv-label">ENZYM · AKTIVES ZENTRUM</text>
						<text x="186" y="130" class="sv-serif">Substrat</text>
						<path class="sv-ink-thin" d="M176 126 H194" />
						<path class="sv-axis" d="M250 222 H410 M250 222 V60" />
						<path
							class="sv-accent-line"
							d="M260 188 C 292 188 304 108 330 108 C 352 108 362 176 400 188"
						/>
						<path
							class="sv-ink-thin sv-dash"
							d="M260 188 C 292 188 304 140 330 140 C 352 140 362 180 400 188"
						/>
						<text x="336" y="96" class="sv-label">E_A</text>
						<text x="336" y="154" class="sv-label">mit Enzym</text>
						<text x="246" y="58" class="sv-serif">ATP</text>
						<text x="370" y="238" class="sv-label">ADP + Pᵢ</text>
					</svg>
				{:else if resolved.kind === 'bio-genetics'}
					<svg
						class="sv-svg"
						viewBox="0 0 440 260"
						role="img"
						aria-labelledby={`sv-svg-${resolved.kind}`}
					>
						<title id={`sv-svg-${resolved.kind}`}>{resolved.title}</title>
						<path
							class="sv-accent-line"
							d="M86 44 C 154 76 74 108 142 140 C 74 172 154 204 92 232"
						/>
						<path class="sv-ink" d="M148 44 C 80 76 160 108 92 140 C 160 172 80 204 142 232" />
						<path
							class="sv-ink-thin"
							d="M94 62 H140 M136 78 H98 M96 96 H138 M138 112 H94 M98 130 H136 M134 146 H96 M94 164 H138 M138 180 H94 M96 198 H136"
						/>
						<text x="72" y="252" class="sv-label">DNA-DOPPELHELIX</text>
						<rect x="246" y="68" width="168" height="42" class="sv-sheet-fill sv-ink-thin" />
						<rect x="246" y="110" width="56" height="54" class="sv-sheet-fill sv-ink-thin" />
						<rect x="302" y="110" width="56" height="54" class="sv-sheet-fill sv-ink-thin" />
						<rect x="358" y="110" width="56" height="54" class="sv-sheet-fill sv-ink-thin" />
						<rect x="246" y="164" width="56" height="54" class="sv-sheet-fill sv-ink-thin" />
						<rect x="302" y="164" width="56" height="54" class="sv-sheet-fill sv-ink-thin" />
						<rect x="358" y="164" width="56" height="54" class="sv-accent-wash sv-ink-thin" />
						<text x="286" y="96" class="sv-serif">Aa × Aa</text>
						<text x="266" y="144" class="sv-serif-strong">A</text>
						<text x="322" y="144" class="sv-serif-strong">a</text>
						<text x="266" y="198" class="sv-serif-strong">A</text>
						<text x="322" y="198" class="sv-serif-strong">a</text>
						<text x="368" y="198" class="sv-serif">aa</text>
						<text x="300" y="250" class="sv-label">PUNNETT · 3 : 1</text>
					</svg>
				{:else if resolved.kind === 'bio-immune'}
					<svg
						class="sv-svg"
						viewBox="0 0 440 260"
						role="img"
						aria-labelledby={`sv-svg-${resolved.kind}`}
					>
						<title id={`sv-svg-${resolved.kind}`}>{resolved.title}</title>
						<path class="sv-ink" d="M220 226 V150 M220 150 L158 82 M220 150 L282 82" />
						<path class="sv-accent-line" d="M220 206 V150" />
						<circle cx="158" cy="82" r="9" class="sv-accent-wash sv-accent-line-thin" />
						<circle cx="282" cy="82" r="9" class="sv-accent-wash sv-accent-line-thin" />
						<path class="sv-ink-thin" d="M96 190 V140 M96 140 L56 96 M96 140 L136 96" />
						<circle cx="56" cy="96" r="7" class="sv-sheet-fill sv-ink-thin" />
						<circle cx="136" cy="96" r="7" class="sv-sheet-fill sv-ink-thin" />
						<path class="sv-ink-thin" d="M344 190 V140 M344 140 L304 96 M344 140 L384 96" />
						<circle cx="304" cy="96" r="7" class="sv-sheet-fill sv-ink-thin" />
						<circle cx="384" cy="96" r="7" class="sv-sheet-fill sv-ink-thin" />
						<circle cx="220" cy="48" r="12" class="sv-accent-fill" />
						<text x="236" y="52" class="sv-label">ANTIGEN</text>
						<text x="188" y="246" class="sv-label">ANTIKÖRPER</text>
						<text x="40" y="224" class="sv-label">BINDUNG</text>
					</svg>
				{:else if resolved.kind === 'bio-nervous'}
					<svg
						class="sv-svg"
						viewBox="0 0 440 260"
						role="img"
						aria-labelledby={`sv-svg-${resolved.kind}`}
					>
						<title id={`sv-svg-${resolved.kind}`}>{resolved.title}</title>
						<path
							class="sv-grid"
							d="M65 80 H405 M65 115 H405 M65 150 H405 M65 185 H405 M135 40 V228 M205 40 V228 M275 40 V228 M345 40 V228"
						/>
						<path class="sv-axis" d="M65 226 H404 M65 226 V36" />
						<path class="sv-axis sv-dash" d="M65 150 H400" />
						<path
							class="sv-accent-line"
							d="M68 186 L128 186 C 144 186 148 170 158 170 C 182 170 188 74 216 70 C 242 66 250 204 276 204 C 300 204 306 186 340 186 L398 186"
						/>
						<text x="28" y="62" class="sv-serif">mV</text>
						<text x="336" y="146" class="sv-label">SCHWELLE · −55 mV</text>
						<text x="70" y="206" class="sv-label">RUHE · −70 mV</text>
						<text x="196" y="56" class="sv-label">SPIKE</text>
						<text x="382" y="248" class="sv-label">t</text>
					</svg>
				{:else if resolved.kind === 'bio-human'}
					<svg
						class="sv-svg"
						viewBox="0 0 440 260"
						role="img"
						aria-labelledby={`sv-svg-${resolved.kind}`}
					>
						<title id={`sv-svg-${resolved.kind}`}>{resolved.title}</title>
						<defs>
							<marker
								id="sv-arw-bio"
								viewBox="0 0 8 8"
								refX="6"
								refY="4"
								markerWidth="6"
								markerHeight="6"
								orient="auto"
							>
								<path d="M0 0 L8 4 L0 8 Z" class="sv-accent-fill" />
							</marker>
						</defs>
						<rect x="320" y="42" width="84" height="44" class="sv-shape" />
						<rect x="320" y="176" width="84" height="44" class="sv-shape" />
						<circle cx="150" cy="132" r="34" class="sv-charge-pos" />
						<path
							class="sv-accent-line"
							d="M170 108 C 220 52 276 46 316 62"
							marker-end="url(#sv-arw-bio)"
						/>
						<path
							class="sv-ink-thin"
							d="M340 90 C 292 116 238 116 182 126"
							marker-end="url(#sv-arw-bio)"
						/>
						<path
							class="sv-ink-thin"
							d="M168 158 C 220 216 276 220 316 198"
							marker-end="url(#sv-arw-bio)"
						/>
						<path
							class="sv-accent-line"
							d="M344 172 C 290 146 240 144 182 142"
							marker-end="url(#sv-arw-bio)"
						/>
						<text x="330" y="68" class="sv-serif">Lunge</text>
						<text x="330" y="202" class="sv-serif">Körper</text>
						<text x="128" y="138" class="sv-label">HERZ</text>
						<text x="330" y="106" class="sv-label">O₂ / CO₂</text>
					</svg>
				{:else if resolved.kind === 'bio-evolution'}
					<svg
						class="sv-svg"
						viewBox="0 0 440 260"
						role="img"
						aria-labelledby={`sv-svg-${resolved.kind}`}
					>
						<title id={`sv-svg-${resolved.kind}`}>{resolved.title}</title>
						<path
							class="sv-ink"
							d="M220 232 C 220 200 218 182 218 160 C 180 138 140 128 96 96 M218 160 C 218 120 220 84 220 42 M218 160 C 262 138 304 126 344 94 M344 94 C 356 78 364 64 372 42"
						/>
						<path class="sv-accent-line" d="M218 160 C 218 116 220 78 220 42" />
						<text x="58" y="84" class="sv-serif">Frühe Linien</text>
						<text x="188" y="34" class="sv-serif">Wirbeltiere</text>
						<text x="284" y="82" class="sv-serif">Pilze</text>
						<text x="340" y="34" class="sv-serif">Pflanzen</text>
						<path class="sv-axis" d="M40 232 H400" />
						<text x="52" y="250" class="sv-label">GEMEINSAMER VORFAHRE</text>
					</svg>
				{:else if resolved.kind === 'bio-ecology'}
					<svg
						class="sv-svg"
						viewBox="0 0 440 260"
						role="img"
						aria-labelledby={`sv-svg-${resolved.kind}`}
					>
						<title id={`sv-svg-${resolved.kind}`}>{resolved.title}</title>
						<polygon points="30,228 410,228 370,188 70,188" class="sv-accent-wash sv-ink-thin" />
						<polygon points="70,186 370,186 330,146 110,146" class="sv-sheet-fill sv-ink-thin" />
						<polygon points="110,144 330,144 292,104 148,104" class="sv-accent-wash sv-ink-thin" />
						<polygon points="148,102 292,102 258,62 182,62" class="sv-accent-fill" />
						<text x="176" y="214" class="sv-label">PRODUZENTEN</text>
						<text x="196" y="172" class="sv-label">PRIMÄRKONSUMENTEN</text>
						<text x="204" y="130" class="sv-label">SEKUNDÄRKONSUMENTEN</text>
						<text x="190" y="88" class="sv-serif-strong">SPITZE</text>
						<path class="sv-axis" d="M38 44 V232" />
						<text x="22" y="38" class="sv-label">ENERGIE</text>
					</svg>
				{:else if resolved.kind === 'geo-switzerland'}
					<svg
						class="sv-svg"
						viewBox="0 0 440 260"
						role="img"
						aria-labelledby={`sv-svg-${resolved.kind}`}
					>
						<title id={`sv-svg-${resolved.kind}`}>{resolved.title}</title>
						<rect x="25" y="40" width="140" height="190" class="sv-sheet-fill" />
						<rect x="165" y="40" width="120" height="190" class="sv-sunken-fill" />
						<rect x="285" y="40" width="135" height="190" class="sv-sheet-fill" />
						<path
							class="sv-area"
							d="M25 214 L40 198 L60 204 L85 186 L110 196 L130 188 L165 202 L185 198 L215 190 L245 198 L275 192 L290 198 L310 152 L330 168 L345 112 L360 138 L375 84 L392 128 L405 108 L420 150 L420 214 Z"
						/>
						<text x="60" y="232" class="sv-label">JURA</text>
						<text x="196" y="232" class="sv-label">MITTELLAND</text>
						<text x="324" y="232" class="sv-label">ALPEN</text>
						<text x="70" y="250" class="sv-serif">10 %</text>
						<text x="214" y="250" class="sv-serif">30 %</text>
						<text x="344" y="250" class="sv-serif">60 %</text>
						<text x="352" y="74" class="sv-label">4634 m</text>
					</svg>
				{:else if resolved.kind === 'geo-tectonics'}
					<svg
						class="sv-svg"
						viewBox="0 0 440 260"
						role="img"
						aria-labelledby={`sv-svg-${resolved.kind}`}
					>
						<title id={`sv-svg-${resolved.kind}`}>{resolved.title}</title>
						<rect x="25" y="186" width="170" height="30" class="sv-sheet-fill sv-ink-thin" />
						<rect x="244" y="162" width="176" height="38" class="sv-sheet-fill sv-ink-thin" />
						<path class="sv-accent-line" d="M170 205 C 210 218 250 236 300 256" />
						<path class="sv-accent-line-thin sv-dash" d="M230 226 C 266 196 300 172 322 150" />
						<path class="sv-sheet-fill sv-ink" d="M298 162 L330 92 L362 162 Z" />
						<path class="sv-ink-thin" d="M330 92 C 326 72 340 62 334 44" />
						<path class="sv-ink" d="M60 198 H140" marker-end="url(#sv-arw-geo)" />
						<defs>
							<marker
								id="sv-arw-geo"
								viewBox="0 0 8 8"
								refX="6"
								refY="4"
								markerWidth="6"
								markerHeight="6"
								orient="auto"
							>
								<path d="M0 0 L8 4 L0 8 Z" class="sv-ink-fill" />
							</marker>
						</defs>
						<text x="40" y="240" class="sv-label">OZEANISCHE PLATTE</text>
						<text x="264" y="240" class="sv-label">KONTINENTALE PLATTE</text>
						<text x="224" y="252" class="sv-serif">Subduktion</text>
						<text x="340" y="104" class="sv-label">VULKAN</text>
						<text x="204" y="184" class="sv-label">ERDBEBENHERD</text>
					</svg>
				{:else if resolved.kind === 'geo-climate'}
					<svg
						class="sv-svg"
						viewBox="0 0 440 260"
						role="img"
						aria-labelledby={`sv-svg-${resolved.kind}`}
					>
						<title id={`sv-svg-${resolved.kind}`}>{resolved.title}</title>
						<path class="sv-grid" d="M52 70 H402 M52 110 H402 M52 150 H402 M52 190 H402" />
						<path class="sv-axis" d="M52 214 H404 M52 214 V38" />
						{#each [64, 54, 48, 42, 34, 28, 24, 28, 36, 46, 54, 62] as mm, idx (idx)}
							<rect x={60 + idx * 29} y={214 - mm} width="18" height={mm} class="sv-data-bar" />
						{/each}
						<path
							class="sv-accent-line"
							d="M69 166 C 102 158 120 142 156 126 C 192 112 214 100 243 96 C 272 94 300 104 330 120 C 360 134 382 148 404 158"
						/>
						{#each ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'] as m, idx (idx)}
							<text x={69 + idx * 29} y="232" class="sv-label">{m}</text>
						{/each}
						<text x="24" y="48" class="sv-serif">°C</text>
						<text x="408" y="120" class="sv-label">mm</text>
						<text x="290" y="56" class="sv-label">Temperatur</text>
						<text x="290" y="74" class="sv-label">Niederschlag</text>
					</svg>
				{:else if resolved.kind === 'geo-population'}
					<svg
						class="sv-svg"
						viewBox="0 0 440 260"
						role="img"
						aria-labelledby={`sv-svg-${resolved.kind}`}
					>
						<title id={`sv-svg-${resolved.kind}`}>{resolved.title}</title>
						<path class="sv-axis" d="M210 34 V226" />
						<rect x="80" y="56" width="130" height="26" class="sv-data-bar" />
						<rect x="210" y="56" width="132" height="26" class="sv-accent-wash sv-ink-thin" />
						<rect x="116" y="100" width="94" height="26" class="sv-data-bar" />
						<rect x="210" y="100" width="96" height="26" class="sv-accent-wash sv-ink-thin" />
						<rect x="126" y="144" width="84" height="26" class="sv-data-bar" />
						<rect x="210" y="144" width="88" height="26" class="sv-accent-wash sv-ink-thin" />
						<rect x="156" y="188" width="54" height="26" class="sv-data-bar" />
						<rect x="210" y="188" width="62" height="26" class="sv-accent-wash sv-ink-thin" />
						<text x="176" y="74" class="sv-label">0–14</text>
						<text x="180" y="118" class="sv-label">15–29</text>
						<text x="170" y="162" class="sv-label">30–64</text>
						<text x="184" y="206" class="sv-label">65+</text>
						<text x="86" y="42" class="sv-label">MÄNNER</text>
						<text x="268" y="42" class="sv-label">FRAUEN</text>
						<text x="48" y="244" class="sv-label">BEVÖLKERUNGSPYRAMIDE</text>
					</svg>
				{:else if resolved.kind === 'hist-chronology' || resolved.kind === 'hist-structure' || resolved.kind === 'de-epochs'}
					<div class="sv-chronology">
						{#each resolved.items.slice(0, 6) as item, idx (`${idx}-${item.period}`)}
							<div class="sv-chrono-item">
								<div class="sv-chrono-period">{item.period}</div>
								<div class="sv-chrono-title">{item.title || item.detail || 'Station'}</div>
							</div>
						{/each}
					</div>
				{:else if resolved.kind === 'hist-method'}
					<div class="sv-flow">
						<div class="sv-flow-row">
							<span class="sv-flow-num">01</span>
							<span class="sv-flow-term">Frage</span>
							<span class="sv-flow-text">Leitfrage, die die Untersuchung strukturiert.</span>
						</div>
						<div class="sv-flow-row">
							<span class="sv-flow-num">02</span>
							<span class="sv-flow-term">Quelle</span>
							<span class="sv-flow-text">Herkunft, Perspektive und Absicht prüfen.</span>
						</div>
						<div class="sv-flow-row">
							<span class="sv-flow-num">03</span>
							<span class="sv-flow-term">Kontext</span>
							<span class="sv-flow-text">Zeit, Raum, Akteure und Machtverhältnisse.</span>
						</div>
						<div class="sv-flow-row">
							<span class="sv-flow-num">04</span>
							<span class="sv-flow-term">Deutung</span>
							<span class="sv-flow-text">Begründetes Urteil mit Belegen und Abwägung.</span>
						</div>
					</div>
				{:else if resolved.kind === 'de-drama'}
					<div class="sv-steps">
						{#each dramaSteps as step, idx (step.title)}
							<div
								class={`sv-step ${idx === 2 ? 'is-peak' : ''}`}
								style={`min-height: ${[104, 140, 176, 140, 100][idx]}px`}
							>
								<small>{step.num} · {step.note}</small>
								<b>{step.title}</b>
							</div>
						{/each}
					</div>
				{:else if resolved.kind === 'de-lyric'}
					<div class="sv-layers">
						<div class="sv-layer">
							<b>Form &amp; Aufbau</b>
							<span>Strophen, Verse, Metrum und Reimschema bestimmen den äusseren Bau.</span>
						</div>
						<div class="sv-layer">
							<b>Sprache &amp; Stilmittel</b>
							<span>Bilder, Wortwahl, Klang und rhetorische Figuren erzeugen Atmosphäre.</span>
						</div>
						<div class="sv-layer">
							<b>Deutung &amp; Wirkung</b>
							<span>Thema, Stimmung und Absicht werden am Text begründet.</span>
						</div>
					</div>
				{:else if resolved.kind === 'de-epic'}
					<div class="sv-triad">
						<div class="sv-triad-col">
							<small>ZEITRAUM</small>
							<b>Erzählte Zeit</b>
							<span>Jahre oder Jahrzehnte, die die Handlung umfasst.</span>
						</div>
						<div class="sv-triad-col">
							<small>TEXTDAUER</small>
							<b>Erzählzeit</b>
							<span>Minuten bis Stunden Lesezeit — raffend oder dehnend.</span>
						</div>
						<div class="sv-triad-col">
							<small>STIMME</small>
							<b>Perspektive</b>
							<span>Auktorial, personal oder neutral erzählt.</span>
						</div>
					</div>
				{:else if resolved.kind === 'de-argument'}
					<div class="sv-flow">
						<div class="sv-flow-row">
							<span class="sv-flow-num">01</span>
							<span class="sv-flow-term">These</span>
							<span class="sv-flow-text">Klare Ausgangsposition mit Bezug zur Aufgabe.</span>
						</div>
						<div class="sv-flow-row">
							<span class="sv-flow-num">02</span>
							<span class="sv-flow-term">Argument</span>
							<span class="sv-flow-text">Behauptung mit nachvollziehbarer Begründung.</span>
						</div>
						<div class="sv-flow-row">
							<span class="sv-flow-num">03</span>
							<span class="sv-flow-term">Beleg</span>
							<span class="sv-flow-text">
								Textstelle, Beispiel oder Erfahrung stützt die Begründung.
							</span>
						</div>
						<div class="sv-flow-row">
							<span class="sv-flow-num">04</span>
							<span class="sv-flow-term">Schluss</span>
							<span class="sv-flow-text">Folgerung, Abwägung und Ausblick.</span>
						</div>
					</div>
				{:else if resolved.kind === 'de-oral'}
					<div class="sv-timebar">
						{#each oralMinutes as seg (seg.title)}
							<div class="sv-timebar-seg" style={`flex: ${seg.flex}`}>
								<small>{seg.min} MIN</small>
								<b>{seg.title}</b>
								<span>{seg.note}</span>
							</div>
						{/each}
					</div>
				{:else if resolved.kind === 'eng-grammar'}
					<div class="sv-grid-matrix">
						<span class="sv-matrix-head"></span>
						<span class="sv-matrix-head">SIMPLE</span>
						<span class="sv-matrix-head">PROGRESSIVE</span>
						<span class="sv-matrix-head">PERFECT</span>
						{#each grammarRows as row (row.label)}
							<span class="sv-matrix-row-head">{row.label.toUpperCase()}</span>
							{#each row.cells as cell, ci (`${row.label}-${ci}`)}
								<span class="sv-matrix-cell">{cell}</span>
							{/each}
						{/each}
					</div>
				{:else if resolved.kind === 'eng-reading'}
					<div class="sv-triad">
						<div class="sv-triad-col">
							<small>WHY</small>
							<b>Purpose</b>
							<span>Why the author writes and who is addressed.</span>
						</div>
						<div class="sv-triad-col">
							<small>HOW</small>
							<b>Tone</b>
							<span>Attitude, register and stylistic choices.</span>
						</div>
						<div class="sv-triad-col">
							<small>WHAT</small>
							<b>Structure</b>
							<span>Argument, paragraphs and rhetorical devices.</span>
						</div>
					</div>
				{:else if resolved.kind === 'eng-writing'}
					<div class="sv-flow">
						<div class="sv-flow-row">
							<span class="sv-flow-num">01</span>
							<span class="sv-flow-term">Introduction</span>
							<span class="sv-flow-text">Hook, context and a clear thesis statement.</span>
						</div>
						<div class="sv-flow-row">
							<span class="sv-flow-num">02</span>
							<span class="sv-flow-term">Body</span>
							<span class="sv-flow-text">Point, evidence and explanation in each paragraph.</span>
						</div>
						<div class="sv-flow-row">
							<span class="sv-flow-num">03</span>
							<span class="sv-flow-term">Conclusion</span>
							<span class="sv-flow-text">Synthesis of the argument and wider relevance.</span>
						</div>
					</div>
				{:else if resolved.kind === 'eng-vocabulary'}
					<div class="sv-triad">
						<div class="sv-triad-col">
							<small>FORMAL</small>
							<b>Academic &amp; official</b>
							<span>commence · assist · residence · subsequently</span>
						</div>
						<div class="sv-triad-col">
							<small>NEUTRAL</small>
							<b>Everyday standard</b>
							<span>start · help · home · later</span>
						</div>
						<div class="sv-triad-col">
							<small>INFORMAL</small>
							<b>Spoken &amp; idiomatic</b>
							<span>kick off · lend a hand · place · later on</span>
						</div>
					</div>
				{:else if resolved.kind === 'eng-oral'}
					<div class="sv-flow">
						<div class="sv-flow-row">
							<span class="sv-flow-num">01</span>
							<span class="sv-flow-term">Plot</span>
							<span class="sv-flow-text">Setting, conflict and narrative arc in two minutes.</span>
						</div>
						<div class="sv-flow-row">
							<span class="sv-flow-num">02</span>
							<span class="sv-flow-term">Analysis</span>
							<span class="sv-flow-text">
								Character, narrative technique and theme with evidence.
							</span>
						</div>
						<div class="sv-flow-row">
							<span class="sv-flow-num">03</span>
							<span class="sv-flow-term">Response</span>
							<span class="sv-flow-text">Personal evaluation and links to other texts.</span>
						</div>
					</div>
				{:else if resolved.kind === 'eng-literary'}
					<div class="sv-triad">
						<div class="sv-triad-col">
							<small>SETTING</small>
							<b>Time &amp; place</b>
							<span>Atmosphere, social context and symbolism.</span>
						</div>
						<div class="sv-triad-col">
							<small>CHARACTER</small>
							<b>Conflict &amp; change</b>
							<span>Motivation, relationships and development.</span>
						</div>
						<div class="sv-triad-col">
							<small>VOICE &amp; THEME</small>
							<b>Narration &amp; message</b>
							<span>Perspective, style and central ideas.</span>
						</div>
					</div>
				{/if}
			</div>

			<div class="sv-caption">
				<h3 id={`sv-title-${resolved.kind}`}>{resolved.title}</h3>
				<p>{resolved.description}</p>
				<dl class="sv-legend">
					{#each resolved.legend as item (item.term)}
						<div class="sv-legend-row">
							<dt>{item.term}</dt>
							<dd>{item.text}</dd>
						</div>
					{/each}
				</dl>
			</div>
		</figcaption>
	</figure>
{/if}
