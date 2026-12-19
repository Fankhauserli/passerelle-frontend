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

export type ReadingFontSize = 's' | 'm' | 'l';

class UiStore {
	commandOpen = $state<boolean>(false);
	lightbox = $state<LightboxPayload | null>(null);
	mobileMenuOpen = $state<boolean>(false);
	focusMode = $state<boolean>(false);
	fontSize = $state<ReadingFontSize>('m');
	toasts = $state<ToastItem[]>([]);

	initPreferences(): void {
		if (typeof window === 'undefined') return;
		try {
			const saved = window.localStorage.getItem('passerelle.font_size');
			if (saved === 's' || saved === 'm' || saved === 'l') {
				this.fontSize = saved;
			}
		} catch {
			// Storage unavailable
		}
	}

	setFontSize(size: ReadingFontSize): void {
		this.fontSize = size;
		if (typeof window !== 'undefined') {
			try {
				window.localStorage.setItem('passerelle.font_size', size);
			} catch {
				// Storage unavailable
			}
		}
	}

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
