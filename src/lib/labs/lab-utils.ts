import type { LabPalette } from './types';

function readVar(styles: CSSStyleDeclaration | null, name: string, fallback: string): string {
	const value = styles?.getPropertyValue(name).trim();
	return value || fallback;
}

export function getThemePalette(): LabPalette {
	if (typeof window === 'undefined' || typeof document === 'undefined') {
		return {
			isDark: false,
			bg: '#edf0ee',
			surface: '#f6f8f7',
			surfaceElevated: '#ffffff',
			surfaceSunken: '#e1e6e4',
			fg: '#0f1518',
			fgSecondary: '#334046',
			fgMuted: '#56646a',
			border: '#c3cecb',
			borderStrong: '#7e8f8c',
			accent: '#c4161c',
			success: '#0f6b45',
			warning: '#7a5208',
			danger: '#b32020',
			info: '#155a78',
			math: '#1f4e8c',
			phys: '#0e6a78',
			chem: '#6a3f86',
			bio: '#1d6b44',
			gs: '#8a4d16',
			geo: '#11625c',
			de: '#a02a26',
			en: '#51407a'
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
		bg: readVar(styles, '--bg', isDark ? '#0b1013' : '#edf0ee'),
		surface: readVar(styles, '--surface', isDark ? '#12191d' : '#f6f8f7'),
		surfaceElevated: readVar(styles, '--surface-elevated', isDark ? '#192227' : '#ffffff'),
		surfaceSunken: readVar(styles, '--surface-sunken', isDark ? '#070b0d' : '#e1e6e4'),
		fg: readVar(styles, '--fg', isDark ? '#edf1ef' : '#0f1518'),
		fgSecondary: readVar(styles, '--fg-secondary', isDark ? '#b5c1c0' : '#334046'),
		fgMuted: readVar(styles, '--fg-muted', isDark ? '#8c9b9b' : '#56646a'),
		border: readVar(styles, '--border', isDark ? '#29353a' : '#c3cecb'),
		borderStrong: readVar(styles, '--border-strong', isDark ? '#4c5d62' : '#7e8f8c'),
		accent: readVar(styles, '--accent', isDark ? '#ff6258' : '#c4161c'),
		success: readVar(styles, '--success', isDark ? '#58c08b' : '#0f6b45'),
		warning: readVar(styles, '--warning', isDark ? '#e4ac4b' : '#7a5208'),
		danger: readVar(styles, '--danger', isDark ? '#f0716c' : '#b32020'),
		info: readVar(styles, '--info', isDark ? '#6baad6' : '#155a78'),
		math: readVar(styles, '--subject-math', isDark ? '#7ba3d1' : '#1f4e8c'),
		phys: readVar(styles, '--subject-phys', isDark ? '#5cb3c4' : '#0e6a78'),
		chem: readVar(styles, '--subject-chem', isDark ? '#b093bf' : '#6a3f86'),
		bio: readVar(styles, '--subject-bio', isDark ? '#6fb58e' : '#1d6b44'),
		gs: readVar(styles, '--subject-gs', isDark ? '#d49b63' : '#8a4d16'),
		geo: readVar(styles, '--subject-geo', isDark ? '#6bb5b0' : '#11625c'),
		de: readVar(styles, '--subject-de', isDark ? '#d97e75' : '#a02a26'),
		en: readVar(styles, '--subject-en', isDark ? '#a794b5' : '#51407a')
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
