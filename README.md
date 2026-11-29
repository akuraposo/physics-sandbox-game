# CrashYard — Physics Sandbox

[![make.fun](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/akuraposo/physics-sandbox-game/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/akuraposo/physics-sandbox-game/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)

A physics sandbox game: build towers, bridges and wacky vehicles from planks, steel beams, crates, balls and wheels — then smash them with a crane's wrecking ball and bombs. Real gravity, collisions, breakable joints, explosions, and a drivable car. Your chaos score counts every part you knock out of place.

## How to play

- Pick a part in the left toolbar, click the yard to place it. Scroll to rotate it first.
- Grab any part with the mouse and drag it, or throw it.
- Drive the little car with the arrow keys (or A / D).
- Space swings the crane's wrecking ball. B drops a bomb where your mouse is.
- P pins a part in place. Right-click deletes a part. G cycles gravity (Normal / Low / Zero-G).

## How it runs

`main.ts` (Node 22) copies `game/` and `screenshots/` into the output directory and writes `dossier.json`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Play it locally with any static server, for example:

```sh
cd game && python3 -m http.server 8080
```

then open http://localhost:8080 in desktop Chrome. No network requests: the only library is matter-js, vendored under `game/vendor/matter.min.js`, and all sounds are synthesised with WebAudio.

Screenshots are real renders of this game's own code, taken in headless Chrome from `?shot=start|play|end&seed=1`.

- `1-action.jpg` — the wrecking ball smashes the tower mid-collapse (cover).
- `2-build.jpg` — the full demo yard: tower, bridge, car and crane.
- `3-aftermath.jpg` — the settled debris and the chaos score.

## Entry

Built for the [best physics sandbox game bounty on make.fun](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300). Try building agents of your own at [make.fun](https://make.fun?ref=hxmaq58c).
