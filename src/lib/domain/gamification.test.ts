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
		expect(fallback.steps.find((step) => step.kind === 'lab')?.xp_reward).toBe(30);
		expect(fallback.gamification.daily_xp_goal).toBe(200);
	});

	it('mirrors backend step-3 kinds/rewards and the Level 6 achievement threshold', () => {
		const prefs = {
			weekly_hours_goal: 22,
			focus_mode: 'exam_sprint' as const,
			daily_xp_goal: 200,
			onboarding_completed: true
		};
		const sprint = buildLocalGuidedFallback(null, prefs);
		const errors = sprint.steps.find((step) => step.kind === 'fehlerprotokoll');
		expect(errors).toMatchObject({ xp_reward: 25, href: '/werkzeuge?tab=fehler' });

		const dash = {
			continue_reading: null,
			continue_listening: { episode_code: 'EP01', slug: 'ep-01', title: 'Podcast' },
			totals: { chapters_mastered: 0, objectives_checked: 0, flashcards_due: 0 }
		} as unknown as Parameters<typeof buildLocalGuidedFallback>[0];
		const podcast = buildLocalGuidedFallback(dash, {
			...prefs,
			focus_mode: 'tals_gaps'
		});
		expect(podcast.steps.find((step) => step.kind === 'podcast')?.xp_reward).toBe(40);

		const achievement = DEFAULT_ACHIEVEMENTS.find((a) => a.id === 'eth_horizon');
		expect(achievement?.target).toBe(5000);
		expect(achievement?.description).toContain("5'000 XP");
		const high = buildLocalGuidedFallback(
			{
				totals: {
					chapters_mastered: 50,
					objectives_checked: 0,
					flashcards_due: 0,
					podcasts_completed: 0
				}
			} as unknown as Parameters<typeof buildLocalGuidedFallback>[0],
			prefs
		);
		expect(high.gamification.achievements?.find((a) => a.id === 'eth_horizon')?.unlocked).toBe(
			true
		);
	});
});
