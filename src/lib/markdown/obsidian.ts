import { cleanPodcastTitle, cleanWikilinkLabel } from '$lib/domain/format';

export type CalloutType =
	| 'question'
	| 'success'
	| 'tip'
	| 'example'
	| 'info'
	| 'abstract'
	| 'warning'
	| 'note'
	| 'important'
	| 'danger';

export const CALLOUT_META: Record<CalloutType, { badge: string; defaultTitle: string }> = {
	question: { badge: '?', defaultTitle: 'Übung' },
	success: { badge: '✓', defaultTitle: 'Lösung' },
	tip: { badge: 'T', defaultTitle: 'Tipp' },
	example: { badge: 'B', defaultTitle: 'Beispiel' },
	info: { badge: 'i', defaultTitle: 'Hinweis' },
	abstract: { badge: 'Ü', defaultTitle: 'Überblick' },
	warning: { badge: '!', defaultTitle: 'Prüfungsfalle' },
	note: { badge: 'N', defaultTitle: 'Notiz' },
	important: { badge: '!', defaultTitle: 'Wichtig' },
	danger: { badge: '×', defaultTitle: 'Achtung' }
};

export function normalizeCalloutType(raw: string): CalloutType {
	const key = raw.toLowerCase();
	if (key in CALLOUT_META) return key as CalloutType;
	if (key === 'summary' || key === 'tldr') return 'abstract';
	if (key === 'hint') return 'tip';
	if (key === 'caution' || key === 'attention') return 'warning';
	if (key === 'error' || key === 'failure') return 'danger';
	if (key === 'check' || key === 'done') return 'success';
	if (key === 'help' || key === 'faq') return 'question';
	return 'note';
}

export function slugifyHeading(text: string): string {
	return text
		.toLowerCase()
		.replace(/ä/g, 'ae')
		.replace(/ö/g, 'oe')
		.replace(/ü/g, 'ue')
		.replace(/ß/g, 'ss')
		.replace(/[^a-z0-9\s-]/g, '')
		.trim()
		.replace(/\s+/g, '-')
		.slice(0, 80);
}

const MOC_SUBJECT_ROUTES: Record<string, string> = {
	mathematik: '/faecher/mathematik',
	physik: '/faecher/physik',
	chemie: '/faecher/chemie',
	biologie: '/faecher/biologie',
	geschichte: '/faecher/geschichte',
	geografie: '/faecher/geografie',
	deutsch: '/faecher/deutsch',
	englisch: '/faecher/englisch'
};

/**
 * Resolves an Obsidian wikilink target to an internal app route.
 * Never returns external or javascript: URLs.
 */
export function resolveWikilinkHref(rawTarget: string): string {
	const cleaned = rawTarget.replace(/\\\|/g, '|').split('#')[0].trim();
	const slug = (cleaned.replace(/\.md$/i, '').split('/').pop() ?? cleaned).replace(/\.mp3$/i, '');

	if (/^EP\d{2}/i.test(slug)) {
		return `/podcasts/${encodeURIComponent(slug)}`;
	}
	if (/^\d{2}_Probetest_/i.test(slug)) {
		return `/probetests/${encodeURIComponent(slug)}`;
	}
	if (slug === '00_MOC_Probetests') return '/probetests';
	if (slug === '00_MOC_Podcasts') return '/podcasts';
	if (slug === '00_MOC_Grafiken_und_Infografiken') return '/werkzeuge?tab=grafiken';
	if (/^00_MOC_/i.test(slug)) {
		const subjectSlug = slug.replace(/^00_MOC_/i, '').toLowerCase();
		return MOC_SUBJECT_ROUTES[subjectSlug] ?? '/faecher';
	}
	if (slug === '03_Zeitplan_Passerelle_2027') return '/zeitplan';
	if (slug === '00_HOME_Passerelle_2027') return '/';
	if (slug === '04_Vernetzung_Interdisziplinaer') return '/faecher';
	if (slug === '01_Pruefungsreglement_und_Strategie') return '/probetests';
	if (slug === '02_GIBB_TALS_Gap_Analyse') return '/faecher';
	if (slug === 'Template_Lektuere_Buchnotiz') return '/werkzeuge?tab=lektuere';
	if (slug === 'Template_Fehlerprotokoll') return '/werkzeuge?tab=fehler';
	if (slug === 'Template_Wochenreview') return '/werkzeuge?tab=review';

	return `/kapitel/${encodeURIComponent(slug)}`;
}

/**
 * Escapes HTML special characters for safe embedding in attribute strings or text nodes.
 */
