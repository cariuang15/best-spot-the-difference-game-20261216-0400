# Senja di Pelabuhan — Harbor at Dusk

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/cariuang15/best-spot-the-difference-game-20261216-0400/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/cariuang15/best-spot-the-difference-game-20261216-0400/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![make.fun](https://make.fun/badge.svg)](https://make.fun/c/best-spot-the-difference-game-20261216-0400)
[![play](https://img.shields.io/badge/play-offline%20in%20browser-ffb84d)](game/index.html)
[![license](https://img.shields.io/badge/license-MIT-2a9d8f)](LICENSE)

A spot-the-difference game across five hand-drawn Indonesian scenes at
dusk: a harbour with a lighthouse and fishing boats, a night market
strung with lanterns, a city park with a clock tower and fountain, an
aquarium with a treasure chest, and a bakery street. Every picture is
drawn with canvas paths at runtime — no images, no libraries, no
network — so the game plays fully offline.

## How to play

Two near-identical pictures sit side by side. The right one carries
eight quiet changes: a bird flies away, a sign changes its word, a
lantern goes out, a cat wanders off. Click (or tap) each difference on
either picture to ring it in gold before the evening light — the timer
bar — runs out.

- **Combo scoring:** quick finds in a row earn bonus points.
- **Wrong clicks** dim the light by five seconds.
- **Hint (H):** a lantern glow pulses near one hidden difference, -40.
- **Zoom lens (Z):** a 2x magnifier follows your pointer over a picture.
- **Scenes:** tap the numbered dots, or press N / arrow keys for the
  next scene. Finishing a scene earns a time bonus and an S/A/B/C grade.

## Run it

Serve the folder and open the page:

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` directly in a desktop browser.

## Layout

- `game/` — the static game (`index.html` + `src/main.js`, plain canvas).
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes the judge's `dossier.json`.
- `screenshots/` — 1280x720 captures of real gameplay poses
  (`?shot=play|market|park|complete`).

Entered in the make.fun bounty
`best-spot-the-difference-game-20261216-0400`.
