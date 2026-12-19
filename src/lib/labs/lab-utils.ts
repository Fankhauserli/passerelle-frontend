import type { LabPalette } from './types';

function readVar(styles: CSSStyleDeclaration | null, name: string, fallback: string): string {
	const value = styles?.getPropertyValue(name).trim();
	return value || fallback;
}

export function getThemePalette(): LabPalette {
	if (typeof window === 'undefined' || typeof document === 'undefined') {
		return {
			isDark: false,
			bg: '#f6f3ec',
			surface: '#efece3',
			surfaceElevated: '#faf8f3',
			surfaceSunken: '#e7e2d6',
			fg: '#1a1917',
			fgSecondary: '#47443e',
			fgMuted: '#66625a',
			border: '#d6d0c4',
			borderStrong: '#b5ae9e',
			accent: '#c23b22',
			success: '#236b48',
			warning: '#8a5a10',
			danger: '#a62626',
			info: '#26537a',
			math: '#2e527d',
			phys: '#1e6b7b',
			chem: '#6b4c7a',
			bio: '#2f6e4e',
			gs: '#8f5a2b',
			geo: '#2e6966',
			de: '#9e3b33',
			en: '#5e4d6b'
		};
	}

	const root = document.documentElement;
	const attr = root.getAttribute('data-theme');
	const isDark =
		attr === 'dark' ||
		(attr !== 'light' && window.matchMedia?.('(prefers-color-scheme: dark)').matches === true);
	const styles = getComputedStyle(root);

	return {
		isDark,
		bg: readVar(styles, '--bg', isDark ? '#131416' : '#f6f3ec'),
		surface: readVar(styles, '--surface', isDark ? '#1b1d21' : '#efece3'),
		surfaceElevated: readVar(styles, '--surface-elevated', isDark ? '#23262b' : '#faf8f3'),
		surfaceSunken: readVar(styles, '--surface-sunken', isDark ? '#0f1012' : '#e7e2d6'),
		fg: readVar(styles, '--fg', isDark ? '#e8e6e1' : '#1a1917'),
		fgSecondary: readVar(styles, '--fg-secondary', isDark ? '#b5b1a8' : '#47443e'),
		fgMuted: readVar(styles, '--fg-muted', isDark ? '#8e8a81' : '#66625a'),
		border: readVar(styles, '--border', isDark ? '#2e3138' : '#d6d0c4'),
		borderStrong: readVar(styles, '--border-strong', isDark ? '#434852' : '#b5ae9e'),
		accent: readVar(styles, '--accent', isDark ? '#e05a40' : '#c23b22'),
		success: readVar(styles, '--success', isDark ? '#52b788' : '#236b48'),
		warning: readVar(styles, '--warning', isDark ? '#e0a84b' : '#8a5a10'),
		danger: readVar(styles, '--danger', isDark ? '#e86b6b' : '#a62626'),
		info: readVar(styles, '--info', isDark ? '#6fa3d4' : '#26537a'),
		math: readVar(styles, '--subject-math', isDark ? '#7ba3d1' : '#2e527d'),
		phys: readVar(styles, '--subject-phys', isDark ? '#5cb3c4' : '#1e6b7b'),
		chem: readVar(styles, '--subject-chem', isDark ? '#b093bf' : '#6b4c7a'),
		bio: readVar(styles, '--subject-bio', isDark ? '#6fb58e' : '#2f6e4e'),
		gs: readVar(styles, '--subject-gs', isDark ? '#d49b63' : '#8f5a2b'),
		geo: readVar(styles, '--subject-geo', isDark ? '#6bb5b0' : '#2e6966'),
		de: readVar(styles, '--subject-de', isDark ? '#d97e75' : '#9e3b33'),
		en: readVar(styles, '--subject-en', isDark ? '#a794b5' : '#5e4d6b')
	};
}

let cachedWebGL: boolean | null = null;

export function detectWebGLSupport(): boolean {
	if (typeof window === 'undefined' || typeof document === 'undefined') return false;
	if (cachedWebGL !== null) return cachedWebGL;
	try {
		const canvas = document.createElement('canvas');
		const gl =
			canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
			canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) ||
			canvas.getContext('experimental-webgl');
		if (!gl) {
			cachedWebGL = false;
			return false;
		}
		const ext = (gl as WebGLRenderingContext).getExtension?.('WEBGL_lose_context');
		ext?.loseContext?.();
		cachedWebGL = true;
		return true;
	} catch {
		cachedWebGL = false;
		return false;
	}
}

export function prefersReducedMotion(): boolean {
	if (typeof window === 'undefined') return false;
	return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

export function observeThemeChange(callback: (palette: LabPalette) => void): () => void {
	if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') {
		return () => {};
	}
	const mo = new MutationObserver(() => callback(getThemePalette()));
	mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
	return () => mo.disconnect();
}

export function fmt(val: number, digits = 2): string {
	if (!Number.isFinite(val)) return '—';
	const cleaned = Math.abs(val) < 1e-9 ? 0 : val;
	return cleaned.toFixed(digits);
}

export function clamp(val: number, min: number, max: number): number {
	return Math.max(min, Math.min(max, val));
}

export function setupHiDPICanvas(
	canvas: HTMLCanvasElement,
	width: number,
	height: number
): CanvasRenderingContext2D | null {
	const dpr = Math.min(window.devicePixelRatio || 1, 2);
	const w = Math.max(1, Math.floor(width));
	const h = Math.max(1, Math.floor(height));
	canvas.width = Math.floor(w * dpr);
	canvas.height = Math.floor(h * dpr);
	canvas.style.width = `${w}px`;
	canvas.style.height = `${h}px`;
	const ctx = canvas.getContext('2d');
	if (!ctx) return null;
	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	return ctx;
}
