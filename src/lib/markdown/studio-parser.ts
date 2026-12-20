import type {
	ChapterDetail,
	StructuredCallout,
	StructuredChapter,
	StructuredExercise,
	StructuredFlashcard,
	StructuredSection
} from '$lib/types';
import { cleanPodcastTitle, isSectionEmpty } from '$lib/domain/format';
import { slugifyHeading, stripFrontmatter } from './obsidian';

const CHAPTER_LAB_MAP: Array<{ match: RegExp; labs: string[] }> = [
	{ match: /05_Vektorgeometrie/i, labs: ['vec3d'] },
	{ match: /02_Funktionen|03_Differential|04_Integral/i, labs: ['calculus-plot'] },
	{ match: /07_Stochastik/i, labs: ['stochastik-dist'] },
	{ match: /04_Elektriz|05_Magnetismus/i, labs: ['lorentz-3d'] },
	{ match: /06_Schwingungen|06_Wellen|07_Optik|07_Quanten/i, labs: ['wave-optics'] },
	{ match: /02_Chemische_Bindungen/i, labs: ['vsepr-3d'] },
	{ match: /05_Saeuren_Basen/i, labs: ['titration-lab'] },
	{ match: /01_Zellbiologie/i, labs: ['cell-3d'] },
	{ match: /03_Molekulargenetik|04_Klassische_Genetik/i, labs: ['dna-3d'] },
	{ match: /06_Nervensystem|09_Oekologie/i, labs: ['bio-sim'] },
	{ match: /01_Plattentektonik|02_Atmosphaere|08_Regionalgeografie_China/i, labs: ['globe-3d'] },
	{
		match:
			/01_Literaturgeschichte|02_Aufklaerung|03_Industrialisierung|04_Schweizer_Geschichte|05_Imperialismus|06_Zwischenkriegszeit|07_Zweiter_Weltkrieg|08_Kalter_Krieg|09_Zeitgeschichte/i,
		labs: ['epoch-timeline']
	}
];

export function inferLabIdsForChapter(slug: string): string[] {
	const out = new Set<string>();
	for (const rule of CHAPTER_LAB_MAP) {
		if (rule.match.test(slug)) {
			for (const id of rule.labs) out.add(id);
		}
	}
	return Array.from(out);
}

/**
 * Strips Obsidian-only navigation clutter (`⬅️ [[...]] | 🏠 [[...]]`), dataview blocks,
 * and plugin setup blurbs so the Learning Studio stays calm and focused.
 */
