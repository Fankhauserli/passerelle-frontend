const FOCUSABLE_SELECTOR =
	'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, audio[controls], video[controls], [contenteditable]:not([contenteditable="false"]), [tabindex]:not([tabindex="-1"])';

const MODAL_OR_POPOVER_SELECTOR = '[role="dialog"], dialog[open], [popover]';

/**
 * Svelte action trapping Tab/Shift+Tab focus within a modal/dialog container,
 * pulling programmatic focus back from outside the trap (while respecting nested
 * dialogs/popovers), and restoring focus to the triggering element when destroyed.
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

	function isInsideNestedDialogOrPopover(target: Node): boolean {
		const el = target instanceof Element ? target : target.parentElement;
		if (!el) return false;
		const container = el.closest(MODAL_OR_POPOVER_SELECTOR);
		if (!container) return false;
		// A dialog/popover wrapping `node` is the trap's own shell (e.g. the outer
		// dialog around a panel), not a nested child dialog or portal to respect.
		return !container.contains(node);
	}

	function handleFocusIn(e: FocusEvent) {
		if (typeof document === 'undefined' || !node.isConnected) return;
		const target = e.target as Node | null;
		if (!target || node.contains(target)) return;
		if (isInsideNestedDialogOrPopover(target)) return;
		const first = getFocusable()[0];
		if (first) first.focus();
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

	function restoreFocus() {
		if (
			!previouslyFocused ||
			!previouslyFocused.isConnected ||
			typeof previouslyFocused.focus !== 'function'
		) {
			return;
		}
		const active = document.activeElement as HTMLElement | null;
		if (active === previouslyFocused) return;
		if (
			active &&
			active !== document.body &&
			active !== document.documentElement &&
			!node.contains(active)
		) {
			// Another control/dialog already claimed focus; don't steal it.
			return;
		}
		previouslyFocused.focus();
	}

	node.addEventListener('keydown', handleKeydown);
	if (typeof document !== 'undefined') {
		document.addEventListener('focusin', handleFocusIn, true);
	}

	return {
		destroy() {
			node.removeEventListener('keydown', handleKeydown);
			if (typeof document !== 'undefined') {
				document.removeEventListener('focusin', handleFocusIn, true);
			}
			queueMicrotask(() => {
				restoreFocus();
				if (
					typeof requestAnimationFrame === 'function' &&
					document.activeElement &&
					(document.activeElement === document.body ||
						document.activeElement === document.documentElement)
				) {
					// One deferred retry in case a component/DOM flush moved focus after the microtask.
					requestAnimationFrame(() => restoreFocus());
				}
			});
		}
	};
}
