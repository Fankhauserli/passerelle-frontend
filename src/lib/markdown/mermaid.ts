import DOMPurify from 'dompurify';
import type { MermaidBlock } from './renderer';

let mermaidModule: typeof import('mermaid').default | null = null;
let lastTheme: 'light' | 'dark' | null = null;

function getThemeVars(theme: 'light' | 'dark') {
	if (theme === 'dark') {
		return {
			background: '#23262B',
			primaryColor: '#1B1D21',
			primaryTextColor: '#E8E6E1',
			primaryBorderColor: '#434852',
			lineColor: '#8E8A81',
			secondaryColor: '#182430',
			tertiaryColor: '#172B22',
			fontFamily: '"IBM Plex Sans", ui-sans-serif, sans-serif',
			fontSize: '13px',
			noteBkgColor: '#2D2312',
			noteTextColor: '#E8E6E1',
			noteBorderColor: '#E0A84B',
			edgeLabelBackground: '#23262B',
			clusterBkg: '#1B1D21',
			clusterBorder: '#434852',
			quadrant1Fill: '#31191A',
			quadrant2Fill: '#2D2312',
			quadrant3Fill: '#182430',
			quadrant4Fill: '#172B22',
			quadrantTitleFill: '#E8E6E1',
			quadrantPointFill: '#E05A40',
			quadrantPointTextFill: '#E8E6E1'
		};
	}
	return {
		background: '#FAF8F3',
		primaryColor: '#EFECE3',
		primaryTextColor: '#1A1917',
		primaryBorderColor: '#B5AE9E',
		lineColor: '#66625A',
		secondaryColor: '#E1EAF2',
		tertiaryColor: '#E2EFE7',
		fontFamily: '"IBM Plex Sans", ui-sans-serif, sans-serif',
		fontSize: '13px',
		noteBkgColor: '#F5EBD6',
		noteTextColor: '#1A1917',
		noteBorderColor: '#8A5A10',
		edgeLabelBackground: '#FAF8F3',
		clusterBkg: '#EFECE3',
		clusterBorder: '#B5AE9E',
		quadrant1Fill: '#F6E0E0',
		quadrant2Fill: '#F5EBD6',
		quadrant3Fill: '#E1EAF2',
		quadrant4Fill: '#E2EFE7',
		quadrantTitleFill: '#1A1917',
		quadrantPointFill: '#C23B22',
		quadrantPointTextFill: '#1A1917'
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
			flowchart: {
				htmlLabels: false,
				curve: 'basis'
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
