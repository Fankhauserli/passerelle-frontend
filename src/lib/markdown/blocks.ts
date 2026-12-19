import type { ContentBlock, KeyConceptItem, TimelineItem } from '$lib/blocks/types';
import type { StructuredSection } from '$lib/types';

function splitTableRow(line: string): string[] {
	const inner = line.trim().replace(/^\|/, '').replace(/\|$/, '');
	const cells: string[] = [];
	let current = '';
	for (let i = 0; i < inner.length; i++) {
		if (inner[i] === '\\' && inner[i + 1] === '|') {
			current += '|';
			i++;
		} else if (inner[i] === '|') {
			cells.push(current.trim());
			current = '';
		} else {
			current += inner[i];
		}
	}
	cells.push(current.trim());
	return cells;
}

function isTableSeparator(line: string): boolean {
	const t = line.trim();
	return /^\|?[\s:|-]+\|[\s:|-]*$/.test(t) && t.includes('-');
}

function cleanCaption(filename: string, rawCaption?: string): string {
	if (rawCaption && rawCaption.trim()) return rawCaption.trim();
	return filename
		.replace(/\.(png|jpg|jpeg|webp)$/i, '')
		.replace(/^(Grafik|Foto)[_-]/i, '')
		.replace(/_/g, ' ')
		.trim();
}

function splitWorkedSteps(body: string): { prompt?: string; steps: string[] } {
	const lines = body.split('\n');
	const numberedIdx = lines.findIndex((l) => /^\s*(?:\d+[.)]|Schritt\s+\d+)/i.test(l));
	if (numberedIdx >= 0) {
		const prompt = lines.slice(0, numberedIdx).join('\n').trim() || undefined;
		const rest = lines.slice(numberedIdx).join('\n');
		const rawSteps = rest
			.split(/\n(?=\s*(?:\d+[.)]|Schritt\s+\d+))/i)
			.map((s) => s.replace(/^\s*(?:\d+[.)]|Schritt\s+\d+[:.)]?)\s*/i, '').trim())
			.filter(Boolean);
		if (rawSteps.length >= 2) {
			return { prompt, steps: rawSteps };
		}
	}
	const paragraphs = body
		.split(/\n{2,}/)
		.map((p) => p.trim())
		.filter(Boolean);
	if (paragraphs.length >= 2) {
		return { prompt: paragraphs[0], steps: paragraphs.slice(1) };
	}
	return { steps: [body.trim()].filter(Boolean) };
}

