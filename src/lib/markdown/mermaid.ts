import DOMPurify from 'dompurify';
import type { MermaidBlock } from './renderer';

let mermaidModule: typeof import('mermaid').default | null = null;
let lastTheme: 'light' | 'dark' | null = null;

function getThemeVars(theme: 'light' | 'dark') {
	if (theme === 'dark') {
		return {
			background: '#192227',
			primaryColor: '#12191D',
			primaryTextColor: '#EDF1EF',
			primaryBorderColor: '#4C5D62',
			lineColor: '#8C9B9B',
			secondaryColor: '#12242F',
			tertiaryColor: '#122A20',
			fontFamily: '"Public Sans", ui-sans-serif, sans-serif',
			fontSize: '13px',
			noteBkgColor: '#2B2110',
			noteTextColor: '#EDF1EF',
			noteBorderColor: '#E4AC4B',
			edgeLabelBackground: '#192227',
			clusterBkg: '#12191D',
			clusterBorder: '#4C5D62',
			quadrant1Fill: '#311617',
			quadrant2Fill: '#2B2110',
			quadrant3Fill: '#12242F',
			quadrant4Fill: '#122A20',
			quadrantTitleFill: '#EDF1EF',
			quadrantPointFill: '#FF6258',
			quadrantPointTextFill: '#EDF1EF'
		};
	}
	return {
		background: '#FFFFFF',
		primaryColor: '#F6F8F7',
		primaryTextColor: '#0F1518',
		primaryBorderColor: '#7E8F8C',
		lineColor: '#56646A',
		secondaryColor: '#DDEBF2',
		tertiaryColor: '#DCEEE4',
		fontFamily: '"Public Sans", ui-sans-serif, sans-serif',
		fontSize: '13px',
		noteBkgColor: '#F4E9CF',
		noteTextColor: '#0F1518',
		noteBorderColor: '#7A5208',
		edgeLabelBackground: '#FFFFFF',
		clusterBkg: '#F6F8F7',
		clusterBorder: '#7E8F8C',
		quadrant1Fill: '#F8DFDF',
		quadrant2Fill: '#F4E9CF',
		quadrant3Fill: '#DDEBF2',
		quadrant4Fill: '#DCEEE4',
		quadrantTitleFill: '#0F1518',
		quadrantPointFill: '#C4161C',
		quadrantPointTextFill: '#0F1518'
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
