import os, subprocess, sys
from pathlib import Path

os.chdir(Path.home() / "sky-runner")

def run(cmd):
    r = subprocess.run(cmd, shell=True, capture_output=True, text=True)
    return r.returncode, (r.stdout + r.stderr).strip()

def step(m): print("\n==> " + m)

FILES = {}

FILES["src/engine/QualityManager.ts"] = r"""import { Vector2 } from 'three';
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
"""

FILES["src/core/ProfileStore.ts"] = r"""export interface Envelope<T> {
  version: number;
  updatedAt: number;
  data: T;
}

export interface ProfileStore<T> {
  load(): Promise<Envelope<T> | null>;
  save(data: T): Promise<void>;
}

/** Local implementation. A CloudProfileStore will implement the same interface later. */
export class LocalProfileStore<T> implements ProfileStore<T> {
  constructor(private key: string, private version = 1) {}

  async load(): Promise<Envelope<T> | null> {
    try {
      const raw = localStorage.getItem(this.key);
      if (!raw) return null;
      const p = JSON.parse(raw);
      if (p && typeof p.version === 'number' && 'data' in p) return p as Envelope<T>;
      return { version: 0, updatedAt: 0, data: p as T }; // legacy unversioned save
    } catch {
      return null;
    }
  }

  async save(data: T): Promise<void> {
    try {
      localStorage.setItem(
        this.key,
        JSON.stringify({ version: this.version, updatedAt: Date.now(), data })
      );
    } catch {
      /* storage full or blocked */
    }
  }
}
"""

FILES["docs/ARCHITECTURE.md"] = r"""# SKY RUNNER VERSE - Architecture

Status: Phase 0 (audit and baseline). Statements here are verified only where marked.

## Verified
- TypeScript + Three.js + Vite 5, builds successfully.
- Game loop uses renderer.setAnimationLoop in src/main.ts.
- Best score is stored in two places (localStorage sr_best and playerData.data.bestScore).
- GitHub Actions builds an Android APK through Capacitor.

## Target
Client (Three.js) <-> Server (Node, authoritative) <-> PostgreSQL.
See the Master Development Prompt for the full plan.

## Next
1. Measure with ?debug=1 on the Pixel 6 Pro.
2. Wire QualityManager into the loop.
3. Unify score storage behind ProfileStore.
"""

FILES["docs/CLAIMS.md"] = r"""# Claims ledger

| Claim | Status | Evidence needed |
| --- | --- | --- |
| Playable 3D mobile game | Verified on device (screenshot) | Baseline numbers |
| Cloud player data | NOT true | Two-device demo |
| Multiplayer | NOT true | Two phones, one room |
| Users / revenue | NOT true | Analytics export |
"""

FILES["docs/ROADMAP.md"] = r"""# Roadmap (order, not dates)

P0 Audit and baseline -> P1 Foundation -> P2 Accounts and cloud -> P3 First multiplayer
-> P4 Driving and streaming -> P5 Social and economy -> P6 Beta and scale.
Each phase ends at a gate that needs recorded evidence.
"""

FILES["docs/CHANGELOG.md"] = r"""# Changelog

- Phase 0: debug overlay (?debug=1), inventory, QualityManager and ProfileStore (not wired yet).
"""

step("Check project")
if not Path("src/main.ts").exists():
    sys.exit("src/main.ts not found. Run from ~/sky-runner.")

step("Typecheck current code")
code, out = run("npx tsc --noEmit")
if code != 0:
    print(out); sys.exit("tsc failed BEFORE any change. Nothing was modified.")
print("OK")

step("Commit overlay wiring and tag baseline")
run("git add src/main.ts src/engine docs")
print(run('git commit -m "feat(engine): wire debug overlay (?debug=1)"')[1][:200])
run("git tag baseline-v0")

created = []
def rollback(why, out=""):
    for f in created:
        try: Path(f).unlink()
        except Exception: pass
    print(out[-1500:])
    sys.exit("FAILED: " + why + ". New files removed. Your game is unchanged.")

step("Create new files (existing files are never overwritten)")
for path, content in FILES.items():
    p = Path(path)
    if p.exists():
        print("skip (exists): " + path); continue
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(content, encoding="utf-8")
    created.append(path)
    print("created: " + path)

step("Typecheck with new files")
code, out = run("npx tsc --noEmit")
if code != 0: rollback("tsc errors", out)
print("OK")

step("Build")
code, out = run("npm run build 2>&1")
if code != 0: rollback("build failed", out)
build_lines = [l for l in out.splitlines() if "dist/" in l or "built in" in l]
print("\n".join(build_lines))

step("Collect findings")
parts = ["# Findings", "## Build", "\n".join(build_lines)]
for title, cmd in [
    ("Lines per file", "wc -l src/*.ts src/*/*.ts | sort -n | tail -15"),
    ("Resolution and resize in main.ts", "grep -n 'setPixelRatio\\|resize\\|setSize' src/main.ts | cut -c1-110"),
    ("localStorage usage", "grep -rn 'localStorage' src --include=*.ts | cut -c1-110"),
]:
    parts += ["## " + title, run(cmd)[1]]
Path("docs/audits").mkdir(parents=True, exist_ok=True)
Path("docs/audits/01-findings.txt").write_text("\n".join(parts), encoding="utf-8")
print("\n".join(parts))

step("Commit and push")
run("git add -A src docs tools")
print(run('git commit -m "feat: add QualityManager, ProfileStore and project docs (not wired)"')[1][:200])
print(run("git push && git push --tags")[1][-300:])
print("\nDONE. Open Chrome: localhost:5173/?debug=1 after npm run dev -- --host")
