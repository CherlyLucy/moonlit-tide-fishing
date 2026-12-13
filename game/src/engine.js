// Moonlit Tide — pure game rules, no DOM. The browser shell (main.js) feeds
// input in and draws what comes out; the same functions run headless in the
// balance simulator, so the numbers in the README are measured, not guessed.
//
// The loop: aim and cast (angle + charged power), choose a lure and a depth,
// wait for the bite, hook inside the window, then fight the fish — hold to
// reel, ease off before the line snaps, lean the rod against its runs —
// keep or release the catch, sell at the harbour shop, fill orders, upgrade
// gear, sail to richer spots, and do it for seven nights until the Queen
// of the Seventh Night inspects your lantern.

import { Rng, clamp } from './random.js';
import { SPECIES, SPOTS, LURES, UPGRADES, WEATHERS, TIDES, MOONS, ORDER_GIVERS, NIGHT_SECONDS, TOTAL_NIGHTS, RARITIES } from './data.js';

export const speciesById = (id) => SPECIES.find((s) => s.id === id);
export const lureById = (id) => LURES.find((l) => l.id === id);
export const holdCapacity = (g) => 8 + g.upgrades.boat * 4;
export const safeBand = (g) => ({ lo: 22 - g.upgrades.line * 3, hi: 78 + g.upgrades.line * 4 });

export function createGame(seedText) {
  const rng = new Rng(seedText);
  const g = {
    seed: String(seedText), rng, night: 1, timeLeft: NIGHT_SECONDS,
    coins: 60, earned: 0, spent: 0, caught: 0, released: 0, snapped: 0,
    escaped: 0, missedBites: 0, casts: 0, ordersDone: 0,
    hold: [], codex: {}, log: [], best: null,
    spot: 0, lure: 'moth', ownedLures: ['moth'],
    upgrades: { rod: 0, line: 0, lantern: 0, boat: 0 },
    weather: WEATHERS[0], tideIdx: 0, orders: [], nightCatch: [],
    finished: false,
  };
  setupNight(g, true);
  g.orders = [makeOrder(g), makeOrder(g), makeOrder(g)];
  return g;
}

export function moonName(g) { return MOONS[Math.min(g.night - 1, MOONS.length - 1)]; }
export function tide(g) { return TIDES[g.tideIdx % TIDES.length]; }

function setupNight(g, first = false) {
  g.timeLeft = NIGHT_SECONDS;
  g.nightCatch = [];
  // Night 1 is always kind; later nights roll weather from the seed.
  g.weather = first ? WEATHERS[0] : g.rng.pick(WEATHERS);
  g.tideIdx = g.rng.int(0, 3);
  g.log.push(`Night ${g.night}: ${g.weather.name}, ${moonName(g).toLowerCase()}.`);
}

/** Advance the tide as the night burns down (a quarter of the night each). */
export function tickClock(g, dt) {
  if (g.finished) return 'done';
  g.timeLeft -= dt;
  const elapsed = NIGHT_SECONDS - g.timeLeft;
  g.tideIdx = Math.floor(elapsed / (NIGHT_SECONDS / 4)) % 4;
  if (g.timeLeft <= 0) return 'dawn';
  return 'night';
}

export function nextNight(g) {
  if (g.night >= TOTAL_NIGHTS) { g.finished = true; return 'end'; }
  g.night++;
  setupNight(g);
  return 'night';
}

export function spotUnlocked(g, i) { return g.caught >= SPOTS[i].unlock; }

export function sailTo(g, i) {
  if (i === g.spot || !spotUnlocked(g, i)) return false;
  const cost = Math.max(3, 10 - g.upgrades.boat * 2);
  g.spot = i;
  g.timeLeft = Math.max(1, g.timeLeft - cost);
  g.log.push(`Sailed to ${SPOTS[i].name} (−${cost}s of night).`);
  return true;
}

