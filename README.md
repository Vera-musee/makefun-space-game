[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Vera-musee/makefun-space-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Vera-musee/makefun-space-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# Starlight Prospector

An original space exploration game for make.fun's "Make the best space
exploration game" bounty ($175). You pilot the survey skiff **SS Kestrel**
through the procedurally generated **Veridia Reach**: survey 8 worlds, find
5 Precursor relics, mind your fuel — and don't kiss the asteroids.

## How to play

Serve the game (any static server) and open `game/index.html` in a desktop
browser. No network, no build step:

```sh
cd game && python3 -m http.server 8080   # then open http://localhost:8080
```

- **WASD / arrow keys** — thrust and steer (thrust burns fuel)
- **S / Space** — brake
- **E (hold)** — survey a world when close and slow, or refuel at Kestrel Station
- **Click a planet** — set a course (green dashed nav line)
- **P** — pause, **M** — mute, **R** — restart

Win by surveying all 8 worlds. Lose by hull breach (asteroids) or by running
dry, adrift, far from the station. Fuel caches drift in open space; the
station refuels for 10 credits a tank.

## What's inside

- `game/index.html` — the page; everything is drawn on one canvas
- `game/src/config.js` — tuning constants (world size, ship physics, prices)
- `game/src/random.js` — seeded RNG so the Reach is the same every run
- `game/src/world.js` — the 8 worlds, the station, the asteroid belt, fuel caches
- `game/src/input.js` — keyboard + mouse state
- `game/src/audio.js` — WebAudio bleeps, generated in code (no sound files)
- `game/src/render.js` — all drawing: starfield, planets, ship, HUD, log, minimap
- `game/src/main.js` — game loop, physics, survey, states, screenshot staging
- `main.ts` — the entry program: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` with the vendored make.fun library
- `vendor/makefun-game.ts` — the kit's library, unchanged
- `screenshots/` — 3 real renders of the game in a browser

Screenshot staging: the game reads `?shot=start|play|survey` to set up a real
game state for a screenshot (title screen, mid-flight, mid-survey).

## License

MIT — see `LICENSE`.
