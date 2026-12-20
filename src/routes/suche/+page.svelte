<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import { ArrowRight, Search, X } from '@lucide/svelte';
	import { api } from '$lib/api/endpoints';
	import { SUBJECTS, getSubjectMeta } from '$lib/domain/subjects';
	import type { SearchFacets, SearchResult } from '$lib/types';
	import SubjectMark from '$lib/components/SubjectMark.svelte';
	import {
		cleanSearchTitle,
		parseTranscriptSnippetNote,
		sanitizeSearchSnippet
	} from '$lib/markdown/snippet';

	interface KindOption {
		value: string;
		label: string;
		singular: string;
	}

	interface DisplayResult extends SearchResult {
		transcriptMatches?: number;
		displaySnippet: string;
	}

	interface ResultSection {
		kind: string;
		label: string;
		count: number;
		items: DisplayResult[];
	}

	const KIND_OPTIONS: KindOption[] = [
		{ value: 'chapter', label: 'Kapitel', singular: 'Kapitel' },
		{ value: 'moc', label: 'Übersichten', singular: 'Übersicht' },
		{ value: 'dashboard', label: 'Dashboard', singular: 'Dashboard' },
		{ value: 'probetest', label: 'Probetests', singular: 'Probetest' },
		{ value: 'podcast', label: 'Podcasts', singular: 'Podcast' },
		{ value: 'transcript', label: 'Transkripte', singular: 'Transkript' },
		{ value: 'exercise', label: 'Übungen', singular: 'Übung' },
		{ value: 'flashcard', label: 'Karteikarten', singular: 'Karteikarte' },
		{ value: 'diagram', label: 'Grafiken', singular: 'Grafik' },
		{ value: 'welcome', label: 'Willkommen', singular: 'Willkommen' },
		{ value: 'note', label: 'Notizen', singular: 'Notiz' }
	];
	const KIND_ORDER = KIND_OPTIONS.map((k) => k.value);
	const KIND_BY_VALUE = new Map(KIND_OPTIONS.map((k) => [k.value, k]));
	const SUGGESTIONS = [
		'Photosynthese',
		'Kettenregel',
		'China',
		'Bundesverfassung 1848',
		'DNA',
		'Stochastik'
	];
	const DEBOUNCE_MS = 280;

	function isKnownKind(value: string): boolean {
		return KIND_BY_VALUE.has(value);
	}

	function fallbackKindLabel(kind: string): string {
		const text = kind.replace(/[_-]+/g, ' ').trim();
		return text ? text.charAt(0).toUpperCase() + text.slice(1) : 'Sonstiges';
	}

	function kindLabel(kind: string): string {
		return KIND_BY_VALUE.get(kind)?.singular ?? fallbackKindLabel(kind);
	}

	function kindSectionLabel(kind: string): string {
		return KIND_BY_VALUE.get(kind)?.label ?? fallbackKindLabel(kind);
	}

	function subjectName(slug: string | null | undefined): string {
		return getSubjectMeta(slug)?.name ?? '';
	}

	function matchCountLabel(count: number): string {
		return count === 1 ? '1 Textstelle' : `${count} Textstellen`;
	}

	function urlKey(q: string, type: string, subject: string): string {
		return `${q}\u0000${type}\u0000${subject}`;
	}

	const initialParams = page.url.searchParams;
	const initialQ = initialParams.get('q') || '';
	const initialTypeRaw = initialParams.get('type') || '';
	const initialType = isKnownKind(initialTypeRaw) ? initialTypeRaw : '';
	const initialSubject = initialParams.get('subject') || '';
	const initialKey = urlKey(initialQ, initialType, initialSubject);

	let query = $state(initialQ);
	let typeFilter = $state(initialType);
	let subjectFilter = $state(initialSubject);
	let results = $state<SearchResult[]>([]);
	let total = $state(0);
	let facets = $state<SearchFacets | null>(null);
	let engine = $state<string | null>(null);
	let loading = $state(initialQ.trim().length >= 2);
	let searched = $state(initialQ.trim().length >= 2);
	let errorMsg = $state<string | null>(null);
	let inputEl = $state<HTMLInputElement | null>(null);

	let lastSeenUrlKey = initialKey;
	let lastPushedUrlKey = initialKey;
	let requestSeq = 0;
	let debounceTimer: ReturnType<typeof setTimeout> | null = null;

	function isBetterTranscript(candidate: DisplayResult, current: DisplayResult): boolean {
		const candidateHasSnippet = Boolean(candidate.snippet?.trim());
		const currentHasSnippet = Boolean(current.snippet?.trim());
		if (candidateHasSnippet !== currentHasSnippet) return candidateHasSnippet;
		const candidateRank = Number.isFinite(candidate.rank) ? candidate.rank : -Infinity;
		const currentRank = Number.isFinite(current.rank) ? current.rank : -Infinity;
		return candidateRank > currentRank;
	}

	// Normalise snippets (strip the legacy transcript note, sanitize HTML) and collapse
	// transcript turns per episode client-side as a safety net for older backends/mocks.
	// Backend-collapsed rows keep their `group_count` so the count is never lost.
	const displayResults: DisplayResult[] = $derived.by(() => {
		const normalised: DisplayResult[] = results.map((r) => {
			const parsed =
				r.kind === 'transcript'
					? parseTranscriptSnippetNote(r.snippet)
					: { snippet: r.snippet ?? '', count: null };
			const baseCount =
				r.group_count && r.group_count > 1
					? r.group_count
					: parsed.count && parsed.count > 1
						? parsed.count
						: undefined;
			return {
				...r,
				snippet: parsed.snippet,
				transcriptMatches: baseCount,
				displaySnippet: sanitizeSearchSnippet(parsed.snippet)
			};
		});

		const out: DisplayResult[] = [];
		const transcriptIndex: Record<string, number> = {};
		for (const r of normalised) {
			if (r.kind !== 'transcript' || !r.slug) {
				out.push(r);
				continue;
			}
			const existingIndex = transcriptIndex[r.slug];
			if (existingIndex === undefined) {
				transcriptIndex[r.slug] = out.length;
				out.push(r);
				continue;
			}
			const existing = out[existingIndex];
			const best = isBetterTranscript(r, existing) ? r : existing;
			const mergedCount = (existing.transcriptMatches ?? 1) + (r.transcriptMatches ?? 1);
			out[existingIndex] = { ...best, transcriptMatches: mergedCount };
		}
		return out;
	});

	// Counts per kind: backend facets (raw docs, ignoring the kind filter) merged with
	// kinds derived from the returned results (e.g. notes, or mocks without facets).
	const kindCounts: Record<string, number> = $derived.by(() => {
		const counts: Record<string, number> = {};
		for (const [kind, count] of Object.entries(facets?.kinds ?? {})) {
			if (typeof count === 'number' && Number.isFinite(count) && count > 0) {
				counts[kind] = count;
			}
		}
		const derived: Record<string, number> = {};
		for (const r of results) {
			derived[r.kind] = (derived[r.kind] ?? 0) + 1;
		}
		for (const [kind, count] of Object.entries(derived)) {
			if (!(kind in counts)) counts[kind] = count;
		}
		return counts;
	});

	const visibleKinds: KindOption[] = $derived.by(() => {
		const hasCounts = Object.keys(kindCounts).length > 0;
		const offerAll = !searched || (loading && !hasCounts);
		return KIND_OPTIONS.filter((kind) => {
			if (offerAll) return true;
			if (typeFilter === kind.value) return true;
			return (kindCounts[kind.value] ?? 0) > 0;
		});
	});

	const sections: ResultSection[] = $derived.by(() => {
		if (typeFilter || displayResults.length === 0) return [];
		const byKind: Record<string, DisplayResult[]> = {};
		for (const r of displayResults) {
			if (byKind[r.kind]) byKind[r.kind].push(r);
			else byKind[r.kind] = [r];
		}
		const ordered: ResultSection[] = [];
		for (const kind of KIND_ORDER) {
			const items = byKind[kind];
			if (items && items.length > 0) {
				ordered.push({
					kind,
					label: kindSectionLabel(kind),
					count: kindCounts[kind] ?? items.length,
					items
				});
				delete byKind[kind];
			}
		}
		for (const [kind, items] of Object.entries(byKind)) {
			ordered.push({
				kind,
				label: kindSectionLabel(kind),
				count: kindCounts[kind] ?? items.length,
				items
			});
		}
		return ordered;
	});

	const suggestionsForNoResults = $derived.by(() => {
		const current = query.trim().toLowerCase();
		const filtered = SUGGESTIONS.filter((term) => term.toLowerCase() !== current);
		return filtered.length > 0 ? filtered : SUGGESTIONS;
	});

	const chipBase =
		'inline-flex min-h-[44px] items-center gap-1.5 rounded-[2px] border-[1.5px] px-3 text-xs font-semibold transition-colors sm:text-[13px]';
	const suggestionClass =
		'inline-flex min-h-[44px] items-center gap-2 rounded-[2px] border border-[var(--border)] bg-[var(--surface-elevated)] px-3.5 text-sm font-medium text-[var(--fg-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]';
	const actionButtonClass =
		'inline-flex min-h-[44px] items-center rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3.5 text-xs font-semibold text-[var(--fg)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]';

	function chipClass(active: boolean): string {
		return `${chipBase} ${
			active
				? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
				: 'border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--fg-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]'
		}`;
	}

	function syncUrl() {
		const q = query.trim();
		const params = new SvelteURLSearchParams();
		if (q) params.set('q', q);
		if (typeFilter) params.set('type', typeFilter);
		if (subjectFilter) params.set('subject', subjectFilter);
		const search = params.toString();
		const target = search ? `/suche?${search}` : '/suche';
		const key = urlKey(q, typeFilter, subjectFilter);
		lastPushedUrlKey = key;
		lastSeenUrlKey = key;
		const current = `${page.url.pathname}${page.url.search}`;
		if (current !== target) {
			void goto(target, { replaceState: true, noScroll: true, keepFocus: true });
		}
	}

	function resetResults() {
		requestSeq += 1;
		if (debounceTimer) {
			clearTimeout(debounceTimer);
			debounceTimer = null;
		}
		results = [];
		total = 0;
		facets = null;
		engine = null;
		loading = false;
		searched = false;
		errorMsg = null;
	}

	async function runSearch() {
		const q = query.trim();
		if (q.length < 2) {
			resetResults();
			return;
		}
		const seq = ++requestSeq;
		loading = true;
		searched = true;
		errorMsg = null;
		try {
			const res = await api.search({
				q,
				type: typeFilter || undefined,
				subject: subjectFilter || undefined,
				limit: 40
			});
			if (seq !== requestSeq) return;
			results = Array.isArray(res.results) ? res.results : [];
			total = typeof res.total === 'number' ? res.total : results.length;
			facets = res.facets && typeof res.facets === 'object' ? res.facets : null;
			engine = res.engine ?? null;
		} catch {
			if (seq !== requestSeq) return;
			results = [];
			total = 0;
			facets = null;
			engine = null;
			errorMsg = 'Die Suche konnte nicht geladen werden. Bitte versuche es erneut.';
		} finally {
			if (seq === requestSeq) loading = false;
		}
	}

	function runNow() {
		if (debounceTimer) {
			clearTimeout(debounceTimer);
			debounceTimer = null;
		}
		const q = query.trim();
		if (q.length < 2) {
			resetResults();
			syncUrl();
			return;
		}
		void runSearch();
		syncUrl();
	}

	function handleInput(event: Event) {
		query = (event.currentTarget as HTMLInputElement).value;
		if (debounceTimer) {
			clearTimeout(debounceTimer);
			debounceTimer = null;
		}
		if (query.trim().length < 2) {
			resetResults();
			syncUrl();
			return;
		}
		debounceTimer = setTimeout(() => {
			debounceTimer = null;
			void runSearch();
			syncUrl();
		}, DEBOUNCE_MS);
	}

	function submit(event: SubmitEvent) {
		event.preventDefault();
		runNow();
	}

	function clearQuery() {
		query = '';
		resetResults();
		syncUrl();
		inputEl?.focus();
	}

	function chooseSuggestion(term: string) {
		query = term;
		runNow();
		inputEl?.focus();
	}

	function setType(value: string) {
		if (typeFilter === value) return;
		typeFilter = value;
		runNow();
	}

	function handleSubjectChange(event: Event) {
		subjectFilter = (event.currentTarget as HTMLSelectElement).value;
		runNow();
	}

	function clearSubject() {
		subjectFilter = '';
		runNow();
	}

	function clearFilters() {
		typeFilter = '';
		subjectFilter = '';
		runNow();
	}

	function hrefFor(r: SearchResult): string {
		if (r.kind === 'probetest') return `/probetests/${encodeURIComponent(r.slug)}`;
		if (r.kind === 'podcast' || r.kind === 'transcript')
			return `/podcasts/${encodeURIComponent(r.slug)}`;
		if (r.kind === 'diagram') return '/werkzeuge?tab=grafiken';
		return `/kapitel/${encodeURIComponent(r.slug)}`;
	}

	onMount(() => {
		if (query.trim().length >= 2) {
			void runSearch();
		}
	});

	onDestroy(() => {
		if (debounceTimer) clearTimeout(debounceTimer);
	});

	// Follow external URL changes (links, back/forward) without fighting our own URL sync.
	$effect(() => {
		const params = page.url.searchParams;
		const urlQ = params.get('q') || '';
		const rawType = params.get('type') || '';
		const urlType = isKnownKind(rawType) ? rawType : '';
		const urlSubject = params.get('subject') || '';
		const key = urlKey(urlQ, urlType, urlSubject);
		if (key === lastSeenUrlKey) return;
		lastSeenUrlKey = key;
		if (key === lastPushedUrlKey) return;
		if (debounceTimer) {
			clearTimeout(debounceTimer);
			debounceTimer = null;
		}
		lastPushedUrlKey = key;
		query = urlQ;
		typeFilter = urlType;
		subjectFilter = urlSubject;
		if (urlQ.trim().length >= 2) {
			void runSearch();
		} else {
			resetResults();
		}
	});
