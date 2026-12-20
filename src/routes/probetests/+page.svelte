<script lang="ts">
	import '$lib/components/der-faden-editorial.css';
	import { AlertCircle, ArrowRight, Calculator, Clock, Mic, RefreshCw } from '@lucide/svelte';
	import { api } from '$lib/api/endpoints';
	import { formatDateCh } from '$lib/domain/countdown';
	import { formatCleanTitle } from '$lib/domain/format';
	import { formatGrade } from '$lib/domain/grades';
	import { DEFAULT_EXAM_DATES, PRUEFUNGSBEREICHE } from '$lib/domain/subjects';
	import type { ProbetestSummary } from '$lib/types';

	let exams = $state<ProbetestSummary[]>([]);
	let loading = $state(true);
	let errorMsg = $state<string | null>(null);

	function latestGradeFor(exam: ProbetestSummary): number | null {
		const attempt = exam.latest_attempt;
		const attemptGrade = attempt?.final_grade ?? attempt?.written_grade ?? null;
		if (attemptGrade !== null) return attemptGrade;
		// Defensive fallback for older API payloads that omit latest_attempt.
		if ((exam.attempt_count ?? 0) > 0 && exam.best_grade != null) return exam.best_grade;
		return null;
	}

	function examOrder(exam: ProbetestSummary, idx: number): string {
		return String(exam.sort_order ?? idx + 1).padStart(2, '0');
	}

	const totalAttempts = $derived(exams.reduce((sum, exam) => sum + (exam.attempt_count ?? 0), 0));
	const passedExams = $derived(
		exams.filter((exam) => {
			const grade = latestGradeFor(exam);
			return grade !== null && grade >= 4;
		}).length
	);
	const nextExam = $derived(
		exams.find((exam) => {
			const grade = latestGradeFor(exam);
			return grade === null || grade < 4;
		}) ?? null
	);
	const remainingToPass = $derived(Math.max(0, exams.length - passedExams));

	async function load() {
		loading = true;
		errorMsg = null;
		try {
			exams = await api.probetests();
		} catch (err) {
			errorMsg = err instanceof Error ? err.message : 'Probetests konnten nicht geladen werden.';
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		void load();
	});
</script>

