import { getSubjectMeta } from '$lib/domain/subjects';
import { DRILL_FAMILIES, type DrillFamilyId, type DrillMeta } from './types';

export interface DrillSubjectGroup {
	slug: string;
	name: string;
	families: DrillMeta[];
}

const SUBJECT_ORDER = [
	'mathematik',
	'physik',
	'chemie',
	'biologie',
	'geschichte',
	'geografie',
	'deutsch',
	'englisch'
];

/** All 27 drill families grouped by the 8 subjects, in the school subject order. */
export const DRILL_SUBJECT_GROUPS: DrillSubjectGroup[] = (() => {
	const groups = new Map<string, DrillSubjectGroup>();
	for (const fam of DRILL_FAMILIES) {
		let group = groups.get(fam.subjectSlug);
		if (!group) {
			group = {
				slug: fam.subjectSlug,
				name: getSubjectMeta(fam.subjectSlug)?.name ?? fam.subjectSlug,
				families: []
			};
			groups.set(fam.subjectSlug, group);
		}
		group.families.push(fam);
	}
	return [...groups.values()].sort((a, b) => {
		const ia = SUBJECT_ORDER.indexOf(a.slug);
		const ib = SUBJECT_ORDER.indexOf(b.slug);
		return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
	});
})();

export const DRILL_FAMILY_BY_ID = Object.fromEntries(
	DRILL_FAMILIES.map((fam) => [fam.id, fam])
) as Record<DrillFamilyId, DrillMeta>;

/** Drop the redundant "Chemie: " prefix when the subject is already shown as a group. */
export function familyShortLabel(meta: DrillMeta): string {
	const subjectName = getSubjectMeta(meta.subjectSlug)?.name;
	if (!subjectName) return meta.label;
	const prefix = `${subjectName}: `;
	return meta.label.startsWith(prefix) ? meta.label.slice(prefix.length) : meta.label;
}

export function subjectNameForFamily(meta: DrillMeta): string {
	return getSubjectMeta(meta.subjectSlug)?.name ?? meta.subjectSlug;
}
