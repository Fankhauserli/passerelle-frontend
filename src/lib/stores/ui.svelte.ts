export interface LightboxPayload {
	src?: string;
	svg?: string;
	title: string;
}

export interface ToastItem {
	id: string;
	message: string;
	tone: 'info' | 'success' | 'error';
}

class UiStore {
	commandOpen = $state<boolean>(false);
	lightbox = $state<LightboxPayload | null>(null);
	mobileMenuOpen = $state<boolean>(false);
	focusMode = $state<boolean>(false);
	toasts = $state<ToastItem[]>([]);

	toggleFocusMode(): void {
		this.focusMode = !this.focusMode;
	}

	openCommand(): void {
		this.commandOpen = true;
	}

	closeCommand(): void {
		this.commandOpen = false;
	}

	toggleCommand(): void {
		this.commandOpen = !this.commandOpen;
	}

	openLightbox(payload: LightboxPayload): void {
		this.lightbox = payload;
	}

	closeLightbox(): void {
		this.lightbox = null;
	}

	toast(message: string, tone: ToastItem['tone'] = 'info'): void {
		const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
		this.toasts = [...this.toasts, { id, message, tone }];
		setTimeout(() => {
			this.toasts = this.toasts.filter((t) => t.id !== id);
		}, 3200);
	}
}

export const uiStore = new UiStore();
