<script lang="ts">
	import { BookMarked, Search, X } from '@lucide/svelte';
	import katex from 'katex';
	import { escapeHtml } from '$lib/markdown/obsidian';
	import { focusTrap } from '$lib/utils/focus-trap';

	interface FormulaItem {
		subject: 'Mathematik' | 'Physik' | 'Chemie' | 'Biologie';
		title: string;
		tex: string;
		note: string;
	}

	const ITEMS: FormulaItem[] = [
		{
			subject: 'Mathematik',
			title: 'Differentialquotient',
			tex: "f'(x_0) = \\lim_{h \\to 0} \\frac{f(x_0+h)-f(x_0)}{h}",
			note: 'Steigung der Tangente bei x₀'
		},
		{
			subject: 'Mathematik',
			title: 'Produkt- & Kettenregel',
			tex: "(uv)' = u'v+uv', \\quad (u(v))' = u'(v)\\cdot v'",
			note: 'Innere Ableitung nicht vergessen'
		},
		{
			subject: 'Mathematik',
			title: 'Hauptsatz der Analysis',
			tex: '\\int_a^b f(x)\\,dx = F(b) - F(a)',
			note: "Mit F'(x) = f(x)"
		},
		{
			subject: 'Mathematik',
			title: 'Skalar- & Kreuzprodukt',
			tex: '\\vec{a}\\cdot\\vec{b} = |\\vec{a}||\\vec{b}|\\cos\\varphi, \\quad |\\vec{a}\\times\\vec{b}| = |\\vec{a}||\\vec{b}|\\sin\\varphi',
			note: 'Orthogonalität: Skalarprodukt = 0'
		},
		{
			subject: 'Mathematik',
			title: 'Binomialverteilung',
			tex: 'P(X=k) = \\binom{n}{k} p^k (1-p)^{n-k}, \\quad E=np',
			note: 'Varianz: np(1−p)'
		},
		{
			subject: 'Physik',
			title: 'Grundgesetz & Energie',
			tex: 'F = m\\cdot a, \\quad E_{\\text{kin}} = \\tfrac{1}{2}mv^2, \\quad E_{\\text{pot}} = mgh',
			note: 'g = 9.81 m/s²'
		},
		{
			subject: 'Physik',
			title: 'Lorentzkraft',
			tex: 'F_L = q\\cdot v\\cdot B\\cdot\\sin\\alpha',
			note: 'Drei-Finger-Regel beachten'
		},
		{
			subject: 'Physik',
			title: 'Wellengleichung & Photon',
			tex: 'c = \\lambda\\cdot f, \\quad E = h\\cdot f',
			note: 'c = 3.00×10⁸ m/s, h = 6.63×10⁻³⁴ J·s'
		},
		{
			subject: 'Chemie',
			title: 'Stoffmenge & ideales Gas',
			tex: 'n = \\frac{m}{M} = c\\cdot V, \\quad pV = nRT',
			note: 'R = 8.314 J/(mol·K), Vₘ(NTP) = 22.4 L/mol'
		},
		{
			subject: 'Chemie',
			title: 'pH-Wert & Puffer',
			tex: '\\text{pH} = -\\log_{10}[\\text{H}_3\\text{O}^+], \\quad \\text{pH} = \\text{p}K_S + \\log\\frac{[A^-]}{[HA]}',
			note: 'Halbäquivalenzpunkt: pH = pKs'
		},
		{
			subject: 'Biologie',
			title: 'Zellatmung (Bilanz)',
			tex: '\\text{C}_6\\text{H}_{12}\\text{O}_6 + 6\\,\\text{O}_2 \\to 6\\,\\text{CO}_2 + 6\\,\\text{H}_2\\text{O} + \\text{ATP}',
			note: '≈ 30–32 ATP pro Glukose'
		},
		{
			subject: 'Biologie',
			title: 'Hardy-Weinberg',
			tex: 'p + q = 1, \\quad p^2 + 2pq + q^2 = 1',
			note: 'Allelfrequenzen im Gleichgewicht'
		}
	];

	let open = $state(false);
	let query = $state('');
	let subject = $state('Alle');

	const filtered = $derived(
		ITEMS.filter((item) => {
			if (subject !== 'Alle' && item.subject !== subject) return false;
			if (!query.trim()) return true;
			const q = query.toLowerCase();
			return (
				item.title.toLowerCase().includes(q) ||
				item.subject.toLowerCase().includes(q) ||
				item.note.toLowerCase().includes(q)
			);
		})
	);

	function renderTex(tex: string): string {
		try {
			return katex.renderToString(tex, {
				displayMode: true,
				throwOnError: true,
				strict: 'ignore',
				trust: false,
				output: 'htmlAndMathml'
			});
		} catch {
			// Never feed raw TeX into {@html}: escape it as plain text fallback.
			return `<span class="fund-tex-fallback">${escapeHtml(tex)}</span>`;
		}
	}

	function handleKey(e: KeyboardEvent) {
		if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'f') {
			e.preventDefault();
			open = !open;
		} else if (e.key === 'Escape' && open) {
			open = false;
		}
	}
