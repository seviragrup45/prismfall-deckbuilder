[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/seviragrup45/prismfall-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/seviragrup45/prismfall-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

# Prismfall

A roguelike deckbuilder inside a tower of crystal. You are a floating prism
core. Climb 10 floors of rooms, shatter geometric constructs with your deck,
and break **the Facet Crown** at the top — or fall trying. Every run is
seeded, death is permanent, and the map always ends at the boss.

Built for the make.fun bounty
[Make the best roguelike deckbuilder game](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).
Plain canvas + ES modules: no build step, no network, no sound, no images —
every construct, card and shard is drawn with shapes.

## How to play

- **Map:** click a glowing room (or press `1`–`4`, or arrows + `Enter`).
  Battles pay a card + gold, Elites pay a relic, Rests heal or upgrade,
  Caches hold gold + a card choice. The boss waits on floor 10.
- **Combat:** you have **3 Energy** and 5 cards each turn. Click a card,
  then click a target construct if it needs one. Enemy **intents** are shown
  above each construct — block the big hits, race the charges.
- **Keys:** `1`–`5` play/select cards, `Space`/`E` ends the turn, `D` opens
  your deck, `Esc` cancels.
- **Keywords:** *Cracked* takes +50% damage, *Dimmed* deals −25%,
  *Amplify* adds damage to every hit, *Fracture* ticks HP each round,
  *Shatter* removes a card for the combat, *Retain* keeps it in hand.
- **Rewards:** after each battle choose 1 of 3 cards (or skip). Rest to
  heal 30% or permanently upgrade a card (`+`). Elites grant relics.
- **Seeds:** add `?seed=N` to the address for a fixed, shareable tower.
  Three difficulties: Calm, Standard, Harsh.

## Features

- 32 original cards (attacks, skills, powers; common/uncommon/rare),
  8 relics, 6 geometric construct types with telegraphed intent patterns
- Branching 10-floor room map that always ends in a boss room
- Turn-based combat with Block, statuses, multi-hit and area cards,
  floating damage numbers and shattering constructs
- Full run arc: title → map → combat/reward/rest → victory or defeat
  with run statistics

## Run locally

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve the `game/` folder with any static file server. To package the
make.fun entry exactly as the grader sees it:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/src/config.js` — canvas, palette, difficulties
- `game/src/random.js` — seeded RNG (a run is its seed)
- `game/src/cards.js` — 32 card definitions, relics, reward rolls
- `game/src/enemies.js` — construct types and intent patterns
- `game/src/map.js` — the layered room graph
- `game/src/combat.js` — combat state and rules
- `game/src/run.js` — run state, rewards, rest, relics
- `game/src/render.js` — every screen, drawn with canvas shapes
- `game/src/input.js` — mouse/keyboard in game coordinates
- `game/src/main.js` — screen state machine and animation loop
- `game/src/shots.js` — `?shot=` screenshot staging through real rules
