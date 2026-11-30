import { Vector2 } from 'three';
import type { WebGLRenderer } from 'three';

export type Tier = 'low' | 'medium' | 'high';
const RATIO: Record<Tier, number> = { low: 1, medium: 1.5, high: 2 };

/** Adaptive resolution. Call tick() once per frame. Not wired into main.ts yet. */
export class QualityManager {
  tier: Tier;
  private avg = 16.7;
  private lastTick = performance.now();
  private lastChange = performance.now();

  constructor(private renderer: WebGLRenderer, start: Tier = 'medium') {
    this.tier = start;
    this.apply();
  }

  private apply(): void {
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, RATIO[this.tier]));
    const s = this.renderer.getSize(new Vector2());
    this.renderer.setSize(s.x, s.y, false);
  }

  private set(t: Tier): void {
    this.tier = t;
    this.lastChange = performance.now();
    this.apply();
  }

  tick(): void {
    const now = performance.now();
    const dt = now - this.lastTick;
    this.lastTick = now;
    if (dt > 250) return; // ignore stalls such as tab switches
    this.avg += (dt - this.avg) * 0.05;
    const since = now - this.lastChange;
    if (since > 3000 && this.avg > 24 && this.tier !== 'low') {
      this.set(this.tier === 'high' ? 'medium' : 'low');
    } else if (since > 10000 && this.avg < 14 && this.tier !== 'high') {
      this.set(this.tier === 'low' ? 'medium' : 'high');
    }
  }
}
