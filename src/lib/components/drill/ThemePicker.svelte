<script lang="ts">
	import { Check, ChevronDown, X } from '@lucide/svelte';
	import SubjectMark from '$lib/components/SubjectMark.svelte';
	import {
		DRILL_FAMILY_BY_ID,
		DRILL_SUBJECT_GROUPS,
		familyShortLabel,
		subjectNameForFamily
	} from '$lib/drills/groups';
	import type { DrillFamilyId } from '$lib/drills/types';
	import { focusTrap } from '$lib/utils/focus-trap';

	let {
		selected,
		onselect
	}: {
		selected: DrillFamilyId;
		onselect: (id: DrillFamilyId) => void;
	} = $props();

	let sheetOpen = $state(false);
	let railEl = $state<HTMLElement | null>(null);

	const currentMeta = $derived(DRILL_FAMILY_BY_ID[selected] ?? DRILL_SUBJECT_GROUPS[0].families[0]);
	const familyCount = DRILL_SUBJECT_GROUPS.reduce((n, group) => n + group.families.length, 0);
	const triggerLabel = $derived(
		`${familyShortLabel(currentMeta)} · ${subjectNameForFamily(currentMeta)}`
	);

	function openSheet() {
		sheetOpen = true;
	}

	function closeSheet() {
		sheetOpen = false;
	}

	function choose(id: DrillFamilyId) {
		onselect(id);
		sheetOpen = false;
	}

	function handleRailKeydown(e: KeyboardEvent, currentId: DrillFamilyId) {
		if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
		const tabs = Array.from(railEl?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? []);
		const idx = tabs.findIndex((tab) => tab.dataset.family === currentId);
		if (idx === -1) return;
		let next = idx;
		if (e.key === 'ArrowDown') next = (idx + 1) % tabs.length;
		else if (e.key === 'ArrowUp') next = (idx - 1 + tabs.length) % tabs.length;
		else if (e.key === 'Home') next = 0;
		else if (e.key === 'End') next = tabs.length - 1;
		e.preventDefault();
		tabs[next]?.focus();
	}

	function handleWindowKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape' && sheetOpen) {
			e.preventDefault();
			e.stopPropagation();
			closeSheet();
		}
	}
</script>

<svelte:window onkeydown={handleWindowKeydown} />

