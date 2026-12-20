import type { LabPalette } from './types';

function readVar(styles: CSSStyleDeclaration | null, name: string, fallback: string): string {
	const value = styles?.getPropertyValue(name).trim();
	return value || fallback;
}

export function getThemePalette(): LabPalette {
	if (typeof window === 'undefined' || typeof document === 'undefined') {
		return {
			isDark: false,
			bg: '#e5ece7',
			surface: '#f1f0e4',
			surfaceElevated: '#f7f5eb',
			surfaceSunken: '#e7e4d3',
			fg: '#0e2d2b',
			fgSecondary: '#334b46',
			fgMuted: '#56675f',
			border: '#c9d2cc',
			borderStrong: '#9baea5',
			accent: '#0e2d2b',
			success: '#2f6f55',
			warning: '#33645a',
			danger: '#3b5a6b',
			info: '#2f5b7a',
			math: '#1f4e6b',
			phys: '#2e6b75',
			chem: '#4e5d7a',
			bio: '#2f6f55',
			gs: '#6b6055',
			geo: '#356b62',
			de: '#5a4b6b',
			en: '#3e5a6e'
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
		bg: readVar(styles, '--bg', isDark ? '#08110f' : '#e5ece7'),
		surface: readVar(styles, '--surface', isDark ? '#101b18' : '#f1f0e4'),
		surfaceElevated: readVar(styles, '--surface-elevated', isDark ? '#15231f' : '#f7f5eb'),
		surfaceSunken: readVar(styles, '--surface-sunken', isDark ? '#1c2d29' : '#e7e4d3'),
		fg: readVar(styles, '--fg', isDark ? '#f1ecdf' : '#0e2d2b'),
		fgSecondary: readVar(styles, '--fg-secondary', isDark ? '#c5d1ca' : '#334b46'),
		fgMuted: readVar(styles, '--fg-muted', isDark ? '#9bafa6' : '#56675f'),
		border: readVar(styles, '--border', isDark ? '#2c443f' : '#c9d2cc'),
		borderStrong: readVar(styles, '--border-strong', isDark ? '#4a655e' : '#9baea5'),
		accent: readVar(styles, '--accent', isDark ? '#f1ecdf' : '#0e2d2b'),
		success: readVar(styles, '--success', isDark ? '#8fd0b2' : '#2f6f55'),
		warning: readVar(styles, '--warning', isDark ? '#9fc9b8' : '#33645a'),
		danger: readVar(styles, '--danger', isDark ? '#a8c7d8' : '#3b5a6b'),
		info: readVar(styles, '--info', isDark ? '#9cc2da' : '#2f5b7a'),
		math: readVar(styles, '--subject-math', isDark ? '#8fb8d8' : '#1f4e6b'),
		phys: readVar(styles, '--subject-phys', isDark ? '#8ed0d8' : '#2e6b75'),
		chem: readVar(styles, '--subject-chem', isDark ? '#a9b6da' : '#4e5d7a'),
		bio: readVar(styles, '--subject-bio', isDark ? '#8fd0b2' : '#2f6f55'),
		gs: readVar(styles, '--subject-gs', isDark ? '#cdbfae' : '#6b6055'),
		geo: readVar(styles, '--subject-geo', isDark ? '#8fcfc4' : '#356b62'),
		de: readVar(styles, '--subject-de', isDark ? '#b9a9d0' : '#5a4b6b'),
		en: readVar(styles, '--subject-en', isDark ? '#a5bed8' : '#3e5a6e')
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