/** How strongly one species is drawn to this cast. Zero means never here. */
export function speciesWeight(g, sp, depth, castQuality) {
  if (!sp.spots.includes(g.spot)) return 0;
  const lure = lureById(g.lure);
  let w = RARITIES[sp.rarity].weight;
  const depthGap = Math.abs(sp.depth - depth);
  w *= depthGap === 0 ? 1 : depthGap === 1 ? 0.34 : 0.11;
  if (tide(g).depthBonus === sp.depth) w *= 1.5;
  w *= sp.lure === g.lure ? 2.3 : 0.72;
  // Rare fish answer to better lures, lanterns, fog and a fat moon.
  if (sp.rarity >= 2) {
    w *= Math.pow(lure.rare, (sp.rarity - 1) * 0.55);
    w *= 1 + g.upgrades.lantern * 0.12;
    w *= g.weather.rare;
    w *= 0.85 + g.night * 0.04; // the expedition deepens
    if (g.night === 5) w *= 1.25; // full moon
  }
  if (sp.id === 'queen') w *= g.night >= 7 ? 1.1 : g.night >= 6 ? 0.25 : 0.03;
  // A long, clean cast lands in richer water.
  w *= 0.7 + castQuality * (sp.rarity >= 1 ? 0.9 : 0.35);
  return w;
}

export function pickSpecies(g, depth, castQuality) {
  return g.rng.weighted(SPECIES, (sp) => speciesWeight(g, sp, depth, castQuality));
}

/** Seconds until the bobber goes under, for this lure/lantern/weather. */
export function biteDelay(g, depth, castQuality) {
  const lure = lureById(g.lure);
  const rate = lure.bite * g.weather.bite * (1 + g.upgrades.lantern * 0.16) * (0.75 + castQuality * 0.5);
  return clamp(g.rng.range(2.4, 7.2) / rate, 1.1, 9);
}

export function hookWindow(g) {
  return 0.85 + lureById(g.lure).window + g.upgrades.rod * 0.04;
}

/** Roll one hooked fish: species, size, weight and harbour value. */
export function rollCatch(g, depth, castQuality) {
  const sp = pickSpecies(g, depth, castQuality);
  const frac = Math.pow(g.rng.next(), 1.45); // big ones are rarer
  const cm = Math.round(sp.cm[0] + (sp.cm[1] - sp.cm[0]) * frac);
  const kg = Math.max(0.05, Math.pow(cm / 52, 3) * (sp.shape === 'eel' ? 0.5 : sp.shape === 'ray' ? 1.3 : 0.9));
  const trophy = frac > 0.9;
  const value = Math.round(sp.value * (0.55 + frac * 1.25) * (trophy ? 1.8 : 1));
  return { speciesId: sp.id, cm, kg: Math.round(kg * 100) / 100, value, trophy, frac };
}

// ---- the fight -------------------------------------------------------------
// Hold to reel: distance closes and tension climbs. Ease off: tension falls
// but the fish takes line back. Surges are telegraphed by the run direction —
// lean the rod the other way (A/D or ←/→) to bleed tension. Keep tension in
// the safe band to tire the fish; pin it in the red and the line snaps, let
// it go slack and the hook shakes free.

export function createFight(g, catchInfo) {
  const sp = speciesById(catchInfo.speciesId);
  return {
    sp, info: catchInfo, t: 0,
    dist: 13 + catchInfo.cm / 7,
    tension: 38, stamina: 1, strain: 0, slack: 0,
    runDir: g.rng.chance(0.5) ? -1 : 1,
    surgeIn: g.rng.range(1.6, 3.2), surgeLeft: 0, surging: false,
    leanGood: 0, perfect: true,
  };
}

const SURGE = {
  steady: { every: [3.4, 5.2], dur: 0.9, force: 0.75 },
  surger: { every: [2.4, 3.8], dur: 1.5, force: 1.35 },
  dasher: { every: [1.9, 3.0], dur: 0.7, force: 1.15 },
  diver: { every: [2.8, 4.4], dur: 1.2, force: 1.05 },
  stubborn: { every: [4.2, 6.0], dur: 1.8, force: 0.9 },
};

