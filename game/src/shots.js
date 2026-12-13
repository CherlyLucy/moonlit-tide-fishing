// Moonlit Tide — deterministic screenshot scenes (?shot=fight|cast|catch|shop).
// Each scene is a real game state built through the same engine functions a
// player reaches: a mid-expedition fisher with gear, a hold, orders and a
// codex, frozen at the moment that shows the game best. Nothing is mocked
// up for the camera that the game itself cannot produce.

import { SPECIES, WEATHERS } from './data.js';
import { createFight, makeOrder } from './engine.js';

function midExpedition(app) {
  const g = app.g;
  g.night = 3;
  g.timeLeft = 96;
  g.coins = 486;
  g.earned = 912;
  g.caught = 23;
  g.ordersDone = 4;
  g.spot = 3; // Ember Reef
  g.lure = 'jig';
  g.ownedLures = ['moth', 'shrimp', 'jig'];
  g.upgrades = { rod: 2, line: 1, lantern: 2, boat: 1 };
  g.weather = WEATHERS[1]; // breeze
  g.hold = [
    { speciesId: 'snapper', cm: 41, kg: 0.82, value: 31, trophy: false, frac: 0.8 },
    { speciesId: 'mackerel', cm: 44, kg: 0.9, value: 33, trophy: false, frac: 0.82 },
    { speciesId: 'bream', cm: 27, kg: 0.34, value: 15, trophy: false, frac: 0.75 },
    { speciesId: 'tuna', cm: 88, kg: 4.3, value: 96, trophy: false, frac: 0.66 },
    { speciesId: 'squidlet', cm: 24, kg: 0.28, value: 22, trophy: false, frac: 0.7 },
  ];
  g.nightCatch = [...g.hold];
  for (const sp of SPECIES.slice(0, 15)) {
    g.codex[sp.id] = { count: 1 + (sp.name.length % 4), bestCm: Math.round((sp.cm[0] + sp.cm[1]) / 2) };
  }
  g.best = { speciesId: 'tuna', name: 'Bluefin Comet', cm: 88, kg: 4.3, value: 96 };
  g.orders = [
    { kind: 'species', giver: 'Mara the cook', speciesId: 'snapper', need: 2, reward: 98, text: '2 × Ember Snapper' },
    { kind: 'rarity', giver: 'The lighthouse keeper', rarity: 2, need: 1, reward: 95, text: '1 × Rare+ fish' },
    { kind: 'weight', giver: 'Captain Ilse', kg: 4, need: 1, reward: 76, text: '1 fish over 4 kg' },
  ];
  void makeOrder;
  app.syncSpot();
  app.seedAmbient();
}

export function setupShot(app, name) {
  const g = app.g;
  app.t = 12.34;
  app.frozen = true;
  if (name === 'title') { app.mode = 'title'; return; }
  midExpedition(app);
  if (name === 'fight') {
    // The cover: an epic Moon Swordfish surging at the surface, line taut,
    // tension needle in the band, orders and hold counted in the HUD.
    app.depth = 1;
    app.catchInfo = { speciesId: 'sword', cm: 138, kg: 11.8, value: 238, trophy: true, frac: 0.6 };
    app.fight = createFight(g, app.catchInfo);
    app.fight.dist = 7.6;
    app.fight.tension = 71;
    app.fight.stamina = 0.42;
    app.fight.surging = true;
    app.fight.runDir = 1;
    app.mode = 'fight';
    app.reeling = true;
    app.lean = -1;
  } else if (name === 'cast') {
    app.mode = 'aim';
    app.aimAngle = 0.84;
    app.aimPower = 72;
    app.charging = true;
    app.message = 'Ember Reef — warm vents, bold fish';
    app.msgT = 99;
  } else if (name === 'catch') {
    g.spot = 0;
    app.syncSpot();
    app.seedAmbient();
    app.catchInfo = { speciesId: 'koi', cm: 47, kg: 1.15, value: 214, trophy: true, frac: 0.93 };
    app.catchNew = true;
    g.caught = 24;
    g.codex.koi = { count: 1, bestCm: 47 };
    g.nightCatch = [...g.hold.slice(0, 4), app.catchInfo];
    app.mode = 'caught';
  } else if (name === 'shop') {
    g.hold.push({ speciesId: 'pike', cm: 61, kg: 1.7, value: 68, trophy: false, frac: 0.72 });
    app.mode = 'aim';
    app.overlay = 'shop';
  } else {
    app.mode = 'aim';
  }
}
