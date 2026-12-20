<script lang="ts">
	import { goto } from '$app/navigation';
	import {
		ArrowRight,
		BookOpen,
		Box,
		Calendar,
		FileCheck,
		Headphones,
		Home,
		Search,
		Target,
		Wrench
	} from '@lucide/svelte';
	import { api } from '$lib/api/endpoints';
	import { uiStore } from '$lib/stores/ui.svelte';
	import type { SearchResult } from '$lib/types';
	import { focusTrap } from '$lib/utils/focus-trap';
	import SubjectMark from './SubjectMark.svelte';
	import { cleanSearchTitle, sanitizeSearchSnippet } from '$lib/markdown/snippet';

	let query = $state('');
	let results = $state<SearchResult[]>([]);
	let engine = $state<string | null>(null);
	let loading = $state(false);
	let inputEl = $state<HTMLInputElement | null>(null);
	let debounceTimer: ReturnType<typeof setTimeout> | null = null;

	type PaletteResult = SearchResult & { transcriptMatches?: number };

	function betterTranscript(candidate: SearchResult, current: SearchResult): boolean {
		const a = Boolean(candidate.snippet?.trim());
		const b = Boolean(current.snippet?.trim());
		if (a !== b) return a;
		const ar = Number.isFinite(candidate.rank) ? candidate.rank : -Infinity;
		const br = Number.isFinite(current.rank) ? current.rank : -Infinity;
		return ar > br;
	}

	// Collapse one-hit-per-turn transcripts into one row per episode.
	const displayResults: PaletteResult[] = $derived.by(() => {
		const out: PaletteResult[] = [];
		const transcriptIndex: Record<string, number> = {};
		for (const r of results) {
			if (r.kind !== 'transcript' || !r.slug) {
				out.push(r);
				continue;
			}
			const existingIndex = transcriptIndex[r.slug];
			if (existingIndex === undefined) {
				transcriptIndex[r.slug] = out.length;
				out.push({ ...r, transcriptMatches: 1 });
				continue;
			}
			const existing = out[existingIndex];
			const best = betterTranscript(r, existing) ? r : existing;
			out[existingIndex] = {
				...best,
				transcriptMatches: (existing.transcriptMatches ?? 1) + 1
			};
		}
		return out;
	});

	const quickLinks = [
		{ label: 'Faden', href: '/', icon: Home },
		{ label: 'Fächer & Kapitel (69)', href: '/faecher', icon: BookOpen },
		{ label: 'Üben: Drill-Generator', href: '/ueben', icon: Target },
		{ label: 'Probetests (5)', href: '/probetests', icon: FileCheck },
		{ label: '3D-Labore (12)', href: '/labore', icon: Box },
		{ label: 'Podcasts (25)', href: '/podcasts', icon: Headphones },
		{ label: 'Zeitplan', href: '/zeitplan', icon: Calendar },
		{ label: 'Werkzeuge & Karteikarten', href: '/werkzeuge', icon: Wrench }
	];

	$effect(() => {
		if (uiStore.commandOpen) {
			query = '';
			results = [];
			setTimeout(() => inputEl?.focus(), 20);
		}
	});

	function handleWindowKey(e: KeyboardEvent) {
		if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
			e.preventDefault();
			uiStore.toggleCommand();
		} else if (e.key === 'Escape' && uiStore.commandOpen) {
			uiStore.closeCommand();
		}
	}

	function onQueryInput(val: string) {
		query = val;
		if (debounceTimer) clearTimeout(debounceTimer);
		if (val.trim().length < 2) {
			results = [];
			loading = false;
			return;
		}
		loading = true;
		debounceTimer = setTimeout(async () => {
			try {
				const res = await api.search({ q: val.trim(), limit: 12 });
				results = res.results;
				engine = res.engine ?? null;
			} catch {
				results = [];
				engine = null;
			} finally {
				loading = false;
			}
		}, 180);
	}

	function resultHref(r: SearchResult): string {
		if (r.kind === 'probetest') return `/probetests/${encodeURIComponent(r.slug)}`;
		if (r.kind === 'podcast' || r.kind === 'transcript')
			return `/podcasts/${encodeURIComponent(r.slug)}`;
		if (r.kind === 'diagram') return `/werkzeuge?tab=grafiken`;
		return `/kapitel/${encodeURIComponent(r.slug)}`;
	}

	async function navigate(href: string) {
		uiStore.closeCommand();
		await goto(href);
	}
</script>

<svelte:window onkeydown={handleWindowKey} />