</script>

<svelte:window onkeydown={handleKey} />

<button
	type="button"
	class="fund-btn touch-target"
	onclick={() => (open = true)}
	title="Fundamentum-Kurzreferenz öffnen (⌘⇧F)"
	aria-label="Formelsammlung öffnen"
>
	<BookMarked size={13} strokeWidth={1.7} aria-hidden="true" />
	<span>Formeln</span>
</button>

{#if open}
	<div class="fund-layer" role="dialog" aria-modal="true" aria-label="Fundamentum Kurzreferenz">
		<button
			type="button"
			tabindex="-1"
			class="fund-backdrop"
			aria-label="Formelsammlung schliessen"
			onclick={() => (open = false)}
		></button>
		<aside use:focusTrap class="fund-panel">
			<header class="fund-head">
				<div class="fund-head-text">
					<h2 class="fund-title">Fundamentum · Kurzreferenz</h2>
					<p class="fund-sub font-data">Formeln &amp; Konstanten · ⌘⇧F</p>
				</div>
				<button
					type="button"
					class="fund-close touch-target"
					onclick={() => (open = false)}
					aria-label="Schliessen"
				>
					<X size={18} strokeWidth={1.7} aria-hidden="true" />
				</button>
			</header>

			<div class="fund-controls">
				<div class="fund-search">
					<span class="fund-search-icon" aria-hidden="true">
						<Search size={14} />
					</span>
					<input
						type="search"
						bind:value={query}
						placeholder="Formel oder Konstante suchen…"
						aria-label="Formel oder Konstante suchen"
						class="fund-input"
					/>
				</div>
				<div class="fund-chips" role="group" aria-label="Fach filtern">
					{#each ['Alle', 'Mathematik', 'Physik', 'Chemie', 'Biologie'] as s (s)}
						<button
							type="button"
							class:is-active={subject === s}
							class="fund-chip font-data"
							aria-pressed={subject === s}
							onclick={() => (subject = s)}
						>
							{s}
						</button>
					{/each}
				</div>
			</div>

			<div class="fund-list">
				{#each filtered as item (item.title)}
					<article class="fund-item">
						<div class="fund-item-head">
							<h3>{item.title}</h3>
							<span class="font-data">{item.subject}</span>
						</div>
						<div class="fund-tex">
							{@html renderTex(item.tex)}
						</div>
						<p class="fund-note">{item.note}</p>
					</article>
				{:else}
					<p class="fund-empty">Keine Formel für diese Auswahl gefunden.</p>
				{/each}
			</div>
		</aside>
	</div>
{/if}

<style>
	.fund-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.4rem;
		min-height: 36px;
		padding: 0.35rem 0.65rem;
		border: 1px solid var(--border);
		border-radius: 0;
		background: var(--surface-elevated);
		color: var(--fg-secondary);
		font-family: var(--font-sans, 'Public Sans Variable', system-ui, sans-serif);
		font-size: 0.72rem;
		font-weight: 550;
		cursor: pointer;
		transition:
			background-color 140ms ease,
			color 140ms ease,
			border-color 140ms ease;
	}

	.fund-btn:hover {
		border-color: var(--border-strong);
		background: var(--surface-sunken);
		color: var(--fg);
	}

	.fund-layer {
		position: fixed;
		inset: 0;
		z-index: 50;
		display: flex;
		justify-content: flex-end;
	}

	.fund-backdrop {
		flex: 1;
		border: 0;
		background: rgba(0, 0, 0, 0.5);
		cursor: default;
	}

	.fund-panel {
		--fund-muted: color-mix(in srgb, var(--fg-muted) 72%, var(--fg));
		display: flex;
		flex-direction: column;
		width: 100%;
		max-width: 480px;
		height: 100%;
		min-width: 0;
		background: var(--surface);
		color: var(--fg);
		font-family: var(--font-sans, 'Public Sans Variable', system-ui, sans-serif);
	}

	.fund-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 0.75rem;
		padding: 1rem 1.15rem;
		background: var(--bg);
	}

	.fund-head-text {
		min-width: 0;
	}

	.fund-title {
		margin: 0;
		font-family: var(--font-serif, var(--font-display, 'Newsreader Variable', Georgia, serif));
		font-size: 1.35rem;
		font-weight: 550;
		line-height: 1.1;
		letter-spacing: -0.025em;
		color: var(--fg);
	}

	.fund-sub {
		margin: 0.25rem 0 0;
		font-family: var(--font-mono, 'JetBrains Mono Variable', ui-monospace, monospace);
		font-size: 0.59375rem;
		letter-spacing: 0.02em;
		color: var(--fund-muted);
	}

	.fund-close {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 44px;
		height: 44px;
		border: 0;
		border-radius: 0;
		background: transparent;
		color: var(--fg-secondary);
		cursor: pointer;
	}

	.fund-close:hover {
		background: var(--surface-sunken);
		color: var(--fg);
	}

	.fund-controls {
		display: flex;
		flex-direction: column;
		gap: 0.65rem;
		padding: 0.9rem 1.15rem;
	}

	.fund-search {
		position: relative;
		display: flex;
		align-items: center;
	}

	.fund-search-icon {
		pointer-events: none;
		position: absolute;
		left: 0.7rem;
		display: inline-flex;
		align-items: center;
		color: var(--fund-muted);
	}

	.fund-input {
		width: 100%;
		min-width: 0;
		min-height: 44px;
		padding: 0.55rem 0.75rem 0.55rem 2.05rem;
		border: 1px solid var(--border);
		border-radius: 0;
		background: var(--surface-elevated);
		color: var(--fg);
		font-family: var(--font-sans, 'Public Sans Variable', system-ui, sans-serif);
		font-size: 0.8125rem;
	}

	.fund-input::placeholder {
		color: var(--fund-muted);
	}

	.fund-input:focus {
		outline: 2px solid var(--accent);
		outline-offset: -1px;
		border-color: var(--accent);
	}

	.fund-chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
	}

	.fund-chip {
		min-height: 36px;
		padding: 0.35rem 0.65rem;
		border: 1px solid var(--border);
		border-radius: 0;
		background: var(--surface-elevated);
		color: var(--fg-secondary);
		font-family: var(--font-mono, 'JetBrains Mono Variable', ui-monospace, monospace);
		font-size: 0.625rem;
		font-weight: 500;
		cursor: pointer;
		transition:
			background-color 140ms ease,
			color 140ms ease,
			border-color 140ms ease;
	}

	.fund-chip:hover {
		border-color: var(--border-strong);
		color: var(--fg);
	}

	.fund-chip.is-active {
		border-color: transparent;
		background: var(--accent);
		color: var(--accent-fg);
	}

	.fund-list {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 0.55rem;
		min-height: 0;
		overflow-y: auto;
		padding: 0.35rem 1.15rem 1.35rem;
	}

	.fund-item {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		padding: 0.85rem 1rem;
		background: var(--surface-elevated);
		min-width: 0;
	}

	.fund-item-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.6rem;
	}

	.fund-item-head h3 {
		margin: 0;
		font-family: var(--font-sans, 'Public Sans Variable', system-ui, sans-serif);
		font-size: 0.8125rem;
		font-weight: 620;
		letter-spacing: 0;
		color: var(--fg);
	}

	.fund-item-head span {
		flex-shrink: 0;
		font-family: var(--font-mono, 'JetBrains Mono Variable', ui-monospace, monospace);
		font-size: 0.59375rem;
		color: var(--fund-muted);
	}

	.fund-tex {
		margin: 0.45rem 0;
		overflow-x: auto;
		text-align: center;
		color: var(--fg);
		font-size: 0.875rem;
	}

	.fund-tex :global(.fund-tex-fallback) {
		font-family: var(--font-mono, 'JetBrains Mono Variable', ui-monospace, monospace);
		font-size: 0.75rem;
		color: var(--fg-secondary);
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}

	.fund-note {
		margin: 0;
		font-size: 0.72rem;
		line-height: 1.45;
		color: var(--fg-secondary);
	}

	.fund-empty {
		margin: 0.5rem 0;
		font-size: 0.82rem;
		color: var(--fund-muted);
	}

	@media (max-width: 767px), (pointer: coarse) {
		.fund-btn {
			min-height: 44px;
		}

		.fund-chip {
			min-height: 44px;
		}
	}
</style>
