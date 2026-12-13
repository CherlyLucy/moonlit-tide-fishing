// Seeded randomness for Moonlit Tide. One string seed drives the whole
// expedition — weather, bites, species, sizes and fights — so a seed in the
// URL (?seed=...) replays the same seven nights for anyone who opens it.

/** Hash a seed string into a 32-bit integer (xmur3-style). */
export function hashSeed(text) {
  let h = 1779033703 ^ text.length;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^= h >>> 16) >>> 0;
}

/** A small fast PRNG (mulberry32) with the helpers the game actually uses. */
export class Rng {
  constructor(seedText) {
    this.seedText = String(seedText);
    this.state = hashSeed(this.seedText) || 1;
    this.calls = 0;
  }
  next() {
    this.calls++;
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(lo, hi) { return lo + this.next() * (hi - lo); }
  int(lo, hi) { return lo + Math.floor(this.next() * (hi - lo + 1)); }
  chance(p) { return this.next() < p; }
  pick(list) { return list[Math.floor(this.next() * list.length)]; }
  /** Weighted pick: items carry a numeric weight from weightOf(item). */
  weighted(list, weightOf) {
    let total = 0;
    for (const item of list) total += Math.max(0, weightOf(item));
    if (total <= 0) return null;
    let roll = this.next() * total;
    for (const item of list) {
      roll -= Math.max(0, weightOf(item));
      if (roll <= 0) return item;
    }
    return list[list.length - 1];
  }
  shuffle(list) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
  /** A child stream for one named purpose, stable whatever else was rolled. */
  fork(label) {
    return new Rng(`${this.seedText}::${label}`);
  }
}

/** Clamp helper shared by engine and rendering. */
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const lerp = (a, b, t) => a + (b - a) * t;
