<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import {
		AlertTriangle,
		BookMarked,
		CalendarCheck,
		Check,
		Image as ImageIcon,
		Layers,
		PenTool,
		Plus,
		Trash2
	} from '@lucide/svelte';
	import { api } from '$lib/api/endpoints';
	import { cleanChapterTitle } from '$lib/domain/format';
	import { ERROR_CATEGORY_LABELS, SUBJECTS } from '$lib/domain/subjects';
	import { currentIsoWeek, formatDateCh } from '$lib/domain/countdown';
	import { computeNextSm2, formatIntervalLabel, type Sm2Rating } from '$lib/domain/sm2';
	import type {
		DiagramAsset,
		ErrorCategory,
		FehlerprotokollEntry,
		FlashcardItem,
		LektuereBook,
		LektuereStatus,
		WochenreviewEntry
	} from '$lib/types';
	import SubjectMark from '$lib/components/SubjectMark.svelte';
	import MarkdownView from '$lib/components/MarkdownView.svelte';
	import EmptyState from '$lib/components/EmptyState.svelte';
	import ProgressBar from '$lib/components/ProgressBar.svelte';
	import PencilCanvas from '$lib/components/PencilCanvas.svelte';
	import ExternalAidsChecklist from '$lib/components/ExternalAidsChecklist.svelte';
	import { gamificationStore } from '$lib/stores/gamification.svelte';
	import { uiStore } from '$lib/stores/ui.svelte';

	type TabKey = 'karten' | 'fehler' | 'lektuere' | 'review' | 'grafiken' | 'skizzen';

	const tabs: Array<{ key: TabKey; label: string; icon: typeof Layers }> = [
		{ key: 'karten', label: 'Karteikarten', icon: Layers },
		{ key: 'fehler', label: 'Fehlerprotokoll', icon: AlertTriangle },
		{ key: 'lektuere', label: 'Lektüre', icon: BookMarked },
		{ key: 'review', label: 'Wochenreview', icon: CalendarCheck },
		{ key: 'grafiken', label: 'Grafiken-Atlas', icon: ImageIcon },
		{ key: 'skizzen', label: 'Skizzenblock', icon: PenTool }
	];

	let activeTab = $state<TabKey>('karten');

	$effect(() => {
		const raw = page.url.searchParams.get('tab');
		const t = (raw === 'grafik' ? 'grafiken' : raw) as TabKey | null;
		if (t && tabs.some((x) => x.key === t)) {
			activeTab = t;
		}
	});

	function selectTab(key: TabKey) {
		activeTab = key;
		void goto(`/werkzeuge?tab=${key}`, { replaceState: true });
	}

	// ---- 1. SM-2 Flashcards ----
	let dueCards = $state<FlashcardItem[]>([]);
	let dueTotal = $state(0);
	let cardRevealed = $state(false);
	let cardSubjectFilter = $state('');
	let newCardFront = $state('');
	let newCardBack = $state('');
	let newCardSubject = $state('biologie');
	let showNewCard = $state(false);

	const activeCard = $derived(dueCards[0] ?? null);

	async function loadDueCards() {
		try {
			const res = await api.flashcardsDue({
				subject: cardSubjectFilter || undefined,
				limit: 30
			});
			dueCards = res.cards;
			dueTotal = res.due_total + res.new_total;
			cardRevealed = false;
		} catch {
			dueCards = [];
		}
	}

	async function rateCard(rating: Sm2Rating) {
		if (!activeCard) return;
		const current = activeCard;
		dueCards = dueCards.slice(1);
		dueTotal = Math.max(0, dueTotal - 1);
		cardRevealed = false;
		try {
			await api.reviewFlashcard(current, rating);
			void gamificationStore.recordEvent('flashcard', current.id);
		} catch {
			dueCards = [current, ...dueCards];
			dueTotal += 1;
			uiStore.toast('Bewertung konnte nicht gespeichert werden.', 'error');
		}
	}

	async function addCustomCard(e: SubmitEvent) {
		e.preventDefault();
		if (!newCardFront.trim() || !newCardBack.trim()) return;
		try {
			await api.createFlashcard({
				subject_slug: newCardSubject,
				front_markdown: newCardFront.trim(),
				back_markdown: newCardBack.trim()
			});
			newCardFront = '';
			newCardBack = '';
			showNewCard = false;
			uiStore.toast('Karteikarte erstellt.', 'success');
			await loadDueCards();
		} catch {
			uiStore.toast('Erstellen fehlgeschlagen.', 'error');
		}
	}

	// ---- 2. Fehlerprotokoll ----
	let fehler = $state<FehlerprotokollEntry[]>([]);
	let fTask = $state('');
	let fSubject = $state('mathematik');
	let fCategory = $state<ErrorCategory>('wissensluecke');
	let fWrong = $state('');
	let fPrinciple = $state('');

	async function loadFehler() {
		try {
			fehler = await api.fehlerprotokoll();
		} catch {
			fehler = [];
		}
	}

	async function addFehler(e: SubmitEvent) {
		e.preventDefault();
		if (!fTask.trim() || !fWrong.trim() || !fPrinciple.trim()) return;
		try {
			const created = await api.createFehler({
				occurred_on: new Date().toISOString().slice(0, 10),
				subject_slug: fSubject,
				task_ref: fTask.trim(),
				error_category: fCategory,
				what_went_wrong: fWrong.trim(),
				correct_principle: fPrinciple.trim()
			});
			fehler = [created, ...fehler];
			fTask = '';
			fWrong = '';
			fPrinciple = '';
			uiStore.toast('Fehlerprotokoll ergänzt.', 'success');
		} catch {
			uiStore.toast('Speichern fehlgeschlagen.', 'error');
		}
	}

	async function toggleFehlerResolved(entry: FehlerprotokollEntry) {
		try {
			const updated = await api.updateFehler(entry.id, { resolved: !entry.resolved });
			fehler = fehler.map((item) => (item.id === entry.id ? updated : item));
		} catch {
			uiStore.toast('Aktualisierung fehlgeschlagen.', 'error');
		}
	}

	async function removeFehler(id: string) {
		try {
			await api.deleteFehler(id);
			fehler = fehler.filter((item) => item.id !== id);
		} catch {
			uiStore.toast('Löschen fehlgeschlagen.', 'error');
		}
	}

	// ---- 3. Lektüre ----
	let books = $state<LektuereBook[]>([]);
	let bTitle = $state('');
	let bAuthor = $state('');
	let bSubject = $state<'deutsch' | 'englisch'>('deutsch');
	let bEpoch = $state('');
	let bStatus = $state<LektuereStatus>('offen');

	async function loadBooks() {
		try {
			books = await api.lektuere();
		} catch {
			books = [];
		}
	}

	async function addBook(e: SubmitEvent) {
		e.preventDefault();
		if (!bTitle.trim() || !bAuthor.trim()) return;
		try {
			const created = await api.createLektuere({
				subject_slug: bSubject,
				title: bTitle.trim(),
				author: bAuthor.trim(),
				year: null,
				epoch: bEpoch.trim() || null,
				genre: null,
				status: bStatus,
				pages_read: 0,
				pages_total: null,
				historical_context: '',
				summary_markdown: '',
				characters_markdown: '',
				themes_markdown: '',
				style_markdown: '',
				quotes_json: [],
				oral_questions_json: []
			});
			books = [created, ...books];
			bTitle = '';
			bAuthor = '';
			bEpoch = '';
			uiStore.toast('Werk hinzugefügt.', 'success');
		} catch {
			uiStore.toast('Speichern fehlgeschlagen.', 'error');
		}
	}

	async function updateBookStatus(book: LektuereBook, status: LektuereStatus) {
		try {
			const updated = await api.updateLektuere(book.id, { status });
			books = books.map((b) => (b.id === book.id ? updated : b));
		} catch {
			uiStore.toast('Aktualisierung fehlgeschlagen.', 'error');
		}
	}

	async function removeBook(id: string) {
		try {
			await api.deleteLektuere(id);
			books = books.filter((b) => b.id !== id);
		} catch {
			uiStore.toast('Löschen fehlgeschlagen.', 'error');
		}
	}

	// ---- 4. Wochenreview ----
	const iso = currentIsoWeek();
	let reviews = $state<WochenreviewEntry[]>([]);
	let rYear = $state(iso.year);
	let rWeek = $state(iso.week);
	let rHours = $state(0);
	let rTarget = $state(22);
	let rWell = $state('');
	let rHurdles = $state('');
	let rPrio1 = $state('');

	async function loadReviews() {
		try {
			reviews = await api.wochenreviews();
		} catch {
			reviews = [];
		}
	}

	async function saveReview(e: SubmitEvent) {
		e.preventDefault();
		try {
			await api.upsertWochenreview(rYear, rWeek, {
				hours_logged: Number(rHours) || 0,
				hours_target: Number(rTarget) || 22,
				pages_read: 0,
				completed_chapters: [],
				went_well: rWell.trim(),
				hurdles: rHurdles.trim(),
				priorities_json: { prio1: rPrio1.trim() }
			});
			uiStore.toast(`Wochenreview KW ${rWeek}/${rYear} gespeichert.`, 'success');
			await loadReviews();
		} catch {
			uiStore.toast('Speichern fehlgeschlagen.', 'error');
		}
	}

	// ---- 5. Grafiken-Atlas ----
	let diagrams = $state<DiagramAsset[]>([]);
	let dSubject = $state('');
	let dCategory = $state('');

	async function loadDiagrams() {
		try {
			diagrams = await api.diagrams({
				subject: dSubject || undefined,
				category: dCategory || undefined
			});
		} catch {
			diagrams = [];
		}
	}

	$effect(() => {
		if (activeTab === 'karten') void loadDueCards();
		if (activeTab === 'fehler') void loadFehler();
		if (activeTab === 'lektuere') void loadBooks();
		if (activeTab === 'review') void loadReviews();
		if (activeTab === 'grafiken') void loadDiagrams();
	});
