/**
 * Observatory Dual-Layer Audio Engine:
 * 1. Beat-synced Chinese TTS MP3 player (`./audio/<beatId>.mp3`) with graceful fallback
 *    to reading-duration timer when muted or offline.
 * 2. Pure Web Audio API brass/chime/paradox SFX synthesizer (zero external audio dependencies).
 */

import {
  AudioPrefetchCache,
  type AudioCacheStats,
  type NarrationManifest,
} from './audioCache';

export type { AudioCacheStats, NarrationManifest };

class ObservatorySoundEngine {
  private ctx: AudioContext | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private muted = false;
  private sfxMuted = false;
  private playbackRate = 1;
  private manifest: NarrationManifest | null = null;
  private manifestPromise: Promise<NarrationManifest | null> | null = null;
  private playToken = 0;
  private currentBeatId: string | null = null;
  private cache = new AudioPrefetchCache();

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  async loadManifest(): Promise<NarrationManifest | null> {
    if (this.manifest) return this.manifest;
    if (this.manifestPromise) return this.manifestPromise;

    this.manifestPromise = (async () => {
      try {
        const res = await fetch('./audio/manifest.json', { cache: 'no-cache' });
        if (res.ok) {
          this.manifest = (await res.json()) as NarrationManifest;
          this.cache.setManifest(this.manifest);
        }
      } catch {
        this.manifest = null;
      }
      if (!this.manifest) {
        this.manifestPromise = null;
      }
      return this.manifest;
    })();

    return this.manifestPromise;
  }

  prefetchBeats(orderedBeatIds: string[], focusIndex = 0) {
    this.cache.prefetchOrder(orderedBeatIds, focusIndex);
  }

  isBeatCached(beatId: string): boolean {
    return this.cache.isCached(beatId);
  }

  getCacheStats(): AudioCacheStats {
    return this.cache.getStats();
  }

  subscribeCacheStats(listener: (stats: AudioCacheStats) => void): () => void {
    return this.cache.subscribe(listener);
  }

