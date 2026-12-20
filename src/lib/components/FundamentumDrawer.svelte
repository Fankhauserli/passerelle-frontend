<script lang="ts">
	import { BookMarked, Search, X } from '@lucide/svelte';
	import katex from 'katex';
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
				throwOnError: false,
				strict: 'ignore',
				trust: false
			});
		} catch {
			return tex;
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
	class="touch-target inline-flex h-11 items-center gap-1.5 rounded-[2px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--fg-secondary)] hover:border-[var(--accent)] hover:text-[var(--fg)] md:h-8"
	onclick={() => (open = true)}
	title="Fundamentum-Kurzreferenz öffnen (⌘⇧F)"
	aria-label="Formelsammlung öffnen"
>
	<BookMarked size={13} strokeWidth={1.7} />
	<span class="hidden sm:inline">Formeln</span>
</button>

{#if open}
	<div
		class="fixed inset-0 z-50 flex justify-end bg-black/45"
		role="dialog"
		aria-modal="true"
		aria-label="Fundamentum Kurzreferenz"
	>
		<button
			type="button"
			tabindex="-1"
			class="flex-1 cursor-default"
			aria-label="Formelsammlung schliessen"
			onclick={() => (open = false)}
		></button>
		<aside
			use:focusTrap
			class="flex h-full w-full max-w-md flex-col border-l border-[var(--border-strong)] bg-[var(--surface-elevated)]"
			style="box-shadow: var(--shadow-floating);"
		>
			<header
				class="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3"
			>
				<div>
					<h2 class="font-editorial text-lg font-semibold text-[var(--fg)]">
						Fundamentum · Kurzreferenz
					</h2>
					<p class="font-data text-[11px] text-[var(--fg-muted)]">Formeln & Konstanten · ⌘⇧F</p>
				</div>
				<button
					type="button"
					class="touch-target inline-flex h-10 w-10 items-center justify-center rounded-[2px] text-[var(--fg-secondary)] hover:bg-[var(--surface-sunken)] hover:text-[var(--fg)]"
					onclick={() => (open = false)}
					aria-label="Schliessen"
				>
					<X size={18} strokeWidth={1.7} />
				</button>
			</header>

			<div class="space-y-2 border-b border-[var(--border)] px-4 py-3">
				<div class="relative">
					<Search
						size={14}
						class="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[var(--fg-muted)]"
					/>
					<input
						type="search"
						bind:value={query}
						placeholder="Formel oder Konstante suchen…"
						class="field-input !pl-8 text-xs"
					/>
				</div>
				<div class="flex flex-wrap gap-1">
					{#each ['Alle', 'Mathematik', 'Physik', 'Chemie', 'Biologie'] as s (s)}
						<button
							type="button"
							class={`font-data rounded-[2px] border px-2 py-1 text-[11px] ${
								subject === s
									? 'border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-[var(--accent)]'
									: 'border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)]'
							}`}
							onclick={() => (subject = s)}
						>
							{s}
						</button>
					{/each}
				</div>
			</div>

			<div class="flex-1 space-y-3 overflow-y-auto p-4">
				{#each filtered as item (item.title)}
					<article class="border border-[var(--border)] bg-[var(--surface)] p-3">
						<div class="flex items-baseline justify-between gap-2">
							<h3 class="text-xs font-semibold text-[var(--fg)]">{item.title}</h3>
							<span class="font-data text-[10px] text-[var(--fg-muted)]">{item.subject}</span>
						</div>
						<div class="my-2 overflow-x-auto text-center text-sm">
							{@html renderTex(item.tex)}
						</div>
						<p class="text-[11px] text-[var(--fg-secondary)]">{item.note}</p>
					</article>
				{/each}
			</div>
		</aside>
	</div>
{/if}