</script>

<div class="mx-auto max-w-[1160px] px-4 py-6 md:px-8 md:py-9">
	<header class="border-b-2 border-[var(--fg)] pb-5">
		<p class="text-[11px] font-semibold text-[var(--accent)]">
			Werkstatt · Karten, Fehler, Lektüre
		</p>
		<h1
			class="font-editorial mt-1 text-4xl leading-none font-extrabold text-[var(--fg)] sm:text-5xl"
		>
			Lernwerkzeuge
		</h1>
		<p class="mt-2 text-sm text-[var(--fg-secondary)]">
			Karteikarten nach SM-2, Fehlerprotokoll, Lektüreliste, Wochenreview und Grafiken-Atlas.
		</p>
	</header>

	<div
		class="mt-4 flex gap-1 overflow-x-auto border-b border-[var(--border)]"
		role="tablist"
		aria-label="Werkzeuge"
	>
		{#each tabs as t (t.key)}
			{@const Icon = t.icon}
			<button
				type="button"
				role="tab"
				aria-selected={activeTab === t.key}
				class={`-mb-px inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2.5 text-sm font-semibold whitespace-nowrap transition-colors ${
					activeTab === t.key
						? 'border-[var(--accent)] text-[var(--accent)]'
						: 'border-transparent text-[var(--fg-secondary)] hover:text-[var(--fg)]'
				}`}
				onclick={() => selectTab(t.key)}
			>
				<Icon size={15} strokeWidth={1.7} />
				{t.label}
			</button>
		{/each}
	</div>

	<div class="py-6">
		<!-- TAB: Karteikarten SM-2 -->
		{#if activeTab === 'karten'}
			<div
				class="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-[var(--border)] pb-3"
			>
				<div>
					<h2 class="font-editorial text-2xl font-bold text-[var(--fg)]">Karteikarten</h2>
					<p class="mt-0.5 text-xs text-[var(--fg-secondary)]">
						Active Recall nach SM-2 — fällige Karten zuerst.
					</p>
				</div>
				<div class="flex flex-wrap items-center gap-2">
					<select
						aria-label="Fach filtern"
						bind:value={cardSubjectFilter}
						class="field-select w-44 text-xs"
						onchange={() => void loadDueCards()}
					>
						<option value="">Alle Fächer</option>
						{#each SUBJECTS as s (s.slug)}
							<option value={s.slug}>{s.name}</option>
						{/each}
					</select>
					<span class="text-xs text-[var(--fg-muted)] tabular-nums">{dueTotal} fällig / neu</span>
					<button
						type="button"
						class="btn btn-secondary text-xs"
						onclick={() => (showNewCard = !showNewCard)}
					>
						<Plus size={14} strokeWidth={1.7} /> Eigene Karte
					</button>
				</div>
			</div>

			{#if showNewCard}
				<form
					class="mb-6 space-y-3 border border-t-[3px] border-[var(--border)] border-t-[var(--accent)] bg-[var(--surface-elevated)] p-4"
					onsubmit={addCustomCard}
				>
					<h3 class="font-editorial text-lg font-bold text-[var(--fg)]">Eigene Karteikarte</h3>
					<div class="grid gap-3 sm:grid-cols-2">
						<div>
							<label for="nc-subj" class="field-label">Fach</label>
							<select id="nc-subj" bind:value={newCardSubject} class="field-select text-sm">
								{#each SUBJECTS as s (s.slug)}
									<option value={s.slug}>{s.name}</option>
								{/each}
							</select>
						</div>
					</div>
					<div>
						<label for="nc-front" class="field-label">Vorderseite (Frage, Markdown/LaTeX)</label>
						<textarea
							id="nc-front"
							rows={2}
							bind:value={newCardFront}
							class="field-textarea text-sm"
							required></textarea>
					</div>
					<div>
						<label for="nc-back" class="field-label">Rückseite (Antwort)</label>
						<textarea
							id="nc-back"
							rows={2}
							bind:value={newCardBack}
							class="field-textarea text-sm"
							required></textarea>
					</div>
					<button type="submit" class="btn btn-primary text-xs">Karte speichern</button>
				</form>
			{/if}

			{#if !activeCard}
				<EmptyState
					title="Alle fälligen Karten wiederholt"
					description="Stark gemacht — für heute stehen keine weiteren Karteikarten im gewählten Filter an."
				/>
			{:else}
				<div
					class="mx-auto max-w-2xl border border-t-[3px] border-[var(--border-strong)] border-t-[var(--accent)] bg-[var(--surface-elevated)] p-6 md:p-8"
				>
					<div
						class="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--fg-muted)]"
					>
						<span class="flex min-w-0 items-center gap-2">
							<SubjectMark slug={activeCard.subject_slug} showCode size="xs" />
							{#if activeCard.document_slug}
								<a
									href={`/kapitel/${encodeURIComponent(activeCard.document_slug)}`}
									class="min-w-0 truncate hover:text-[var(--accent)] hover:underline"
								>
									{cleanChapterTitle(activeCard.document_slug).title}
								</a>
							{/if}
						</span>
						<span class="font-data">EF {activeCard.ease_factor.toFixed(2)}</span>
					</div>

					<div class="min-h-[120px]">
						<MarkdownView markdown={activeCard.front_markdown} />
					</div>

					{#if !cardRevealed}
						<div class="mt-6 border-t border-[var(--border)] pt-5 text-center">
							<button type="button" class="btn btn-primary" onclick={() => (cardRevealed = true)}>
								Antwort zeigen
							</button>
						</div>
					{:else}
						<div class="mt-6 border-t border-[var(--border-strong)] pt-5">
							<MarkdownView markdown={activeCard.back_markdown} />
						</div>
						{@const state = {
							repetitions: activeCard.repetitions,
							interval_days: activeCard.interval_days,
							ease_factor: activeCard.ease_factor,
							lapses: activeCard.lapses
						}}
						<div class="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
							{#each [{ rating: 1 as Sm2Rating, label: 'Nochmal', tone: 'text-[var(--danger)] border-[var(--danger)]' }, { rating: 3 as Sm2Rating, label: 'Schwer', tone: 'text-[var(--warning)] border-[var(--warning)]' }, { rating: 4 as Sm2Rating, label: 'Gut', tone: 'text-[var(--success)] border-[var(--success)]' }, { rating: 5 as Sm2Rating, label: 'Leicht', tone: 'text-[var(--info)] border-[var(--info)]' }] as btn (btn.rating)}
								{@const next = computeNextSm2(state, btn.rating)}
								<button
									type="button"
									class={`flex flex-col items-center gap-0.5 border bg-[var(--surface-elevated)] px-3 py-2.5 text-sm font-semibold transition-colors hover:bg-[var(--surface-sunken)] ${btn.tone}`}
									onclick={() => void rateCard(btn.rating)}
								>
									<span>{btn.label}</span>
									<span class="text-[10px] font-normal text-[var(--fg-muted)] tabular-nums">
										{formatIntervalLabel(next.interval_days)}
									</span>
								</button>
							{/each}
						</div>
					{/if}
				</div>
			{/if}

			<!-- TAB: Fehlerprotokoll -->
		{:else if activeTab === 'fehler'}
			<div class="mb-5 border-b border-[var(--border)] pb-3">
				<h2 class="font-editorial text-2xl font-bold text-[var(--fg)]">Fehlerprotokoll</h2>
				<p class="mt-0.5 text-xs text-[var(--fg-secondary)]">
					Was schiefging, wird hier zur Merkregel — aus Übungen und Probetests.
				</p>
			</div>
			<form
				class="mb-8 grid gap-3 border border-[var(--border)] bg-[var(--surface-elevated)] p-4 md:grid-cols-3"
				onsubmit={addFehler}
			>
				<div>
					<label for="f-subj" class="field-label">Fach</label>
					<select id="f-subj" bind:value={fSubject} class="field-select text-sm">
						{#each SUBJECTS as s (s.slug)}
							<option value={s.slug}>{s.name}</option>
						{/each}
					</select>
				</div>
				<div>
					<label for="f-cat" class="field-label">Kategorie</label>
					<select id="f-cat" bind:value={fCategory} class="field-select text-sm">
						{#each Object.entries(ERROR_CATEGORY_LABELS) as [k, v] (k)}
							<option value={k}>{v}</option>
						{/each}
					</select>
				</div>
				<div>
					<label for="f-task" class="field-label">Aufgabe / Referenz</label>
					<input
						id="f-task"
						bind:value={fTask}
						placeholder="z. B. Probetest Ma A3"
						class="field-input text-sm"
						required
					/>
				</div>
				<div class="md:col-span-1">
					<label for="f-wrong" class="field-label">Was ging schief?</label>
					<textarea
						id="f-wrong"
						rows={2}
						bind:value={fWrong}
						class="field-textarea text-sm"
						required></textarea>
				</div>
				<div class="md:col-span-2">
					<label for="f-right" class="field-label">Korrektes Prinzip / Merksatz</label>
					<textarea
						id="f-right"
						rows={2}
						bind:value={fPrinciple}
						class="field-textarea text-sm"
						required></textarea>
				</div>
				<div class="md:col-span-3">
					<button type="submit" class="btn btn-primary text-xs">
						<Plus size={14} strokeWidth={1.8} /> Eintrag speichern
					</button>
				</div>
			</form>

			{#if fehler.length === 0}
				<EmptyState
					title="Noch keine Fehler protokolliert"
					description="Erfasse Wissenslücken, Flüchtigkeitsfehler oder Zeitprobleme aus Übungen und Probetests — hier wird daraus eine Merkregel."
				/>
			{:else}
				<ul class="divide-y divide-[var(--border)] border-t border-b border-[var(--border-strong)]">
					{#each fehler as entry (entry.id)}
						<li
							class={`flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between ${
								entry.resolved ? 'opacity-70' : ''
							}`}
						>
							<div class="min-w-0 flex-1 space-y-1.5">
								<div class="flex flex-wrap items-center gap-2 text-xs">
									<SubjectMark slug={entry.subject_slug} showCode size="xs" />
									<span class="font-semibold text-[var(--fg)]">{entry.task_ref}</span>
									<span
										class="border border-[var(--border)] px-1.5 py-0.5 text-[var(--fg-secondary)]"
									>
										{ERROR_CATEGORY_LABELS[entry.error_category]}
									</span>
									<span class="text-[var(--fg-muted)]">
										{formatDateCh(entry.occurred_on)}
									</span>
								</div>
								<p class="text-sm text-[var(--fg-secondary)]">{entry.what_went_wrong}</p>
								<p class="text-sm font-medium text-[var(--success)]">
									<span aria-hidden="true">→ </span>{entry.correct_principle}
								</p>
							</div>
							<div class="flex shrink-0 items-center gap-1">
								<button
									type="button"
									aria-pressed={entry.resolved}
									class={`btn text-xs ${entry.resolved ? 'btn-secondary' : 'btn-ghost'}`}
									onclick={() => void toggleFehlerResolved(entry)}
								>
									<Check size={14} strokeWidth={1.8} />
									{entry.resolved ? 'Erledigt' : 'Abhaken'}
								</button>
								<button
									type="button"
									class="inline-flex h-9 w-9 items-center justify-center border border-transparent text-[var(--fg-muted)] hover:border-[var(--border)] hover:text-[var(--danger)]"
									aria-label="Eintrag löschen"
									onclick={() => void removeFehler(entry.id)}
								>
									<Trash2 size={14} strokeWidth={1.6} />
								</button>
							</div>
						</li>
					{/each}
				</ul>
			{/if}

			<!-- TAB: Lektüre -->
		{:else if activeTab === 'lektuere'}
			<div class="mb-5 border-b border-[var(--border)] pb-3">
				<h2 class="font-editorial text-2xl font-bold text-[var(--fg)]">Lektüre</h2>
				<p class="mt-0.5 text-xs text-[var(--fg-secondary)]">
					Deine Werke der offiziellen SBFI-Werklisten für Deutsch und Englisch.
				</p>
			</div>
			<form
				class="mb-8 grid gap-3 border border-[var(--border)] bg-[var(--surface-elevated)] p-4 sm:grid-cols-2 lg:grid-cols-5"
				onsubmit={addBook}
			>
				<select bind:value={bSubject} aria-label="Fach" class="field-select text-sm">
					<option value="deutsch">Deutsch</option>
					<option value="englisch">Englisch</option>
				</select>
				<input
					bind:value={bTitle}
					placeholder="Titel"
					aria-label="Titel"
					class="field-input text-sm"
					required
				/>
				<input
					bind:value={bAuthor}
					placeholder="Autor/in"
					aria-label="Autor"
					class="field-input text-sm"
					required
				/>
				<input
					bind:value={bEpoch}
					placeholder="Epoche (optional)"
					aria-label="Epoche"
					class="field-input text-sm"
				/>
				<button type="submit" class="btn btn-primary text-xs">
					<Plus size={14} strokeWidth={1.8} /> Werk anlegen
				</button>
			</form>

			{#if books.length === 0}
				<EmptyState
					title="Keine Lektüre erfasst"
					description="Verwalte hier deine Werke der offiziellen SBFI-Werklisten für Deutsch und Englisch."
				/>
			{:else}
				<ul class="divide-y divide-[var(--border)] border-t border-b border-[var(--border-strong)]">
					{#each books as b (b.id)}
						<li class="flex flex-wrap items-center justify-between gap-3 py-3.5">
							<div class="min-w-0">
								<div class="flex flex-wrap items-center gap-2">
									<SubjectMark slug={b.subject_slug} showCode size="xs" />
									<span class="font-editorial text-lg font-bold text-[var(--fg)]">{b.title}</span>
								</div>
								<p class="mt-0.5 text-xs text-[var(--fg-secondary)]">
									{b.author}{b.epoch ? ` · ${b.epoch}` : ''}
								</p>
							</div>
							<div class="flex items-center gap-2">
								<select
									aria-label={`Status ${b.title}`}
									value={b.status}
									class="field-select w-36 text-xs"
									onchange={(e) =>
										void updateBookStatus(
											b,
											(e.currentTarget as HTMLSelectElement).value as LektuereStatus
										)}
								>
									<option value="offen">Offen</option>
									<option value="lesen">Am Lesen</option>
									<option value="fertig">Fertig</option>
									<option value="wiederholen">Wiederholen</option>
								</select>
								<button
									type="button"
									class="inline-flex h-9 w-9 items-center justify-center border border-transparent text-[var(--fg-muted)] hover:border-[var(--border)] hover:text-[var(--danger)]"
									aria-label="Werk löschen"
									onclick={() => void removeBook(b.id)}
								>
									<Trash2 size={14} strokeWidth={1.6} />
								</button>
							</div>
						</li>
					{/each}
				</ul>
			{/if}

			<!-- TAB: Wochenreview -->
		{:else if activeTab === 'review'}
			<div class="mb-5 border-b border-[var(--border)] pb-3">
				<h2 class="font-editorial text-2xl font-bold text-[var(--fg)]">Wochenreview</h2>
				<p class="mt-0.5 text-xs text-[var(--fg-secondary)]">
					Zeitaufwand, Fortschritt und Prioritäten der Woche festhalten.
				</p>
			</div>
			<form
				class="mb-8 space-y-3 border border-[var(--border)] bg-[var(--surface-elevated)] p-4"
				onsubmit={saveReview}
			>
				<div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
					<div>
						<label for="r-year" class="field-label">Jahr</label>
						<input
							id="r-year"
							type="number"
							bind:value={rYear}
							class="field-input font-data text-sm"
						/>
					</div>
					<div>
						<label for="r-week" class="field-label">Kalenderwoche</label>
						<input
							id="r-week"
							type="number"
							min="1"
							max="53"
							bind:value={rWeek}
							class="field-input font-data text-sm"
						/>
					</div>
					<div>
						<label for="r-hours" class="field-label">Stunden gelernt</label>
						<input
							id="r-hours"
							type="number"
							step="0.5"
							bind:value={rHours}
							class="field-input font-data text-sm"
						/>
					</div>
					<div>
						<label for="r-target" class="field-label">Zielstunden</label>
						<input
							id="r-target"
							type="number"
							step="0.5"
							bind:value={rTarget}
							class="field-input font-data text-sm"
						/>
					</div>
				</div>
				<div class="grid gap-3 sm:grid-cols-2">
					<div>
						<label for="r-well" class="field-label">Was lief gut?</label>
						<textarea id="r-well" rows={2} bind:value={rWell} class="field-textarea text-sm"
						></textarea>
					</div>
					<div>
						<label for="r-hurdles" class="field-label">Hürden / offene Punkte</label>
						<textarea id="r-hurdles" rows={2} bind:value={rHurdles} class="field-textarea text-sm"
						></textarea>
					</div>
				</div>
				<div>
					<label for="r-prio" class="field-label">Hauptpriorität nächste Woche</label>
					<input id="r-prio" bind:value={rPrio1} class="field-input text-sm" />
				</div>
				<button type="submit" class="btn btn-primary text-xs">Wochenreview speichern</button>
			</form>

			{#if reviews.length === 0}
				<EmptyState
					title="Noch keine Wochenreviews"
					description="Reflektiere jede Woche deinen Zeitaufwand, Fortschritt und die Prioritäten für die kommende Woche."
				/>
			{:else}
				<div
					class="divide-y divide-[var(--border)] border-t border-b border-[var(--border-strong)]"
				>
					{#each reviews as rev (`${rev.iso_year}-${rev.iso_week}`)}
						<article class="py-4">
							<div class="flex flex-wrap items-baseline justify-between gap-2">
								<h3 class="font-editorial text-lg font-bold text-[var(--fg)]">
									KW {rev.iso_week} / {rev.iso_year}
								</h3>
								<span class="text-xs font-medium text-[var(--fg-secondary)] tabular-nums">
									{rev.hours_logged} / {rev.hours_target} Std.
								</span>
							</div>
							{#if rev.hours_target > 0}
								<div class="mt-2 max-w-xs">
									<ProgressBar
										value={rev.hours_logged}
										max={rev.hours_target}
										height={3}
										label={`Wochenstunden KW ${rev.iso_week}`}
									/>
								</div>
							{/if}
							{#if rev.went_well}
								<p class="mt-2 text-sm text-[var(--fg-secondary)]">
									<strong class="font-semibold text-[var(--fg)]">Gut:</strong>
									{rev.went_well}
								</p>
							{/if}
							{#if rev.hurdles}
								<p class="mt-0.5 text-sm text-[var(--fg-secondary)]">
									<strong class="font-semibold text-[var(--fg)]">Hürden:</strong>
									{rev.hurdles}
								</p>
							{/if}
							{#if rev.priorities_json?.prio1}
								<p class="mt-0.5 text-sm text-[var(--accent)]">
									<strong class="font-semibold">Fokus:</strong>
									{rev.priorities_json.prio1}
								</p>
							{/if}
						</article>
					{/each}
				</div>
			{/if}

			<!-- TAB: Grafiken-Atlas -->
		{:else if activeTab === 'grafiken'}
			<div
				class="mb-5 flex flex-col gap-3 border-b border-[var(--border)] pb-3 sm:flex-row sm:items-end sm:justify-between"
			>
				<div>
					<h2 class="font-editorial text-2xl font-bold text-[var(--fg)]">Grafiken-Atlas</h2>
					<p class="mt-0.5 text-xs text-[var(--fg-secondary)]">
						Skizzen, Infografiken und Fotos aus den Lerninhalten.
					</p>
				</div>
				<div class="flex flex-wrap items-center gap-2">
					<select
						aria-label="Fach filtern"
						bind:value={dSubject}
						class="field-select w-44 text-xs"
						onchange={() => void loadDiagrams()}
					>
						<option value="">Alle Fächer</option>
						{#each SUBJECTS as s (s.slug)}
							<option value={s.slug}>{s.name}</option>
						{/each}
					</select>
					<select
						aria-label="Typ filtern"
						bind:value={dCategory}
						class="field-select w-36 text-xs"
						onchange={() => void loadDiagrams()}
					>
						<option value="">Alle Typen</option>
						<option value="grafik">Infografiken</option>
						<option value="foto">Fotos</option>
					</select>
					<span class="self-center text-xs text-[var(--fg-muted)] tabular-nums">
						{diagrams.length} Abbildungen
					</span>
				</div>
			</div>

			{#if diagrams.length === 0}
				<EmptyState
					title="Keine Grafiken gefunden"
					description="Für diesen Filter sind keine Skizzen oder Fotos vorhanden. Setze die Filter zurück, um alle Abbildungen zu sehen."
				/>
			{:else}
				<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{#each diagrams as d (d.filename)}
						<figure
							class="overflow-hidden border border-[var(--border)] bg-[var(--surface-elevated)] transition-colors hover:border-[var(--border-strong)]"
						>
							<button
								type="button"
								class="block w-full cursor-zoom-in bg-[var(--surface-sunken)]"
								aria-label={`${d.title || d.filename} vergrössern`}
								onclick={() =>
									uiStore.openLightbox({
										src: d.url,
										title: d.title || d.filename
									})}
							>
								<img
									src={d.url}
									alt={d.title || d.filename}
									loading="lazy"
									class="aspect-[4/3] w-full object-contain"
								/>
							</button>
							<figcaption
								class="flex items-center justify-between gap-2 border-t border-[var(--border)] px-3 py-2 text-xs"
							>
								<span class="truncate text-[var(--fg)]">{d.title || d.filename}</span>
								<SubjectMark slug={d.subject_slug} size="xs" />
							</figcaption>
						</figure>
					{/each}
				</div>
			{/if}
		{:else if activeTab === 'skizzen'}
			<div class="space-y-4">
				<div class="border-b border-[var(--border)] pb-3">
					<h2 class="font-editorial text-2xl font-bold text-[var(--fg)]">Skizzenblock</h2>
					<p class="mt-0.5 text-xs text-[var(--fg-secondary)]">
						Freier Zeichen- und Herleitungsblock mit Apple-Pencil-Unterstützung (120 Hz,
						Druckempfindlichkeit & Palm Rejection).
					</p>
				</div>
				<PencilCanvas
					scope="scratch"
					itemKey="atelier-notizblock"
					title="Atelier-Skizzenblock"
					height={520}
				/>
			</div>
		{/if}
	</div>

	<div class="mt-10 border-t border-[var(--border)] pt-8">
		<ExternalAidsChecklist />
	</div>
</div>
