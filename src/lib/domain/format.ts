import { getSubjectMeta } from './subjects';

export interface CleanChapterTitle {
	number: string | null;
	title: string;
}

/**
 * Strips leading chapter/file numbering (`03 `, `03_`, `00_`), file extensions,
 * and underscores from Obsidian titles/slugs so raw vault filenames never appear in UI.
 */
export function cleanChapterTitle(
	raw: string | null | undefined,
	fallbackSlug?: string | null
): CleanChapterTitle {
	const input = (raw || fallbackSlug || '').trim().replace(/\.md$/i, '');
	if (!input) return { number: null, title: '' };

	// Strip leading numeric index like "03 ", "03_", "03-"
	const match = /^(\d{1,2})[\s_-]+(.+)$/.exec(input);
	const rawNum = match ? match[1].padStart(2, '0') : null;
	const body = (match ? match[2] : input).replace(/_/g, ' ').replace(/\s+/g, ' ').trim();

	return {
		number: rawNum && rawNum !== '00' ? rawNum : null,
		title: body || input.replace(/_/g, ' ')
	};
}

/**
 * Returns a clean display title with leading chapter numbers/underscores stripped.
 */
export function formatCleanTitle(
	raw: string | null | undefined,
	fallbackSlug?: string | null
): string {
	return cleanChapterTitle(raw, fallbackSlug).title;
}

/**
 * Cleans Obsidian wikilink labels (e.g. `00 MOC Mathematik` -> `Fachübersicht Mathematik`,
 * `03 Differentialrechnung` -> `Differentialrechnung`).
 */
export function cleanWikilinkLabel(alias: string, targetSlug?: string): string {
	const raw = (alias || targetSlug || '').trim().replace(/\.md$/i, '').replace(/_/g, ' ');

	const mocMatch = /^(?:00[\s_-]+)?MOC[\s_-]+(.+)$/i.exec(raw);
	if (mocMatch) {
		const rest = mocMatch[1].trim();
		if (/^probetests$/i.test(rest)) return 'Alle Probetests';
		if (/^podcasts$/i.test(rest)) return 'Alle Podcasts';
		if (/^grafiken/i.test(rest)) return 'Grafiken-Atlas';
		const subj = getSubjectMeta(rest.toLowerCase());
		return `Fachübersicht ${subj?.name ?? rest}`;
	}

	const existingOverview = /^Fachübersicht[\s_-]+(.+)$/i.exec(raw);
	if (existingOverview) {
		const rest = existingOverview[1].trim();
		const subj = getSubjectMeta(rest.toLowerCase());
		return `Fachübersicht ${subj?.name ?? rest.charAt(0).toUpperCase() + rest.slice(1)}`;
	}

	if (/^00[\s_-]+HOME/i.test(raw)) return 'Atelier-Übersicht';
	if (/^03[\s_-]+Zeitplan/i.test(raw)) return 'Zeitplan 2027';

	// Preserve EP01..EP25 prefix cleanly
	const epMatch = /^(EP\d{2})[\s_-]+(.+)$/i.exec(raw);
	if (epMatch) {
		return cleanPodcastTitle(epMatch[1], epMatch[2]).title;
	}

	return raw
		.replace(/^\d{2}[\s_-]+/, '')
		.replace(/\s+/g, ' ')
		.trim();
}

export interface CleanPodcastInfo {
	code: string;
	title: string;
}

const SUBJECT_PREFIX_RE =
	/^(?:Mathematik|Physik|Chemie|Biologie|Geschichte|Geografie|Deutsch|Englisch)(?:\s+und\s+(?:Mathematik|Physik|Chemie|Biologie|Geschichte|Geografie|Deutsch|Englisch))?[\s:–-]+/i;

/**
 * Turns raw podcast slugs/titles like `EP08_Mathematik_Analysis_Differential_und_Integral`
 * into clean human titles like `{ code: 'EP08', title: 'Analysis Differential und Integral' }`.
 */
export function cleanPodcastTitle(
	slugOrCode: string | null | undefined,
	rawTitle?: string | null
): CleanPodcastInfo {
	const src = (rawTitle || slugOrCode || '').trim().replace(/\.mp3$/i, '');
	const epFromSlug = /(EP\d{2})/i.exec(slugOrCode || '') ?? /(EP\d{2})/i.exec(src);
	const code = epFromSlug ? epFromSlug[1].toUpperCase() : 'EP';

	let body = src.replace(/_/g, ' ').replace(/\s+/g, ' ').trim();

	// Strip redundant leading episode labels like "Podcast EP01:" or
	// "EP01 – Podcast EP01:" because the UI already shows the EPxx code.
	const epPrefixRe =
		/^(?:Podcast\s+EP\d{2}|EP\d{2}(?:\s*[–—-]\s*Podcast\s+EP\d{2})?)\s*[:–—-]*\s*/i;
	while (epPrefixRe.test(body)) {
		body = body.replace(epPrefixRe, '').trim();
	}

	// Remove trailing redundant "und Integral" double separators or numeric chapter markers like "01 "
	body = body.replace(/^\d{2}\s+/, '').trim();
	// Strip redundant subject name prefix only if something meaningful remains
	const withoutSubj = body.replace(SUBJECT_PREFIX_RE, '').trim();
	if (withoutSubj.length >= 6) {
		body = withoutSubj;
	}

	return { code, title: body || code };
}

/**
 * Checks whether a structured section body has real readable content (not just whitespace,
 * horizontal rules, comments, or stray markers).
 */
export function isSectionEmpty(bodyMd: string | null | undefined, calloutCount = 0): boolean {
	if (calloutCount > 0) return false;
	if (!bodyMd) return true;
	const stripped = bodyMd
		.replace(/<!--[\s\S]*?-->/g, '')
		.replace(/^\s*([-*_])\1{2,}\s*$/gm, '')
		.replace(/^\s*#\s+.*$/gm, '')
		.replace(/\s+/g, '');
	return stripped.length === 0;
}

/**
 * Returns a clean German eyebrow label like `Kapitel 03 · Mathematik`.
 */
export function formatChapterEyebrow(
	subjectName: string | null | undefined,
	chapterNumber: number | null | undefined,
	parsedNumber: string | null
): string {
	const num =
		chapterNumber && chapterNumber > 0 ? String(chapterNumber).padStart(2, '0') : parsedNumber;
	if (num && subjectName) return `Kapitel ${num} · ${subjectName}`;
	if (num) return `Kapitel ${num}`;
	return subjectName || 'Lernmodul';
}
