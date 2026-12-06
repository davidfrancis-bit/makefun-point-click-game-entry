[![make.fun](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/davidfrancis-bit/makefun-point-click-game-entry/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/davidfrancis-bit/makefun-point-click-game-entry/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)

# The Lighthouse Keeper's Last Night

A small point-and-click adventure, built for the [make.fun bounty "Make the best point and click game"](https://make.fun/bounty/best-point-and-click-game-20261206-2000).

Old Maren has kept the cliff lighthouse for forty years. Tonight is her last
night — and a storm is coming. A ship rounds the point before dawn, and the
great lamp is cold and dry. Light it before the storm takes her.

## How to play

Open `game/index.html` in a desktop browser. No build step, no network — the
game is plain static files, and all art and sound are made in code.

- **Click to walk** — Maren walks where you click, at once.
- **Click a glowing marker** — examine it, talk to it, pick it up, or walk
  through it. Every hotspot is labelled, and hovering says what will answer.
- **Click an item, then click where to use it** — the inventory strip is
  always at the bottom.
- **Esc** closes dialogue · **Tab** cycles hotspots · **H** shows a hint ·
  **M** toggles sound.

## The story

Feed Pip the gull a fish and he will trade you the brass key from his nest.
The cottage holds the oil can and the matches. Oil the lamp, strike a match,
and the light blooms gold across the black water. Old Tomas, the sailor ghost
at the dock, remembers everything you do — talk to him before the lamp is lit,
and again after.

## Files

- `game/` — the playable game (canvas, no libraries, no network requests)
  - `game/src/world.js` — scenes, hotspots, and the puzzle state machine
  - `game/src/dialogue.js` — every spoken line, and the NPCs' memory
  - `game/src/render.js` — all the painting: scenes, characters, inventory
  - `game/src/input.js` — mouse and keyboard
  - `game/src/audio.js` — WebAudio synthesis, no audio files
  - `game/src/inventory.js` — what Maren carries
  - `game/src/shots.js` — the staged screenshot scenes
  - `game/src/config.js` — constants and the palette
- `test/logic.test.mjs` — unit and logic tests (`node --test test/logic.test.mjs`)
- `screenshots/` — four real renders of the game's own code in headless Chrome
- `main.ts` — the entry program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` (run with
  `MAKEFUN_OUTPUT_DIR=out node main.ts`)

## License

SPDX-License-Identifier: MIT — see [LICENSE](LICENSE).
