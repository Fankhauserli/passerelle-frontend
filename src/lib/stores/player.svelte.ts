import { api } from '$lib/api/endpoints';
import { resolveApiUrl } from '$lib/config';

export interface ActiveTrack {
	slug: string;
	episodeCode: string;
	title: string;
	audioUrl: string;
	subjectSlug?: string | null;
}

class PlayerStore {
	track = $state<ActiveTrack | null>(null);
	playing = $state<boolean>(false);
	currentTime = $state<number>(0);
	duration = $state<number>(0);
	playbackRate = $state<number>(1.0);
	loading = $state<boolean>(false);
	error = $state<string | null>(null);

	private audio: HTMLAudioElement | null = null;
	private lastSavedSec = -1;
	private saveTimer: ReturnType<typeof setTimeout> | null = null;

	private ensureAudio(): HTMLAudioElement | null {
		if (typeof window === 'undefined') return null;
		if (!this.audio) {
			const el = new Audio();
			el.preload = 'metadata';
			el.addEventListener('timeupdate', () => {
				this.currentTime = el.currentTime || 0;
				if (Math.abs(this.currentTime - this.lastSavedSec) >= 15) {
					this.scheduleSave(false);
				}
			});
			el.addEventListener('loadedmetadata', () => {
				this.duration = Number.isFinite(el.duration) ? el.duration : 0;
				this.loading = false;
			});
			el.addEventListener('play', () => {
				this.playing = true;
				this.error = null;
			});
			el.addEventListener('pause', () => {
				this.playing = false;
				this.scheduleSave(false);
			});
			el.addEventListener('ended', () => {
				this.playing = false;
				this.scheduleSave(true);
			});
			el.addEventListener('error', () => {
				this.loading = false;
				this.playing = false;
				this.error = 'Audio konnte nicht geladen werden.';
			});
			this.audio = el;
		}
		return this.audio;
	}

	async loadAndPlay(track: ActiveTrack, startAtSeconds = 0): Promise<void> {
		const el = this.ensureAudio();
		if (!el) return;

		const isSame = this.track?.slug === track.slug;
		this.track = track;
		this.error = null;

		if (!isSame) {
			const resolved = resolveApiUrl(track.audioUrl);
			if (!resolved) {
				this.loading = false;
				this.playing = false;
				this.error = 'Ungültige Audio-URL.';
				return;
			}
			this.loading = true;
			this.currentTime = startAtSeconds;
			this.duration = 0;
			el.src = resolved;
			el.playbackRate = this.playbackRate;
			if (startAtSeconds > 0) {
				const onMeta = () => {
					try {
						el.currentTime = startAtSeconds;
					} catch {
						// Ignore seek error before ready
					}
					el.removeEventListener('loadedmetadata', onMeta);
				};
				el.addEventListener('loadedmetadata', onMeta);
			}
			this.updateMediaSession(track);
		} else if (startAtSeconds > 0 && Math.abs(el.currentTime - startAtSeconds) > 2) {
			el.currentTime = startAtSeconds;
		}

		try {
			await el.play();
		} catch {
			this.loading = false;
			this.playing = false;
		}
	}

	togglePlay(): void {
		const el = this.ensureAudio();
		if (!el || !this.track) return;
		if (el.paused) {
			void el.play().catch(() => {});
		} else {
			el.pause();
		}
	}

	seekTo(seconds: number): void {
		const el = this.audio;
		if (!el) return;
		const clamped = Math.max(0, Math.min(this.duration || seconds, seconds));
		el.currentTime = clamped;
		this.currentTime = clamped;
		this.scheduleSave(false);
	}

	skipBy(deltaSeconds: number): void {
		this.seekTo(this.currentTime + deltaSeconds);
	}

	setRate(rate: number): void {
		const clamped = Math.max(0.75, Math.min(2.0, rate));
		this.playbackRate = clamped;
		if (this.audio) this.audio.playbackRate = clamped;
		this.scheduleSave(false);
	}

	close(): void {
		if (this.audio) {
			this.audio.pause();
			this.audio.src = '';
		}
		this.track = null;
		this.playing = false;
		this.currentTime = 0;
		this.duration = 0;
		this.error = null;
	}

	private updateMediaSession(track: ActiveTrack): void {
		if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
		try {
			navigator.mediaSession.metadata = new MediaMetadata({
				title: `${track.episodeCode} — ${track.title}`,
				artist: 'Lina & Alex · Passerelle 2027',
				album: 'Passerelle Lernpodcasts'
			});
			navigator.mediaSession.setActionHandler('play', () => this.togglePlay());
			navigator.mediaSession.setActionHandler('pause', () => this.togglePlay());
			navigator.mediaSession.setActionHandler('seekbackward', () => this.skipBy(-15));
			navigator.mediaSession.setActionHandler('seekforward', () => this.skipBy(15));
		} catch {
			// MediaSession optional
		}
	}

	private scheduleSave(completed: boolean): void {
		if (!this.track) return;
		if (this.saveTimer) clearTimeout(this.saveTimer);
		const slug = this.track.slug;
		const pos = Math.floor(this.currentTime);
		const dur = this.duration > 0 ? Math.floor(this.duration) : null;
		const rate = this.playbackRate;

		this.saveTimer = setTimeout(
			() => {
				this.lastSavedSec = pos;
				void api
					.savePodcastProgress(slug, {
						position_seconds: pos,
						duration_seconds: dur,
						playback_rate: rate,
						completed
					})
					.catch(() => {});
			},
			completed ? 0 : 800
		);
	}
}

export const playerStore = new PlayerStore();