</script>

{#snippet resultRow(r: DisplayResult)}
	{@const title = cleanSearchTitle(r.title) || r.slug}
	{@const subject = subjectName(r.subject_slug)}
	{@const matches = r.transcriptMatches ?? 0}
	<li class="min-w-0">
		<a
			href={hrefFor(r)}
			class="group flex min-h-[44px] min-w-0 items-start gap-3 rounded-[2px] px-1 py-4 transition-colors hover:bg-[var(--surface-elevated)] focus-visible:bg-[var(--surface-elevated)] sm:gap-4 sm:px-3"
		>
			<span class="mt-1 shrink-0">
				<SubjectMark slug={r.subject_slug} size="sm" />
			</span>
			<span class="flex min-w-0 flex-1 flex-col">
				<span
					class="font-data flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-semibold"
				>
					<span class="text-[var(--accent)]">{kindLabel(r.kind)}</span>
					{#if subject}
						<span class="text-[var(--fg-muted)]" aria-hidden="true">·</span>
						<span class="text-[var(--fg-muted)]">{subject}</span>
					{/if}
					{#if matches > 1}
						<span class="text-[var(--fg-muted)]" aria-hidden="true">·</span>
						<span class="text-[var(--fg-secondary)] normal-case">{matchCountLabel(matches)}</span>
					{/if}
				</span>
				<span
					class="font-editorial mt-1 text-[1.05rem] leading-snug font-semibold [overflow-wrap:anywhere] break-words text-[var(--fg)] transition-colors group-hover:text-[var(--accent)] sm:text-lg"
				>
					{title}
				</span>
				{#if r.displaySnippet}
					<p
						class="search-snippet mt-1.5 line-clamp-3 text-sm leading-relaxed [overflow-wrap:anywhere] text-[var(--fg-secondary)]"
					>
						{@html r.displaySnippet}
					</p>
				{/if}
			</span>
			<ArrowRight
				size={18}
				strokeWidth={1.8}
				class="mt-1 shrink-0 text-[var(--border-strong)] transition-colors group-hover:text-[var(--accent)]"
				aria-hidden="true"
			/>
		</a>
	</li>
{/snippet}

<div class="mx-auto max-w-[1080px] px-4 py-6 md:px-8 md:py-9">
	<header class="border-b-2 border-[var(--fg)] pb-5">
		<div class="flex flex-wrap items-end justify-between gap-4">
			<div class="min-w-0">
				<p class="flex items-center gap-2 text-[11px] font-semibold text-[var(--accent)]">
					<span class="h-[2px] w-6 shrink-0 bg-[var(--accent)]" aria-hidden="true"></span>
					Werkstatt · Finden
				</p>
				<h1
					class="font-editorial mt-1.5 text-4xl leading-none font-extrabold text-[var(--fg)] sm:text-5xl"
				>
					Suche
				</h1>
				<p class="mt-2.5 max-w-2xl text-sm leading-relaxed text-[var(--fg-secondary)]">
					Durchsuche 69 Kapitel, 5 Probetests, 25 Podcasts, Grafiken und Notizen — mit
					Tippfehlertoleranz, Textstellen-Hervorhebung und Trefferzahlen pro Inhaltstyp.
				</p>
			</div>
			<p class="font-data hidden text-[11px] text-[var(--fg-muted)] sm:block">Volltext · Deutsch</p>
		</div>
	</header>

	<section
		class="mt-5 rounded-[2px] border border-[var(--border)] bg-[var(--surface)] p-3 sm:p-4"
		aria-label="Suchwerkzeug"
	>
		<form role="search" onsubmit={submit}>
			<div class="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
				<div
					class="relative flex min-w-0 items-center rounded-[2px] border-[1.5px] border-[var(--border-strong)] bg-[var(--surface-elevated)] transition-colors focus-within:border-[var(--accent)] focus-within:outline-2 focus-within:outline-offset-0 focus-within:outline-[var(--accent)]"
				>
					<Search
						size={20}
						strokeWidth={1.8}
						class="pointer-events-none absolute left-4 text-[var(--fg-muted)]"
						aria-hidden="true"
					/>
					<input
						bind:this={inputEl}
						type="search"
						value={query}
						oninput={handleInput}
						placeholder="Begriff, Formel, Thema …"
						aria-label="Suchbegriff"
						autocomplete="off"
						autocapitalize="off"
						spellcheck="false"
						enterkeyhint="search"
						class="search-input min-h-[52px] w-full min-w-0 bg-transparent py-3 pr-12 pl-12 text-base text-[var(--fg)] outline-none placeholder:text-[var(--fg-muted)] sm:min-h-[56px] sm:text-lg"
					/>
					{#if query}
						<button
							type="button"
							onclick={clearQuery}
							aria-label="Suche leeren"
							class="absolute right-1.5 inline-flex h-11 w-11 items-center justify-center rounded-[2px] text-[var(--fg-muted)] transition-colors hover:bg-[var(--surface-sunken)] hover:text-[var(--fg)]"
						>
							<X size={18} strokeWidth={2} aria-hidden="true" />
						</button>
					{/if}
				</div>
				<button type="submit" class="btn btn-primary min-h-[52px] px-6 text-sm sm:min-h-[56px]">
					Suchen
				</button>
			</div>
		</form>

		<div class="mt-3.5 flex flex-col gap-2.5">
			<div class="flex flex-wrap items-center gap-1.5" role="group" aria-label="Inhaltstyp filtern">
				<button
					type="button"
					aria-pressed={typeFilter === ''}
					onclick={() => setType('')}
					class={chipClass(typeFilter === '')}
				>
					Alle
				</button>
				{#each visibleKinds as kind (kind.value)}
					{@const count = kindCounts[kind.value] ?? 0}
					<button
						type="button"
						aria-label={count > 0 ? `${kind.label} (${count})` : kind.label}
						aria-pressed={typeFilter === kind.value}
						onclick={() => setType(kind.value)}
						class={chipClass(typeFilter === kind.value)}
					>
						<span>{kind.label}</span>
						{#if count > 0}
							<span class="font-data text-[11px] font-medium opacity-70">({count})</span>
						{/if}
					</button>
				{/each}
			</div>
			<div class="flex flex-wrap items-center gap-x-3 gap-y-2">
				<label class="flex min-w-0 items-center gap-2">
					<span class="font-data text-[10px] font-semibold text-[var(--fg-muted)]"> Fach </span>
					<select
						value={subjectFilter}
						onchange={handleSubjectChange}
						aria-label="Fach"
						class="field-select w-auto max-w-[220px] min-w-[140px] py-2 text-sm"
					>
						<option value="">Alle Fächer</option>
						{#each SUBJECTS as s (s.slug)}
							<option value={s.slug}>{s.name}</option>
						{/each}
					</select>
				</label>
				{#if typeFilter || subjectFilter}
					<button
						type="button"
						onclick={clearFilters}
						class="inline-flex min-h-[44px] items-center gap-1.5 rounded-[2px] border border-[var(--border)] bg-transparent px-3 text-xs font-semibold text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
					>
						<X size={14} aria-hidden="true" />
						Filter zurücksetzen
					</button>
				{/if}
			</div>
		</div>
	</section>

	<div class="mt-8" aria-live="polite" aria-busy={loading}>
		{#if loading && displayResults.length === 0}
			<div class="border-t-2 border-[var(--fg)] pt-5">
				<p class="font-data text-xs text-[var(--fg-muted)]">Suche läuft…</p>
				<div class="mt-4 space-y-2.5" aria-hidden="true">
					{#each [1, 2, 3] as n (n)}
						<div class="rounded-[2px] border border-[var(--border)] bg-[var(--surface)] p-4">
							<div class="h-3 w-24 animate-pulse bg-[var(--surface-sunken)]"></div>
							<div class="mt-3 h-5 w-2/3 animate-pulse bg-[var(--surface-sunken)]"></div>
							<div class="mt-2.5 h-3 w-full animate-pulse bg-[var(--surface-sunken)]"></div>
						</div>
					{/each}
				</div>
			</div>
		{:else if errorMsg}
			<div class="border-t-2 border-[var(--accent)] pt-5">
				<h2 class="font-editorial text-xl font-bold text-[var(--fg)]">Suche nicht erreichbar</h2>
				<p class="mt-1.5 max-w-xl text-sm text-[var(--fg-secondary)]">{errorMsg}</p>
				<button type="button" onclick={() => runNow()} class="btn btn-secondary mt-4">
					Erneut versuchen
				</button>
			</div>
		{:else if !searched}
			<div class="border-t-2 border-[var(--fg)] pt-6">
				<div class="flex items-start gap-4">
					<span class="mt-2 h-2 w-2 shrink-0 bg-[var(--accent)]" aria-hidden="true"></span>
					<div class="min-w-0">
						<h2 class="font-editorial text-xl font-bold text-[var(--fg)] sm:text-2xl">
							Wonach suchst du?
						</h2>
						<p class="mt-1.5 max-w-xl text-sm leading-relaxed text-[var(--fg-secondary)]">
							Gib mindestens zwei Zeichen ein — die Treffer erscheinen während du tippst. Oder
							starte mit einem Thema:
						</p>
						<div class="mt-4 flex flex-wrap gap-2">
							{#each SUGGESTIONS as term (term)}
								<button
									type="button"
									onclick={() => chooseSuggestion(term)}
									class={suggestionClass}
								>
									<span class="h-1 w-1 shrink-0 bg-[var(--accent)]" aria-hidden="true"></span>
									{term}
								</button>
							{/each}
						</div>
						<div class="mt-7 grid gap-2 sm:grid-cols-3">
							<div class="border-l-2 border-[var(--accent)] bg-[var(--surface)] px-3 py-2.5">
								<p class="font-data text-[10px] tracking-wide text-[var(--fg-muted)]">Tippfehler</p>
								<p class="mt-0.5 text-xs leading-relaxed text-[var(--fg-secondary)]">
									Tippfehler sind erlaubt — die Suche toleriert sie automatisch.
								</p>
							</div>
							<div class="border-l-2 border-[var(--fg)] bg-[var(--surface)] px-3 py-2.5">
								<p class="font-data text-[10px] tracking-wide text-[var(--fg-muted)]">Filter</p>
								<p class="mt-0.5 text-xs leading-relaxed text-[var(--fg-secondary)]">
									Inhaltstypen mit Trefferzahlen filtern und gezielt eingrenzen.
								</p>
							</div>
							<div class="border-l-2 border-[var(--fg)] bg-[var(--surface)] px-3 py-2.5">
								<p class="font-data text-[10px] tracking-wide text-[var(--fg-muted)]">
									Textstellen
								</p>
								<p class="mt-0.5 text-xs leading-relaxed text-[var(--fg-secondary)]">
									Podcast-Textstellen werden pro Folge zusammengefasst.
								</p>
							</div>
						</div>
					</div>
				</div>
			</div>
		{:else}
			<div
				class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t-2 border-[var(--fg)] pt-3.5"
			>
				<div class="flex flex-wrap items-center gap-2.5">
					<span class="h-[2px] w-5 shrink-0 bg-[var(--accent)]" aria-hidden="true"></span>
					<p class="font-data text-xs text-[var(--fg-secondary)]">{total} Treffer</p>
				</div>
				<div class="flex flex-wrap items-center gap-x-4 gap-y-1">
					{#if loading}
						<span class="font-data text-[11px] text-[var(--fg-muted)]">Suche läuft…</span>
					{/if}
					{#if engine}
						<span
							class="font-data inline-flex items-center gap-1.5 text-[11px] text-[var(--fg-muted)]"
						>
							<span class="h-1.5 w-1.5 shrink-0 bg-[var(--accent)]" aria-hidden="true"></span>
							{engine === 'opensearch' ? 'OpenSearch · Fuzzy' : 'PostgreSQL · FTS'}
						</span>
					{/if}
				</div>
			</div>

			{#if displayResults.length === 0}
				<div class="mt-5 border-t border-[var(--border)] pt-7">
					<div class="flex items-start gap-4">
						<span class="mt-1.5 h-2 w-2 shrink-0 bg-[var(--accent)]" aria-hidden="true"></span>
						<div class="min-w-0">
							<h2
								class="font-editorial text-xl leading-snug font-bold [overflow-wrap:anywhere] text-[var(--fg)]"
							>
								Keine Treffer für «{query.trim()}»
							</h2>
							<p class="mt-1.5 max-w-xl text-sm leading-relaxed text-[var(--fg-secondary)]">
								Prüfe die Schreibweise, wähle einen kürzeren Begriff oder lockere die Filter.
							</p>
							{#if typeFilter || subjectFilter}
								<div class="mt-4 flex flex-wrap gap-2">
									{#if typeFilter}
										<button type="button" onclick={() => setType('')} class={actionButtonClass}>
											Alle Typen
										</button>
									{/if}
									{#if subjectFilter}
										<button type="button" onclick={clearSubject} class={actionButtonClass}>
											Alle Fächer
										</button>
									{/if}
								</div>
							{/if}
							<p class="font-data mt-6 text-[10px] font-semibold text-[var(--fg-muted)]">
								Stattdessen versuchen
							</p>
							<div class="mt-2.5 flex flex-wrap gap-2">
								{#each suggestionsForNoResults as term (term)}
									<button
										type="button"
										onclick={() => chooseSuggestion(term)}
										class={suggestionClass}
									>
										<span class="h-1 w-1 shrink-0 bg-[var(--accent)]" aria-hidden="true"></span>
										{term}
									</button>
								{/each}
							</div>
						</div>
					</div>
				</div>
			{:else if typeFilter}
				<ul class="mt-4 divide-y divide-[var(--border)]">
					{#each displayResults as r, i (`${r.kind}-${r.slug}-${i}`)}
						{@render resultRow(r)}
					{/each}
				</ul>
			{:else}
				<div class="mt-6 space-y-8">
					{#each sections as section (section.kind)}
						<section aria-labelledby={`suche-${section.kind}`}>
							<div
								class="mb-1 flex items-baseline justify-between gap-3 border-b-2 border-[var(--fg)] pb-1.5"
							>
								<h2
									id={`suche-${section.kind}`}
									class="font-editorial flex flex-wrap items-baseline gap-2 text-lg font-bold text-[var(--fg)] sm:text-xl"
								>
									<span>{section.label}</span>
									<span class="font-data text-[11px] font-medium text-[var(--fg-muted)]">
										({section.count})
									</span>
								</h2>
								<span class="font-data hidden text-[10px] text-[var(--fg-muted)] sm:inline">
									nach Relevanz
								</span>
							</div>
							<ul class="divide-y divide-[var(--border)]">
								{#each section.items as r, i (`${section.kind}-${r.slug}-${i}`)}
									{@render resultRow(r)}
								{/each}
							</ul>
						</section>
					{/each}
				</div>
			{/if}
		{/if}
	</div>
</div>

<style>
	.search-input::-webkit-search-cancel-button,
	.search-input::-webkit-search-decoration {
		-webkit-appearance: none;
		appearance: none;
		display: none;
	}
</style>