export function stripObsidianClutter(markdown: string): string {
	return stripFrontmatter(markdown)
		.replace(/```dataviewjs?[\s\S]*?```/gi, '')
		.replace(/^.*(?:⬅️|➡️|🏠|Vorheriges Kapitel|Zur Übersicht).*\[\[.*\]\].*$/gm, '')
		.replace(/^#flashcards\s*$/gm, '')
		.replace(/\n{3,}/g, '\n\n')
		.trim();
}

function isNonModulHeading(heading: string): boolean {
	const cleaned = heading
		.replace(/^[\p{Extended_Pictographic}\p{Symbol}\p{Punctuation}\s]+/gu, '')
		.trim();
	return /^(?:lernziele|karteikarten|flashcards|active\s+recall)/i.test(cleaned);
}

/**
 * Client-side fallback parser converting raw chapter Markdown into the exact same
 * `StructuredChapter` contract emitted by `passerelle-backend`.
 */
export function parseStructuredChapter(chapter: ChapterDetail): StructuredChapter {
	if (chapter.structured && chapter.structured.sections && chapter.structured.sections.length > 0) {
		const mergedLabs = new Set<string>([
			...(chapter.structured.lab_ids || []),
			...inferLabIdsForChapter(chapter.slug)
		]);
		const filteredSections = chapter.structured.sections.filter(
			(s) => !isSectionEmpty(s.body_md, s.callouts?.length ?? 0) && !isNonModulHeading(s.heading)
		);
		return {
			...chapter.structured,
			sections: filteredSections,
			linked_podcasts: (chapter.structured.linked_podcasts || []).map((p) => ({
				episode_slug: p.episode_slug,
				title: cleanPodcastTitle(p.episode_slug, p.title).title
			})),
			lab_ids: Array.from(mergedLabs)
		};
	}

	const cleaned = stripObsidianClutter(chapter.body_markdown || '');
	const linked_podcasts: Array<{ episode_slug: string; title: string }> = [];
	const featured_figures: Array<{ filename: string; caption: string }> = [];
	const exercises: StructuredExercise[] = [];
	const lernziele: Array<{ id: string; text: string }> = [];
	const chapter_flashcards: StructuredFlashcard[] = [];
	let gibb_context: string | null = null;

	// Extract podcast embeds
	const seenPodcasts = new Set<string>();
	for (const m of cleaned.matchAll(/!\[\[(EP\d{2}[^\]|]+?)\.mp3(?:\|([^\]]*))?\]\]/gi)) {
		const slug = m[1].trim();
		if (!seenPodcasts.has(slug)) {
			seenPodcasts.add(slug);
			const cleanedInfo = cleanPodcastTitle(slug, m[2]);
			linked_podcasts.push({ episode_slug: slug, title: cleanedInfo.title });
		}
	}

	// Extract figure embeds (up to 4 hero plates)
	const seenFigures = new Set<string>();
	for (const m of cleaned.matchAll(
		/!\[\[([A-Za-z0-9._-]+\.(?:png|jpg|jpeg|webp))(?:\|([^\]]*))?\]\]/gi
	)) {
		const filename = m[1].trim();
		if (!seenFigures.has(filename)) {
			seenFigures.add(filename);
			const caption = (
				m[2] ||
				filename
					.replace(/\.(png|jpg|jpeg|webp)$/i, '')
					.replace(/^(Grafik|Foto)_/, '')
					.replace(/_/g, ' ')
			).trim();
			featured_figures.push({ filename, caption });
		}
	}

	// Extract flashcards `**Question** :: Answer` or `Question :: Answer`
	let cardIdx = 0;
	for (const line of cleaned.split('\n')) {
		const fm = /^\s*(?:[-*]\s+)?\*{0,2}(.+?)\*{0,2}\s*::\s*(.+?)\s*$/.exec(line);
		if (fm && fm[1].length > 3 && fm[2].length > 1) {
			cardIdx++;
			chapter_flashcards.push({
				id: `card-${cardIdx}`,
				question: fm[1].trim(),
				answer: fm[2].trim()
			});
		}
	}

	// Extract Lernziele checkboxes
	let lzIdx = 0;
	for (const line of cleaned.split('\n')) {
		const lm = /^\s*[-*]\s+\[[ xX]\]\s+(.+)$/.exec(line);
		if (lm) {
			lzIdx++;
			lernziele.push({ id: `lz-${lzIdx}`, text: lm[1].trim() });
		}
	}

	// Extract GIBB TALS callout
	const lines = cleaned.split('\n');
	const filteredLines: string[] = [];
	let i = 0;
	let exIdx = 0;

	while (i < lines.length) {
		const calloutMatch = /^\s*>\s*\[!([a-zA-Z]+)\]([+-])?(?:[ \t]+(.*))?$/.exec(lines[i]);
		if (calloutMatch) {
			const kind = calloutMatch[1].toLowerCase();
			const title = (calloutMatch[3] || '').trim();
			const bodyLines: string[] = [];
			i++;
			while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
				bodyLines.push(lines[i].replace(/^\s*>\s?/, ''));
				i++;
			}
			const body = bodyLines.join('\n').trim();

			// GIBB TALS context callout
			if (kind === 'tip' && /GIBB|TALS/i.test(title)) {
				gibb_context = body;
				continue;
			}
			// Skip pure podcast/figure wrapper callouts (shown in dedicated hero bar)
			const bodyWithoutEmbeds = body
				.replace(/!\[\[[^\]]+\]\]/g, '')
				.replace(/[*_`\s]+/g, '')
				.trim();
			if (
				(kind === 'tip' && /podcast/i.test(title) && /\.mp3\]\]/i.test(body)) ||
				(kind === 'abstract' &&
					/\.(png|jpg|jpeg|webp)\]\]/i.test(body) &&
					(/visuelle?\s*übersicht|überblick/i.test(title) || bodyWithoutEmbeds.length < 24))
			) {
				continue;
			}
			// Pair [!question] with nested or adjacent [!success]- into interactive exercise
			if (kind === 'question') {
				let prompt = body;
				let solution = '';
				const nestedMatch = /^>\s*\[!success\][+-]?.*$/im.exec(body);
				if (nestedMatch) {
					const idx = nestedMatch.index;
					prompt = body.slice(0, idx).trim();
					solution = body
						.slice(idx)
						.split('\n')
						.slice(1)
						.map((l) => l.replace(/^>\s?/, ''))
						.join('\n')
						.trim();
				} else if (i < lines.length && /^\s*>\s*\[!success\][+-]?/i.test(lines[i])) {
					i++;
					const solLines: string[] = [];
					while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
						solLines.push(lines[i].replace(/^\s*>\s?/, ''));
						i++;
					}
					solution = solLines.join('\n').trim();
				} else if (
					i + 1 < lines.length &&
					lines[i].trim() === '' &&
					/^\s*>\s*\[!success\][+-]?/i.test(lines[i + 1])
				) {
					i += 2;
					const solLines: string[] = [];
					while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
						solLines.push(lines[i].replace(/^\s*>\s?/, ''));
						i++;
					}
					solution = solLines.join('\n').trim();
				}
				exIdx++;
				exercises.push({
					id: `ex-${exIdx}`,
					title: title || `Aufgabe ${exIdx}`,
					prompt_md: prompt,
					solution_md: solution
				});
				continue;
			}

			// Re-emit non-extracted callout for section body
			filteredLines.push(
				`> [!${kind}]${calloutMatch[2] || ''} ${title}`,
				...bodyLines.map((l) => (l ? `> ${l}` : '>'))
			);
			continue;
		}
		filteredLines.push(lines[i]);
		i++;
	}

	// Split remaining lines into structured sections by ## heading
	const sections: StructuredSection[] = [];
	let currentHeading = 'Einführung';
	let currentLevel = 2;
	let currentLines: string[] = [];

	const flushSection = () => {
		const raw = currentLines.join('\n').trim();
		// Skip empty, Lernziele-only, or Flashcards-only sections (shown in dedicated Studio tabs)
		if (isSectionEmpty(raw, 0) || isNonModulHeading(currentHeading)) {
			currentLines = [];
			return;
		}
		const callouts: StructuredCallout[] = [];
		sections.push({
			id: slugifyHeading(currentHeading) || `sec-${sections.length + 1}`,
			heading: currentHeading,
			level: currentLevel,
			body_md: raw,
			callouts
		});
		currentLines = [];
	};

	for (const line of filteredLines) {
		const hMatch = /^(#{2})\s+(.+?)\s*$/.exec(line);
		if (hMatch) {
			flushSection();
			currentLevel = 2;
			currentHeading = hMatch[2].replace(/^\d+\.\s*/, '').trim();
			continue;
		}
		// Skip single top H1 duplicate title
		if (/^#\s+/.test(line) && sections.length === 0 && currentLines.length === 0) {
			continue;
		}
		currentLines.push(line);
	}
	flushSection();

	return {
		gibb_context,
		linked_podcasts,
		featured_figures,
		sections,
		exercises,
		lernziele,
		chapter_flashcards,
		lab_ids: inferLabIdsForChapter(chapter.slug)
	};
}
