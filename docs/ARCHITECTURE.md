# SKY RUNNER VERSE - Architecture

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
