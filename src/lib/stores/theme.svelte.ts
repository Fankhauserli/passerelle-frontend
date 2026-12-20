import { StatusBar, Style } from '@capacitor/status-bar';
import { isNativePlatform } from '$lib/config';
import type { ThemePreference } from '$lib/types';

const STORAGE_KEY = 'passerelle-theme';

class ThemeStore {
	preference = $state<ThemePreference>('system');
	resolved = $state<'light' | 'dark'>('light');

	init(): void {
		if (typeof window === 'undefined') return;
		const saved = (localStorage.getItem(STORAGE_KEY) as ThemePreference | null) ?? 'system';
		this.preference =
			saved === 'light' || saved === 'dark' || saved === 'system' ? saved : 'system';
		this.apply();

		const mq = window.matchMedia('(prefers-color-scheme: dark)');
		mq.addEventListener('change', () => {
			if (this.preference === 'system') this.apply();
		});
	}

	set(next: ThemePreference): void {
		this.preference = next;
		if (typeof window !== 'undefined') {
			localStorage.setItem(STORAGE_KEY, next);
		}
		this.apply();
	}

	toggle(): void {
		this.set(this.resolved === 'dark' ? 'light' : 'dark');
	}

	private apply(): void {
		if (typeof window === 'undefined') return;
		const isDark =
			this.preference === 'dark' ||
			(this.preference === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
		this.resolved = isDark ? 'dark' : 'light';
		document.documentElement.dataset.theme = this.resolved;

		// Keep browser / PWA chrome in sync with the resolved theme.
		const chromeColor = isDark ? '#08110F' : '#E5ECE7';
		document
			.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')
			.forEach((meta) => meta.setAttribute('content', chromeColor));

		if (isNativePlatform()) {
			void StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light }).catch(() => {});
			void StatusBar.setBackgroundColor({ color: chromeColor }).catch(() => {});
		}
	}
}

export const themeStore = new ThemeStore();
