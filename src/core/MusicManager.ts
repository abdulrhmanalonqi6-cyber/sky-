const STORAGE_KEY = 'sky_runner_music_enabled';
const TARGET_GAIN = 0.05; // 20% perceived loudness on Android

class MusicManager {
  private audio: HTMLAudioElement;
  private ctx: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private enabled: boolean;
  private isPlayingRun = false;
  private fadeTimer: number | null = null;

  constructor() {
    const saved = localStorage.getItem(STORAGE_KEY);
    this.enabled = saved === null ? true : saved === '1';

    this.audio = new Audio('/audio/snowfield.m4a');
    this.audio.loop = true;
    this.audio.volume = TARGET_GAIN;
    this.audio.preload = 'auto';

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (!this.audio.paused) this.audio.pause();
      } else if (this.isPlayingRun && this.enabled) {
        this.applyVolume(TARGET_GAIN);
        this.audio.play().catch(() => {});
      }
    });
  }

  private ensureAudioGraph(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
      const src = this.ctx.createMediaElementSource(this.audio);
      this.gainNode = this.ctx.createGain();
      this.gainNode.gain.value = TARGET_GAIN;
      src.connect(this.gainNode);
      this.gainNode.connect(this.ctx.destination);
      this.audio.volume = 1.0;
    } catch {
      this.audio.volume = TARGET_GAIN;
    }
  }

  private applyVolume(v: number): void {
    if (this.gainNode && this.ctx) {
      this.gainNode.gain.setValueAtTime(v, this.ctx.currentTime);
    } else {
      this.audio.volume = v;
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(on: boolean): void {
    this.enabled = on;
    localStorage.setItem(STORAGE_KEY, on ? '1' : '0');
    if (!on) {
      this.clearFade();
      this.audio.pause();
    } else if (this.isPlayingRun) {
      this.clearFade();
      this.ensureAudioGraph();
      this.applyVolume(TARGET_GAIN);
      this.audio.play().catch(() => {});
    }
  }

  public toggle(): boolean {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }

  public start(): void {
    this.isPlayingRun = true;
    this.clearFade();
    if (!this.enabled) return;
    this.ensureAudioGraph();
    this.applyVolume(TARGET_GAIN);
    if (this.audio.paused) {
      this.audio.play().catch(() => {});
    }
  }

  public pause(): void {
    this.clearFade();
    if (!this.audio.paused) this.audio.pause();
  }

  public resume(): void {
    if (!this.isPlayingRun || !this.enabled) return;
    this.clearFade();
    this.ensureAudioGraph();
    this.applyVolume(TARGET_GAIN);
    if (this.audio.paused) {
      this.audio.play().catch(() => {});
    }
  }

  public fadeOutAndStop(): void {
    this.isPlayingRun = false;
    this.clearFade();
    if (this.audio.paused) return;

    let current = TARGET_GAIN;
    const step = TARGET_GAIN / 10;
    this.fadeTimer = window.setInterval(() => {
      current = Math.max(0, current - step);
      this.applyVolume(current);
      if (current <= 0.002) {
        this.clearFade();
        this.audio.pause();
        this.audio.currentTime = 0;
        this.applyVolume(TARGET_GAIN);
      }
    }, 40);
  }

  private clearFade(): void {
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
  }
}

export const music = new MusicManager();
