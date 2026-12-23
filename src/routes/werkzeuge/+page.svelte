<script lang="ts">
	import '$lib/styles/faden-workshop.css';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import {
		AlertTriangle,
		BookMarked,
		CalendarCheck,
		Check,
		Image as ImageIcon,
		Layers,
		Maximize2,
		PenTool,
		Plus,
		Trash2
	} from '@lucide/svelte';
	import { api } from '$lib/api/endpoints';
	import { cleanChapterTitle } from '$lib/domain/format';
	import { ERROR_CATEGORY_LABELS, SUBJECTS } from '$lib/domain/subjects';
	import { currentIsoWeek, formatDateCh } from '$lib/domain/countdown';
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
	import FlashcardStudy from '$lib/components/FlashcardStudy.svelte';
	import ExternalAidsChecklist from '$lib/components/ExternalAidsChecklist.svelte';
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
	const activeTabIndex = $derived(tabs.findIndex((t) => t.key === activeTab) + 1);

	let handledLernmodus = '';

	$effect(() => {
		const raw = page.url.searchParams.get('tab');
		const t = (raw === 'grafik' ? 'grafiken' : raw) as TabKey | null;
		if (t && tabs.some((x) => x.key === t)) {
			activeTab = t;
		}
		const fach = page.url.searchParams.get('fach');
		if (fach && SUBJECTS.some((s) => s.slug === fach) && cardSubjectFilter !== fach) {
			cardSubjectFilter = fach;
			void loadDueCards();
		}
		const lernmodus = page.url.searchParams.get('lernmodus');
		if (lernmodus !== '1') {
			handledLernmodus = '';
		} else if (activeTab === 'karten' && handledLernmodus !== '1') {
			handledLernmodus = '1';
			studyOpen = true;
		}
	});

	function selectTab(key: TabKey) {
		activeTab = key;
		void goto(`/werkzeuge?tab=${key}`, { replaceState: true });
	}

	async function handleTabKeydown(e: KeyboardEvent) {
		const idx = tabs.findIndex((t) => t.key === activeTab);
		let nextIdx: number;
		if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
			nextIdx = (idx + 1) % tabs.length;
		} else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
			nextIdx = (idx - 1 + tabs.length) % tabs.length;
		} else if (e.key === 'Home') {
			nextIdx = 0;
		} else if (e.key === 'End') {
			nextIdx = tabs.length - 1;
		} else {
			return;
		}
		e.preventDefault();
		const next = tabs[nextIdx];
		activeTab = next.key;
		await goto(`/werkzeuge?tab=${next.key}`, { replaceState: true });
		document.getElementById(`tool-tab-${next.key}`)?.focus();
	}

	// ---- 1. SM-2 Flashcards ----
	let dueCards = $state<FlashcardItem[]>([]);
	let dueTotal = $state(0);
	let cardSubjectFilter = $state('');
	let newCardFront = $state('');
	let newCardBack = $state('');
	let newCardSubject = $state('biologie');
	let showNewCard = $state(false);
	let studyOpen = $state(false);
	let studyOpener = $state<HTMLButtonElement | null>(null);

	const activeCard = $derived(dueCards[0] ?? null);

	function openStudy() {
		studyOpen = true;
		void goto('/werkzeuge?tab=karten&lernmodus=1', { replaceState: true, noScroll: true });
	}

	async function closeStudy() {
		studyOpen = false;
		if (page.url.searchParams.has('lernmodus')) {
			await goto('/werkzeuge?tab=karten', { replaceState: true, noScroll: true });
		}
		void loadDueCards();
		await new Promise((resolve) => requestAnimationFrame(resolve));
		if (studyOpener?.isConnected) studyOpener.focus();
	}

	async function loadDueCards() {
		try {
			const res = await api.flashcardsDue({
				subject: cardSubjectFilter || undefined,
				limit: 30
			});
			dueCards = res.cards;
			dueTotal = res.due_total + res.new_total;
		} catch {
			dueCards = [];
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

<div class="fw-page fw-werkzeuge">
	<div class="fw-split fw-werkzeuge-split">
		<aside class="fw-rail fw-werkzeuge-rail" aria-label="Werkzeuge-Übersicht">
			<div>
				<p class="fw-kicker">Werkstatt · Lernen & Reflektieren</p>
				<h1 class="fw-h1 fw-werkzeuge-h1">Werk<em>zeuge.</em></h1>
				<p class="fw-lede">
					Karteikarten nach SM-2, Fehlerprotokoll, Lektüreliste, Wochenreview, Grafiken-Atlas und
					Skizzenblock — alles an einem Ort.
				</p>
			</div>

			<div
				class="fw-tool-tabs"
				role="tablist"
				aria-label="Werkzeuge"
				tabindex="-1"
				onkeydown={handleTabKeydown}
			>
				{#each tabs as t, i (t.key)}
					{@const Icon = t.icon}
					<button
						type="button"
						role="tab"
						id={`tool-tab-${t.key}`}
						aria-selected={activeTab === t.key}
						aria-controls="tool-panel"
						class="fw-tool-tab"
						class:is-active={activeTab === t.key}
						onclick={() => selectTab(t.key)}
					>
						<span class="fw-tool-tab-num" aria-hidden="true">
							{String(i + 1).padStart(2, '0')}
						</span>
						<Icon size={16} strokeWidth={1.7} aria-hidden="true" />
						<span class="fw-tool-tab-label">{t.label}</span>
					</button>
				{/each}
			</div>

			<p class="fw-meta fw-werkzeuge-note">
				Tipp: Jedes Werkzeug hat einen eigenen Link — z. B. /werkzeuge?tab=review.
			</p>
		</aside>

		<main class="fw-main fw-werkzeuge-main">
			<p class="fw-kicker">
				Werkzeug {String(activeTabIndex).padStart(2, '0')} / {String(tabs.length).padStart(2, '0')}
			</p>

			<div
				class="fw-tool-panel"
				id="tool-panel"
				role="tabpanel"
				aria-labelledby={`tool-tab-${activeTab}`}
			>
				<!-- TAB: Karteikarten SM-2 -->
				{#if activeTab === 'karten'}
					<section class="fw-tool" aria-label="Karteikarten">
						<div class="fw-tool-head">
							<div class="fw-tool-title-wrap">
								<h2 class="fw-h2">Karteikarten</h2>
								<p class="fw-tool-sub">Active Recall nach SM-2 — fällige Karten zuerst.</p>
							</div>
							<div class="fw-tool-controls">
								<div class="fw-control-inline">
									<label for="card-subject" class="field-label">Fach</label>
									<select
										id="card-subject"
										aria-label="Fach filtern"
										bind:value={cardSubjectFilter}
										class="field-select fw-select-auto"
										onchange={() => void loadDueCards()}
									>
										<option value="">Alle Fächer</option>
										{#each SUBJECTS as s (s.slug)}
											<option value={s.slug}>{s.name}</option>
										{/each}
									</select>
								</div>
								<span class="fw-meta fw-due-count">{dueTotal} fällig / neu</span>
								<button
									type="button"
									class="btn btn-secondary"
									aria-expanded={showNewCard}
									onclick={() => (showNewCard = !showNewCard)}
								>
									<Plus size={14} strokeWidth={1.7} /> Eigene Karte
								</button>
							</div>
						</div>

						{#if showNewCard}
							<form class="fw-form fw-panel fw-form-stack" onsubmit={addCustomCard}>
								<div class="fw-form-head">
									<h3 class="fw-h3">Eigene Karteikarte</h3>
									<button type="button" class="btn btn-ghost" onclick={() => (showNewCard = false)}>
										Abbrechen
									</button>
								</div>
								<div class="fw-form-grid fw-form-grid--2">
									<div class="fw-field">
										<label for="nc-subj" class="field-label">Fach</label>
										<select id="nc-subj" bind:value={newCardSubject} class="field-select">
											{#each SUBJECTS as s (s.slug)}
												<option value={s.slug}>{s.name}</option>
											{/each}
										</select>
									</div>
								</div>
								<div class="fw-field">
									<label for="nc-front" class="field-label">
										Vorderseite (Frage, Markdown/LaTeX)
									</label>
									<textarea
										id="nc-front"
										rows={2}
										bind:value={newCardFront}
										class="field-textarea"
										required></textarea>
								</div>
								<div class="fw-field">
									<label for="nc-back" class="field-label">Rückseite (Antwort)</label>
									<textarea
										id="nc-back"
										rows={2}
										bind:value={newCardBack}
										class="field-textarea"
										required></textarea>
								</div>
								<div class="fw-form-actions">
									<button type="submit" class="btn btn-primary">Karte speichern</button>
								</div>
							</form>
						{/if}

						{#if !activeCard}
							<div class="fw-empty">
								<EmptyState
									title="Alle fälligen Karten wiederholt"
									description="Stark gemacht — für heute stehen keine weiteren Karteikarten im gewählten Filter an."
								/>
							</div>
						{:else}
							<div class="fw-study-launch">
								<article class="fw-card-sheet fw-card-preview" aria-label="Nächste Karteikarte">
									<div class="fw-card-meta">
										<span class="fw-card-meta-left">
											<SubjectMark slug={activeCard.subject_slug} showCode size="xs" />
											{#if activeCard.document_slug}
												<a
													href={`/kapitel/${encodeURIComponent(activeCard.document_slug)}`}
													class="fw-link fw-card-chapter"
												>
													{cleanChapterTitle(activeCard.document_slug).title}
												</a>
											{/if}
										</span>
										<span class="fw-mono">Nächste Karte</span>
									</div>

									<div class="fw-card-front">
										<MarkdownView markdown={activeCard.front_markdown} />
									</div>
								</article>

								<div class="fw-study-cta">
									<p class="fw-kicker">Vollbild-Lernmodus</p>
									<h3 class="fw-study-title">
										Karte, Antwort und Skizzenblock — auf einem Bildschirm.
									</h3>
									<p class="fw-study-text">
										Wie Anki: grosse Karte, Tastatur 1–4 für die Bewertung und ein
										Apple-Pencil-Skizzenblock, der sich nach jeder Karte automatisch leert.
									</p>
									<button
										bind:this={studyOpener}
										type="button"
										class="btn btn-primary fw-study-btn"
										onclick={openStudy}
									>
										<Maximize2 size={16} strokeWidth={1.8} aria-hidden="true" />
										Vollbild starten
									</button>
									<p class="fw-meta">
										Leertaste · Antwort zeigen &nbsp;|&nbsp; 1–4 · bewerten &nbsp;|&nbsp; Esc ·
										beenden
									</p>
								</div>
							</div>
						{/if}
					</section>

					<!-- TAB: Fehlerprotokoll -->
				{:else if activeTab === 'fehler'}
					<section class="fw-tool" aria-label="Fehlerprotokoll">
						<div class="fw-tool-head">
							<div class="fw-tool-title-wrap">
								<h2 class="fw-h2">Fehlerprotokoll</h2>
								<p class="fw-tool-sub">
									Was schiefging, wird hier zur Merkregel — aus Übungen und Probetests.
								</p>
							</div>
						</div>

						<form class="fw-form fw-panel fw-form-stack" onsubmit={addFehler}>
							<div class="fw-form-grid fw-form-grid--3">
								<div class="fw-field">
									<label for="f-subj" class="field-label">Fach</label>
									<select id="f-subj" bind:value={fSubject} class="field-select">
										{#each SUBJECTS as s (s.slug)}
											<option value={s.slug}>{s.name}</option>
										{/each}
									</select>
								</div>
								<div class="fw-field">
									<label for="f-cat" class="field-label">Kategorie</label>
									<select id="f-cat" bind:value={fCategory} class="field-select">
										{#each Object.entries(ERROR_CATEGORY_LABELS) as [k, v] (k)}
											<option value={k}>{v}</option>
										{/each}
									</select>
								</div>
								<div class="fw-field">
									<label for="f-task" class="field-label">Aufgabe / Referenz</label>
									<input
										id="f-task"
										bind:value={fTask}
										placeholder="z. B. Probetest Ma A3"
										class="field-input"
										required
									/>
								</div>
							</div>
							<div class="fw-form-grid fw-form-grid--error">
								<div class="fw-field">
									<label for="f-wrong" class="field-label">Was ging schief?</label>
									<textarea
										id="f-wrong"
										rows={2}
										bind:value={fWrong}
										class="field-textarea"
										required></textarea>
								</div>
								<div class="fw-field">
									<label for="f-right" class="field-label">Korrektes Prinzip / Merksatz</label>
									<textarea
										id="f-right"
										rows={2}
										bind:value={fPrinciple}
										class="field-textarea"
										required></textarea>
								</div>
							</div>
							<div class="fw-form-actions">
								<button type="submit" class="btn btn-primary">
									<Plus size={14} strokeWidth={1.8} /> Eintrag speichern
								</button>
							</div>
						</form>

						{#if fehler.length === 0}
							<div class="fw-empty">
								<EmptyState
									title="Noch keine Fehler protokolliert"
									description="Erfasse Wissenslücken, Flüchtigkeitsfehler oder Zeitprobleme aus Übungen und Probetests — hier wird daraus eine Merkregel."
								/>
							</div>
						{:else}
							<ol class="fw-rows">
								{#each fehler as entry (entry.id)}
									<li class="fw-row" class:is-resolved={entry.resolved}>
										<div class="fw-row-main">
											<div class="fw-row-meta">
												<SubjectMark slug={entry.subject_slug} showCode size="xs" />
												<span class="fw-row-title-inline">{entry.task_ref}</span>
												<span class="fw-tag">
													{ERROR_CATEGORY_LABELS[entry.error_category]}
												</span>
												<span class="fw-meta">{formatDateCh(entry.occurred_on)}</span>
											</div>
											<p class="fw-row-text">{entry.what_went_wrong}</p>
											<p class="fw-row-principle">
												<span aria-hidden="true">→ </span>{entry.correct_principle}
											</p>
										</div>
										<div class="fw-row-actions">
											<button
												type="button"
												aria-pressed={entry.resolved}
												class={`btn ${entry.resolved ? 'btn-secondary' : 'btn-ghost'}`}
												onclick={() => void toggleFehlerResolved(entry)}
											>
												<Check size={14} strokeWidth={1.8} />
												{entry.resolved ? 'Erledigt' : 'Abhaken'}
											</button>
											<button
												type="button"
												class="fw-icon-btn"
												aria-label="Eintrag löschen"
												onclick={() => void removeFehler(entry.id)}
											>
												<Trash2 size={15} strokeWidth={1.6} />
											</button>
										</div>
									</li>
								{/each}
							</ol>
						{/if}
					</section>

					<!-- TAB: Lektüre -->
				{:else if activeTab === 'lektuere'}
					<section class="fw-tool" aria-label="Lektüre">
						<div class="fw-tool-head">
							<div class="fw-tool-title-wrap">
								<h2 class="fw-h2">Lektüre</h2>
								<p class="fw-tool-sub">
									Deine Werke der offiziellen SBFI-Werklisten für Deutsch und Englisch.
								</p>
							</div>
						</div>

						<form class="fw-form fw-panel" onsubmit={addBook}>
							<div class="fw-form-grid fw-form-grid--lektuere">
								<select bind:value={bSubject} aria-label="Fach" class="field-select">
									<option value="deutsch">Deutsch</option>
									<option value="englisch">Englisch</option>
								</select>
								<input
									bind:value={bTitle}
									placeholder="Titel"
									aria-label="Titel"
									class="field-input"
									required
								/>
								<input
									bind:value={bAuthor}
									placeholder="Autor/in"
									aria-label="Autor"
									class="field-input"
									required
								/>
								<input
									bind:value={bEpoch}
									placeholder="Epoche (optional)"
									aria-label="Epoche"
									class="field-input"
								/>
								<button type="submit" class="btn btn-primary">
									<Plus size={14} strokeWidth={1.8} /> Werk anlegen
								</button>
							</div>
						</form>

						{#if books.length === 0}
							<div class="fw-empty">
								<EmptyState
									title="Keine Lektüre erfasst"
									description="Verwalte hier deine Werke der offiziellen SBFI-Werklisten für Deutsch und Englisch."
								/>
							</div>
						{:else}
							<ul class="fw-rows">
								{#each books as b (b.id)}
									<li class="fw-row">
										<div class="fw-row-main">
											<div class="fw-row-meta">
												<SubjectMark slug={b.subject_slug} showCode size="xs" />
												<span>{b.subject_slug === 'deutsch' ? 'Deutsch' : 'Englisch'}</span>
											</div>
											<h3 class="fw-book-title">{b.title}</h3>
											<p class="fw-book-author">
												{b.author}{b.epoch ? ` · ${b.epoch}` : ''}
											</p>
										</div>
										<div class="fw-row-actions">
											<select
												aria-label={`Status ${b.title}`}
												value={b.status}
												class="field-select fw-book-status"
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
												class="fw-icon-btn"
												aria-label="Werk löschen"
												onclick={() => void removeBook(b.id)}
											>
												<Trash2 size={15} strokeWidth={1.6} />
											</button>
										</div>
									</li>
								{/each}
							</ul>
						{/if}
					</section>

					<!-- TAB: Wochenreview -->
				{:else if activeTab === 'review'}
					<section class="fw-tool" aria-label="Wochenreview">
						<div class="fw-tool-head">
							<div class="fw-tool-title-wrap">
								<h2 class="fw-h2">Wochenreview</h2>
								<p class="fw-tool-sub">
									Zeitaufwand, Fortschritt und Prioritäten der Woche festhalten.
								</p>
							</div>
						</div>

						<form class="fw-form fw-panel fw-form-stack" onsubmit={saveReview}>
							<div class="fw-form-grid fw-form-grid--4">
								<div class="fw-field">
									<label for="r-year" class="field-label">Jahr</label>
									<input id="r-year" type="number" bind:value={rYear} class="field-input fw-mono" />
								</div>
								<div class="fw-field">
									<label for="r-week" class="field-label">Kalenderwoche</label>
									<input
										id="r-week"
										type="number"
										min="1"
										max="53"
										bind:value={rWeek}
										class="field-input fw-mono"
									/>
								</div>
								<div class="fw-field">
									<label for="r-hours" class="field-label">Stunden gelernt</label>
									<input
										id="r-hours"
										type="number"
										step="0.5"
										bind:value={rHours}
										class="field-input fw-mono"
									/>
								</div>
								<div class="fw-field">
									<label for="r-target" class="field-label">Zielstunden</label>
									<input
										id="r-target"
										type="number"
										step="0.5"
										bind:value={rTarget}
										class="field-input fw-mono"
									/>
								</div>
							</div>
							<div class="fw-form-grid fw-form-grid--2">
								<div class="fw-field">
									<label for="r-well" class="field-label">Was lief gut?</label>
									<textarea id="r-well" rows={2} bind:value={rWell} class="field-textarea"
									></textarea>
								</div>
								<div class="fw-field">
									<label for="r-hurdles" class="field-label">Hürden / offene Punkte</label>
									<textarea id="r-hurdles" rows={2} bind:value={rHurdles} class="field-textarea"
									></textarea>
								</div>
							</div>
							<div class="fw-field">
								<label for="r-prio" class="field-label">Hauptpriorität nächste Woche</label>
								<input id="r-prio" bind:value={rPrio1} class="field-input" />
							</div>
							<div class="fw-form-actions">
								<button type="submit" class="btn btn-primary">Wochenreview speichern</button>
							</div>
						</form>

						{#if reviews.length === 0}
							<div class="fw-empty">
								<EmptyState
									title="Noch keine Wochenreviews"
									description="Reflektiere jede Woche deinen Zeitaufwand, Fortschritt und die Prioritäten für die kommende Woche."
								/>
							</div>
						{:else}
							<div class="fw-reviews">
								{#each reviews as rev (`${rev.iso_year}-${rev.iso_week}`)}
									<article class="fw-review">
										<div class="fw-review-head">
											<div>
												<p class="fw-kicker">Wochenreview</p>
												<h3 class="fw-h3">KW {rev.iso_week} / {rev.iso_year}</h3>
											</div>
											<p class="fw-review-hours">
												<b>{rev.hours_logged}</b> / {rev.hours_target} Std.
											</p>
										</div>
										{#if rev.hours_target > 0}
											<div class="fw-review-bar">
												<ProgressBar
													value={rev.hours_logged}
													max={rev.hours_target}
													height={3}
													label={`Wochenstunden KW ${rev.iso_week}`}
												/>
											</div>
										{/if}
										<dl class="fw-review-notes">
											{#if rev.went_well}
												<div>
													<dt>Gut</dt>
													<dd>{rev.went_well}</dd>
												</div>
											{/if}
											{#if rev.hurdles}
												<div>
													<dt>Hürden</dt>
													<dd>{rev.hurdles}</dd>
												</div>
											{/if}
											{#if rev.priorities_json?.prio1}
												<div>
													<dt>Fokus</dt>
													<dd class="fw-focus-text">{rev.priorities_json.prio1}</dd>
												</div>
											{/if}
										</dl>
									</article>
								{/each}
							</div>
						{/if}
					</section>

					<!-- TAB: Grafiken-Atlas -->
				{:else if activeTab === 'grafiken'}
					<section class="fw-tool" aria-label="Grafiken-Atlas">
						<div class="fw-tool-head">
							<div class="fw-tool-title-wrap">
								<h2 class="fw-h2">Grafiken-Atlas</h2>
								<p class="fw-tool-sub">Skizzen, Infografiken und Fotos aus den Lerninhalten.</p>
							</div>
							<div class="fw-tool-controls">
								<div class="fw-control-inline">
									<label for="diagram-subject" class="field-label">Fach</label>
									<select
										id="diagram-subject"
										aria-label="Fach filtern"
										bind:value={dSubject}
										class="field-select fw-select-auto"
										onchange={() => void loadDiagrams()}
									>
										<option value="">Alle Fächer</option>
										{#each SUBJECTS as s (s.slug)}
											<option value={s.slug}>{s.name}</option>
										{/each}
									</select>
								</div>
								<div class="fw-control-inline">
									<label for="diagram-category" class="field-label">Typ</label>
									<select
										id="diagram-category"
										aria-label="Typ filtern"
										bind:value={dCategory}
										class="field-select fw-select-auto"
										onchange={() => void loadDiagrams()}
									>
										<option value="">Alle Typen</option>
										<option value="grafik">Infografiken</option>
										<option value="foto">Fotos</option>
									</select>
								</div>
								<span class="fw-meta fw-due-count">{diagrams.length} Abbildungen</span>
							</div>
						</div>

						{#if diagrams.length === 0}
							<div class="fw-empty">
								<EmptyState
									title="Keine Grafiken gefunden"
									description="Für diesen Filter sind keine Skizzen oder Fotos vorhanden. Setze die Filter zurück, um alle Abbildungen zu sehen."
								/>
							</div>
						{:else}
							<div class="fw-figure-grid">
								{#each diagrams as d (d.filename)}
									<figure class="fw-figure">
										<button
											type="button"
											class="fw-figure-btn"
											aria-label={`${d.title || d.filename} vergrössern`}
											onclick={() =>
												uiStore.openLightbox({
													src: d.url,
													title: d.title || d.filename
												})}
										>
											<img src={d.url} alt={d.title || d.filename} loading="lazy" />
										</button>
										<figcaption class="fw-figure-cap">
											<span class="fw-figure-title">{d.title || d.filename}</span>
											<SubjectMark slug={d.subject_slug} size="xs" />
										</figcaption>
									</figure>
								{/each}
							</div>
						{/if}
					</section>
				{:else if activeTab === 'skizzen'}
					<section class="fw-tool" aria-label="Skizzenblock">
						<div class="fw-tool-head">
							<div class="fw-tool-title-wrap">
								<h2 class="fw-h2">Skizzenblock</h2>
								<p class="fw-tool-sub">
									Freier Zeichen- und Herleitungsblock mit Apple-Pencil-Unterstützung (120 Hz,
									Druckempfindlichkeit & Palm Rejection).
								</p>
							</div>
						</div>
						<div class="fw-sketch-wrap">
							<PencilCanvas
								scope="scratch"
								itemKey="atelier-notizblock"
								title="Atelier-Skizzenblock"
								height={520}
							/>
						</div>
					</section>
				{/if}
			</div>

			<div class="fw-aids fw-werkzeuge-aids">
				<ExternalAidsChecklist />
			</div>
		</main>
	</div>

	<FlashcardStudy
		bind:open={studyOpen}
		bind:subject={cardSubjectFilter}
		opener={studyOpener}
		onclose={closeStudy}
	/>
</div>

<style>
	.fw-study-launch {
		display: grid;
		grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
		gap: clamp(14px, 2vw, 24px);
		align-items: stretch;
	}

	.fw-card-preview {
		min-height: 100%;
	}

	.fw-study-cta {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		justify-content: center;
		gap: 10px;
		background-color: var(--bg);
		padding: clamp(20px, 2.8vw, 34px);
		min-width: 0;
	}

	.fw-study-title {
		margin: 0;
		font-family: var(--font-serif);
		font-weight: 520;
		font-size: clamp(1.45rem, 2.2vw, 2.05rem);
		line-height: 1.12;
		letter-spacing: -0.025em;
		color: var(--fg);
	}

	.fw-study-text {
		margin: 0;
		font-size: 13.5px;
		line-height: 1.55;
		color: var(--fg-secondary);
		max-width: 46ch;
	}

	.fw-study-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		min-height: 48px;
		margin-top: 4px;
		padding: 0 20px;
		font-size: 14px;
	}

	@media (max-width: 900px) {
		.fw-study-launch {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