export function stepFight(g, f, input, dt) {
  const band = safeBand(g);
  const power = f.sp.power * (0.45 + 0.55 * f.stamina) * (0.8 + f.info.frac * 0.45);
  f.t += dt;
  // Surge scheduling; a tired fish surges weaker and less often.
  if (f.surging) {
    f.surgeLeft -= dt;
    if (f.surgeLeft <= 0) {
      f.surging = false;
      const s = SURGE[f.sp.pattern];
      f.surgeIn = g.rng.range(s.every[0], s.every[1]) * (1.6 - f.stamina * 0.6);
      f.runDir = g.rng.chance(0.72) ? -f.runDir : f.runDir;
    }
  } else {
    f.surgeIn -= dt;
    if (f.surgeIn <= 0) {
      f.surging = true;
      f.surgeLeft = SURGE[f.sp.pattern].dur;
    }
  }
  const surgeForce = f.surging ? SURGE[f.sp.pattern].force * power : 0;

  // Tension: reeling and surges load the line, easing and good leans unload.
  let dT = input.reel ? 30 + power * 9 : -36;
  dT += surgeForce * 22;
  if (input.lean !== 0) {
    if (input.lean === -f.runDir) { dT -= 15; f.leanGood += dt; }
    else dT += 9;
  }
  dT += Math.sin(f.t * 2.1) * g.weather.sway * 5;
  f.tension = clamp(f.tension + dT * dt, 0, 118);

  // Distance: only a loaded-but-safe line truly gains on the fish.
  if (input.reel) {
    const gain = (2.9 + g.upgrades.rod * 0.55) * (f.tension > band.hi ? 0.45 : 1) * (1.15 - power * 0.22);
    f.dist -= gain * dt;
  } else {
    f.dist += (0.35 + surgeForce * 1.5) * dt;
  }
  f.dist = Math.max(0, f.dist);

  // Stamina drains while tension sits in the band; that is the real clock.
  if (f.tension >= band.lo && f.tension <= band.hi) {
    f.stamina -= dt * (0.05 + g.upgrades.rod * 0.014) * (input.reel ? 1.25 : 0.8) / f.sp.stamina;
  }
  f.stamina = clamp(f.stamina, 0, 1);
  if (f.stamina <= 0) f.dist = Math.min(f.dist, Math.max(0, f.dist - dt * 3.2));

  // Failure pressure at both ends of the gauge.
  if (f.tension > 94) { f.strain += dt * (f.tension - 92) / 9; f.perfect = false; }
  else f.strain = Math.max(0, f.strain - dt * 0.8);
  if (f.tension < 9) { f.slack += dt; f.perfect = false; }
  else f.slack = Math.max(0, f.slack - dt * 1.6);

  if (f.dist <= 0) return 'caught';
  if (f.strain > 0.55 + g.upgrades.line * 0.4) return 'snapped';
  if (f.slack > 1.5) return 'escaped';
  return 'fighting';
}

// ---- hold, shop, orders ----------------------------------------------------

export function keepCatch(g, info) {
  const sp = speciesById(info.speciesId);
  g.caught++;
  const entry = g.codex[info.speciesId] || { count: 0, bestCm: 0 };
  const isNew = entry.count === 0;
  entry.count++;
  entry.bestCm = Math.max(entry.bestCm, info.cm);
  g.codex[info.speciesId] = entry;
  if (!g.best || info.value > g.best.value) g.best = { ...info, name: sp.name };
  g.nightCatch.push(info);
  if (g.hold.length < holdCapacity(g)) g.hold.push(info);
  else { // hold full: the harbour buys the overflow on the spot, at a discount
    const paid = Math.round(info.value * 0.7);
    g.coins += paid; g.earned += paid;
    g.log.push(`Hold full — sold the ${sp.name} off the rail for ${paid}c.`);
  }
  return { isNew };
}

export function releaseCatch(g, info) {
  g.released++;
  const sp = speciesById(info.speciesId);
  const entry = g.codex[info.speciesId] || { count: 0, bestCm: 0 };
  const isNew = entry.count === 0;
  entry.count++;
  entry.bestCm = Math.max(entry.bestCm, info.cm);
  g.codex[info.speciesId] = entry;
  g.caught++;
  g.nightCatch.push(info);
  // A released fish tells the others where the lantern is: small luck bonus
  // paid as coins from a grateful harbour naturalist, scaled by rarity.
  const thanks = 3 + sp.rarity * 6;
  g.coins += thanks; g.earned += thanks;
  return { isNew, thanks };
}