function parseTimelineBullet(line: string): TimelineItem | null {
	const stripped = line.replace(/^\s*[-*]\s+/, '').trim();
	// Pattern 1: **1798–1803: Title** — Detail  OR  **1798–1803** – Title: Detail
	const m1 =
		/^\*\*((?:\d{3,4}(?:\s*[–-]\s*\d{2,4})?|\d{1,2}\.\s*Jh\.?|ca\.\s*\d{3,4}))(?::\s*([^*\n]+))?\*\*\s*(?:[—–:-]\s*(.*))?$/i.exec(
			stripped
		);
	if (m1) {
		const period = m1[1].trim();
		const restTitle = (m1[2] || '').trim();
		const restBody = (m1[3] || '').trim();
		if (restTitle) {
			return { period, title: restTitle, detail: restBody };
		}
		const split = /^([^:–—]+?)(?:\s*[:–—]\s*(.*))?$/.exec(restBody);
		return {
			period,
			title: (split?.[1] || period).trim(),
			detail: (split?.[2] || '').trim()
		};
	}
	// Pattern 2: **Epoch Name (1600–1720)**: Detail
	const m2 =
		/^\*\*([^*(]+?)\s*\(((?:\d{3,4}(?:\s*[–-]\s*(?:\d{2,4}|heute|gegenwart))?))\)\*\*\s*(?:[—–:-]\s*(.*))?$/i.exec(
			stripped
		);
	if (m2) {
		return {
			period: m2[2].trim(),
			title: m2[1].trim(),
			detail: (m2[3] || '').trim()
		};
	}
	// Pattern 3: 1789: Französische Revolution — detail
	const m3 = /^(\d{3,4}(?:\s*[–-]\s*\d{2,4})?)\s*[:–—-]\s*(.+)$/.exec(stripped);
	if (m3) {
		const parts = /^([^—–]+?)(?:\s*[—–]\s*(.*))?$/.exec(m3[2]);
		return {
			period: m3[1].trim(),
			title: (parts?.[1] || m3[2]).trim(),
			detail: (parts?.[2] || '').trim()
		};
	}
	return null;
}

function parseConceptBullet(line: string): KeyConceptItem | null {
	const m = /^\s*[-*]\s+\*\*([^*\n]{2,72}?)(?::)?\*\*\s*(?::|—|–|-)?\s*(.+)$/.exec(line);
	if (!m) return null;
	// Require an explicit separator either inside or outside the bold span
	if (!/:\*\*|\*\*\s*(?::|—|–|-)/.test(line)) return null;
	const term = m[1].replace(/:\s*$/, '').trim();
	const description = m[2].trim();
	if (!term || !description || term.length > 64) return null;
	return { term, description };
}

function parseQuoteBlock(lines: string[]): { text: string; attribution?: string } | null {
	const joined = lines.join('\n').trim();
	if (!joined || joined.startsWith('[!') || joined.length < 18 || joined.length > 480) {
		return null;
	}
	const hasGuillemet = /^[«"„]/.test(joined);
	const attrMatch = /\n\s*(?:—|–|-|~)\s*([^\n]{2,80})$/.exec(joined);
	const inlineAttr = /^([«"„].+?[»"“])\s*(?:—|–)\s*([^\n]{2,80})$/s.exec(joined);

	if (inlineAttr) {
		return {
			text: inlineAttr[1].replace(/^[«"„]+|[»"“]+$/g, '').trim(),
			attribution: inlineAttr[2].trim()
		};
	}
	if (attrMatch) {
		const quoteText = joined
			.slice(0, attrMatch.index)
			.trim()
			.replace(/^[«"„]+|[»"“]+$/g, '')
			.trim();
		if (quoteText.length >= 12) {
			return { text: quoteText, attribution: attrMatch[1].trim() };
		}
	}
	if (hasGuillemet && joined.length >= 24) {
		return {
			text: joined.replace(/^[«"„]+|[»"“]+$/g, '').trim()
		};
	}
	return null;
}

function extractFormulaLabel(prevProseLines: string[]): { label?: string; consumedLast: boolean } {
	for (let j = prevProseLines.length - 1; j >= 0; j--) {
		const line = prevProseLines[j].trim();
		if (!line) continue;
		const boldLabel = /^\*\*([^*]{3,68})\*\*\s*:?\s*$/.exec(line);
		if (boldLabel) {
			return { label: boldLabel[1].trim(), consumedLast: j === prevProseLines.length - 1 };
		}
		const headingLabel = /^#{3,4}\s+(.{3,68})$/.exec(line);
		if (headingLabel) {
			return { label: headingLabel[1].trim(), consumedLast: false };
		}
		break;
	}
	return { consumedLast: false };
}

function stripInlineMd(s: string): string {
	return s
		.replace(/\*\*([^*]+)\*\*/g, '$1')
		.replace(/__([^_]+)__/g, '$1')
		.replace(/\*([^*]+)\*/g, '$1')
		.replace(/`([^`]+)`/g, '$1')
		.trim();
}

function looksChronologicalTable(headers: string[], rows: string[][]): boolean {
	if (rows.length < 3 || headers.length < 2) return false;
	const headerLooksDate = /^(zeit|jahr|epoche|periode|datum|phase|zeitraum)/i.test(
		headers[0].trim()
	);
	const datedRows = rows.filter((r) => /\b\d{3,4}\b/.test(r[0] || '')).length;
	return headerLooksDate && datedRows >= Math.max(2, Math.floor(rows.length * 0.6));
}

export function parseSectionBlocks(
	section: StructuredSection,
	figureOffset = 0
): { blocks: ContentBlock[]; figuresUsed: number } {
	// Prefer backend-emitted structured blocks when available (passerelle-backend 0.1.0-pre.4+)
	if (section.blocks && section.blocks.length > 0) {
		let figIdx = figureOffset;
		const normalized = section.blocks.map((b, i) => {
			const id = b.id || `${section.id}-b${i}`;
			if (b.type === 'figure_plate') {
				figIdx++;
				return {
					...b,
					id,
					caption: cleanCaption(b.filename, b.caption),
					figureNumber: b.figureNumber ?? figIdx
				};
			}
			return { ...b, id };
		});
		return { blocks: normalized, figuresUsed: figIdx - figureOffset };
	}

	const raw = (section.body_md || '').trim();
	if (!raw) return { blocks: [], figuresUsed: 0 };

	const lines = raw.split('\n');
	const blocks: ContentBlock[] = [];
	let proseBuf: string[] = [];
	let blockIdx = 0;
	let figIdx = figureOffset;

	const nextId = (prefix: string) => `${section.id}-${prefix}-${++blockIdx}`;

	const flushProse = () => {
		const text = proseBuf.join('\n').trim();
		if (text && !/^[-*_]{3,}$/.test(text)) {
			blocks.push({ type: 'prose', id: nextId('p'), body_md: text });
		}
		proseBuf = [];
	};

	let i = 0;
	while (i < lines.length) {
		const line = lines[i];

		// 1. Fenced code block (mermaid -> typed mermaid block; others -> prose)
		const fenceMatch = /^```(\w*)/.exec(line.trim());
		if (fenceMatch) {
			const lang = fenceMatch[1].toLowerCase();
			const codeLines: string[] = [];
			i++;
			while (i < lines.length && !/^```/.test(lines[i].trim())) {
				codeLines.push(lines[i]);
				i++;
			}
			if (i < lines.length) i++; // skip closing fence
			if (lang === 'mermaid') {
				flushProse();
				blocks.push({
					type: 'mermaid',
					id: `passerelle-mermaid-${section.id}-${blockIdx + 1}`,
					code: codeLines.join('\n').trim()
				});
			} else {
				proseBuf.push(`\`\`\`${lang}`, ...codeLines, '```');
			}
			continue;
		}

		// 2. Display math block $$...$$ -> formula_plaque
		if (line.trim().startsWith('$$')) {
			const mathLines: string[] = [];
			const trimmed = line.trim();
			if (trimmed.length > 4 && trimmed.endsWith('$$')) {
				mathLines.push(trimmed.slice(2, -2).trim());
				i++;
			} else {
				const firstRest = trimmed.slice(2).trim();
				if (firstRest) mathLines.push(firstRest);
				i++;
				while (i < lines.length) {
					if (lines[i].trim().endsWith('$$')) {
						const lastPart = lines[i].trim().slice(0, -2).trim();
						if (lastPart) mathLines.push(lastPart);
						i++;
						break;
					}
					mathLines.push(lines[i]);
					i++;
				}
			}
			const tex = mathLines.join('\n').trim();
			if (tex) {
				const { label, consumedLast } = extractFormulaLabel(proseBuf);
				if (consumedLast) proseBuf.pop();
				flushProse();
				blocks.push({ type: 'formula_plaque', id: nextId('fx'), label, tex });
			}
			continue;
		}

		// 3. Standalone image embed ![[file.png|caption]] -> figure_plate
		const figMatch =
			/^\s*!\[\[([A-Za-z0-9._-]+\.(?:png|jpg|jpeg|webp))(?:\|([^\]]*))?\]\]\s*$/i.exec(line);
		if (figMatch) {
			flushProse();
			figIdx++;
			blocks.push({
				type: 'figure_plate',
				id: nextId('fig'),
				filename: figMatch[1].trim(),
				caption: cleanCaption(figMatch[1].trim(), figMatch[2]),
				figureNumber: figIdx
			});
			i++;
			continue;
		}

		// 4. Callout or literary pull-quote (> ...)
		if (/^>\s?/.test(line)) {
			const calloutMatch = /^>\s*\[!([a-zA-Z]+)\]([+-])?(?:[ \t]+(.*))?$/.exec(line);
			const quoteLines: string[] = [];
			if (calloutMatch) {
				const kind = calloutMatch[1].toLowerCase();
				const collapsible = calloutMatch[2] === '-';
				const title = (calloutMatch[3] || '').trim();
				i++;
				while (i < lines.length && /^>/.test(lines[i])) {
					quoteLines.push(lines[i].replace(/^>\s?/, ''));
					i++;
				}
				const body_md = quoteLines.join('\n').trim();
				flushProse();
				if (kind === 'warning') {
					blocks.push({
						type: 'exam_trap',
						id: nextId('trap'),
						title: title || 'Prüfungsfalle',
						body_md
					});
				} else if (kind === 'example') {
					const { prompt, steps } = splitWorkedSteps(body_md);
					blocks.push({
						type: 'worked_example',
						id: nextId('ex'),
						title: title || 'Musterbeispiel',
						prompt_md: prompt,
						steps
					});
				} else {
					blocks.push({
						type: 'callout',
						id: nextId('co'),
						kind,
						title: title || kind.toUpperCase(),
						body_md,
						collapsible
					});
				}
				continue;
			} else {
				while (i < lines.length && /^>/.test(lines[i])) {
					quoteLines.push(lines[i].replace(/^>\s?/, ''));
					i++;
				}
				const parsedQuote = parseQuoteBlock(quoteLines);
				if (parsedQuote) {
					flushProse();
					blocks.push({
						type: 'quote',
						id: nextId('q'),
						text: parsedQuote.text,
						attribution: parsedQuote.attribution
					});
				} else {
					proseBuf.push(...quoteLines.map((l) => `> ${l}`));
				}
				continue;
			}
		}

		// 5. GFM Table -> comparison_table OR timeline (if chronological!)
		if (line.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
			const headers = splitTableRow(line);
			const rows: string[][] = [];
			i += 2;
			while (i < lines.length && lines[i].includes('|') && lines[i].trim() !== '') {
				rows.push(splitTableRow(lines[i]));
				i++;
			}
			if (headers.length >= 2 && rows.length >= 1) {
				flushProse();
				if (looksChronologicalTable(headers, rows)) {
					const items: TimelineItem[] = rows.map((r) => ({
						period: stripInlineMd(r[0] || ''),
						title: stripInlineMd(r[1] || r[0] || ''),
						detail: r.slice(2).filter(Boolean).join(' · ')
					}));
					blocks.push({
						type: 'timeline',
						id: nextId('tl'),
						items
					});
				} else {
					blocks.push({
						type: 'comparison_table',
						id: nextId('tbl'),
						headers,
						rows
					});
				}
				continue;
			}
		}

		// 6. Bullet list -> timeline (>= 3 dated items) OR concept_grid (>= 3 **Term:** items)
		if (/^\s*[-*]\s+/.test(line)) {
			const listLines: string[] = [];
			let j = i;
			while (j < lines.length && /^\s*[-*]\s+/.test(lines[j])) {
				listLines.push(lines[j]);
				j++;
			}
			if (listLines.length >= 3) {
				const tlItems = listLines
					.map(parseTimelineBullet)
					.filter((x): x is TimelineItem => x !== null);
				if (tlItems.length >= Math.max(3, Math.floor(listLines.length * 0.75))) {
					flushProse();
					blocks.push({ type: 'timeline', id: nextId('tl'), items: tlItems });
					i = j;
					continue;
				}
				const conceptItems = listLines
					.map(parseConceptBullet)
					.filter((x): x is KeyConceptItem => x !== null);
				if (
					conceptItems.length >= 3 &&
					conceptItems.length === listLines.length &&
					!listLines.some((l) => /^\s*[-*]\s+\[[ xX]\]/.test(l))
				) {
					flushProse();
					blocks.push({ type: 'concept_grid', id: nextId('cg'), items: conceptItems });
					i = j;
					continue;
				}
			}
			proseBuf.push(...listLines);
			i = j;
			continue;
		}

		proseBuf.push(line);
		i++;
	}

	flushProse();
	return { blocks, figuresUsed: figIdx - figureOffset };
}
