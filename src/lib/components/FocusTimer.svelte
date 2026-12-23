<script lang="ts">
	import { Coffee, Pause, Play, RotateCcw, Timer, X } from '@lucide/svelte';
	import { gamificationStore } from '$lib/stores/gamification.svelte';
	import { focusTrap } from '$lib/utils/focus-trap';

	type Mode = '25/5' | '50/10';
	type Phase = 'focus' | 'break';

	let {
		align = 'right',
		compact = false,
		tone = 'default'
	}: {
		align?: 'left' | 'right';
		compact?: boolean;
		tone?: 'default' | 'topbar';
	} = $props();

	let open = $state(false);
	let mode = $state<Mode>('25/5');
	let phase = $state<Phase>('focus');
	let running = $state(false);
	let breakNotice = $state<string | null>(null);

	function durationSeconds(m: Mode, p: Phase): number {
		if (m === '50/10') return p === 'focus' ? 50 * 60 : 10 * 60;
		return p === 'focus' ? 25 * 60 : 5 * 60;
	}

	let totalSec = $state(25 * 60);
	let remainingSec = $state(25 * 60);

	$effect(() => {
		if (!running) return;
		const id = window.setInterval(() => {
			if (remainingSec <= 1) {
				if (phase === 'focus') {
					phase = 'break';
					totalSec = durationSeconds(mode, 'break');
					remainingSec = totalSec;
					const refId = `focus-${mode}-${new Date().toISOString().slice(0, 16)}`;
					void gamificationStore.recordEvent('focus_block', refId, 'Fokusblock abgeschlossen!');
					breakNotice =
						mode === '50/10'
							? 'Fokusblock abgeschlossen — 10 Min. Pause empfohlen.'
							: 'Fokusblock abgeschlossen — 5 Min. Pause empfohlen.';
				} else {
					phase = 'focus';
					totalSec = durationSeconds(mode, 'focus');
					remainingSec = totalSec;
					breakNotice = null;
				}
				running = false;
			} else {
				remainingSec -= 1;
			}
		}, 1000);
		return () => window.clearInterval(id);
	});

	function selectMode(next: Mode) {
		mode = next;
		phase = 'focus';
		running = false;
		breakNotice = null;
		totalSec = durationSeconds(next, 'focus');
		remainingSec = totalSec;
	}

	function reset() {
		running = false;
		phase = 'focus';
		breakNotice = null;
		totalSec = durationSeconds(mode, 'focus');
		remainingSec = totalSec;
	}

	const formatted = $derived.by(() => {
		const mm = Math.floor(remainingSec / 60);
		const ss = remainingSec % 60;
		return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
	});

	const radius = 14;
	const circumference = 2 * Math.PI * radius;
	const progress = $derived(totalSec > 0 ? 1 - remainingSec / totalSec : 0);
	const dashOffset = $derived(circumference * (1 - progress));

	const ringTrack = $derived(tone === 'topbar' ? 'var(--topbar-border)' : 'var(--border-strong)');
	const ringProgress = $derived(
		phase === 'break'
			? 'var(--success)'
			: tone === 'topbar'
				? 'var(--topbar-fg)'
				: 'var(--accent-2)'
	);

	function handleEsc(e: KeyboardEvent) {
		if (e.key === 'Escape' && open) open = false;
	}
</script>

<svelte:window onkeydown={handleEsc} />

