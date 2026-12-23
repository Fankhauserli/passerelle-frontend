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
		// Sprint only picks Fehlerprotokoll when open errors exist; otherwise chapter lab wins.
		const sprintNoErrors = buildLocalGuidedFallback(null, prefs);
		expect(sprintNoErrors.steps.some((step) => step.kind === 'fehlerprotokoll')).toBe(false);
		expect(sprintNoErrors.steps.find((step) => step.kind === 'lab')).toMatchObject({
			xp_reward: 30,
			href: '/labore?lab=cell-3d'
		});

		const dashWithErrors = {
			continue_reading: null,
			continue_listening: null,
			totals: { chapters_mastered: 0, objectives_checked: 0, flashcards_due: 0, open_errors: 3 }
		} as unknown as Parameters<typeof buildLocalGuidedFallback>[0];
		const sprintWithErrors = buildLocalGuidedFallback(dashWithErrors, prefs);
		expect(sprintWithErrors.steps.find((step) => step.kind === 'fehlerprotokoll')).toMatchObject({
			xp_reward: 25,
			title: '3 offene Fehler prüfen',
			href: '/werkzeuge?tab=fehler'
		});

		// A chapter without a lab falls through to podcast (40); lab precedes podcast when both exist.
		const dash = {
			continue_reading: { slug: '01_Advanced_Grammar_C1_Reference', title: 'Grammar' },
			continue_listening: { episode_code: 'EP01', slug: 'ep-01', title: 'Podcast' },
			totals: { chapters_mastered: 0, objectives_checked: 0, flashcards_due: 0, open_errors: 0 }
		} as unknown as Parameters<typeof buildLocalGuidedFallback>[0];
		const podcast = buildLocalGuidedFallback(dash, {
			...prefs,
			focus_mode: 'tals_gaps'
		});
		expect(podcast.steps.find((step) => step.kind === 'podcast')).toMatchObject({
			xp_reward: 40,
			href: '/podcasts/ep-01'
		});

		const dashWithLabAndPodcast = {
			...dash,
			continue_reading: { slug: '01_Zellbiologie_und_Biomembranen', title: 'Zelle' }
		} as unknown as Parameters<typeof buildLocalGuidedFallback>[0];
		const labFirst = buildLocalGuidedFallback(dashWithLabAndPodcast, {
			...prefs,
			focus_mode: 'tals_gaps'
		});
		expect(labFirst.steps.find((step) => step.kind === 'lab')).toMatchObject({
			xp_reward: 30,
			href: '/labore?lab=cell-3d'
		});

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