<div class="df-page pt-page">
	<div class="pt-spread">
		<section class="pt-intro" aria-labelledby="pt-heading">
			<p class="df-kicker pt-kicker">Prüfen · Der Faden</p>
			<h1 id="pt-heading" class="pt-title">
				<span class="sr-only">Prüfen – Probetests: </span>Prüfungs<em>steine.</em>
			</h1>
			<p class="pt-lede">
				Alle 5 offiziellen SBFI/SMK-Prüfungssimulationen mit Countdown-Timer, versteckten
				Musterlösungen und Schweizer Notenrechner (1.0–6.0).
			</p>

			{#if !loading && !errorMsg && nextExam}
				{@const nextTitle = formatCleanTitle(nextExam.title, nextExam.slug)}
				{@const nextOrder = examOrder(nextExam, exams.indexOf(nextExam))}
				{@const nextAttempts = nextExam.attempt_count ?? 0}
				<div class="pt-next">
					<p class="pt-label">Nächster Schritt · Stein {nextOrder}</p>
					<h2 class="pt-next-title">
						<a href={`/probetests/${encodeURIComponent(nextExam.slug)}`}>{nextTitle}</a>
					</h2>
					<p class="pt-next-meta">
						Schriftlich {nextExam.written_minutes} Min
						{#if nextExam.written_max_points}
							· {nextExam.written_max_points} Punkte
						{/if}
						{#if nextExam.has_oral}
							· Mündlich {nextExam.oral_prep_minutes ?? 15}+{nextExam.oral_exam_minutes ?? 15} Min
						{/if}
						· <b>{nextAttempts > 0 ? 'Wiederholen' : 'Bereit für den ersten Versuch'}</b>
					</p>
					<div class="pt-next-actions">
						<a
							class="df-btn df-btn-primary"
							href={`/probetests/${encodeURIComponent(nextExam.slug)}`}
						>
							{nextAttempts > 0 ? 'Wiederholen' : 'Starten'}
							<span class="pt-arr" aria-hidden="true">→</span>
						</a>
						<a class="pt-ghost-link" href="#steinen">Alle Steine ansehen</a>
					</div>
				</div>
			{:else if !loading && !errorMsg && exams.length > 0}
				<div class="pt-next">
					<p class="pt-label">Ziel erreicht</p>
					<h2 class="pt-next-title">Alle Prüfungssteine bestanden.</h2>
					<p class="pt-next-meta">Du bist bereit für die Prüfung 2027.</p>
				</div>
			{/if}

			{#if !loading && !errorMsg && exams.length > 0}
				<div class="pt-progress-block">
					<div class="pt-progress-head">
						<p class="pt-progress-num">{passedExams}<small> / {exams.length}</small></p>
						<p class="pt-progress-lab">Steine bestanden</p>
					</div>
					<div
						class="df-progress pt-progress"
						role="progressbar"
						aria-label="Bestandene Prüfungssteine"
						aria-valuemin={0}
						aria-valuemax={exams.length}
						aria-valuenow={passedExams}
					>
						<span
							style={`transform: scaleX(${(exams.length ? passedExams / exams.length : 0).toFixed(4)})`}
						></span>
					</div>
					<p class="pt-stats-line">
						<b>{exams.length}</b> Prüfungsbereiche · <b>{totalAttempts}</b> Versuche ·
						<b>{passedExams}</b> bestanden
						{#if remainingToPass > 0}
							· noch {remainingToPass}
							{remainingToPass === 1 ? 'Stein' : 'Steine'} bis zum Ziel
						{:else}
							· alle Steine bestanden
						{/if}
					</p>
				</div>
			{/if}

			<section class="pt-oral" aria-labelledby="pt-oral-heading">
				<p class="df-kicker pt-oral-kicker">Mündliche Prüfung · SBFI / SMK</p>
				<h2 id="pt-oral-heading" class="pt-oral-title">15 Min Vorbereitung, 15 Min Gespräch</h2>
				<p class="pt-oral-text">
					Simuliere das Prüfungsgespräch mit Timer, Stichwortkarte und SMK-Selbsteinschätzung — für
					Mathematik, Deutsch und Englisch.
				</p>
				<a
					href="/probetests/muendlich"
					class="df-btn df-btn-secondary pt-oral-btn"
					aria-label="Mündliche Prüfung simulieren"
				>
					<Mic size={15} strokeWidth={1.8} aria-hidden="true" />
					Mündliche Prüfung simulieren
				</a>
			</section>

			<div class="pt-foot">
				<p>
					<Calculator size={13} strokeWidth={1.8} aria-hidden="true" />
					<span>Bestehensnorm: Schnitt ≥ 4.0, höchstens 2 Noten unter 4.0</span>
				</p>
			</div>
		</section>

		<section class="pt-main" id="steinen" aria-labelledby="pt-list-heading">
			<header class="pt-main-head">
				<div class="pt-main-head-row">
					<span class="df-mono pt-main-kicker">Der Faden · Prüfungssteine</span>
					<span class="df-mono pt-main-meta">
						{exams.length > 0 ? exams.length : 5} Prüfungssteine · ein Ziel
					</span>
				</div>
				<h2 id="pt-list-heading" class="pt-main-title">Fünf Steine, <em>ein</em> Ziel.</h2>
				<p class="pt-main-sub">
					Vom ersten Versuch bis zur Prüfung — jeder Stein baut auf dem vorigen auf.
				</p>
			</header>

			{#if loading}
				<div class="pt-skeleton" aria-hidden="true">
					{#each [1, 2, 3] as n (n)}
						<div class="pt-skeleton-row"></div>
					{/each}
				</div>
			{:else if errorMsg}
				<div class="df-error" role="alert">
					<AlertCircle size={18} strokeWidth={1.7} class="df-error-icon" aria-hidden="true" />
					<div>
						<p class="df-error-title">Probetests konnten nicht geladen werden</p>
						<p class="df-error-text">{errorMsg}</p>
						<button type="button" class="df-btn df-btn-secondary" onclick={load}>
							<RefreshCw size={14} strokeWidth={1.7} aria-hidden="true" />
							Erneut versuchen
						</button>
					</div>
				</div>
			{:else if exams.length === 0}
				<p class="pt-empty">Noch keine Probetests verfügbar.</p>
			{:else}
				<ul class="pt-list" aria-label="Probetests">
					{#each exams as exam, idx (exam.slug)}
						{@const title = formatCleanTitle(exam.title, exam.slug)}
						{@const area = PRUEFUNGSBEREICHE.find((item) => item.key === exam.pruefungsbereich)}
						{@const sortOrder = examOrder(exam, idx)}
						{@const attemptCount = exam.attempt_count ?? 0}
						{@const bestGrade = exam.best_grade ?? null}
						{@const latestGrade = latestGradeFor(exam)}
						{@const passed = latestGrade !== null && latestGrade >= 4}
						{@const isNext = nextExam?.slug === exam.slug}
						{@const attemptDate =
							exam.latest_attempt?.completed_at ?? exam.latest_attempt?.started_at ?? null}
						<li class="pt-stone" class:is-next={isNext} class:is-passed={passed}>
							<article class="pt-stone-inner">
								<div class="pt-stone-main">
									<p class="pt-stone-meta">
										<span class="pt-stone-num">Stein {sortOrder}</span>
										<span class="pt-sep" aria-hidden="true">·</span>
										<span>{area?.label ?? exam.pruefungsbereich}</span>
										{#if exam.has_oral}
											<span class="pt-sep" aria-hidden="true">·</span>
											<span>mit mündlicher Prüfung</span>
										{/if}
										{#if isNext}
											<span class="pt-here">Du bist hier</span>
										{/if}
									</p>
									<h3 class="pt-stone-title">
										<a href={`/probetests/${encodeURIComponent(exam.slug)}`}>{title}</a>
									</h3>
									<div class="pt-stone-details">
										<span>
											<Clock size={13} strokeWidth={1.7} aria-hidden="true" />
											Schriftlich {exam.written_minutes} min
										</span>
										{#if exam.written_max_points}
											<span>{exam.written_max_points} Punkte</span>
										{/if}
										{#if exam.has_oral}
											<span>
												<Mic size={13} strokeWidth={1.7} aria-hidden="true" />
												Mündlich {exam.oral_prep_minutes ?? 15}+{exam.oral_exam_minutes ?? 15} min
											</span>
										{/if}
										<span>
											{attemptCount}
											{attemptCount === 1 ? 'Versuch' : 'Versuche'}
										</span>
										{#if attemptDate}
											<span>Letzter Versuch {formatDateCh(attemptDate)}</span>
										{/if}
									</div>
								</div>

								<div class="pt-stone-side">
									<div class="pt-grade-block">
										{#if latestGrade !== null}
											<div class={`pt-grade ${passed ? 'is-pass' : 'is-fail'}`}>
												{formatGrade(latestGrade)}
											</div>
											<div class={`pt-grade-status ${passed ? 'is-pass' : 'is-fail'}`}>
												{passed ? 'Bestanden' : 'Nicht bestanden'}
											</div>
										{:else}
											<div class="pt-grade is-open">–</div>
											<div class="pt-grade-status is-open">Noch offen</div>
										{/if}
										{#if bestGrade !== null}
											<div class="pt-best">Beste: {formatGrade(bestGrade)}</div>
										{/if}
									</div>
									<a
										href={`/probetests/${encodeURIComponent(exam.slug)}`}
										class={`df-btn ${attemptCount > 0 ? 'df-btn-secondary' : 'df-btn-primary'} pt-stone-cta`}
										aria-label={`${attemptCount > 0 ? 'Probetest wiederholen' : 'Probetest starten'}: ${title}`}
									>
										{attemptCount > 0 ? 'Wiederholen' : 'Starten'}
										<ArrowRight size={15} strokeWidth={1.8} aria-hidden="true" />
									</a>
								</div>
							</article>
						</li>
					{/each}
				</ul>
			{/if}

			<div class="pt-ziel">
				<div>
					<p class="df-mono pt-ziel-kicker">Ziel · Prüfung 2027</p>
					<h2 class="pt-ziel-title">Fünf Prüfungssteine bis zur Freiheit.</h2>
				</div>
				<p class="pt-ziel-meta">
					<span>
						<b>Schriftlich</b>
						{formatDateCh(DEFAULT_EXAM_DATES.written_start)}–{formatDateCh(
							DEFAULT_EXAM_DATES.written_end
						)}
					</span>
					<span>
						<b>Mündlich</b>
						ab {formatDateCh(DEFAULT_EXAM_DATES.oral_start)}
					</span>
				</p>
			</div>
		</section>
	</div>
</div>

<style>
	.pt-page {
		min-height: calc(100vh - var(--topbar-h, 76px));
		background: var(--df-bg);
	}

	.pt-spread {
		display: grid;
		grid-template-columns: minmax(340px, 33vw) minmax(0, 1fr);
		min-height: calc(100vh - var(--topbar-h, 76px));
	}

	.pt-intro {
		display: flex;
		flex-direction: column;
		min-width: 0;
		padding: 44px clamp(24px, 3.4vw, 60px) 36px;
		background: var(--df-bg);
	}

	.pt-kicker {
		margin-bottom: 24px;
	}

	.pt-title {
		margin: 0 0 22px;
		color: var(--df-fg);
		font-family: var(--df-serif);
		font-size: clamp(50px, 5.2vw, 78px);
		font-weight: 520;
		line-height: 0.88;
		letter-spacing: -0.045em;
	}

	.pt-title em {
		display: block;
		font-style: italic;
		font-weight: 420;
		color: var(--df-fg);
	}

	.pt-lede {
		max-width: 35ch;
		margin: 0 0 28px;
		color: var(--df-fg2);
		font-family: var(--df-serif);
		font-size: clamp(17px, 1.5vw, 20px);
		font-weight: 400;
		line-height: 1.4;
	}

	.pt-label {
		margin: 0 0 5px;
		color: var(--df-accent-2);
		font-family: var(--df-mono);
		font-size: 9.5px;
		font-weight: 500;
		letter-spacing: 0.04em;
		line-height: 1.5;
		text-transform: uppercase;
	}

	.pt-next {
		margin-bottom: 28px;
	}

	.pt-next-title {
		margin: 0 0 6px;
		font-family: var(--df-serif);
		font-size: clamp(25px, 2.5vw, 34px);
		font-weight: 560;
		line-height: 1.06;
		letter-spacing: -0.025em;
	}

	.pt-next-title a {
		color: var(--df-fg);
		text-decoration: none;
	}

	.pt-next-title a:hover {
		color: var(--df-accent-2);
	}

	.pt-next-meta {
		margin: 0 0 16px;
		color: var(--df-muted);
		font-size: 12.5px;
		line-height: 1.55;
	}

	.pt-next-meta b {
		color: var(--df-fg);
		font-weight: 550;
	}

	.pt-next-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10px 16px;
	}

	.pt-arr {
		font-family: var(--df-mono);
		font-weight: 400;
	}

	.pt-ghost-link {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 0 2px;
		color: var(--df-fg2);
		font-family: var(--df-serif);
		font-size: 16px;
		font-style: italic;
		text-decoration: none;
	}

	.pt-ghost-link:hover {
		color: var(--df-fg);
	}

	.pt-progress-block {
		max-width: 340px;
		margin-bottom: 26px;
	}

	.pt-progress-head {
		display: flex;
		align-items: baseline;
		gap: 10px;
		margin-bottom: 6px;
	}

	.pt-progress-num {
		margin: 0;
		color: var(--df-fg);
		font-family: var(--df-serif);
		font-size: 38px;
		font-weight: 560;
		line-height: 1;
		letter-spacing: -0.03em;
		font-variant-numeric: tabular-nums;
	}

	.pt-progress-num small {
		color: var(--df-muted);
		font-size: 17px;
		font-weight: 400;
	}

	.pt-progress-lab {
		margin: 0;
		color: var(--df-muted);
		font-family: var(--df-mono);
		font-size: 9.5px;
		letter-spacing: 0.03em;
		text-transform: uppercase;
	}

	.pt-progress {
		margin-bottom: 8px;
		background: var(--df-border);
	}

	.pt-stats-line {
		margin: 0;
		color: var(--df-muted);
		font-size: 12px;
		line-height: 1.7;
	}

	.pt-stats-line b {
		color: var(--df-fg);
		font-weight: 550;
	}

	.pt-oral {
		padding: 18px 20px;
		margin-bottom: 24px;
		border-radius: 2px;
		background: var(--df-sunken);
	}

	.pt-oral-kicker {
		margin-bottom: 5px;
		color: var(--df-fg2);
	}

	.pt-oral-title {
		margin: 0 0 6px;
		color: var(--df-fg);
		font-family: var(--df-serif);
		font-size: 21px;
		font-weight: 540;
		line-height: 1.15;
		letter-spacing: -0.02em;
	}

	.pt-oral-text {
		margin: 0 0 14px;
		color: var(--df-fg2);
		font-size: 12.5px;
		line-height: 1.55;
	}

	.pt-oral-btn {
		width: 100%;
	}

	.pt-foot {
		margin-top: auto;
		padding-top: 16px;
		color: var(--df-muted);
		font-family: var(--df-mono);
		font-size: 9.5px;
		line-height: 1.7;
	}

	.pt-foot p {
		display: flex;
		align-items: flex-start;
		gap: 8px;
		margin: 0;
	}

	.pt-foot :global(svg) {
		flex-shrink: 0;
		margin-top: 2px;
	}

	.pt-main {
		min-width: 0;
		padding: 34px clamp(24px, 3.6vw, 64px) 38px;
		background: var(--df-paper);
	}

	.pt-main-head-row {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 6px 16px;
		margin-bottom: 8px;
	}

	.pt-main-kicker {
		color: var(--df-accent-2);
		font-size: 10px;
		letter-spacing: 0.05em;
		text-transform: uppercase;
	}

	.pt-main-meta {
		color: var(--df-muted);
		font-size: 9px;
		letter-spacing: 0.03em;
		text-transform: uppercase;
	}

	.pt-main-title {
		margin: 0 0 4px;
		color: var(--df-fg);
		font-family: var(--df-serif);
		font-size: clamp(28px, 2.7vw, 38px);
		font-weight: 480;
		line-height: 1.05;
		letter-spacing: -0.025em;
	}

	.pt-main-title em {
		color: var(--df-accent-2);
		font-style: italic;
	}

	.pt-main-sub {
		margin: 0 0 18px;
		color: var(--df-fg2);
		font-family: var(--df-serif);
		font-size: 16px;
		font-style: italic;
	}

	.pt-list {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.pt-stone {
		margin: 0 -20px;
		padding: 14px 20px 15px;
		transition: background-color 140ms ease;
	}

	.pt-stone:hover {
		background: var(--df-elevated);
	}

	.pt-stone.is-next {
		background: var(--df-sunken);
	}

	.pt-stone-inner {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 24px;
	}

	.pt-stone-main {
		flex: 1;
		min-width: 0;
	}

	.pt-stone-meta {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 3px 8px;
		margin: 0 0 3px;
		color: var(--df-muted);
		font-family: var(--df-mono);
		font-size: 9.5px;
		letter-spacing: 0.04em;
		line-height: 1.5;
		text-transform: uppercase;
	}

	.pt-stone.is-next .pt-stone-meta {
		color: var(--df-fg2);
	}

	.pt-stone-num {
		color: var(--df-accent-2);
		font-weight: 600;
	}

	.pt-stone.is-next .pt-stone-num {
		color: var(--df-fg);
	}

	.pt-sep {
		color: var(--df-border-strong);
	}

	.pt-here {
		padding: 1px 6px;
		border-radius: 1px;
		background: var(--df-accent-2);
		color: var(--df-paper);
		font-size: 8.5px;
		font-weight: 600;
		letter-spacing: 0.04em;
	}

	.pt-stone-title {
		margin: 0 0 5px;
		color: var(--df-fg);
		font-family: var(--df-serif);
		font-size: clamp(22px, 2.1vw, 28px);
		font-weight: 520;
		line-height: 1.08;
		letter-spacing: -0.025em;
	}

	.pt-stone.is-next .pt-stone-title {
		font-size: clamp(24px, 2.3vw, 31px);
		font-weight: 600;
	}

	.pt-stone-title a {
		color: inherit;
		text-decoration: none;
	}

	.pt-stone-title a:hover {
		color: var(--df-accent-2);
	}

	/* Inline anchors ignore min-height; make the stone/next titles real 44px
	   touch targets on phones without changing their editorial typography. */
	@media (max-width: 767px), (pointer: coarse) {
		.pt-stone-title a,
		.pt-next-title a {
			display: flex;
			align-items: center;
			min-height: 44px;
			min-width: 44px;
		}
	}

	.pt-stone-details {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px 16px;
		color: var(--df-fg2);
		font-size: 12px;
		line-height: 1.5;
	}

	.pt-stone-details > span {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}

	.pt-stone-side {
		display: flex;
		flex-shrink: 0;
		align-items: center;
		gap: 20px;
	}

	.pt-grade-block {
		min-width: 96px;
		text-align: right;
	}

	.pt-grade {
		color: var(--df-fg);
		font-family: var(--df-serif);
		font-size: 30px;
		font-weight: 600;
		line-height: 1;
		letter-spacing: -0.02em;
		font-variant-numeric: tabular-nums;
	}

	.pt-grade.is-pass {
		color: var(--df-success);
	}

	.pt-grade.is-fail {
		color: var(--df-danger);
	}

	.pt-grade.is-open {
		color: var(--df-muted);
	}

	.pt-grade-status {
		margin-top: 3px;
		color: var(--df-muted);
		font-family: var(--df-mono);
		font-size: 9px;
		letter-spacing: 0.03em;
		text-transform: uppercase;
	}

	.pt-grade-status.is-pass {
		color: var(--df-success);
	}

	.pt-grade-status.is-fail {
		color: var(--df-danger);
	}

	.pt-best {
		margin-top: 2px;
		color: var(--df-muted);
		font-size: 11px;
	}

	.pt-stone-cta {
		flex-shrink: 0;
	}

	.pt-skeleton {
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding: 16px 0;
	}

	.pt-skeleton-row {
		height: 92px;
		background: var(--df-sunken);
		animation: pt-pulse 1.6s ease-in-out infinite;
	}

	@keyframes pt-pulse {
		50% {
			opacity: 0.45;
		}
	}

	.pt-empty {
		margin: 0;
		padding: 32px 0;
		color: var(--df-fg2);
		font-family: var(--df-serif);
		font-size: 20px;
		font-style: italic;
	}

	.pt-ziel {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 24px;
		margin-top: 24px;
		padding: 22px 26px 21px;
		border-radius: 2px;
		background: var(--df-deep);
		color: var(--df-deep-fg);
	}

	.pt-ziel-kicker {
		margin: 0 0 5px;
		color: var(--df-deep-accent);
		font-size: 9.5px;
		letter-spacing: 0.06em;
	}

	.pt-ziel-title {
		margin: 0;
		color: var(--df-deep-fg);
		font-family: var(--df-serif);
		font-size: clamp(22px, 2.2vw, 29px);
		font-weight: 520;
		line-height: 1.1;
		letter-spacing: -0.025em;
	}

	.pt-ziel-meta {
		display: flex;
		flex-direction: column;
		gap: 1px;
		margin: 0;
		color: var(--df-deep-muted);
		font-family: var(--df-mono);
		font-size: 9.5px;
		line-height: 1.9;
		text-align: right;
		white-space: nowrap;
	}

	.pt-ziel-meta b {
		color: var(--df-deep-accent);
		font-weight: 500;
	}

	@media (max-width: 980px) {
		.pt-spread {
			grid-template-columns: minmax(0, 1fr);
			min-height: 0;
		}

		.pt-intro {
			padding: 28px 20px 26px;
		}

		.pt-kicker {
			margin-bottom: 16px;
		}

		.pt-title {
			margin-bottom: 16px;
			font-size: clamp(48px, 14vw, 68px);
		}

		.pt-lede {
			margin-bottom: 22px;
			font-size: 18px;
		}

		.pt-next {
			margin-bottom: 22px;
		}

		.pt-next-title {
			font-size: 28px;
		}

		.pt-progress-block {
			margin-bottom: 20px;
		}

		.pt-oral {
			padding: 16px;
		}

		.pt-main {
			padding: 28px 20px 30px;
		}

		.pt-main-title {
			font-size: 27px;
		}

		.pt-stone {
			margin: 0 -14px;
			padding: 13px 14px 14px;
		}

		.pt-stone-inner {
			flex-direction: column;
			align-items: flex-start;
			gap: 14px;
		}

		.pt-stone-side {
			justify-content: space-between;
			gap: 12px;
			width: 100%;
		}

		.pt-grade-block {
			display: flex;
			flex-wrap: wrap;
			align-items: baseline;
			gap: 4px 10px;
			min-width: 0;
			text-align: left;
		}

		.pt-grade-status {
			margin-top: 0;
		}

		.pt-best {
			margin-top: 0;
		}

		.pt-stone-cta {
			margin-left: auto;
		}

		.pt-ziel {
			flex-direction: column;
			align-items: flex-start;
			gap: 10px;
			padding: 18px;
		}

		.pt-ziel-title {
			font-size: 24px;
		}

		.pt-ziel-meta {
			text-align: left;
			white-space: normal;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.pt-skeleton-row {
			animation: none;
		}
	}
</style>
