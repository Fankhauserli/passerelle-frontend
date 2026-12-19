export function daysUntil(isoDate: string, now = new Date()): number {
	const target = new Date(`${isoDate}T00:00:00Z`);
	const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
	return Math.ceil((target.getTime() - todayUtc) / 86_400_000);
}

export function formatDateCh(isoDate: string | null | undefined): string {
	if (!isoDate) return '–';
	const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
	if (!match) return isoDate;
	return `${match[3]}.${match[2]}.${match[1]}`;
}

export function formatDuration(seconds: number | null | undefined): string {
	if (!seconds || !Number.isFinite(seconds) || seconds < 0) return '0:00';
	const total = Math.floor(seconds);
	const h = Math.floor(total / 3600);
	const m = Math.floor((total % 3600) / 60);
	const s = total % 60;
	if (h > 0) {
		return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
	}
	return `${m}:${String(s).padStart(2, '0')}`;
}

export function currentIsoWeek(now = new Date()): { year: number; week: number } {
	const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
	const dayNum = d.getUTCDay() || 7;
	d.setUTCDate(d.getUTCDate() + 4 - dayNum);
	const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
	const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
	return { year: d.getUTCFullYear(), week };
}

/**
 * Estimates current Passerelle study week (W1..W36) starting 2026-12-14 (KW 51/2026).
 */
export function currentStudyWeekNumber(now = new Date()): number {
	const start = Date.UTC(2026, 11, 14);
	const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
	const diffDays = Math.floor((todayUtc - start) / 86_400_000);
	if (diffDays < 0) return 1;
	return Math.min(36, Math.floor(diffDays / 7) + 1);
}
