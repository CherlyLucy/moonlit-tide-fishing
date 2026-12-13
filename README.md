# moonlit-tide-fishing

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/CherlyLucy/moonlit-tide-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/CherlyLucy/moonlit-tide-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Moonlit Tide** — a complete fishing game that plays offline in a desktop browser from its own static files. You are a lantern-boat fisher on a moonlit archipelago for **seven nights**: aim and charge a cast, pick a lure and a depth, hook the bite inside its window, then fight the fish on a tension gauge — and meet the **Queen of the Seventh Night** before the last dawn.

## The game

- **A real cast.** Mouse or ←/→ sets the rod angle, hold mouse/SPACE to charge power (the sweet spot is marked), release to cast. Far casts land in richer water but the fight starts further out; a dotted trajectory and landing ring show exactly where the lure will fall.
- **Lures and depths that matter.** Four lures (Moon Moth, Brine Shrimp, Silver Jig, Glow Pearl) and three depth zones (shallows, mid-water, the deep; W/S to change while waiting). Every species lives at its own depth, haunts its own spots and loves its own lure, so reading the water is the skill.
- **A bite you must read.** A shadow circles the lure, nibbles lie, then the bobber plunges and “!” flashes — hook inside the shrinking window or lose it. Click to jiggle the lure and hurry the bite.
- **A fight, not a mash.** Hold to reel: the fish closes but tension climbs. Ease off before the red snaps the line, never let it go slack or the hook shakes free, and lean the rod (A/D) against the fish's telegraphed runs. Five fight temperaments — steady, surger, dasher, diver, stubborn — and stamina that only drains while your tension sits in the green band.
- **22 original species** across common to legendary — Lantern Sardines, a Paper Koi folded from a love letter, a Lantern Angler with opinions about your lantern, the Tide Leviathan — each drawn in code from its shape and colours, with size, weight, trophy sizes and a codex that fills as you meet them.
- **Five spots, weather, tides, a turning moon.** Sail from Lantern Cove to the Lantern Trench as your catch total grows (sailing costs night; a better boat sails faster). Each of the seven 150-second nights rolls weather (calm, breeze, silver rain, fog, storm edge), the tide turns through the night, and the moon waxes to a full moon on night 5 that draws rarities close.
- **A harbour economy.** Keep fish in the hold or release them for a naturalist's thanks, sell at the shop, deliver three rotating harbour orders for bonuses, and upgrade rod, line (widens the safe band), lantern and boat across three tiers each.
- **Seeded expeditions.** The seed is shown on the HUD and in the URL (`?seed=moonrise-707`); type your own on the title screen and the same seven nights replay for anyone.
- **All original, no assets, no network.** Every island, fish and lantern is canvas drawing; lapping water, cast whistle, bobber plips, reel clicks under load, splash fights and the catch jingle are synthesised with WebAudio. Dawn summaries and a graded final screen (S/A/B/C/D/E) close the expedition.

## Measured, not guessed

The rules live in a pure engine (`game/src/engine.js`, no DOM), so balance was tuned with a headless bot playing full expeditions — depth chosen by expected value, human-rate (180 ms) tension decisions, shop/order/upgrade policy. Over 400 simulated expeditions after tuning: **55.3 fish landed per expedition**, fight outcomes **98.5% landed / 1.5% snapped** overall (legendaries land only **66%** of the time), average fight **11.7 s** (7.6 s commons, 21.4 s legendaries), **16.2/22** codex species met, median score **4,223** (grade A). A scripted headless-Chrome playthrough (title → cast → bite → fight → keep → shop → codex → help → dawn → night 2) passes with no console errors.

## Controls

Mouse aim · hold mouse/SPACE charge & reel · release to cast/ease · 1–4 lures · W/S depth · A/D lean · X reel in · B shop · C codex · H help · N sound · P pause · Esc close.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` directly in a desktop browser. Node 22.18+ is only needed for the local server and the entrypoint:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`. Screenshot scenes are deterministic: `?shot=fight|cast|catch|shop&seed=moonrise-707` (see `shots.json`).

## Layout

- `game/index.html` — the page; loads `game/src/main.js` as a module
- `game/src/` — `data` (22 species, 5 spots, lures, gear, weather, orders), `engine` (pure rules: casting, bites, the tension fight, economy, scoring — no DOM), `art` (the archipelago, boat and every fish, drawn in code), `ui` (HUD, fight gauge, catch card, shop, codex, dawn, grade), `audio` (synthesised WebAudio), `shots` (deterministic screenshot scenes), `random` (seeded RNG), `main` (input + state machine)
- `screenshots/` — four real renders: a surging Moon Swordfish on the line, charging a cast at Ember Reef, a trophy Paper Koi catch card with the night log, and the harbour shop with orders
- `main.ts` — entrypoint that hands the game in; `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `serve.ts` — tiny local static server; `shots.json` — the screenshot scenes

---

<sub>Entered on [make.fun](https://make.fun/?ref=e7a56wa6&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
