import type { WebGLRenderer } from 'three';

export class DebugOverlay {
  private el: HTMLDivElement;
  private last = performance.now();
  private shownAt = performance.now();
  private frames = 0;
  private acc = 0;
  private worst = 0;

  constructor(private renderer: WebGLRenderer) {
    this.el = document.createElement('div');
    this.el.style.cssText =
      'position:fixed;top:4px;left:4px;z-index:99999;padding:4px 6px;' +
      'background:rgba(0,0,0,.6);color:#0f0;font:11px monospace;' +
      'pointer-events:none;white-space:pre';
    document.body.appendChild(this.el);
  }

  /** Call once per frame, right AFTER renderer.render(). */
  tick(): void {
    const now = performance.now();
    const dt = now - this.last;
    this.last = now;
    this.frames++;
    this.acc += dt;
    if (dt > this.worst) this.worst = dt;
    if (now - this.shownAt >= 1000) {
      const i = this.renderer.info;
      this.el.textContent =
        `FPS ${((this.frames * 1000) / this.acc).toFixed(0)}  ` +
        `avg ${(this.acc / this.frames).toFixed(1)}ms  worst ${this.worst.toFixed(0)}ms\n` +
        `calls ${i.render.calls}  tris ${i.render.triangles}\n` +
        `geo ${i.memory.geometries}  tex ${i.memory.textures}`;
      this.frames = 0; this.acc = 0; this.worst = 0; this.shownAt = now;
    }
  }
}

export function createDebugOverlay(r: WebGLRenderer): DebugOverlay | null {
  return new URLSearchParams(location.search).has('debug') ? new DebugOverlay(r) : null;
}
