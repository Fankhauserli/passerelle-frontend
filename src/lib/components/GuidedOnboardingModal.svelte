<script lang="ts">
	import { ArrowRight, X } from '@lucide/svelte';
	import { FOCUS_MODE_LABELS } from '$lib/domain/gamification';
	import type { DashboardResponse, StudyFocusMode } from '$lib/types';
	import { gamificationStore } from '$lib/stores/gamification.svelte';
	import { focusTrap } from '$lib/utils/focus-trap';

	let {
		dashboard = null
	}: {
		dashboard?: DashboardResponse | null;
	} = $props();

	let weeklyHours = $state(22);
	let focusMode = $state<StudyFocusMode>('tals_gaps');
	let saving = $state(false);

	$effect(() => {
		if (gamificationStore.guided?.prefs) {
			weeklyHours = gamificationStore.guided.prefs.weekly_hours_goal || 22;
			focusMode = gamificationStore.guided.prefs.focus_mode || 'tals_gaps';
		}
	});

	async function submit() {
		saving = true;
		const dailyXp = weeklyHours >= 30 ? 280 : weeklyHours >= 22 ? 200 : 140;
		try {
			await gamificationStore.savePrefs(
				{
					weekly_hours_goal: weeklyHours,
					focus_mode: focusMode,
					daily_xp_goal: dailyXp,
					onboarding_completed: true
				},
				dashboard
			);
		} finally {
			saving = false;
		}
	}
	function handleEsc(e: KeyboardEvent) {
		if (e.key === 'Escape' && gamificationStore.onboardingOpen) {
			gamificationStore.onboardingOpen = false;
		}
	}
</script>

<svelte:window onkeydown={handleEsc} />

{#if gamificationStore.onboardingOpen}
	<div
		use:focusTrap
		class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
		role="dialog"
		aria-modal="true"
		aria-label="Geführter Lernstart"
	>
		<div
			class="w-full max-w-lg rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-6"
			style="box-shadow: var(--shadow-floating);"
		>
			<div class="mb-4 flex items-start justify-between gap-3 border-b border-[var(--border)] pb-3">
				<div>
					<p class="font-data text-xs font-semibold text-[var(--accent)]">30-Sekunden-Setup</p>
					<h2 class="font-editorial mt-0.5 text-2xl font-medium text-[var(--fg)]">
						Dein persönlicher Lernrhythmus
					</h2>
				</div>
				<button
					type="button"
					class="inline-flex h-8 w-8 items-center justify-center rounded-[2px] text-[var(--fg-muted)] hover:bg-[var(--surface)] hover:text-[var(--fg)]"
					onclick={() => (gamificationStore.onboardingOpen = false)}
					aria-label="Schliessen"
				>
					<X size={18} strokeWidth={1.7} />
				</button>
			</div>

			<div class="space-y-5">
				<div>
					<p class="mb-2 text-xs font-semibold text-[var(--fg)]">1. Zeitbudget pro Woche</p>
					<div class="grid grid-cols-3 gap-2">
						{#each [15, 22, 30] as hrs (hrs)}
							<button
								type="button"
								class={`border px-3 py-3 text-center transition-colors ${
									weeklyHours === hrs
										? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
										: 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--fg-secondary)] hover:text-[var(--fg)]'
								}`}
								onclick={() => (weeklyHours = hrs)}
							>
								<span class="font-data block text-lg font-semibold">{hrs} h</span>
								<span class="text-[11px] text-[var(--fg-muted)]">
									{hrs === 15 ? 'Ruhig' : hrs === 22 ? 'Empfohlen' : 'Intensiv'}
								</span>
							</button>
						{/each}
					</div>
				</div>

				<div>
					<p class="mb-2 text-xs font-semibold text-[var(--fg)]">2. Aktueller Fokus</p>
					<div class="space-y-2">
						{#each ['tals_gaps', 'balanced', 'exam_sprint'] as const as mode (mode)}
							{@const info = FOCUS_MODE_LABELS[mode]}
							<button
								type="button"
								class={`block w-full border px-3.5 py-2.5 text-left transition-colors ${
									focusMode === mode
										? 'border-[var(--accent)] bg-[var(--accent-soft)]'
										: 'border-[var(--border-strong)] bg-[var(--surface)] hover:border-[var(--border-strong)]'
								}`}
								onclick={() => (focusMode = mode)}
							>
								<span
									class={`block text-sm font-semibold ${
										focusMode === mode ? 'text-[var(--accent)]' : 'text-[var(--fg)]'
									}`}
								>
									{info.label}
								</span>
								<span class="mt-0.5 block text-xs text-[var(--fg-secondary)]">{info.hint}</span>
							</button>
						{/each}
					</div>
				</div>
			</div>

			<div class="mt-6 flex items-center justify-end gap-2 border-t border-[var(--border)] pt-4">
				<button
					type="button"
					class="btn btn-ghost text-xs"
					onclick={() => (gamificationStore.onboardingOpen = false)}
				>
					Später
				</button>
				<button
					type="button"
					class="btn btn-primary"
					disabled={saving}
					onclick={() => void submit()}
				>
					{saving ? 'Erstelle Plan…' : 'Tagesplan erstellen'}
					<ArrowRight size={15} strokeWidth={1.8} />
				</button>
			</div>
		</div>
	</div>
{/if}
