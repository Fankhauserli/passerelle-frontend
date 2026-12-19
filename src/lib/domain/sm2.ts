export type Sm2Rating = 1 | 3 | 4 | 5;

export interface Sm2State {
	repetitions: number;
	interval_days: number;
	ease_factor: number;
	lapses: number;
}

export function computeNextSm2(state: Sm2State, rating: Sm2Rating): Sm2State {
	const ef = Math.max(1.3, state.ease_factor || 2.5);
	if (rating === 1) {
		return {
			repetitions: 0,
			interval_days: 1,
			ease_factor: Math.max(1.3, Number((ef - 0.2).toFixed(2))),
			lapses: state.lapses + 1
		};
	}

	const nextEf = Math.max(
		1.3,
		Number((ef + (0.1 - (5 - rating) * (0.08 + (5 - rating) * 0.02))).toFixed(2))
	);

	let interval: number;
	if (state.repetitions === 0) {
		interval = rating === 5 ? 4 : 1;
	} else if (state.repetitions === 1) {
		interval = rating === 5 ? 8 : 6;
	} else {
		const raw = Math.round(state.interval_days * nextEf);
		const multiplier = rating === 3 ? 0.8 : rating === 5 ? 1.3 : 1.0;
		interval = Math.max(state.interval_days + 1, Math.round(raw * multiplier));
	}

	return {
		repetitions: state.repetitions + 1,
		interval_days: interval,
		ease_factor: nextEf,
		lapses: state.lapses
	};
}

export function formatIntervalLabel(days: number): string {
	if (days <= 1) return '1 Tag';
	if (days < 30) return `${days} Tage`;
	const months = Math.round((days / 30) * 10) / 10;
	return `${months} Mt.`;
}
