import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { api } from '$lib/api/endpoints';
import { isNativePlatform } from '$lib/config';
import { buildLocalGuidedFallback, levelForXp, LOCAL_XP_FALLBACK } from '$lib/domain/gamification';
import type {
	DashboardResponse,
	GamificationEventKind,
	GuidedTodayResponse,
	StudyPrefs
} from '$lib/types';
import { uiStore } from './ui.svelte';

const PREFS_STORAGE_KEY = 'passerelle.study_prefs';

function readLocalPrefs(): StudyPrefs {
	const fallback: StudyPrefs = {
		weekly_hours_goal: 22,
		focus_mode: 'tals_gaps',
		daily_xp_goal: 200,
		onboarding_completed: false
	};
	if (typeof window === 'undefined') return fallback;
	try {
		const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
		if (!raw) return fallback;
		const parsed = JSON.parse(raw) as Partial<StudyPrefs>;
		return {
			weekly_hours_goal:
				typeof parsed.weekly_hours_goal === 'number' ? parsed.weekly_hours_goal : 22,
			focus_mode:
				parsed.focus_mode === 'balanced' || parsed.focus_mode === 'exam_sprint'
					? parsed.focus_mode
					: 'tals_gaps',
			daily_xp_goal: typeof parsed.daily_xp_goal === 'number' ? parsed.daily_xp_goal : 200,
			onboarding_completed: Boolean(parsed.onboarding_completed)
		};
	} catch {
		return fallback;
	}
}

function writeLocalPrefs(prefs: StudyPrefs): void {
	if (typeof window === 'undefined') return;
	try {
		window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
	} catch {
		// Storage unavailable
	}
}

class GamificationStore {
	guided = $state<GuidedTodayResponse | null>(null);
	loading = $state(false);
	onboardingOpen = $state(false);
	lastXpBurst = $state<{ amount: number; label?: string; id: number } | null>(null);

	async load(dash?: DashboardResponse | null): Promise<void> {
		this.loading = true;
		try {
			const res = await api.guidedToday();
			this.guided = res;
			writeLocalPrefs(res.prefs);
			if (!res.onboarding_completed) {
				this.onboardingOpen = true;
			}
		} catch {
			// Graceful fallback until backend 0.1.0-pre.4 is live
			const localPrefs = readLocalPrefs();
			this.guided = buildLocalGuidedFallback(dash, localPrefs);
			if (!localPrefs.onboarding_completed && !this.onboardingOpen) {
				// Leave unobtrusive card/button on Dashboard; only auto-open after explicit fetch
				this.onboardingOpen = false;
			}
		} finally {
			this.loading = false;
		}
	}

	async savePrefs(patch: Partial<StudyPrefs>, dash?: DashboardResponse | null): Promise<void> {
		const merged: StudyPrefs = {
			...(this.guided?.prefs ?? readLocalPrefs()),
			...patch
		};
		writeLocalPrefs(merged);
		try {
			const saved = await api.updateStudyPrefs(merged);
			if (this.guided) {
				this.guided = {
					...this.guided,
					onboarding_completed: saved.onboarding_completed,
					prefs: saved
				};
			}
			await this.load(dash);
		} catch {
			this.guided = buildLocalGuidedFallback(dash, merged);
		}
		this.onboardingOpen = false;
		uiStore.toast('Tagesplan aktualisiert.', 'success');
	}

	async recordEvent(
		eventType: GamificationEventKind,
		refId?: string,
		label?: string
	): Promise<void> {
		let xpAwarded: number;
		try {
			// Server is sole XP authority — client never sends XP amounts!
			const res = await api.recordGamificationEvent(eventType, refId);
			xpAwarded = res.xp_awarded;
			if (this.guided && res.gamification) {
				this.guided = { ...this.guided, gamification: res.gamification };
			}
			if (res.unlocked_achievements && res.unlocked_achievements.length > 0) {
				for (const ach of res.unlocked_achievements) {
					uiStore.toast(`Abzeichen freigeschaltet: ${ach.title}`, 'success');
				}
			}
		} catch {
			// Optimistic local feedback when offline or pre-0.1.0-pre.4 backend
			xpAwarded = LOCAL_XP_FALLBACK[eventType] ?? 10;
			if (this.guided) {
				const g = this.guided.gamification;
				const nextTotal = g.total_xp + xpAwarded;
				const lvl = levelForXp(nextTotal);
				this.guided = {
					...this.guided,
					gamification: {
						...g,
						total_xp: nextTotal,
						today_xp: g.today_xp + xpAwarded,
						level: lvl.level,
						level_title: lvl.title,
						next_level_xp: lvl.nextXp
					}
				};
			}
		}

		if (xpAwarded > 0) {
			const burstId = Date.now();
			this.lastXpBurst = { amount: xpAwarded, label, id: burstId };
			uiStore.toast(label ? `+${xpAwarded} XP · ${label}` : `+${xpAwarded} XP`, 'success');
			if (isNativePlatform()) {
				try {
					await Haptics.impact({ style: ImpactStyle.Light });
				} catch {
					// Optional
				}
			}
			setTimeout(() => {
				if (this.lastXpBurst?.id === burstId) this.lastXpBurst = null;
			}, 1800);
		}
	}
}

export const gamificationStore = new GamificationStore();
