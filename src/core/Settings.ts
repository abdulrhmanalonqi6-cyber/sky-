export type GraphicsQuality = 'high' | 'low';

interface SettingsData {
  sound: boolean;
  graphics: GraphicsQuality;
}

const KEY = 'sr_settings_v1';

class SettingsManager {
  public data: SettingsData;
  private ctx: AudioContext | null = null;

  constructor() {
    this.data = this.load();
  }

  private load(): SettingsData {
    const def: SettingsData = { sound: true, graphics: 'high' };
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? { ...def, ...JSON.parse(raw) } : def;
    } catch {
      return def;
    }
  }

  private save(): void {
    try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch { /* ignore */ }
  }

  public toggleSound(): boolean {
    this.data.sound = !this.data.sound;
    this.save();
    if (this.data.sound) this.playClick();
    return this.data.sound;
  }

  public toggleGraphics(): GraphicsQuality {
    this.data.graphics = this.data.graphics === 'high' ? 'low' : 'high';
    this.save();
    return this.data.graphics;
  }

  private beep(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.08): void {
    if (!this.data.sound) return;
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      if (!this.ctx) this.ctx = new AC();
      if (this.ctx.state === 'suspended') this.ctx.resume();
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      gain.gain.setValueAtTime(vol, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + dur);
    } catch { /* ignore */ }
  }

  public playClick(): void { this.beep(620, 0.06, 'triangle', 0.06); }
  public playCoin(): void { this.beep(880, 0.08, 'sine', 0.07); }
  public playJump(): void { this.beep(360, 0.11, 'triangle', 0.07); }
  public playCrash(): void { this.beep(140, 0.25, 'sawtooth', 0.1); }
}

export const settings = new SettingsManager();