{#if uiStore.commandOpen}
	<div
		class="fixed inset-0 z-50 flex items-start justify-center bg-[#06110F]/65 px-3 pt-[9vh] sm:px-4 sm:pt-[12vh]"
		role="dialog"
		aria-modal="true"
		aria-label="Schnellsuche"
	>
		<button
			type="button"
			tabindex="-1"
			class="fixed inset-0 cursor-default"
			aria-label="Schnellsuche schliessen"
			onclick={() => uiStore.closeCommand()}
		></button>

		<div
			use:focusTrap
			class="relative z-10 w-full max-w-2xl overflow-hidden border-t-[3px] border-[var(--accent)] bg-[var(--surface-elevated)]"
			style="box-shadow: var(--shadow-floating);"
		>
			<div class="palette-head flex items-center gap-3 px-4 py-3.5 sm:px-5">
				<Search size={19} strokeWidth={1.7} class="shrink-0 text-[var(--accent-2)]" />
				<input
					bind:this={inputEl}
					type="search"
					value={query}
					aria-label="Schnellsuche"
					placeholder="Kapitel, Formel, Podcast, Probetest suchen…"
					class="palette-input font-editorial min-w-0 flex-1 bg-transparent text-lg text-[var(--fg)] placeholder:text-[var(--fg-muted)] sm:text-xl"
					oninput={(e) => onQueryInput((e.currentTarget as HTMLInputElement).value)}
					onkeydown={(e) => {
						if (e.key === 'Enter' && query.trim().length >= 2) {
							void navigate(`/suche?q=${encodeURIComponent(query.trim())}`);
						}
					}}
				/>
				<kbd
					class="font-data hidden shrink-0 border border-[var(--border)] px-1.5 py-0.5 text-[10px] text-[var(--fg-secondary)] sm:inline"
				>
					Esc
				</kbd>
			</div>

			<div class="max-h-[64vh] overflow-y-auto border-t border-[var(--border)] p-2">
				{#if query.trim().length < 2}
					<p
						class="font-data px-2.5 py-2 text-[10px] tracking-[0.06em] text-[var(--fg-secondary)] uppercase"
					>
						Direktsprung
					</p>
					{#each quickLinks as item (item.href)}
						{@const Icon = item.icon}
						<button
							type="button"
							class="group flex w-full items-center gap-3 px-2.5 py-2.5 text-left text-sm text-[var(--fg)] transition-colors hover:bg-[var(--surface-sunken)]"
							onclick={() => navigate(item.href)}
						>
							<Icon size={16} strokeWidth={1.6} class="shrink-0 text-[var(--fg-secondary)]" />
							<span class="min-w-0 flex-1 truncate">{item.label}</span>
							<ArrowRight
								size={14}
								strokeWidth={1.6}
								class="shrink-0 text-[var(--fg-muted)] transition-transform group-hover:translate-x-0.5"
							/>
						</button>
					{/each}
				{:else if loading}
					<p class="px-3 py-8 text-center text-sm text-[var(--fg-secondary)]">
						Durchsuche Unterlagen…
					</p>
				{:else if results.length === 0}
					<p class="px-3 py-8 text-center text-sm text-[var(--fg-secondary)]">
						Keine Treffer für «{query}».
					</p>
				{:else}
					{#each displayResults as r, i (`${r.kind}-${r.slug}-${i}`)}
						<button
							type="button"
							class="flex w-full items-start gap-3 px-2.5 py-2.5 text-left transition-colors hover:bg-[var(--surface-sunken)]"
							onclick={() => navigate(resultHref(r))}
						>
							<span class="mt-1.5">
								<SubjectMark slug={r.subject_slug} size="xs" showCode={false} />
							</span>
							<div class="min-w-0 flex-1">
								<div class="flex items-center justify-between gap-3">
									<span class="font-editorial truncate text-base font-medium text-[var(--fg)]">
										{cleanSearchTitle(r.title, r.kind, r.slug) || r.slug}
									</span>
									<span class="font-data shrink-0 text-[10px] text-[var(--fg-secondary)]">
										{r.transcriptMatches && r.transcriptMatches > 1
											? `${r.transcriptMatches} Textstellen`
											: r.kind}
									</span>
								</div>
								{#if r.snippet}
									<p class="search-snippet mt-0.5 line-clamp-1 text-xs text-[var(--fg-secondary)]">
										{@html sanitizeSearchSnippet(r.snippet)}
									</p>
								{/if}
							</div>
						</button>
					{/each}
					<div
						class="mt-1 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] px-2.5 pt-2.5 pb-1"
					>
						<button
							type="button"
							class="text-left text-xs font-medium text-[var(--fg)] underline decoration-[var(--accent-2)] underline-offset-4 hover:text-[var(--accent-2)]"
							onclick={() => navigate(`/suche?q=${encodeURIComponent(query.trim())}`)}
						>
							Alle Ergebnisse für «{query}» anzeigen
						</button>
						{#if engine}
							<span class="font-data text-[10px] text-[var(--fg-secondary)]">
								{engine === 'opensearch' ? 'OpenSearch' : 'PostgreSQL'}
							</span>
						{/if}
					</div>
				{/if}
			</div>
		</div>
	</div>
{/if}

<style>
	.palette-head {
		transition: box-shadow var(--dur-fast) var(--ease-out);
	}

	.palette-head:focus-within {
		box-shadow: inset 0 -2px 0 var(--accent-2);
	}

	.palette-input:focus-visible {
		outline: none;
	}
</style>