export function escapeHtml(str: string): string {
	return str
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

/**
 * Transforms Obsidian media embeds `![[file.png]]` / `![[EP01_*.mp3]]` and
 * wikilinks `[[target|alias]]` / `[[target\|alias]]` (inside tables!) into
 * safe HTML/Markdown before or alongside Marked.
 */
export function transformObsidianInline(source: string, mediaBaseUrl = ''): string {
	// Skip fenced code blocks while transforming
	const parts = source.split(/(```[\s\S]*?```)/g);
	return parts
		.map((segment, idx) => {
			if (idx % 2 === 1) return segment;

			// 1. Media embeds ![[filename.ext]] or ![[filename.ext|caption]]
			let s = segment.replace(/!\[\[([^\]]+)\]\]/g, (_m, inner: string) => {
				const [rawFile, rawCaption] = inner.replace(/\\\|/g, '|').split('|');
				const filename = rawFile.trim();
				if (
					filename.includes('..') ||
					filename.includes('/') ||
					filename.includes('\\') ||
					!/^[A-Za-z0-9][A-Za-z0-9._-]{0,160}\.(mp3|png|jpg|jpeg|webp)$/i.test(filename)
				) {
					return escapeHtml(inner);
				}
				const safeFile = encodeURIComponent(filename);
				const defaultCaption = filename
					.replace(/\.(png|jpg|jpeg|webp|mp3)$/i, '')
					.replace(/^(Grafik|Foto)_/, '')
					.replace(/_/g, ' ');
				const caption = escapeHtml((rawCaption || defaultCaption).trim());

				if (filename.toLowerCase().endsWith('.mp3')) {
					const info = cleanPodcastTitle(filename, rawCaption);
					const epSlug = filename.replace(/\.mp3$/i, '');
					return `\n\n<button type="button" class="embed-audio-btn" data-audio-slug="${escapeHtml(epSlug)}" data-audio-file="${safeFile}" data-audio-title="${escapeHtml(info.title)}"><span class="embed-audio-icon" aria-hidden="true">▶</span><span><strong>${escapeHtml(info.code)}</strong> ${escapeHtml(info.title)}</span><span class="embed-audio-meta">Anhören</span></button>\n\n`;
				}

				const src = `${mediaBaseUrl}/api/media/diagrams/${safeFile}`;
				return `\n\n<figure class="embed-figure"><button type="button" class="embed-figure-btn" data-lightbox-src="${escapeHtml(src)}" data-lightbox-title="${caption}"><img src="${escapeHtml(src)}" alt="${caption}" loading="lazy" /></button><figcaption><span>${caption}</span><span>Vergrössern</span></figcaption></figure>\n\n`;
			});

			// 2. Wikilinks [[target|alias]] or [[target\|alias]]
			s = s.replace(/\[\[([^\]]+)\]\]/g, (_m, inner: string) => {
				const unescaped = inner.replace(/\\\|/g, '|');
				const pipeIdx = unescaped.indexOf('|');
				const target = (pipeIdx === -1 ? unescaped : unescaped.slice(0, pipeIdx)).trim();
				const alias = (pipeIdx === -1 ? target.split('#')[0] : unescaped.slice(pipeIdx + 1)).trim();
				const label = cleanWikilinkLabel(alias, target);
				const href = resolveWikilinkHref(target);
				return `<a class="wikilink" href="${escapeHtml(href)}">${escapeHtml(label)}</a>`;
			});

			return s;
		})
		.join('');
}

export interface CalloutBlock {
	id: string;
	type: CalloutType;
	title: string;
	collapsible: boolean;
	defaultOpen: boolean;
	bodyMarkdown: string;
}

/**
 * Extracts Obsidian callouts (`> [!type] Title`, `> [!success]- Lösung`, including
 * nested callouts `> > [!success]- ...`) and replaces them with placeholders so
 * the caller can recursively render inner Markdown (with math & embeds intact).
 */
export function extractCallouts(source: string): {
	markdown: string;
	callouts: CalloutBlock[];
} {
	const lines = source.split('\n');
	const out: string[] = [];
	const callouts: CalloutBlock[] = [];
	let i = 0;

	while (i < lines.length) {
		const match = /^\s*>\s*\[!([a-zA-Z]+)\]([+-])?(?:[ \t]+(.*))?$/.exec(lines[i]);
		if (!match) {
			out.push(lines[i]);
			i++;
			continue;
		}

		const type = normalizeCalloutType(match[1]);
		const fold = match[2];
		const collapsible = fold === '-' || fold === '+';
		const defaultOpen = fold !== '-';
		const title = (match[3] || CALLOUT_META[type].defaultTitle).trim();

		const bodyLines: string[] = [];
		i++;
		while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
			bodyLines.push(lines[i].replace(/^\s*>\s?/, ''));
			i++;
		}

		const id = `PASSERELLECALLOUT${callouts.length}END`;
		callouts.push({
			id,
			type,
			title,
			collapsible,
			defaultOpen,
			bodyMarkdown: bodyLines.join('\n')
		});
		out.push('', id, '');
	}

	return { markdown: out.join('\n'), callouts };
}

/**
 * Strips leading YAML frontmatter block if backend didn't already strip it.
 */
export function stripFrontmatter(source: string): string {
	if (!source.startsWith('---')) return source;
	const end = source.indexOf('\n---', 3);
	if (end === -1) return source;
	return source.slice(end + 4).replace(/^\r?\n/, '');
}

/**
 * Replaces raw ```dataview / ```dataviewjs blocks with a quiet note instead of
 * dumping raw JS code to learners.
 */
export function replaceDataviewBlocks(source: string): string {
	return source.replace(/```dataviewjs?[\s\S]*?```/gi, () => {
		return `\n> [!info] Interaktive Übersicht\n> Diese Ansicht wird auf dem **Atelier-Dashboard** live aus deinem Lernstand berechnet.\n`;
	});
}
