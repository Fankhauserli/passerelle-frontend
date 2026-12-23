import { describe, expect, it } from 'vitest';
import { pickCurrentSubjectSlug, subjectSlugForHref } from './journey';

const subjects = [
	{ slug: 'mathematik', chapters: [{ slug: '01_Analysis' }], allDone: false, inProgress: 0 },
	{ slug: 'physik', chapters: [{ slug: '01_Mechanik' }], allDone: false, inProgress: 0 },
	{ slug: 'biologie', chapters: [{ slug: '01_Zelle' }], allDone: false, inProgress: 0 }
];

describe('journey current-subject selector', () => {
	it('maps chapter and subject links to their subject slug', () => {
		expect(subjectSlugForHref('/kapitel/01_Zelle', subjects)).toBe('biologie');
		expect(subjectSlugForHref('/faecher/physik', subjects)).toBe('physik');
		expect(subjectSlugForHref('/werkzeuge?tab=karten', subjects)).toBeNull();
	});

	it('prefers the first unfinished guided subject before fallback order', () => {
		expect(
			pickCurrentSubjectSlug(subjects, {
				guidedHrefs: ['/werkzeuge?tab=karten', '/kapitel/01_Zelle'],
				continueReadingSlug: 'mathematik'
			})
		).toBe('biologie');
	});

	it('resolves dashboard EtappeView objects without needing next-chapter data', () => {
		const etappen = [
			{
				slug: 'mathematik',
				chapters: [{ slug: '03_Differentialrechnung' }],
				allDone: false,
				inProgress: 0
			},
			{
				slug: 'biologie',
				chapters: [{ slug: '01_Zellbiologie_und_Biomembranen' }],
				allDone: false,
				inProgress: 0
			}
		];
		expect(
			pickCurrentSubjectSlug(etappen, {
				guidedHrefs: ['/werkzeuge?tab=karten', '/kapitel/01_Zellbiologie_und_Biomembranen']
			})
		).toBe('biologie');
	});

	it('falls back to continue-reading then in-progress/first unfinished subject', () => {
		expect(
			pickCurrentSubjectSlug(subjects, {
				guidedHrefs: [],
				continueReadingSlug: 'physik'
			})
		).toBe('physik');
		expect(
			pickCurrentSubjectSlug(
				[{ ...subjects[0], allDone: true }, { ...subjects[1], inProgress: 2 }, subjects[2]],
				{}
			)
		).toBe('physik');
		expect(pickCurrentSubjectSlug(subjects, { guidedHrefs: [] })).toBe('mathematik');
	});
});