<div class="relative">
	<button
		type="button"
		class={`touch-target inline-flex h-11 min-w-[44px] items-center justify-center gap-1.5 px-2 text-xs font-medium transition-colors md:h-11 md:min-w-[44px] ${
			tone === 'topbar'
				? `border-0 bg-transparent hover:bg-white/5 ${
						running || breakNotice ? 'text-[var(--topbar-fg)]' : 'text-[var(--topbar-soft)]'
					}`
				: `border ${
						running || breakNotice
							? 'border-[var(--accent-2)] bg-[var(--accent-soft)] text-[var(--fg)]'
							: 'border-[var(--border-strong)] bg-transparent text-[var(--fg-secondary)] hover:border-[var(--accent)] hover:text-[var(--fg)]'
					}`
		}`}
		onclick={() => (open = !open)}
		aria-expanded={open}
		aria-label="Fokus-Timer öffnen"
		title="Fokus-Timer (Pomodoro)"
	>
		<svg class="h-4 w-4 -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
			<circle cx="18" cy="18" r={radius} fill="none" stroke={ringTrack} stroke-width="2.2" />
			<circle
				cx="18"
				cy="18"
				r={radius}
				fill="none"
				stroke={ringProgress}
				stroke-width="2.2"
				stroke-dasharray={circumference}
				stroke-dashoffset={dashOffset}
			/>
		</svg>
		<span class={`font-data text-[11px] ${compact ? 'hidden sm:inline' : ''}`}>
			{running || remainingSec < totalSec ? formatted : mode}
		</span>
	</button>

	{#if open}
		<div
			use:focusTrap
			class={`fixed inset-x-4 top-4 z-50 w-auto border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-4 sm:absolute sm:inset-x-auto sm:top-auto sm:mt-2 sm:w-72 ${
				align === 'left' ? 'sm:left-0' : 'sm:right-0'
			}`}
			style="box-shadow: var(--shadow-floating);"
			role="dialog"
			aria-modal="true"
			aria-label="Fokus-Timer"
		>
			<div class="mb-3 flex items-center justify-between gap-2">
				<span
					class="font-data inline-flex items-center gap-1.5 text-[10px] tracking-[0.05em] text-[var(--fg-secondary)] uppercase"
				>
					{#if phase === 'break'}
						<Coffee size={13} strokeWidth={1.8} class="text-[var(--success)]" />
						Pause
					{:else}
						<Timer size={13} strokeWidth={1.8} class="text-[var(--accent-2)]" />
						Fokus-Timer
					{/if}
				</span>
				<div class="flex items-center gap-1">
					<div class="flex border border-[var(--border)] bg-[var(--surface)] p-0.5">
						{#each ['25/5', '50/10'] as const as preset (preset)}
							<button
								type="button"
								class={`font-data px-1.5 py-0.5 text-[10px] font-medium ${
									mode === preset
										? 'bg-[var(--accent)] text-[var(--accent-fg)]'
										: 'text-[var(--fg-secondary)] hover:text-[var(--fg)]'
								}`}
								onclick={() => selectMode(preset)}
							>
								{preset}
							</button>
						{/each}
					</div>
					<button
						type="button"
						class="inline-flex h-9 w-9 items-center justify-center text-[var(--fg-muted)] hover:bg-[var(--surface)] hover:text-[var(--fg)]"
						aria-label="Fokus-Timer schliessen"
						onclick={() => (open = false)}
					>
						<X size={14} strokeWidth={1.8} />
					</button>
				</div>
			</div>

			<div class="my-3 flex items-center justify-center gap-4">
				<svg class="h-16 w-16 -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
					<circle cx="18" cy="18" r={radius} fill="none" stroke="var(--border)" stroke-width="2" />
					<circle
						cx="18"
						cy="18"
						r={radius}
						fill="none"
						stroke={phase === 'break' ? 'var(--success)' : 'var(--accent-2)'}
						stroke-width="2.2"
						stroke-dasharray={circumference}
						stroke-dashoffset={dashOffset}
					/>
				</svg>
				<div>
					<p class="font-data text-2xl font-medium tracking-tight text-[var(--fg)]">{formatted}</p>
					<p class="text-[11px] text-[var(--fg-secondary)]">
						{phase === 'focus' ? 'Konzentriert lernen' : 'Kurz durchatmen'}
					</p>
				</div>
			</div>

			{#if breakNotice}
				<p
					class="mb-3 border-l-2 border-[var(--success)] bg-[var(--success-soft)] px-2.5 py-2 text-[11px] text-[var(--fg)]"
				>
					{breakNotice}
				</p>
			{/if}

			<div class="flex items-center gap-2">
				<button
					type="button"
					class="btn btn-primary flex-1 text-xs"
					onclick={() => {
						breakNotice = null;
						running = !running;
					}}
				>
					{#if running}
						<Pause size={13} strokeWidth={2} /> Pause
					{:else}
						<Play size={13} strokeWidth={2} /> Start
					{/if}
				</button>
				<button
					type="button"
					class="btn btn-secondary px-3"
					onclick={reset}
					aria-label="Zurücksetzen"
				>
					<RotateCcw size={13} strokeWidth={1.8} />
				</button>
			</div>
		</div>
	{/if}
</div>
