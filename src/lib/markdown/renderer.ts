import katex from 'katex';
import { Marked } from 'marked';
import DOMPurify from 'dompurify';
import { tokenizeMath, type MathToken } from './math-tokenizer';
import {
	CALLOUT_META,
	escapeHtml,
	extractCallouts,
	replaceDataviewBlocks,
	slugifyHeading,
	stripFrontmatter,
	transformObsidianInline
} from './obsidian';

export interface MermaidBlock {
	id: string;
	code: string;
}

export interface RenderOptions {
	mediaBaseUrl?: string;
	collapseSolutions?: boolean;
	isProbetest?: boolean;
	inline?: boolean;
	/** Prefix for generated Mermaid placeholder IDs (unique per rendered instance). */
	mermaidIdPrefix?: string;
}

export interface RenderedMarkdown {
	html: string;
	mermaidBlocks: MermaidBlock[];
	mathErrors: string[];
}

/**
 * Attributes whose values are not URLs but would otherwise be stripped by the
 * strict `ALLOWED_URI_REGEXP` sanitizer policy (e.g. `type="checkbox"`).
 */
export const MARKDOWN_URI_SAFE_ATTRS = [
	'type',
	'checked',
	'disabled',
	'loading',
	'aria-label'
] as const;

function decodeLabelEntities(input: string): string {
	return input
		.replace(/&#x([0-9a-f]+);/gi, (_m, hex: string) => {
			const code = Number.parseInt(hex, 16);
			return Number.isFinite(code) && code > 0 && code <= 0x10ffff
				? String.fromCodePoint(code)
				: '';
		})
		.replace(/&#(\d+);/g, (_m, dec: string) => {
			const code = Number.parseInt(dec, 10);
			return Number.isFinite(code) && code > 0 && code <= 0x10ffff
				? String.fromCodePoint(code)
				: '';
		})
		.replace(/&nbsp;/g, ' ')
		.replace(/&quot;/g, '"')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&amp;/g, '&');
}

/** Derives a short, readable accessible label from a rendered task item. */
function taskItemLabel(renderedHtml: string): string {
	const text = decodeLabelEntities(
		renderedHtml
			.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
			.replace(/<[^>]*>/g, ' ')
			.replace(/PASSERELLEMATH\d+END/g, 'Formel')
	)
		.replace(/\s+/g, ' ')
		.trim();
	if (!text) return 'Aufgabe';
	return text.length > 200 ? `${text.slice(0, 199).trimEnd()}…` : text;
}

/**
 * Renders a real, disabled checkbox for GFM task-list items. Marked only emits
 * `<input disabled type="checkbox">` without a class on the list item; the
 * strict sanitizer also used to drop the non-URI `type` attribute, which turned
 * every task item into an unnamed text input. Emitting explicit classes and an
 * aria-label (escaped) keeps the list accessible and styles it correctly.
 */
function renderTaskCheckbox(checked: boolean, label: string): string {
	return `<input type="checkbox" disabled${checked ? ' checked' : ''} aria-label="${escapeHtml(label)}">`;
}

function createMarkedInstance(mermaidBlocks: MermaidBlock[], mermaidIdPrefix: string): Marked {
	const instance = new Marked({
		gfm: true,
		breaks: false
	});

	instance.use({
		renderer: {
			code({ text, lang }) {
				const normalizedLang = (lang || '').trim().toLowerCase();
				if (normalizedLang === 'mermaid') {
					const idx = mermaidBlocks.length;
					const id = `${mermaidIdPrefix}${idx}`;
					mermaidBlocks.push({ id, code: text });
					return `<div class="mermaid-plate" data-mermaid-id="${id}"><div class="mermaid-head"><span>MERMAID · DIAGRAMM</span></div><div class="mermaid-body" id="${id}"><span class="font-data text-xs text-fg-muted">Diagramm wird gerendert…</span></div><div class="mermaid-caption"><span>Schematische Darstellung</span><button type="button" class="mermaid-zoom-btn" data-mermaid-zoom="${id}">Vergrössern</button></div></div>`;
				}
				return `<pre><code class="language-${escapeHtml(normalizedLang)}">${escapeHtml(text)}</code></pre>`;
			},
			heading({ text, depth, tokens }) {
				const rendered = this.parser.parseInline(tokens);
				const id = slugifyHeading(text.replace(/<[^>]+>/g, ''));
				return `<h${depth} id="${escapeHtml(id)}">${rendered}</h${depth}>\n`;
			},
			table(token) {
				const headerCells = token.header
					.map((cell) => `<th>${this.parser.parseInline(cell.tokens)}</th>`)
					.join('');
				const bodyRows = token.rows
					.map(
						(row) =>
							`<tr>${row.map((cell) => `<td>${this.parser.parseInline(cell.tokens)}</td>`).join('')}</tr>`
					)
					.join('');
				return `<div class="table-scroll"><table><thead><tr>${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table></div>\n`;
			},
			list(token) {
				const ordered = token.ordered;
				const startAttr = ordered && token.start !== 1 ? ` start="${token.start}"` : '';
				const hasTasks = token.items.some((item) => item.task);
				const classAttr = hasTasks ? ' class="contains-task-list"' : '';
				const body = token.items.map((item) => this.listitem(item)).join('');
				const tag = ordered ? 'ol' : 'ul';
				return `<${tag}${startAttr}${classAttr}>\n${body}</${tag}>\n`;
			},
			listitem(item) {
				if (!item.task) {
					return `<li>${this.parser.parse(item.tokens, !!item.loose)}</li>\n`;
				}
				const inner = this.parser.parse(item.tokens, !!item.loose);
				const checkbox = renderTaskCheckbox(!!item.checked, taskItemLabel(inner));
				let body: string;
				if (item.loose) {
					// Keep the checkbox inside the first paragraph of a loose task item.
					body = /^\s*<p>/i.test(inner)
						? inner.replace(/^(\s*<p>)/i, `$1${checkbox} `)
						: `${checkbox} ${inner}`;
				} else {
					body = `${checkbox} ${inner}`;
				}
				return `<li class="task-list-item">${body}</li>\n`;
			}
		}
	});

	return instance;
}

