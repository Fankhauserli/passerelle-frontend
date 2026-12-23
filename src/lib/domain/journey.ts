export interface JourneySubjectRef {
	slug: string;
	chapters?: Array<{ slug: string }>;
	allDone?: boolean;
	inProgress?: number;
}

/** Maps a guided-step or chapter link to its subject slug. */
export function subjectSlugForHref(href: string, subjects: JourneySubjectRef[]): string | null {
	const chapterMatch = /^\/kapitel\/([^/?#]+)/.exec(href);
	if (chapterMatch) {
		const slug = decodeURIComponent(chapterMatch[1]);
		const found = subjects.find((s) => s.chapters?.some((c) => c.slug === slug));
		return found?.slug ?? null;
	}
	const subjectMatch = /^\/faecher\/([^/?#]+)/.exec(href);
	if (subjectMatch) return decodeURIComponent(subjectMatch[1]);
	return null;
}

/**
 * Single source of truth for "DU BIST HIER" across dashboard and Katalog.
 * Prefers the first unfinished guided step that resolves to a subject, then the
 * continue-reading subject, then in-progress/open subjects in journey order.
 */
export function pickCurrentSubjectSlug(
	subjects: JourneySubjectRef[],
	options: { guidedHrefs?: string[]; continueReadingSlug?: string | null } = {}
): string | null {
	if (subjects.length === 0) return null;
	const bySlug = new Map(subjects.map((s) => [s.slug, s]));
	for (const href of options.guidedHrefs ?? []) {
		const slug = subjectSlugForHref(href, subjects);
		const hit = slug ? bySlug.get(slug) : null;
		if (hit && !hit.allDone) return hit.slug;
	}
	if (options.continueReadingSlug) {
		const hit = bySlug.get(options.continueReadingSlug);
		if (hit && !hit.allDone) return hit.slug;
	}
	return (
		subjects.find((v) => (v.inProgress ?? 0) > 0)?.slug ??
		subjects.find((v) => !v.allDone)?.slug ??
		subjects[0]?.slug ??
		null
	);
}
