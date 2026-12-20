import DOMPurify from 'dompurify';
import type { MermaidBlock } from './renderer';

let mermaidModule: typeof import('mermaid').default | null = null;
let lastTheme: 'light' | 'dark' | null = null;

/**
 * Reads live design tokens from layout.css so Mermaid plates stay in step with
 * the "Der Faden" palette (light & dark). Falls back to the approved palette
 * values when tokens are not available (e.g. first paint before CSS applies).
 */
function token(name: string, fallback: string): string {
	if (typeof document === 'undefined') return fallback;
	const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
	return value || fallback;
}

function getThemeVars(theme: 'light' | 'dark') {
	const isDark = theme === 'dark';
	const surface = token('--surface', isDark ? '#101B18' : '#F1F0E4');
	const elevated = token('--surface-elevated', isDark ? '#15231F' : '#F7F5EB');
	const sunken = token('--surface-sunken', isDark ? '#1C2D29' : '#E7E4D3');
	const fg = token('--fg', isDark ? '#F1ECDF' : '#0E2D2B');
	const fgSecondary = token('--fg-secondary', isDark ? '#C5D1CA' : '#334B46');
	const borderStrong = token('--border-strong', isDark ? '#4A655E' : '#9BAEA5');
	const border = token('--border', isDark ? '#2C443F' : '#C9D2CC');
	const accent = token('--accent-2', isDark ? '#9FC9B8' : '#38665a');
	const accentSoft = token('--accent-soft', isDark ? '#1E332E' : '#D8E2DA');
	const accentFg = token('--accent-fg', isDark ? '#0B1715' : '#F1F0E4');
	const successSoft = token('--success-soft', isDark ? '#173B36' : '#DCE9E2');
	const infoSoft = token('--info-soft', isDark ? '#152B36' : '#DCE8EF');

	return {
		background: surface,
		mainBkg: elevated,
		primaryColor: elevated,
		primaryTextColor: fg,
		primaryBorderColor: borderStrong,
		secondaryColor: accentSoft,
		secondaryTextColor: fg,
		secondaryBorderColor: borderStrong,
		tertiaryColor: sunken,
		tertiaryTextColor: fg,
		tertiaryBorderColor: border,
		textColor: fg,
		titleColor: fg,
		lineColor: accent,
		defaultLinkColor: accent,
		nodeBorder: borderStrong,
		nodeTextColor: fg,
		clusterBkg: surface,
		clusterBorder: borderStrong,
		edgeLabelBackground: surface,
		noteBkgColor: sunken,
		noteTextColor: fg,
		noteBorderColor: accent,
		actorBkg: elevated,
		actorBorder: borderStrong,
		actorTextColor: fg,
		actorLineColor: accent,
		signalColor: accent,
		signalTextColor: fgSecondary,
		labelBoxBkgColor: elevated,
		labelBoxBorderColor: borderStrong,
		labelTextColor: fg,
		loopTextColor: fgSecondary,
		activationBkgColor: accentSoft,
		activationBorderColor: borderStrong,
		sequenceNumberColor: accentFg,
		fontFamily: "'Public Sans Variable', 'Public Sans', ui-sans-serif, sans-serif",
		fontSize: '13px',
		quadrant1Fill: successSoft,
		quadrant2Fill: sunken,
		quadrant3Fill: infoSoft,
		quadrant4Fill: accentSoft,
		quadrantTitleFill: fg,
		quadrantPointFill: accent,
		quadrantPointTextFill: fg
	};
}

export async function renderMermaidBlocks(
	container: HTMLElement,
	blocks: MermaidBlock[],
	theme: 'light' | 'dark'
): Promise<Map<string, string>> {
	const svgMap = new Map<string, string>();
	if (!blocks.length) return svgMap;

	if (!mermaidModule) {
		const mod = await import('mermaid');
		mermaidModule = mod.default;
	}

	if (lastTheme !== theme) {
		mermaidModule.initialize({
			startOnLoad: false,
			securityLevel: 'strict',
			theme: 'base',
			htmlLabels: false,
			themeVariables: getThemeVars(theme),
			themeCSS:
				'.node rect, .node polygon, .node circle, .node ellipse, .cluster rect { rx: 2px; ry: 2px; } .edgeLabel { font-family: "Public Sans Variable", "Public Sans", sans-serif; }',
			flowchart: {
				htmlLabels: false,
				curve: 'basis',
				padding: 10,
				nodeSpacing: 28,
				rankSpacing: 38
			}
		});
		lastTheme = theme;
	}

	for (const block of blocks) {
		const target = container.querySelector(`#${CSS.escape(block.id)}`);
		if (!target) continue;
		try {
			const renderId = `${block.id}-${theme}-${Math.random().toString(36).slice(2, 7)}`;
			const { svg } = await mermaidModule.render(renderId, block.code);
			const safeSvg = DOMPurify.sanitize(svg, {
				USE_PROFILES: { svg: true, svgFilters: true }
			});
			target.innerHTML = safeSvg;
			svgMap.set(block.id, safeSvg);
		} catch {
			target.textContent = 'Diagramm konnte nicht dargestellt werden.';
		}
	}

	return svgMap;
}