  hasNarrationTrack(beatId: string): boolean {
    return Boolean(this.manifest?.tracks?.[beatId]);
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.audioEl) {
      this.audioEl.muted = muted;
      if (muted) {
        this.audioEl.pause();
      }
    }
  }

  setSfxMuted(muted: boolean) {
    this.sfxMuted = muted;
  }

  setPlaybackRate(rate: number) {
    this.playbackRate = rate;
    if (this.audioEl) {
      this.audioEl.defaultPlaybackRate = rate;
      this.audioEl.playbackRate = rate;
    }
  }

  stopNarration() {
    this.playToken++;
    this.currentBeatId = null;
    if (this.audioEl) {
      this.audioEl.onended = null;
      this.audioEl.onerror = null;
      this.audioEl.ontimeupdate = null;
      this.audioEl.pause();
      this.audioEl.currentTime = 0;
    }
  }

  canResumeBeat(beatId: string): boolean {
    return Boolean(
      !this.muted &&
        this.currentBeatId === beatId &&
        this.audioEl &&
        this.audioEl.src &&
        !this.audioEl.ended &&
        this.audioEl.currentTime > 0,
    );
  }

  async resumeBeatNarration(
    beatId: string,
    onEnded: () => void,
    onProgress?: (ratio: number) => void,
  ): Promise<boolean> {
    if (!this.canResumeBeat(beatId) || !this.audioEl) return false;
    const token = ++this.playToken;
    const audio = this.audioEl;
    audio.defaultPlaybackRate = this.playbackRate;
    audio.playbackRate = this.playbackRate;
    audio.muted = this.muted;

    let finished = false;
    const finishOnce = () => {
      if (finished || token !== this.playToken) return;
      finished = true;
      audio.ontimeupdate = null;
      this.currentBeatId = null;
      onEnded();
    };

    audio.ontimeupdate = () => {
      if (token !== this.playToken) return;
      if (onProgress && audio.duration && Number.isFinite(audio.duration)) {
        onProgress(Math.min(1, audio.currentTime / audio.duration));
      }
    };
    audio.onended = finishOnce;
    audio.onerror = () => {
      if (!finished && token === this.playToken) {
        finishOnce();
      }
    };

    try {
      await audio.play();
      if (token !== this.playToken) {
        audio.pause();
        return false;
      }
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Ensures the beat's MP3 is cached as an in-memory Blob URL and plays it locally.
   * Returns `true` if real audio started playing (and will fire `onEnded`),
   * or `false` if muted / unavailable / timed out so the caller uses its fallback timer.
   */
  async playBeatNarration(
    beatId: string,
    onEnded: () => void,
    onProgress?: (ratio: number) => void,
    onStatus?: (status: 'loading' | 'playing') => void,
  ): Promise<boolean> {
    this.stopNarration();
    const token = this.playToken;
    if (this.muted) return false;

    await this.loadManifest();
    if (token !== this.playToken || this.muted) return false;

    const track = this.manifest?.tracks?.[beatId];
    if (!track) return false;

    if (!this.cache.isCached(beatId)) {
      onStatus?.('loading');
    }

    const blobUrl = await this.cache.ensureBeatAudioUrl(beatId);
    if (token !== this.playToken || this.muted || !blobUrl) {
      return false;
    }

    if (!this.audioEl) {
      this.audioEl = new Audio();
      this.audioEl.preload = 'auto';
    }

    const audio = this.audioEl;
    this.currentBeatId = beatId;
    audio.src = blobUrl;
    audio.defaultPlaybackRate = this.playbackRate;
    audio.playbackRate = this.playbackRate;
    audio.muted = this.muted;

    let finished = false;
    const finishOnce = () => {
      if (finished || token !== this.playToken) return;
      finished = true;
      audio.ontimeupdate = null;
      this.currentBeatId = null;
      onEnded();
    };

    audio.ontimeupdate = () => {
      if (token !== this.playToken) return;
      if (onProgress && audio.duration && Number.isFinite(audio.duration)) {
        onProgress(Math.min(1, audio.currentTime / audio.duration));
      }
    };
    audio.onended = finishOnce;

    return new Promise<boolean>((resolve) => {
      let settled = false;
      const settle = (ok: boolean) => {
        if (settled) return;
        settled = true;
        resolve(ok);
      };

      audio.onerror = () => {
        if (!settled) {
          settle(false);
        } else if (!finished && token === this.playToken) {
          finishOnce();
        }
      };

      audio
        .play()
        .then(() => {
          if (token !== this.playToken) {
            audio.pause();
            settle(false);
            return;
          }
          onStatus?.('playing');
          settle(true);
        })
        .catch(() => settle(false));
    });
  }

  pauseNarration() {
    if (this.audioEl && !this.audioEl.paused) {
      this.audioEl.pause();
    }
  }

  resumeNarration(): boolean {
    if (this.muted || !this.audioEl || !this.audioEl.src) return false;
    if (this.audioEl.ended) return false;
    this.audioEl.playbackRate = this.playbackRate;
    this.audioEl.play().catch(() => {});
    return true;
  }

  // --- Synthesized Observatory Sound Effects ---

  playTick() {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.05);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  playChime() {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [523.25, 659.25, 783.99]; // C5-E5-G5 warm brass triad
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.085, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.65);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.68);
    });
  }

  playProofComplete() {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [440, 554.37, 659.25, 880]; // A major celestial chord
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.07;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.075, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.9);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.95);
    });
  }

  playParadoxAlert() {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [311.13, 293.66]; // Eb4 -> D4 dramatic revelation tension
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, now);
      const t = now + idx * 0.12;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.055, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.45);
      osc.connect(filter).connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }
}

export const soundEngine = new ObservatorySoundEngine();
