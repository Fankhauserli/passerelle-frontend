<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import { Search } from '@lucide/svelte';
	import { api } from '$lib/api/endpoints';
	import { SUBJECTS } from '$lib/domain/subjects';
	import type { SearchResult } from '$lib/types';
	import SubjectMark from '$lib/components/SubjectMark.svelte';
	import EmptyState from '$lib/components/EmptyState.svelte';
	import { sanitizeSearchSnippet } from '$lib/markdown/snippet';

	let query = $state(page.url.searchParams.get('q') || '');
	let typeFilter = $state(page.url.searchParams.get('type') || '');
	let subjectFilter = $state(page.url.searchParams.get('subject') || '');
	let results = $state<SearchResult[]>([]);
	let total = $state(0);
	let engine = $state<string | null>(null);
	let loading = $state(false);
	let searched = $state(false);

	const types = [
		{ value: '', label: 'Alle Typen' },
		{ value: 'chapter', label: 'Kapitel' },
		{ value: 'probetest', label: 'Probetests' },
		{ value: 'podcast', label: 'Podcasts' },
		{ value: 'transcript', label: 'Transkripte' },
		{ value: 'diagram', label: 'Grafiken' },
		{ value: 'note', label: 'Notizen' }
	];

	async function runSearch() {
		const q = query.trim();
		if (q.length < 2) {
			results = [];
			total = 0;
			searched = false;
			return;
		}
		loading = true;
		searched = true;
		try {
			const res = await api.search({
				q,
				type: typeFilter || undefined,
				subject: subjectFilter || undefined,
				limit: 40
			});
			results = res.results;
			total = res.total;
			engine = res.engine ?? null;
		} catch {
			results = [];
			total = 0;
			engine = null;
		} finally {
			loading = false;
		}
	}

	function hrefFor(r: SearchResult): string {
		if (r.kind === 'probetest') return `/probetests/${encodeURIComponent(r.slug)}`;
		if (r.kind === 'podcast' || r.kind === 'transcript')
			return `/podcasts/${encodeURIComponent(r.slug)}`;
		if (r.kind === 'diagram') return '/werkzeuge?tab=grafiken';
		return `/kapitel/${encodeURIComponent(r.slug)}`;
	}

	$effect(() => {
		const urlQ = page.url.searchParams.get('q') || '';
		if (urlQ && urlQ !== query) {
			query = urlQ;
		}
		if (query.trim().length >= 2) {
			void runSearch();
		}
	});

	function submit(e: SubmitEvent) {
		e.preventDefault();
		const sp = new SvelteURLSearchParams();
		if (query.trim()) sp.set('q', query.trim());
		if (typeFilter) sp.set('type', typeFilter);
		if (subjectFilter) sp.set('subject', subjectFilter);
		void goto(`/suche?${sp.toString()}`, { replaceState: true });
		void runSearch();
	}
</script>

<div class="mx-auto max-w-4xl px-4 py-6 md:px-8 md:py-9">
	<header class="border-b border-[var(--border-strong)] pb-4">
		<h1 class="font-editorial text-3xl font-medium text-[var(--fg)]">Volltextsuche</h1>
		<p class="mt-1 text-sm text-[var(--fg-secondary)]">
			Durchsuche alle 69 Kapitel, 5 Probetests, 25 Podcast-Transkripte, Grafiken und Notizen.
		</p>
	</header>

	<form class="mt-6 grid gap-3 sm:grid-cols-[1fr_160px_160px_auto]" onsubmit={submit}>
		<div class="relative">
			<Search
				size={16}
				strokeWidth={1.7}
				class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--fg-muted)]"
			/>
			<input
				type="search"
				bind:value={query}
				placeholder="Begriff, Formel, Thema…"
				aria-label="Suchbegriff"
				class="field-input pl-9"
			/>
		</div>
		<select bind:value={typeFilter} aria-label="Inhaltstyp" class="field-select">
			{#each types as t (t.value)}
				<option value={t.value}>{t.label}</option>
			{/each}
		</select>
		<select bind:value={subjectFilter} aria-label="Fach" class="field-select">
			<option value="">Alle Fächer</option>
			{#each SUBJECTS as s (s.slug)}
				<option value={s.slug}>{s.name}</option>
			{/each}
		</select>
		<button type="submit" class="btn btn-primary">Suchen</button>
	</form>

	<div class="mt-8">
		{#if loading}
			<p class="py-8 text-center text-sm text-[var(--fg-muted)]">Suche läuft…</p>
		{:else if !searched}
			<EmptyState
				title="Wonach suchst du?"
				description="Gib mindestens zwei Zeichen ein — z. B. «Kurvendiskussion», «China», «DNA» oder «Bundesverfassung 1848»."
			/>
		{:else if results.length === 0}
			<EmptyState
				title="Keine Treffer"
				description={`Für «${query}» wurden keine passenden Unterlagen gefunden.`}
			/>
		{:else}
			<div class="mb-3 flex flex-wrap items-center justify-between gap-2">
				<p class="font-data text-xs text-[var(--fg-muted)]">{total} Treffer</p>
				{#if engine}
					<span
						class="font-data rounded-[2px] border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[11px] text-[var(--fg-secondary)]"
					>
						{engine === 'opensearch' ? 'OpenSearch · Fuzzy' : 'PostgreSQL · FTS'}
					</span>
				{/if}
			</div>
			<ul class="divide-y divide-[var(--border)] border-t border-b border-[var(--border-strong)]">
				{#each results as r, i (`${r.kind}-${r.slug}-${i}`)}
					<li>
						<a href={hrefFor(r)} class="block py-3.5 hover:bg-[var(--surface)]/70">
							<div class="flex items-center gap-2">
								<SubjectMark slug={r.subject_slug} size="xs" />
								<span class="font-editorial text-lg font-medium text-[var(--fg)]">{r.title}</span>
								<span
									class="font-data ml-auto rounded-[2px] border border-[var(--border)] px-1.5 py-0.5 text-[10px] text-[var(--fg-muted)]"
								>
									{r.kind}
								</span>
							</div>
							{#if r.snippet}
								<p class="search-snippet mt-1 line-clamp-2 text-sm text-[var(--fg-secondary)]">
									{@html sanitizeSearchSnippet(r.snippet)}
								</p>
							{/if}
						</a>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</div>
