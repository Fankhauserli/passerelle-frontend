const FOCUSABLE_SELECTOR =
	'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, audio[controls], video[controls], [contenteditable]:not([contenteditable="false"]), [tabindex]:not([tabindex="-1"])';

/**
 * Svelte action trapping Tab/Shift+Tab focus within a modal/dialog container
 * and restoring focus to the triggering element when destroyed.
 */
export function focusTrap(node: HTMLElement) {
	const previouslyFocused =
		typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null;

	const getFocusable = () =>
		Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
			(el) => el.offsetParent !== null
		);

	const initial = getFocusable()[0];
	if (initial) {
		queueMicrotask(() => initial.focus());
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key !== 'Tab') return;
		const items = getFocusable();
		if (items.length === 0) {
			e.preventDefault();
			return;
		}
		const first = items[0];
		const last = items[items.length - 1];
		const active = document.activeElement as HTMLElement | null;
		if (e.shiftKey) {
			if (!active || active === first || !node.contains(active)) {
				e.preventDefault();
				last.focus();
			}
		} else if (!active || active === last || !node.contains(active)) {
			e.preventDefault();
			first.focus();
		}
	}

	node.addEventListener('keydown', handleKeydown);

	return {
		destroy() {
			node.removeEventListener('keydown', handleKeydown);
			if (
				previouslyFocused &&
				previouslyFocused.isConnected &&
				typeof previouslyFocused.focus === 'function'
			) {
				queueMicrotask(() => previouslyFocused.focus());
			}
		}
	};
}
