<script lang="ts">
	import { goto } from '$app/navigation';
	import {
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
		{ label: 'Heute', href: '/', icon: Home },
		{ label: 'Fächer & Kapitel (69)', href: '/faecher', icon: BookOpen },
		{ label: 'Üben: Drill-Generator', href: '/ueben', icon: Target },
		{ label: 'Probetests (5)', href: '/probetests', icon: FileCheck },
		{ label: '3D-Labore (12)', href: '/labore', icon: Box },
		{ label: 'Podcasts (25)', href: '/podcasts', icon: Headphones },
		{ label: 'Zeitplan (34 Wochen)', href: '/zeitplan', icon: Calendar },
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
		class="fixed inset-0 z-50 flex items-start justify-center bg-[#0F1012]/50 px-4 pt-[12vh]"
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
			class="relative z-10 w-full max-w-xl overflow-hidden border border-t-[4px] border-[var(--border)] border-t-[var(--accent)] bg-[var(--surface-elevated)]"
			style="box-shadow: var(--shadow-floating);"
		>
			<div class="flex items-center gap-2.5 border-b border-[var(--border)] px-4 py-3">
				<Search size={18} strokeWidth={1.7} class="shrink-0 text-[var(--fg-muted)]" />
				<input
					bind:this={inputEl}
					type="search"
					value={query}
					placeholder="Kapitel, Formel, Podcast, Probetest suchen…"
					class="w-full bg-transparent text-sm text-[var(--fg)] outline-none placeholder:text-[var(--fg-muted)]"
					oninput={(e) => onQueryInput((e.currentTarget as HTMLInputElement).value)}
					onkeydown={(e) => {
						if (e.key === 'Enter' && query.trim().length >= 2) {
							void navigate(`/suche?q=${encodeURIComponent(query.trim())}`);
						}
					}}
				/>
				<kbd
					class="font-data rounded-[2px] border border-[var(--border)] px-1.5 py-0.5 text-[10px] text-[var(--fg-muted)]"
				>
					Esc
				</kbd>
			</div>

			<div class="max-h-[60vh] overflow-y-auto p-2">
				{#if query.trim().length < 2}
					<p class="px-2.5 py-1.5 text-xs font-medium text-[var(--fg-muted)]">Direktsprung</p>
					{#each quickLinks as item (item.href)}
						{@const Icon = item.icon}
						<button
							type="button"
							class="flex w-full items-center gap-2.5 rounded-[2px] px-2.5 py-2 text-left text-sm text-[var(--fg)] hover:bg-[var(--surface)]"
							onclick={() => navigate(item.href)}
						>
							<Icon size={16} strokeWidth={1.6} class="text-[var(--fg-muted)]" />
							<span>{item.label}</span>
						</button>
					{/each}
				{:else if loading}
					<p class="px-3 py-6 text-center text-sm text-[var(--fg-muted)]">Durchsuche Unterlagen…</p>
				{:else if results.length === 0}
					<p class="px-3 py-6 text-center text-sm text-[var(--fg-muted)]">
						Keine Treffer für «{query}».
					</p>
				{:else}
					{#each displayResults as r, i (`${r.kind}-${r.slug}-${i}`)}
						<button
							type="button"
							class="flex w-full items-start gap-2.5 rounded-[2px] px-2.5 py-2 text-left hover:bg-[var(--surface)]"
							onclick={() => navigate(resultHref(r))}
						>
							<span class="mt-1.5">
								<SubjectMark slug={r.subject_slug} size="xs" />
							</span>
							<div class="min-w-0 flex-1">
								<div class="flex items-center justify-between gap-2">
									<span class="truncate text-sm font-medium text-[var(--fg)]">
										{cleanSearchTitle(r.title) || r.slug}
									</span>
									<span class="text-[10px] whitespace-nowrap text-[var(--fg-muted)]">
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
						class="mt-1 flex items-center justify-between gap-2 border-t border-[var(--border)] px-2.5 pt-2.5 pb-1"
					>
						<button
							type="button"
							class="text-left text-xs font-medium text-[var(--accent)] hover:underline"
							onclick={() => navigate(`/suche?q=${encodeURIComponent(query.trim())}`)}
						>
							Alle Ergebnisse für «{query}» anzeigen
						</button>
						{#if engine}
							<span class="font-data text-[10px] text-[var(--fg-muted)]">
								{engine === 'opensearch' ? 'OpenSearch' : 'PostgreSQL'}
							</span>
						{/if}
					</div>
				{/if}
			</div>
		</div>
	</div>
{/if}