/**
 * Repairs malformed punctuation emphasis produced by Obsidian/backend prose
 * (e.g. `Der Text**,** den ...` or `**darauf****,**`). CommonMark cannot parse
 * emphasis delimiters that wrap only punctuation, leaving raw asterisks visible.
 * Code spans and fenced blocks are left untouched; math has already been
 * tokenized and is unaffected.
 */
export function normalizeMalformedEmphasis(source: string): string {
	const parts = source.split(/(```[\s\S]*?```|`[^`\n]+`)/g);
	return parts
		.map((segment, index) => {
			if (index % 2 === 1) return segment;
			return (
				segment
					.replace(/\*\*([,.;:!?])\*\*/g, '$1')
					.replace(/(^|[^*])\*([,.;:!?])\*(?!\*)/g, '$1$2')
					// Closing triple-asterisk typo after hyphenated bolditalic syllables
					// (`***Som**-mer***` → `***Som**-mer*`) leaves a literal `**` otherwise.
					.replace(/\*\*\*([^*\n]+)\*\*(-[^*\n]+)\*\*\*/g, '***$1**$2*')
					// Italic spans that contain bold fragments (e.g. `*beim **L**esen, ...*`)
					// confuse asterisk flanking in CommonMark; underscore delimiters parse cleanly.
					.replace(
						/(^|[^\p{L}\p{N}*])\*((?:[^*\n]|\*\*[^*\n]+\*\*)+)\*(?![\p{L}\p{N}*])/gu,
						(match, prefix: string, inner: string) =>
							inner.includes('**') ? `${prefix}_${inner}_` : match
					)
			);
		})
		.join('');
}

function renderLatexToken(token: MathToken, mathErrors: string[]): string {
	try {
		const rendered = katex.renderToString(token.tex, {
			displayMode: token.display,
			throwOnError: true,
			strict: 'ignore',
			trust: false,
			output: 'htmlAndMathml'
		});
		return token.display
			? `<div class="math-block-plate" data-tex="${escapeHtml(token.tex)}"><button type="button" class="math-copy-btn" data-copy-tex="${escapeHtml(token.tex)}" aria-label="LaTeX kopieren">LaTeX</button>${rendered}</div>`
			: `<span class="math-inline">${rendered}</span>`;
	} catch {
		mathErrors.push(token.tex.slice(0, 80));
		try {
			const fallback = katex.renderToString(token.tex, {
				displayMode: token.display,
				throwOnError: false,
				strict: 'ignore',
				trust: false,
				output: 'htmlAndMathml'
			});
			return token.display
				? `<div class="math-block-plate">${fallback}</div>`
				: `<span class="math-inline">${fallback}</span>`;
		} catch {
			// Never inject raw TeX: escape it before embedding in the HTML pipeline.
			const safe = escapeHtml(String(token.tex ?? ''));
			return token.display
				? `<div class="math-block-plate"><code class="math-fallback">${safe}</code></div>`
				: `<span class="math-inline"><code class="math-fallback">${safe}</code></span>`;
		}
	}
}

function renderChunk(
	raw: string,
	marked: Marked,
	tokens: MathToken[],
	options: RenderOptions,
	depth = 0
): string {
	if (depth > 4) return escapeHtml(raw);
	const normalized = normalizeMalformedEmphasis(raw);
	const { markdown: withoutCallouts, callouts } = extractCallouts(normalized);
	const withInline = transformObsidianInline(withoutCallouts, options.mediaBaseUrl ?? '');
	let html = marked.parse(withInline) as string;

	for (const c of callouts) {
		const innerHtml = renderChunk(c.bodyMarkdown, marked, tokens, options, depth + 1);
		const titleWithInline = transformObsidianInline(c.title, options.mediaBaseUrl ?? '');
		const titleHtml = marked.parseInline(titleWithInline) as string;
		const badge = CALLOUT_META[c.type].badge;
		const forceClosed = options.collapseSolutions && c.type === 'success' ? true : false;
		const isCollapsible = c.collapsible || (options.isProbetest && c.type === 'success');
		const openAttr = isCollapsible && !forceClosed && c.defaultOpen ? ' open' : '';

		const calloutHtml = isCollapsible
			? `<details class="obsidian-callout callout-${c.type}"${openAttr}><summary class="obsidian-callout-header"><span class="obsidian-callout-badge" aria-hidden="true">${escapeHtml(badge)}</span><span>${titleHtml}</span></summary><div class="obsidian-callout-body">${innerHtml}</div></details>`
			: `<aside class="obsidian-callout callout-${c.type}" role="note"><div class="obsidian-callout-header"><span class="obsidian-callout-badge" aria-hidden="true">${escapeHtml(badge)}</span><span>${titleHtml}</span></div><div class="obsidian-callout-body">${innerHtml}</div></aside>`;

		html = html.replace(`<p>${c.id}</p>`, calloutHtml).replace(c.id, calloutHtml);
	}

	return html;
}

/**
 * Safely renders a short inline text fragment (e.g. chapter outline headings)
 * containing optional `$...$` math. Plain text is HTML-escaped, KaTeX runs with
 * `trust: false`, and display delimiters are flattened to inline output so no
 * block wrappers can break compact layouts.
 */
export function renderInlineMathText(source: string, mathErrors?: string[]): string {
	const errors: string[] = mathErrors ?? [];
	const { markdown, tokens } = tokenizeMath(source ?? '');
	let html = escapeHtml(markdown);
	for (const token of tokens) {
		const rendered = renderLatexToken({ ...token, display: false }, errors);
		html = html.split(token.id).join(rendered);
	}
	return html;
}

/**
 * Full safe academic Markdown pipeline:
 * 1. Strip frontmatter & neutralize dataview blocks.
 * 2. Tokenize ALL $$...$$ and $...$ math BEFORE Markdown parsing.
 * 3. Extract Obsidian callouts (recursively supporting nested callouts).
 * 4. Transform wikilinks (`\|` unescaped!) and media embeds (`![[...]]`).
 * 5. Parse with Marked (GFM, Mermaid placeholders, scrollable tables).
 * 6. Sanitize HTML with DOMPurify (strict allowlist; no scripts/on* handlers).
 * 7. Restore KaTeX-rendered math (`trust: false`).
 */
export function renderAcademicMarkdown(
	rawMarkdown: string,
	options: RenderOptions = {}
): RenderedMarkdown {
	const mermaidBlocks: MermaidBlock[] = [];
	const mathErrors: string[] = [];

	const cleaned = replaceDataviewBlocks(stripFrontmatter(rawMarkdown));
	const { markdown: mathSafe, tokens } = tokenizeMath(cleaned);
	const marked = createMarkedInstance(
		mermaidBlocks,
		options.mermaidIdPrefix || 'passerelle-mermaid-'
	);

	let html: string;
	if (options.inline) {
		const withInline = transformObsidianInline(
			normalizeMalformedEmphasis(mathSafe),
			options.mediaBaseUrl ?? ''
		);
		html = marked.parseInline(withInline) as string;
	} else {
		html = renderChunk(mathSafe, marked, tokens, options, 0);
	}

	// Sanitize BEFORE inserting KaTeX MathML/HTML (KaTeX has trust: false)
	if (typeof window !== 'undefined' && DOMPurify?.sanitize) {
		html = DOMPurify.sanitize(html, {
			ADD_TAGS: ['details', 'summary', 'figure', 'figcaption', 'aside', 'button', 'input'],
			ADD_ATTR: [
				'open',
				'data-mermaid-id',
				'data-mermaid-zoom',
				'data-lightbox-src',
				'data-lightbox-title',
				'data-audio-slug',
				'data-audio-file',
				'data-audio-title',
				'type',
				'checked',
				'disabled',
				'loading',
				'aria-label',
				'aria-hidden',
				'role'
			],
			ADD_URI_SAFE_ATTR: [...MARKDOWN_URI_SAFE_ATTRS],
			ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto):|\/|#)/i
		});
	}

	// Restore math tokens using safe KaTeX output (trust: false)
	for (const token of tokens) {
		const rendered = renderLatexToken(token, mathErrors);
		html = html.split(token.id).join(rendered);
	}

	return { html, mermaidBlocks, mathErrors };
}
