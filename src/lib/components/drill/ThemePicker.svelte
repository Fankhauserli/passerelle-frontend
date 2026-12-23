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
<aside class="tp-rail" aria-labelledby="drill-themen-titel">
	<div class="tp-rail-inner">
		<h2 id="drill-themen-titel" class="tp-heading">Themen</h2>
		<p class="tp-sub font-data">{familyCount} Aufgabentypen nach Fach</p>

		<div
			bind:this={railEl}
			class="tp-list"
			role="tablist"
			aria-label="Themen nach Fach"
			aria-orientation="vertical"
		>
			{#each DRILL_SUBJECT_GROUPS as group (group.slug)}
				<div class="tp-group" role="presentation">
					<div class="tp-group-head" role="presentation">
						<SubjectMark slug={group.slug} size="xs" />
						<span class="tp-group-name font-data">{group.name}</span>
					</div>
					{#each group.families as fam (fam.id)}
						{@const active = fam.id === selected}
						<button
							type="button"
							role="tab"
							aria-selected={active}
							tabindex={active ? 0 : -1}
							data-family={fam.id}
							class:is-active={active}
							class="tp-tab touch-target"
							onclick={() => onselect(fam.id)}
							onkeydown={(e) => handleRailKeydown(e, fam.id)}
						>
							<span class="tp-tab-label">{familyShortLabel(fam)}</span>
							{#if active}
								<span class="tp-check" aria-hidden="true">
									<Check size={14} strokeWidth={2.2} />
								</span>
							{/if}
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
	class="tp-trigger touch-target"
	aria-haspopup="dialog"
	aria-expanded={sheetOpen}
	onclick={openSheet}
>
	<span class="tp-trigger-text">
		<span class="tp-trigger-label font-data">Thema wechseln</span>
		<span class="tp-trigger-value">{triggerLabel}</span>
	</span>
	<span class="tp-trigger-icon" aria-hidden="true">
		<ChevronDown size={18} strokeWidth={1.8} />
	</span>
</button>

{#if sheetOpen}
	<div class="tp-sheet-layer">
		<button
			type="button"
			class="tp-sheet-backdrop"
			aria-label="Themenauswahl schliessen"
			onclick={closeSheet}
		></button>
		<div
			use:focusTrap
			role="dialog"
			aria-modal="true"
			aria-labelledby="drill-theme-sheet-title"
			class="tp-sheet"
			style="padding-bottom: calc(1.25rem + env(safe-area-inset-bottom));"
		>
			<div class="tp-sheet-head">
				<div>
					<h2 id="drill-theme-sheet-title" class="tp-sheet-title">Thema wählen</h2>
					<p class="tp-sub font-data">{familyCount} Aufgabentypen nach Fach</p>
				</div>
				<button
					type="button"
					class="tp-close touch-target"
					aria-label="Schliessen"
					onclick={closeSheet}
				>
					<X size={18} strokeWidth={1.7} aria-hidden="true" />
				</button>
			</div>

			<div class="tp-sheet-groups">
				{#each DRILL_SUBJECT_GROUPS as group (group.slug)}
					<div class="tp-group">
						<div class="tp-sheet-group-head">
							<SubjectMark slug={group.slug} size="xs" />
							<h3 class="tp-group-name font-data">{group.name}</h3>
						</div>
						<div
							role="tablist"
							aria-label={group.name}
							aria-orientation="vertical"
							class="tp-sheet-list"
						>
							{#each group.families as fam (fam.id)}
								{@const active = fam.id === selected}
								<button
									type="button"
									role="tab"
									aria-selected={active}
									class:is-active={active}
									class="tp-tab tp-sheet-tab"
									onclick={() => choose(fam.id)}
								>
									<span class="tp-tab-label">{familyShortLabel(fam)}</span>
									{#if active}
										<span class="tp-check" aria-hidden="true">
											<Check size={16} strokeWidth={2.2} />
										</span>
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

<style>
	.tp-rail {
		--tp-muted: color-mix(in srgb, var(--fg-muted) 72%, var(--fg));
		display: none;
		min-width: 0;
	}

	.tp-heading {
		margin: 0;
		font-family: var(--font-serif, var(--font-display, 'Newsreader Variable', Georgia, serif));
		font-size: 1.35rem;
		font-weight: 540;
		letter-spacing: -0.02em;
		color: var(--fg);
	}

	.tp-sub {
		margin: 0.2rem 0 0;
		font-family: var(--font-mono, 'JetBrains Mono Variable', ui-monospace, monospace);
		font-size: 0.59375rem;
		letter-spacing: 0.02em;
		color: var(--tp-muted);
	}

	.tp-list {
		display: flex;
		flex-direction: column;
		gap: 0.8rem;
		margin-top: 1rem;
	}

	.tp-group {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}

	.tp-group-head {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		padding: 0 0.55rem 0.3rem;
	}

	.tp-group-name {
		margin: 0;
		font-family: var(--font-mono, 'JetBrains Mono Variable', ui-monospace, monospace);
		font-size: 0.59375rem;
		font-weight: 500;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--tp-muted);
	}

	.tp-tab {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.55rem;
		width: 100%;
		min-height: 44px;
		padding: 0.42rem 0.55rem;
		border: 0;
		border-radius: 0;
		background: transparent;
		color: var(--fg-secondary);
		font-family: var(--font-sans, 'Public Sans Variable', system-ui, sans-serif);
		font-size: 0.8125rem;
		font-weight: 450;
		line-height: 1.3;
		text-align: left;
		cursor: pointer;
		transition:
			background-color 140ms ease,
			color 140ms ease;
	}

	.tp-rail .tp-tab:hover {
		background: var(--surface);
		color: var(--fg);
	}

	.tp-tab.is-active {
		background: var(--accent-soft);
		color: var(--accent);
		font-weight: 600;
	}

	.tp-rail .tp-tab.is-active:hover {
		background: var(--accent-soft);
		color: var(--accent);
	}

	.tp-tab-label {
		min-width: 0;
		overflow-wrap: anywhere;
	}

	.tp-check {
		display: inline-flex;
		flex-shrink: 0;
		color: var(--accent);
	}

	/* Mobile trigger */
	.tp-trigger {
		--tp-muted: color-mix(in srgb, var(--fg-muted) 72%, var(--fg));
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		width: 100%;
		min-height: 56px;
		padding: 0.7rem 0.9rem;
		border: 0;
		border-radius: 0;
		background: var(--surface);
		color: var(--fg);
		text-align: left;
		cursor: pointer;
		transition: background-color 140ms ease;
	}

	.tp-trigger:hover {
		background: var(--surface-elevated);
	}

	.tp-trigger-text {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		min-width: 0;
	}

	.tp-trigger-label {
		font-family: var(--font-mono, 'JetBrains Mono Variable', ui-monospace, monospace);
		font-size: 0.59375rem;
		font-weight: 500;
		letter-spacing: 0.05em;
		color: var(--tp-muted);
	}

	.tp-trigger-value {
		display: block;
		overflow: hidden;
		font-family: var(--font-serif, var(--font-display, 'Newsreader Variable', Georgia, serif));
		font-size: 1.05rem;
		font-weight: 560;
		letter-spacing: -0.015em;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.tp-trigger-icon {
		display: inline-flex;
		flex-shrink: 0;
		color: var(--fg-secondary);
	}

	/* Mobile sheet */
	.tp-sheet-layer {
		position: fixed;
		inset: 0;
		z-index: 50;
		display: flex;
		align-items: flex-end;
		justify-content: center;
	}

	.tp-sheet-backdrop {
		position: absolute;
		inset: 0;
		border: 0;
		background: rgba(0, 0, 0, 0.45);
		cursor: default;
	}

	.tp-sheet {
		--tp-muted: color-mix(in srgb, var(--fg-muted) 72%, var(--fg));
		position: relative;
		width: 100%;
		max-height: 88dvh;
		overflow-y: auto;
		padding: 1rem 1rem 0;
		background: var(--surface);
		color: var(--fg);
	}

	.tp-sheet-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 0.75rem;
		padding-bottom: 0.8rem;
		border-bottom: 1px solid var(--border);
	}

	.tp-sheet-title {
		margin: 0;
		font-family: var(--font-serif, var(--font-display, 'Newsreader Variable', Georgia, serif));
		font-size: 1.45rem;
		font-weight: 560;
		letter-spacing: -0.025em;
		color: var(--fg);
	}

	.tp-close {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 44px;
		height: 44px;
		border: 0;
		background: var(--surface-sunken);
		color: var(--fg-secondary);
		cursor: pointer;
	}

	.tp-close:hover {
		color: var(--fg);
	}

	.tp-sheet-groups {
		display: flex;
		flex-direction: column;
		gap: 0.9rem;
		padding-top: 0.65rem;
	}

	.tp-sheet-group-head {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		padding: 0.3rem 0.1rem;
	}

	.tp-sheet-list {
		display: flex;
		flex-direction: column;
		border-top: 1px solid var(--border);
	}

	.tp-sheet-tab {
		min-height: 52px;
		padding: 0.7rem 0.7rem;
		border-bottom: 1px solid var(--border);
		font-size: 0.9rem;
	}

	.tp-sheet .tp-tab:hover {
		background: var(--surface-sunken);
		color: var(--fg);
	}

	.tp-sheet .tp-tab.is-active {
		background: var(--accent-soft);
		color: var(--accent);
	}

	.tp-sheet .tp-tab.is-active:hover {
		background: var(--accent-soft);
		color: var(--accent);
	}

	@media (min-width: 1024px) {
		.tp-rail {
			display: block;
		}

		.tp-trigger,
		.tp-sheet-layer {
			display: none;
		}
	}

	@media (max-width: 1023px) {
		.tp-rail {
			display: none;
		}
	}
</style>
