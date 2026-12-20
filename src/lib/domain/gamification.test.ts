import { describe, expect, it } from 'vitest';
import {
	buildEmptyHeatmap,
	buildLocalGuidedFallback,
	DEFAULT_ACHIEVEMENTS,
	levelForXp
} from './gamification';

describe('gamification domain helpers', () => {
	it('maps XP accurately onto the 6 Swiss academic levels', () => {
		expect(levelForXp(0)).toMatchObject({ level: 1, title: 'Lehrling' });
		expect(levelForXp(200)).toMatchObject({ level: 2, title: 'Gymnasiast' });
		expect(levelForXp(650)).toMatchObject({ level: 3, title: 'Kandidat' });
		expect(levelForXp(1500)).toMatchObject({ level: 4, title: 'Maturand' });
		expect(levelForXp(3000)).toMatchObject({ level: 5, title: 'Passerelle-Profi' });
		expect(levelForXp(5200)).toMatchObject({
			level: 6,
			title: 'ETH-Bereit',
			minXp: 5000,
			nextXp: 7000
		});
		expect(levelForXp(-50)).toMatchObject({ level: 1, title: 'Lehrling' });
	});

	it('provides exactly 12 Swiss academic achievements', () => {
		expect(DEFAULT_ACHIEVEMENTS).toHaveLength(12);
		const ids = new Set(DEFAULT_ACHIEVEMENTS.map((a) => a.id));
		expect(ids.size).toBe(12);
	});

	it('builds an 84-day 12-week heatmap and 3 guided daily steps', () => {
		const hm = buildEmptyHeatmap(12);
		expect(hm).toHaveLength(84);
		const fallback = buildLocalGuidedFallback(null, {
			weekly_hours_goal: 22,
			focus_mode: 'tals_gaps',
			daily_xp_goal: 200,
			onboarding_completed: true
		});
		expect(fallback.steps).toHaveLength(3);
		expect(fallback.steps.find((step) => step.kind === 'chapter')?.xp_reward).toBe(45);
		expect(fallback.gamification.daily_xp_goal).toBe(200);
	});
});
