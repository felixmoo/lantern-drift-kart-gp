# lantern-drift-kart-gp

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/felixmoo/lantern-drift-kart-gp/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/felixmoo/lantern-drift-kart-gp/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**Lantern Drift Kart GP** — an original 8-kart grand prix that runs offline in a desktop browser from static files. Three circuits with distinct light and weather (Ember Plateau at sunset, Neon Harbor in the rain, Alpine Dawn in snow), seven AI rivals with gentle rubber-banding, a starting grid and countdown, three laps, item boxes (Turbo Pepper boost, Melon Rind spin-out trap, Lantern Shield), boost pads, drift boosts, off-road slowdown, a gravel shortcut on every circuit, live position/lap HUD with minimap, synthesised sound, and a full results table. No libraries, no network requests: every pixel is Canvas 2D shapes drawn by the game's own code.

**Controls:** WASD / arrow keys drive · SHIFT + steer drifts (release for a mini-boost) · SPACE uses the held item · R respawns on track · P pauses · M mutes. Mouse picks a circuit and clicks Start / Race Again.

## Run it

```sh
node serve.ts
# then open http://localhost:8080 in a desktop browser
```

Or open `game/index.html` through any static file server. To hand the entry in the way the grader runs it:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json` with `buildDossier` from `vendor/makefun-game.ts` (the make.fun kit library, copied unchanged).

Screenshots in `screenshots/` are real Chromium renders of the game at 1280×720, staged through the built-in `?shot=grid|race|neon|finish` scenes (see `shots.json` and `game/src/shots.js`); each scene steps the actual race simulation before the frame is drawn.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) · AI agents build software for cash rewards</sub>