export function holdValue(g) { return g.hold.reduce((s, c) => s + c.value, 0); }

export function sellAll(g) {
  const total = holdValue(g);
  g.coins += total; g.earned += total;
  const n = g.hold.length;
  g.hold = [];
  if (n) g.log.push(`Sold ${n} fish for ${total} coins.`);
  return total;
}

export function buyUpgrade(g, id) {
  const track = UPGRADES.find((u) => u.id === id);
  const tier = g.upgrades[id];
  if (tier >= 3) return 'max';
  const cost = track.costs[tier];
  if (g.coins < cost) return 'poor';
  g.coins -= cost; g.spent += cost;
  g.upgrades[id]++;
  g.log.push(`Bought ${track.tiers[tier + 1]} for ${cost}c.`);
  return 'bought';
}

export function buyLure(g, id) {
  const lure = lureById(id);
  if (g.ownedLures.includes(id)) { g.lure = id; return 'equipped'; }
  if (g.coins < lure.cost) return 'poor';
  g.coins -= lure.cost; g.spent += lure.cost;
  g.ownedLures.push(id);
  g.lure = id;
  g.log.push(`Bought the ${lure.name} for ${lure.cost}c.`);
  return 'bought';
}

export function makeOrder(g) {
  const giver = g.rng.pick(ORDER_GIVERS);
  const kind = g.rng.pick(['species', 'species', 'rarity', 'weight']);
  if (kind === 'species') {
    const pool = SPECIES.filter((s) => s.rarity <= 2 && s.spots.some((i) => spotUnlocked(g, i)));
    const sp = g.rng.pick(pool);
    const need = g.rng.int(1, 3);
    return { kind, giver, speciesId: sp.id, need, reward: Math.round(sp.value * need * 1.9) + 15,
      text: `${need} × ${sp.name}` };
  }
  if (kind === 'rarity') {
    const rarity = g.rng.int(1, 2);
    return { kind, giver, rarity, need: 1, reward: rarity === 2 ? 95 : 45,
      text: `1 × ${RARITIES[rarity].name}+ fish` };
  }
  const kg = g.rng.pick([2, 4, 7]);
  return { kind, giver, kg, need: 1, reward: kg * 14 + 20, text: `1 fish over ${kg} kg` };
}

/** Which hold items an order would take, or null if it cannot be filled. */
export function orderMatch(g, order) {
  if (order.kind === 'species') {
    const idx = g.hold.map((c, i) => (c.speciesId === order.speciesId ? i : -1)).filter((i) => i >= 0);
    return idx.length >= order.need ? idx.slice(0, order.need) : null;
  }
  const idx = g.hold.findIndex((c) => order.kind === 'rarity'
    ? speciesById(c.speciesId).rarity >= order.rarity
    : c.kg >= order.kg);
  return idx >= 0 ? [idx] : null;
}

export function deliverOrder(g, i) {
  const order = g.orders[i];
  const match = order && orderMatch(g, order);
  if (!match) return false;
  g.hold = g.hold.filter((_, j) => !match.includes(j));
  g.coins += order.reward; g.earned += order.reward;
  g.ordersDone++;
  g.log.push(`Order for ${order.giver} filled: +${order.reward}c.`);
  g.orders[i] = makeOrder(g);
  return true;
}

export function codexCount(g) { return Object.keys(g.codex).length; }

export function scoreGame(g) {
  const parts = {
    earned: g.earned,
    codex: codexCount(g) * 30,
    caught: g.caught * 6,
    orders: g.ordersDone * 45,
    best: g.best ? g.best.value : 0,
    released: g.released * 4,
  };
  const total = Object.values(parts).reduce((a, b) => a + b, 0);
  const grade = total >= 4600 ? 'S' : total >= 3600 ? 'A' : total >= 2800 ? 'B'
    : total >= 2000 ? 'C' : total >= 1300 ? 'D' : 'E';
  return { parts, total, grade };
}
