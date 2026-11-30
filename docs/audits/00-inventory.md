# Inventory
Tue Dec  1 01:31:50 +03 2026
## Lines per file
     1 src/vite-env.d.ts
     9 src/counter.ts
    58 src/core/TouchAbilities.ts
    61 src/core/GameState.ts
    62 src/fx.ts
    63 src/glbCharacter.ts
    71 src/core/Settings.ts
    78 src/skyShips.ts
    85 src/props.ts
    89 src/cyberGear.ts
   104 src/core/PlayerData.ts
   105 src/chaserCar.ts
   106 src/core/Characters.ts
   121 src/core/Worlds.ts
   131 src/powerups.ts
   134 src/core/MusicManager.ts
   184 src/core/Progression.ts
   198 src/cyberCity.ts
   272 src/scenery.ts
   352 src/hero3DModels.ts
   477 src/ui/UIManager.ts
   518 src/main.ts
   672 src/character.ts
  3951 total
## localStorage
src/main.ts:250:    try { localStorage.setItem('sr_best', String(best)); } catch { /* ignore */ }
src/core/GameState.ts:20:  public lang: Lang = (localStorage.getItem('sr_lang') as Lang) || 'ar';
src/core/GameState.ts:21:  public worldId: string = localStorage.getItem('sr_world') || 'cyber_neon';
src/core/GameState.ts:36:    try { localStorage.setItem('sr_world', id); } catch { /* ignore */ }
src/core/GameState.ts:46:    try { localStorage.setItem('sr_lang', this.lang); } catch { /* ignore */ }
src/core/PlayerData.ts:25:    try { legacyBest = Number(localStorage.getItem('sr_best') || 0); } catch { /* ig
src/core/PlayerData.ts:37:      const raw = localStorage.getItem(KEY);
src/core/PlayerData.ts:55:      localStorage.setItem(KEY, JSON.stringify(this.data));
src/core/PlayerData.ts:56:      localStorage.setItem('sr_best', String(this.data.bestScore));
src/core/Progression.ts:90:      const raw = localStorage.getItem(KEY);
src/core/Progression.ts:99:    try { localStorage.setItem(KEY, JSON.stringify(this.state)); } catch { /* ignor
src/core/Settings.ts:21:      const raw = localStorage.getItem(KEY);
src/core/Settings.ts:29:    try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch { /* ignore */
src/core/MusicManager.ts:13:    const saved = localStorage.getItem(STORAGE_KEY);
src/core/MusicManager.ts:64:    localStorage.setItem(STORAGE_KEY, on ? '1' : '0');
## Build
dist/index.html                   1.63 kB │ gzip:   0.91 kB
dist/assets/index-yX9OgtY1.css   19.70 kB │ gzip:   4.44 kB
dist/assets/index-BkuoX6BC.js   135.00 kB │ gzip:  44.37 kB
dist/assets/three-TyV-xr0a.js   603.54 kB │ gzip: 149.77 kB
✓ built in 6.13s
