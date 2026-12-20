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
		renderSearchSnippet
	} from '$lib/markdown/snippet';
	import { renderInlineMathText } from '$lib/markdown/renderer';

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
				displaySnippet: renderSearchSnippet(parsed.snippet)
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
	{@const title = cleanSearchTitle(r.title, r.kind, r.slug) || r.slug}
	{@const subject = subjectName(r.subject_slug)}
	{@const matches = r.transcriptMatches ?? 0}
	<li class="result-item">
		<a href={hrefFor(r)} class="result-link">
			<span class="result-mark">
				<SubjectMark slug={r.subject_slug} size="sm" />
			</span>
			<span class="result-body">
				<span class="result-meta font-data">
					<span class="result-kind">{kindLabel(r.kind)}</span>
					{#if subject}
						<span class="result-subject">{subject}</span>
					{/if}
					{#if matches > 1}
						<span class="result-matches">{matchCountLabel(matches)}</span>
					{/if}
				</span>
				<span class="result-title">{@html renderInlineMathText(title)}</span>
				{#if r.displaySnippet}
					<p class="search-snippet result-snippet">{@html r.displaySnippet}</p>
				{/if}
			</span>
			<span class="result-arrow" aria-hidden="true">
				<ArrowRight size={18} strokeWidth={1.8} />
			</span>
		</a>
	</li>
{/snippet}

<div class="suche-page">
	<section class="suche-context" aria-label="Suchwerkzeug">
		<header class="suche-intro">
			<p class="suche-kicker font-data">WERKSTATT · FINDEN</p>
			<h1 class="suche-title">Suche</h1>
			<p class="suche-lede">
				Durchsuche Kapitel, Probetests, Podcasts, Grafiken und Notizen — mit Tippfehlertoleranz,
				Textstellen-Hervorhebung und Trefferzahlen pro Inhaltstyp.
			</p>
		</header>

		<form role="search" onsubmit={submit} class="suche-form">
			<label for="suche-input" class="suche-label font-data">Suchbegriff</label>
			<div class="suche-row">
				<div class="suche-input-wrap">
					<span class="suche-input-icon" aria-hidden="true">
						<Search size={19} strokeWidth={1.8} />
					</span>
					<input
						bind:this={inputEl}
						id="suche-input"
						type="search"
						value={query}
						oninput={handleInput}
						placeholder="Begriff, Formel, Thema …"
						aria-label="Suchbegriff"
						autocomplete="off"
						autocapitalize="off"
						spellcheck="false"
						enterkeyhint="search"
						class="search-input suche-input"
					/>
					{#if query}
						<button
							type="button"
							onclick={clearQuery}
							aria-label="Suche leeren"
							class="suche-clear"
						>
							<X size={18} strokeWidth={2} aria-hidden="true" />
						</button>
					{/if}
				</div>
				<button type="submit" class="suche-submit">Suchen</button>
			</div>
		</form>

		<div class="suche-facets">
			<div class="facet-block">
				<p class="facet-label font-data">Inhaltstyp</p>
				<div class="facet-chips" role="group" aria-label="Inhaltstyp filtern">
					<button
						type="button"
						aria-pressed={typeFilter === ''}
						class:is-active={typeFilter === ''}
						class="chip font-data"
						onclick={() => setType('')}
					>
						Alle
					</button>
					{#each visibleKinds as kind (kind.value)}
						{@const count = kindCounts[kind.value] ?? 0}
						<button
							type="button"
							aria-label={count > 0 ? `${kind.label} (${count})` : kind.label}
							aria-pressed={typeFilter === kind.value}
							class:is-active={typeFilter === kind.value}
							class="chip font-data"
							onclick={() => setType(kind.value)}
						>
							<span>{kind.label}</span>
							{#if count > 0}
								<span class="chip-count">({count})</span>
							{/if}
						</button>
					{/each}
				</div>
			</div>

			<div class="facet-row">
				<label class="subject-field">
					<span class="facet-label font-data">Fach</span>
					<select
						value={subjectFilter}
						onchange={handleSubjectChange}
						aria-label="Fach"
						class="suche-select"
					>
						<option value="">Alle Fächer</option>
						{#each SUBJECTS as s (s.slug)}
							<option value={s.slug}>{s.name}</option>
						{/each}
					</select>
				</label>
				{#if typeFilter || subjectFilter}
					<button type="button" onclick={clearFilters} class="clear-filters">
						<X size={14} aria-hidden="true" />
						Filter zurücksetzen
					</button>
				{/if}
			</div>
		</div>

		<p class="suche-foot font-data">Volltext · Deutsch · Live-Suche</p>
	</section>

	<section class="suche-results" aria-label="Suchergebnisse">
		<div class="results-inner" aria-live="polite" aria-busy={loading}>
			{#if loading && displayResults.length === 0}
				<header class="results-head">
					<p class="results-kicker font-data">SUCHE LÄUFT</p>
					<h2 class="query-headline">«{query.trim()}»</h2>
					<p class="results-meta font-data">Suche läuft…</p>
				</header>
				<div class="skeleton-list" aria-hidden="true">
					{#each [1, 2, 3] as n (n)}
						<div class="skeleton-row">
							<span class="skeleton-mark"></span>
							<span class="skeleton-body">
								<span class="skeleton-line is-short"></span>
								<span class="skeleton-line is-title"></span>
								<span class="skeleton-line"></span>
							</span>
						</div>
					{/each}
				</div>
			{:else if errorMsg}
				<div class="state-block">
					<p class="results-kicker font-data">FEHLER</p>
					<h2 class="state-title">Suche nicht erreichbar</h2>
					<p class="state-text">{errorMsg}</p>
					<button type="button" onclick={() => runNow()} class="state-btn">
						Erneut versuchen
					</button>
				</div>
			{:else if !searched}
				<div class="state-block">
					<p class="results-kicker font-data">SUCHE · START</p>
					<h2 class="state-title">Wonach suchst du?</h2>
					<p class="state-text">
						Gib mindestens zwei Zeichen ein — die Treffer erscheinen während du tippst. Oder starte
						mit einem Thema:
					</p>
					<div class="suggestions">
						{#each SUGGESTIONS as term (term)}
							<button type="button" onclick={() => chooseSuggestion(term)} class="suggestion">
								{term}
							</button>
						{/each}
					</div>
					<div class="search-tips">
						<div class="tip">
							<p class="tip-label font-data">Tippfehler</p>
							<p class="tip-text">Tippfehler sind erlaubt — die Suche toleriert sie automatisch.</p>
						</div>
						<div class="tip">
							<p class="tip-label font-data">Filter</p>
							<p class="tip-text">Inhaltstypen mit Trefferzahlen filtern und gezielt eingrenzen.</p>
						</div>
						<div class="tip">
							<p class="tip-label font-data">Textstellen</p>
							<p class="tip-text">Podcast-Textstellen werden pro Folge zusammengefasst.</p>
						</div>
					</div>
				</div>
			{:else}
				<header class="results-head">
					<p class="results-kicker font-data">SUCHERGEBNIS</p>
					<h2 class="query-headline">«{query.trim()}»</h2>
					<div class="results-meta-row">
						<p class="result-count font-data">{total} Treffer</p>
						<div class="results-status font-data">
							{#if loading}
								<span>Suche läuft…</span>
							{/if}
							{#if engine}
								<span class="engine">
									{engine === 'opensearch' ? 'OpenSearch · Fuzzy' : 'PostgreSQL · FTS'}
								</span>
							{/if}
						</div>
					</div>
				</header>

				{#if displayResults.length === 0}
					<div class="state-block no-results">
						<h2 class="state-title">Keine Treffer für «{query.trim()}»</h2>
						<p class="state-text">
							Prüfe die Schreibweise, wähle einen kürzeren Begriff oder lockere die Filter.
						</p>
						{#if typeFilter || subjectFilter}
							<div class="no-result-actions">
								{#if typeFilter}
									<button type="button" onclick={() => setType('')} class="state-btn">
										Alle Typen
									</button>
								{/if}
								{#if subjectFilter}
									<button type="button" onclick={clearSubject} class="state-btn">
										Alle Fächer
									</button>
								{/if}
							</div>
						{/if}
						<p class="retry-label font-data">Stattdessen versuchen</p>
						<div class="suggestions">
							{#each suggestionsForNoResults as term (term)}
								<button type="button" onclick={() => chooseSuggestion(term)} class="suggestion">
									{term}
								</button>
							{/each}
						</div>
					</div>
				{:else if typeFilter}
					<ul class="result-list">
						{#each displayResults as r, i (`${r.kind}-${r.slug}-${i}`)}
							{@render resultRow(r)}
						{/each}
					</ul>
				{:else}
					<div class="result-groups">
						{#each sections as section (section.kind)}
							<section class="result-group" aria-labelledby={`suche-${section.kind}`}>
								<div class="group-head">
									<h3 id={`suche-${section.kind}`} class="group-title">
										<span>{section.label}</span>
										<span class="group-count font-data">({section.count})</span>
									</h3>
									<span class="group-sort font-data">nach Relevanz</span>
								</div>
								<ul class="result-list">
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
	</section>
</div>

<style>
	.suche-page {
		--suche-sage: var(--accent-2, #38665a);
		--suche-serif: var(--font-serif, var(--font-display, 'Newsreader Variable', Georgia, serif));
		--suche-sage-strong: color-mix(in srgb, var(--suche-sage) 78%, var(--fg));
		--suche-muted-strong: color-mix(in srgb, var(--fg-muted) 72%, var(--fg));
		--suche-mono: var(--font-mono, 'JetBrains Mono Variable', ui-monospace, monospace);
		display: grid;
		grid-template-columns: minmax(320px, 34vw) minmax(0, 1fr);
		width: 100%;
		min-height: calc(100vh - var(--topbar-h, 0px));
		background: var(--surface);
		color: var(--fg);
		font-family: var(--font-sans, 'Public Sans Variable', system-ui, sans-serif);
	}

	:global([data-theme='dark']) .suche-page {
		--suche-sage: var(--accent-2, #9fc9b8);
	}

	/* Left fog context & facets */
	.suche-context {
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
		min-width: 0;
		background: var(--bg);
		padding: clamp(28px, 3.4vw, 56px) clamp(22px, 2.8vw, 46px) 44px;
	}

	.suche-intro {
		min-width: 0;
	}

	.suche-kicker {
		margin: 0;
		font-family: var(--suche-mono);
		font-size: 0.625rem;
		font-weight: 500;
		letter-spacing: 0.08em;
		color: var(--suche-sage-strong);
	}

	.suche-title {
		margin: 0.45rem 0 0;
		font-family: var(--suche-serif);
		font-size: clamp(3.1rem, 5vw, 5rem);
		font-weight: 520;
		line-height: 0.9;
		letter-spacing: -0.045em;
		color: var(--fg);
	}

	.suche-lede {
		margin: 1rem 0 0;
		max-width: 36ch;
		font-family: var(--suche-serif);
		font-size: clamp(1.02rem, 1.35vw, 1.18rem);
		font-weight: 400;
		line-height: 1.42;
		color: var(--fg-secondary);
	}

	.suche-form {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
		min-width: 0;
	}

	.suche-label {
		font-family: var(--suche-mono);
		font-size: 0.625rem;
		font-weight: 500;
		letter-spacing: 0.05em;
		color: var(--suche-muted-strong);
	}

	.suche-row {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: 0.45rem;
		min-width: 0;
	}

	.suche-input-wrap {
		position: relative;
		display: flex;
		align-items: center;
		min-width: 0;
	}

	.suche-input-icon {
		pointer-events: none;
		position: absolute;
		left: 0.9rem;
		display: inline-flex;
		align-items: center;
		color: var(--suche-muted-strong);
	}

	.suche-input {
		width: 100%;
		min-width: 0;
		min-height: 54px;
		padding: 0.75rem 3rem 0.75rem 2.75rem;
		border: 1px solid var(--border-strong);
		border-radius: 0;
		background: var(--surface);
		color: var(--fg);
		font-family: var(--font-sans, 'Public Sans Variable', system-ui, sans-serif);
		font-size: 1.05rem;
		line-height: 1.3;
		outline: none;
		transition: border-color 140ms ease;
	}

	.suche-input::placeholder {
		color: var(--suche-muted-strong);
	}

	.suche-input:focus {
		border-color: var(--accent);
		outline: 2px solid var(--accent);
		outline-offset: -1px;
	}

	.search-input::-webkit-search-cancel-button,
	.search-input::-webkit-search-decoration {
		-webkit-appearance: none;
		appearance: none;
		display: none;
	}

	.suche-clear {
		position: absolute;
		right: 0.3rem;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		border: 0;
		background: transparent;
		color: var(--suche-muted-strong);
		cursor: pointer;
	}

	.suche-clear:hover {
		background: var(--surface-sunken);
		color: var(--fg);
	}

	.suche-submit {
		min-height: 54px;
		padding: 0.75rem 1.15rem;
		border: 1px solid var(--accent);
		border-radius: 0;
		background: var(--accent);
		color: var(--accent-fg);
		font-family: var(--font-sans, 'Public Sans Variable', system-ui, sans-serif);
		font-size: 0.8125rem;
		font-weight: 600;
		cursor: pointer;
		transition: background-color 140ms ease;
	}

	.suche-submit:hover {
		background: var(--accent-hover);
		border-color: var(--accent-hover);
	}

	.suche-facets {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		min-width: 0;
	}

	.facet-block {
		display: flex;
		flex-direction: column;
		gap: 0.45rem;
		min-width: 0;
	}

	.facet-label {
		margin: 0;
		font-family: var(--suche-mono);
		font-size: 0.59375rem;
		font-weight: 500;
		letter-spacing: 0.05em;
		color: var(--suche-muted-strong);
	}

	.facet-chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
		min-width: 0;
	}

	.chip {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		min-height: 40px;
		padding: 0.35rem 0.65rem;
		border: 1px solid var(--border);
		border-radius: 0;
		background: var(--surface);
		color: var(--fg-secondary);
		font-family: var(--suche-mono);
		font-size: 0.6875rem;
		font-weight: 500;
		cursor: pointer;
		transition:
			background-color 140ms ease,
			color 140ms ease,
			border-color 140ms ease;
	}

	.chip:hover {
		border-color: var(--border-strong);
		color: var(--fg);
	}

	.chip.is-active {
		border-color: var(--accent);
		background: var(--accent);
		color: var(--accent-fg);
	}

	.chip-count {
		font-size: 0.59375rem;
		opacity: 0.75;
	}

	.facet-row {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: 0.6rem 0.9rem;
		min-width: 0;
	}

	.subject-field {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
		min-width: 0;
		max-width: 100%;
	}

	.suche-select {
		min-height: 44px;
		max-width: 100%;
		min-width: 150px;
		padding: 0.5rem 0.7rem;
		border: 1px solid var(--border-strong);
		border-radius: 0;
		background: var(--surface);
		color: var(--fg);
		font-family: var(--font-sans, 'Public Sans Variable', system-ui, sans-serif);
		font-size: 0.8125rem;
	}

	.suche-select:focus {
		border-color: var(--accent);
		outline: 2px solid var(--accent);
		outline-offset: -1px;
	}

	.clear-filters {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		min-height: 44px;
		padding: 0.4rem 0.5rem;
		border: 0;
		border-radius: 0;
		background: transparent;
		color: var(--fg-secondary);
		font-family: var(--font-sans, 'Public Sans Variable', system-ui, sans-serif);
		font-size: 0.72rem;
		font-weight: 600;
		cursor: pointer;
	}

	.clear-filters:hover {
		color: var(--fg);
	}

	.suche-foot {
		margin: auto 0 0;
		padding-top: 1rem;
		font-family: var(--suche-mono);
		font-size: 0.59375rem;
		letter-spacing: 0.02em;
		color: var(--suche-muted-strong);
	}

	/* Right paper results */
	.suche-results {
		min-width: 0;
		background: var(--surface);
		padding: clamp(28px, 3.4vw, 56px) clamp(22px, 3.8vw, 64px) 56px;
	}

	.results-inner {
		width: 100%;
		max-width: 1040px;
		min-width: 0;
	}

	.results-head {
		min-width: 0;
	}

	.results-kicker {
		margin: 0;
		font-family: var(--suche-mono);
		font-size: 0.59375rem;
		font-weight: 500;
		letter-spacing: 0.06em;
		color: var(--suche-sage-strong);
	}

	.query-headline {
		margin: 0.35rem 0 0;
		font-family: var(--suche-serif);
		font-size: clamp(2.3rem, 4.6vw, 3.9rem);
		font-weight: 500;
		font-style: italic;
		line-height: 1.02;
		letter-spacing: -0.035em;
		color: var(--fg);
		overflow-wrap: anywhere;
	}

	.results-meta-row {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.4rem 1rem;
		margin-top: 0.9rem;
	}

	.result-count {
		margin: 0;
		font-family: var(--suche-mono);
		font-size: 0.75rem;
		font-weight: 500;
		color: var(--fg);
	}

	.results-meta {
		margin: 0.9rem 0 0;
		font-family: var(--suche-mono);
		font-size: 0.6875rem;
		color: var(--suche-muted-strong);
	}

	.results-status {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.35rem 1rem;
		font-family: var(--suche-mono);
		font-size: 0.625rem;
		color: var(--suche-muted-strong);
	}

	.engine {
		color: var(--suche-sage-strong);
		font-weight: 500;
	}

	/* Result groups as typographic paper rows */
	.result-groups {
		display: flex;
		flex-direction: column;
		gap: 2.2rem;
		margin-top: 1.6rem;
	}

	.result-group {
		min-width: 0;
	}

	.group-head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.25rem 1rem;
		padding: 0.5rem 0.75rem;
		background: var(--surface-sunken);
	}

	.group-title {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		margin: 0;
		font-family: var(--suche-serif);
		font-size: 1.35rem;
		font-weight: 540;
		letter-spacing: -0.02em;
		color: var(--fg);
	}

	.group-count {
		font-family: var(--suche-mono);
		font-size: 0.625rem;
		font-weight: 500;
		color: var(--suche-muted-strong);
	}

	.group-sort {
		font-family: var(--suche-mono);
		font-size: 0.59375rem;
		color: var(--suche-muted-strong);
	}

	.result-list {
		display: flex;
		flex-direction: column;
		margin: 0.3rem 0 0;
		padding: 0;
		list-style: none;
	}

	.result-item {
		min-width: 0;
	}

	.result-link {
		display: flex;
		align-items: flex-start;
		gap: 0.85rem;
		min-height: 44px;
		min-width: 0;
		padding: 1rem 0.75rem;
		color: inherit;
		text-decoration: none;
		transition: background-color 140ms ease;
	}

	.result-link:hover,
	.result-link:focus-visible {
		background: var(--surface-elevated);
	}

	.result-mark {
		flex-shrink: 0;
		margin-top: 0.3rem;
	}

	.result-body {
		display: flex;
		flex-direction: column;
		flex: 1;
		min-width: 0;
	}

	.result-meta {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.2rem 0.75rem;
		font-family: var(--suche-mono);
		font-size: 0.59375rem;
		font-weight: 500;
		letter-spacing: 0.02em;
	}

	.result-kind {
		color: var(--suche-sage-strong);
	}

	.result-subject {
		color: var(--suche-muted-strong);
		font-weight: 400;
	}

	.result-matches {
		color: var(--fg-secondary);
		font-weight: 400;
	}

	.result-title {
		margin-top: 0.3rem;
		font-family: var(--suche-serif);
		font-size: clamp(1.1rem, 1.6vw, 1.32rem);
		font-weight: 540;
		line-height: 1.22;
		letter-spacing: -0.015em;
		color: var(--fg);
		overflow-wrap: anywhere;
		transition: color 140ms ease;
	}

	.result-link:hover .result-title {
		color: var(--suche-sage-strong);
	}

	.result-title :global(.katex) {
		font-size: 0.96em;
	}

	.result-snippet :global(.katex) {
		font-size: 1.02em;
	}

	.result-snippet :global(.math-inline) {
		white-space: nowrap;
	}

	.result-snippet {
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 3;
		line-clamp: 3;
		overflow: hidden;
		margin: 0.4rem 0 0;
		font-size: 0.875rem;
		line-height: 1.55;
		color: var(--fg-secondary);
		overflow-wrap: anywhere;
	}

	.search-snippet :global(mark) {
		background: color-mix(in srgb, var(--suche-sage) 22%, var(--surface));
		color: var(--fg);
		padding: 0 0.12em;
		border-radius: 1px;
		font-weight: 650;
	}

	.result-arrow {
		display: inline-flex;
		flex-shrink: 0;
		margin-top: 0.35rem;
		color: var(--border-strong);
		transition:
			color 140ms ease,
			transform 140ms ease;
	}

	.result-link:hover .result-arrow {
		color: var(--suche-sage-strong);
		transform: translateX(2px);
	}

	/* Empty / error / no-results states */
	.state-block {
		padding-top: 0.5rem;
		min-width: 0;
	}

	.state-title {
		margin: 0.45rem 0 0;
		font-family: var(--suche-serif);
		font-size: clamp(1.75rem, 3.2vw, 2.6rem);
		font-weight: 530;
		line-height: 1.06;
		letter-spacing: -0.03em;
		color: var(--fg);
		overflow-wrap: anywhere;
	}

	.state-text {
		margin: 0.7rem 0 0;
		max-width: 58ch;
		font-size: 0.9rem;
		line-height: 1.6;
		color: var(--fg-secondary);
	}

	.no-results .state-title {
		font-size: clamp(1.55rem, 2.6vw, 2.1rem);
	}

	.state-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 44px;
		margin-top: 1rem;
		padding: 0.6rem 1rem;
		border: 1px solid var(--border-strong);
		border-radius: 0;
		background: var(--surface-elevated);
		color: var(--fg);
		font-family: var(--font-sans, 'Public Sans Variable', system-ui, sans-serif);
		font-size: 0.78rem;
		font-weight: 600;
		cursor: pointer;
		transition:
			background-color 140ms ease,
			border-color 140ms ease;
	}

	.state-btn:hover {
		background: var(--surface-sunken);
		border-color: var(--fg-muted);
	}

	.no-result-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.45rem;
	}

	.retry-label {
		margin: 1.6rem 0 0;
		font-family: var(--suche-mono);
		font-size: 0.59375rem;
		font-weight: 500;
		letter-spacing: 0.05em;
		color: var(--suche-muted-strong);
	}

	.suggestions {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
		margin-top: 1rem;
	}

	.suggestion {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 0.45rem 0.85rem;
		border: 1px solid var(--border);
		border-radius: 0;
		background: var(--surface-elevated);
		color: var(--fg-secondary);
		font-family: var(--font-sans, 'Public Sans Variable', system-ui, sans-serif);
		font-size: 0.82rem;
		font-weight: 500;
		cursor: pointer;
		transition:
			background-color 140ms ease,
			color 140ms ease,
			border-color 140ms ease;
	}

	.suggestion:hover {
		border-color: var(--suche-sage);
		color: var(--fg);
	}

	.search-tips {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 1.2rem 1.5rem;
		margin-top: 2.1rem;
	}

	.tip {
		min-width: 0;
	}

	.tip-label {
		margin: 0;
		font-family: var(--suche-mono);
		font-size: 0.59375rem;
		font-weight: 500;
		letter-spacing: 0.05em;
		color: var(--suche-sage-strong);
	}

	.tip-text {
		margin: 0.35rem 0 0;
		font-size: 0.78rem;
		line-height: 1.5;
		color: var(--fg-secondary);
	}

	/* Loading skeleton */
	.skeleton-list {
		display: flex;
		flex-direction: column;
		margin-top: 1.4rem;
	}

	.skeleton-row {
		display: flex;
		gap: 0.85rem;
		padding: 1rem 0.75rem;
	}

	.skeleton-mark {
		flex-shrink: 0;
		width: 10px;
		height: 10px;
		margin-top: 0.4rem;
		background: var(--surface-sunken);
	}

	.skeleton-body {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 0.55rem;
		min-width: 0;
	}

	.skeleton-line {
		display: block;
		height: 12px;
		width: 100%;
		background: var(--surface-sunken);
		animation: suchePulse 1.5s ease-in-out infinite;
	}

	.skeleton-line.is-short {
		width: 30%;
		height: 9px;
	}

	.skeleton-line.is-title {
		width: 62%;
		height: 18px;
	}

	@keyframes suchePulse {
		0%,
		100% {
			opacity: 0.55;
		}
		50% {
			opacity: 1;
		}
	}

	@media (max-width: 1023px) {
		.suche-page {
			grid-template-columns: minmax(0, 1fr);
			min-height: 0;
		}

		.suche-context {
			padding: 28px 20px 26px;
			gap: 1.3rem;
		}

		.suche-results {
			padding: 26px 20px 40px;
		}

		.suche-foot {
			margin-top: 0;
		}
	}

	@media (max-width: 767px) {
		.suche-context,
		.suche-results {
			padding-left: 18px;
			padding-right: 18px;
		}

		.suche-title {
			font-size: clamp(2.8rem, 15vw, 3.7rem);
		}

		.suche-row {
			grid-template-columns: minmax(0, 1fr);
		}

		.suche-input {
			min-height: 56px;
		}

		.suche-submit {
			width: 100%;
			min-height: 48px;
		}

		.chip {
			min-height: 44px;
		}

		.suche-select {
			width: 100%;
		}

		.subject-field {
			width: 100%;
		}

		.suggestions {
			gap: 0.5rem;
		}

		.search-tips {
			grid-template-columns: minmax(0, 1fr);
			gap: 1rem;
		}

		.result-link {
			padding: 0.9rem 0.5rem;
			gap: 0.65rem;
		}

		.result-arrow {
			display: none;
		}

		.group-head {
			padding: 0.45rem 0.5rem;
		}
	}
</style>
