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
		class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#06110F]/75 p-4"
		role="dialog"
		aria-modal="true"
		aria-label="Geführter Lernstart"
	>
		<div
			class="my-auto w-full max-w-xl bg-[var(--surface-elevated)] p-6 sm:p-8"
			style="box-shadow: var(--shadow-floating);"
		>
			<div class="mb-5 flex items-start justify-between gap-3 pb-4">
				<div>
					<p class="font-data text-[10px] tracking-[0.06em] text-[var(--accent-2)] uppercase">
						30-Sekunden-Setup
					</p>
					<h2 class="font-editorial mt-1 text-3xl leading-tight font-medium text-[var(--fg)]">
						Dein persönlicher Lernrhythmus
					</h2>
				</div>
				<button
					type="button"
					class="inline-flex h-10 w-10 shrink-0 items-center justify-center text-[var(--fg-secondary)] hover:bg-[var(--surface-sunken)] hover:text-[var(--fg)]"
					onclick={() => (gamificationStore.onboardingOpen = false)}
					aria-label="Schliessen"
				>
					<X size={18} strokeWidth={1.7} />
				</button>
			</div>

			<div class="space-y-6">
				<div>
					<p
						class="font-data mb-2 text-[10px] tracking-[0.05em] text-[var(--fg-secondary)] uppercase"
					>
						1. Zeitbudget pro Woche
					</p>
					<div class="grid grid-cols-3 gap-2">
						{#each [15, 22, 30] as hrs (hrs)}
							<button
								type="button"
								class={`border px-3 py-3 text-center transition-colors ${
									weeklyHours === hrs
										? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
										: 'border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] hover:border-[var(--border-strong)]'
								}`}
								onclick={() => (weeklyHours = hrs)}
							>
								<span class="font-data block text-lg font-semibold">{hrs} h</span>
								<span
									class={`text-[11px] ${
										weeklyHours === hrs ? 'opacity-80' : 'text-[var(--fg-secondary)]'
									}`}
								>
									{hrs === 15 ? 'Ruhig' : hrs === 22 ? 'Empfohlen' : 'Intensiv'}
								</span>
							</button>
						{/each}
					</div>
				</div>

				<div>
					<p
						class="font-data mb-2 text-[10px] tracking-[0.05em] text-[var(--fg-secondary)] uppercase"
					>
						2. Aktueller Fokus
					</p>
					<div class="space-y-2">
						{#each ['tals_gaps', 'balanced', 'exam_sprint'] as const as mode (mode)}
							{@const info = FOCUS_MODE_LABELS[mode]}
							<button
								type="button"
								class={`block w-full border-l-2 px-3.5 py-2.5 text-left transition-colors ${
									focusMode === mode
										? 'border-[var(--accent)] bg-[var(--accent-soft)]'
										: 'border-transparent bg-[var(--surface)] hover:bg-[var(--surface-sunken)]'
								}`}
								onclick={() => (focusMode = mode)}
							>
								<span class="block text-sm font-semibold text-[var(--fg)]">{info.label}</span>
								<span class="mt-0.5 block text-xs leading-relaxed text-[var(--fg-secondary)]">
									{info.hint}
								</span>
							</button>
						{/each}
					</div>
				</div>
			</div>

			<div class="mt-7 flex items-center justify-end gap-2 border-t border-[var(--border)] pt-4">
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
