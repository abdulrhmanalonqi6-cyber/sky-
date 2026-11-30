# SKY RUNNER VERSE - PROJECT STATUS

Last updated: 2026-12-01
Phase: 1 - Technical Audit (initial report approved)

## Verified baseline
- Git clean, synced with origin/main (HEAD 5656bd6)
- npm run build passes (tsc + vite, ~5s)
- Dependencies: three, typescript, vite (+ @types/three)
- Bundle ~200KB gzip (three.js ~150KB)
- Assets ~7MB (hero.glb 2.1MB, snowfield.m4a 3.7MB)

## Strengths
- Mobile-friendly renderer: antialias off, pixel ratio capped at 2, Lambert materials, no shadow maps
- PlayerData load is protected (try/catch, defaults merge, bestScore Math.max)
- core/ separated: Settings, Progression, PlayerData, GameState
- Automatic APK build via GitHub Actions

## Known issues
- 10 .bak files tracked in Git (*.bak rule misses .bak2..bak7)
- 20+ patch/fix scripts in repo root, src_backup_* folders
- All player data is local (localStorage): coins/progress are editable by the player
- Save errors are silent (empty catch)
- sr_best written by both main.ts and PlayerData (two sources of truth)
- Large files: character.ts ~28KB, main.ts ~22KB
- No tests, no lint

## Not yet verified
- Memory disposal (no dispose in main.ts)
- Real in-game performance on device
- Progression, UIManager, character.ts, hero.glb loading

## Next actions
1. Repo cleanup (needs approval + checkpoint): untrack .bak, fix .gitignore, archive patch scripts
2. On-device gameplay test and performance check
3. Finish audit of unread files