<!-- Desktop Themen rail -->
<aside class="hidden lg:block" aria-labelledby="drill-themen-titel">
	<div class="sticky top-6">
		<h2 id="drill-themen-titel" class="font-editorial text-lg font-semibold text-[var(--fg)]">
			Themen
		</h2>
		<p class="mt-0.5 text-xs text-[var(--fg-muted)]">{familyCount} Aufgabentypen nach Fach</p>

		<div
			bind:this={railEl}
			class="mt-4 space-y-4"
			role="tablist"
			aria-label="Themen nach Fach"
			aria-orientation="vertical"
		>
			{#each DRILL_SUBJECT_GROUPS as group (group.slug)}
				<div role="presentation">
					<div class="mb-1 flex items-center gap-2 px-2" role="presentation">
						<SubjectMark slug={group.slug} size="xs" />
						<span class="text-xs font-semibold text-[var(--fg-muted)]">{group.name}</span>
					</div>
					{#each group.families as fam (fam.id)}
						{@const active = fam.id === selected}
						<button
							type="button"
							role="tab"
							aria-selected={active}
							tabindex={active ? 0 : -1}
							data-family={fam.id}
							class={`touch-target relative flex w-full items-center gap-2.5 border-l-2 px-2.5 py-2 text-left text-sm transition-colors ${
								active
									? 'border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-[var(--fg)]'
									: 'border-transparent text-[var(--fg-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--surface)] hover:text-[var(--fg)]'
							}`}
							onclick={() => onselect(fam.id)}
							onkeydown={(e) => handleRailKeydown(e, fam.id)}
						>
							<span
								aria-hidden="true"
								class={`h-2 w-2 shrink-0 rounded-full ${
									active
										? 'bg-[var(--accent)]'
										: 'border border-[var(--border-strong)] bg-transparent'
								}`}
							></span>
							<span class="min-w-0 flex-1 leading-snug">{familyShortLabel(fam)}</span>
						</button>
					{/each}
				</div>
			{/each}
		</div>
	</div>
</aside>

<!-- Mobile / tablet theme trigger -->
<button
	type="button"
	class="touch-target flex min-h-[56px] w-full items-center justify-between gap-3 border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-4 py-2.5 text-left transition-colors hover:border-[var(--accent)] lg:hidden"
	aria-haspopup="dialog"
	aria-expanded={sheetOpen}
	onclick={openSheet}
>
	<span class="min-w-0">
		<span class="block text-xs font-medium text-[var(--fg-muted)]">Thema wechseln</span>
		<span class="block truncate text-sm font-semibold text-[var(--fg)]">{triggerLabel}</span>
	</span>
	<ChevronDown
		size={18}
		strokeWidth={1.8}
		class="shrink-0 text-[var(--fg-secondary)]"
		aria-hidden="true"
	/>
</button>

{#if sheetOpen}
	<div class="fixed inset-0 z-50 flex items-end justify-center lg:hidden">
		<button
			type="button"
			class="absolute inset-0 cursor-default bg-black/45"
			aria-label="Themenauswahl schliessen"
			onclick={closeSheet}
		></button>
		<div
			use:focusTrap
			role="dialog"
			aria-modal="true"
			aria-labelledby="drill-theme-sheet-title"
			class="relative max-h-[88dvh] w-full overflow-y-auto border-t-2 border-t-[var(--accent)] bg-[var(--surface-elevated)] px-4 pt-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
			style="box-shadow: var(--shadow-floating);"
		>
			<div class="flex items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
				<div>
					<h2
						id="drill-theme-sheet-title"
						class="font-editorial text-lg font-semibold text-[var(--fg)]"
					>
						Thema wählen
					</h2>
					<p class="mt-0.5 text-xs text-[var(--fg-muted)]">{familyCount} Aufgabentypen nach Fach</p>
				</div>
				<button
					type="button"
					class="touch-target inline-flex h-11 w-11 shrink-0 items-center justify-center border border-[var(--border)] text-[var(--fg-secondary)] hover:bg-[var(--surface)] hover:text-[var(--fg)]"
					aria-label="Schliessen"
					onclick={closeSheet}
				>
					<X size={18} strokeWidth={1.7} />
				</button>
			</div>

			<div class="mt-2 space-y-4">
				{#each DRILL_SUBJECT_GROUPS as group (group.slug)}
					<div>
						<div class="flex items-center gap-2 px-1 py-1.5">
							<SubjectMark slug={group.slug} size="xs" />
							<h3 class="text-xs font-semibold text-[var(--fg-muted)]">{group.name}</h3>
						</div>
						<div
							role="tablist"
							aria-label={group.name}
							aria-orientation="vertical"
							class="border-t border-[var(--border)]"
						>
							{#each group.families as fam (fam.id)}
								{@const active = fam.id === selected}
								<button
									type="button"
									role="tab"
									aria-selected={active}
									class={`flex min-h-[52px] w-full items-center justify-between gap-3 border-b border-[var(--border)] px-2.5 py-2.5 text-left text-sm transition-colors ${
										active
											? 'bg-[var(--accent-soft)] font-semibold text-[var(--fg)]'
											: 'text-[var(--fg-secondary)] hover:bg-[var(--surface)] hover:text-[var(--fg)]'
									}`}
									onclick={() => choose(fam.id)}
								>
									<span class="flex min-w-0 items-center gap-2.5">
										<span
											aria-hidden="true"
											class={`h-2.5 w-2.5 shrink-0 rounded-full ${
												active
													? 'bg-[var(--accent)]'
													: 'border border-[var(--border-strong)] bg-transparent'
											}`}
										></span>
										<span class="min-w-0 leading-snug">{familyShortLabel(fam)}</span>
									</span>
									{#if active}
										<Check
											size={16}
											strokeWidth={2.2}
											class="shrink-0 text-[var(--accent)]"
											aria-hidden="true"
										/>
									{/if}
								</button>
							{/each}
						</div>
					</div>
				{/each}
			</div>
		</div>
	</div>
{/if}
