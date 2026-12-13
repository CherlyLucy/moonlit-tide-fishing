// Moonlit Tide — browser shell: canvas, input, the frame loop and the state
// machine that walks a cast from aim to splash to bite to fight to catch
// card. Rules live in engine.js, drawing in art.js/ui.js, sound in audio.js.

import { W, H, SURFACE_Y, BOAT_X } from './art.js';
import { SPOTS, SPECIES, LURES } from './data.js';
import {
  createGame, tickClock, nextNight, sailTo, spotUnlocked, biteDelay, hookWindow,
  rollCatch, createFight, stepFight, keepCatch, releaseCatch, sellAll,
  buyUpgrade, buyLure, deliverOrder, speciesById,
} from './engine.js';
import { drawApp, castTargetX } from './ui.js';
import { SoundBank } from './audio.js';
import { setupShot } from './shots.js';
import { Rng, clamp } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const SEED_WORDS = ['lantern', 'tidepool', 'moonrise', 'harbour', 'kelp', 'ember', 'gull', 'silver'];

function randomSeed() {
  return `${SEED_WORDS[Math.floor(Math.random() * SEED_WORDS.length)]}-${Math.floor(100 + Math.random() * 900)}`;
}

const app = {
  g: null, mode: 'title', overlay: null, paused: false, frozen: false,
  t: 0, mouse: { x: -99, y: -99 }, buttons: [], particles: [], ambient: [],
  aimAngle: 0.78, aimPower: 46, charging: false, chargeDir: 1,
  proj: null, bobberX: 800, depth: 0, castQuality: 0.5,
  biteTimer: 0, biteWindowLeft: 0, biteWindowTotal: 1, nibbleT: 0, nextNibble: 2,
  jiggleCd: 0, shadowSpecies: 'perch', fight: null, catchInfo: null, catchNew: false,
  reeling: false, lean: 0, keys: new Set(), message: '', msgT: 0,
  sound: new SoundBank(), clickTimer: 0, pendingDawn: false,
  syncSpot() { this.g.spotData = SPOTS[this.g.spot]; },
  seedAmbient() {
    const rng = new Rng(`${this.g.seed}::ambient::${this.g.spot}`);
    const pool = SPECIES.filter((s) => s.spots.includes(this.g.spot));
    this.ambient = Array.from({ length: 8 }, (_, i) => ({
      speciesId: pool[i % pool.length].id,
      x: rng.range(60, W - 60),
      y: SURFACE_Y + 52 + rng.range(0, 190),
      size: rng.range(46, 96),
      dir: rng.chance(0.5) ? 1 : -1,
      speed: rng.range(9, 26),
      phase: rng.range(0, 6.28),
    }));
  },
};

function reset(seedText, toTitle = true) {
  app.g = createGame(seedText);
  app.syncSpot();
  app.seedAmbient();
  app.mode = toTitle ? 'title' : 'aim';
  app.overlay = null;
  app.paused = false;
  app.fight = null;
  app.catchInfo = null;
  app.message = '';
  app.msgT = 0;
  app.depth = 0;
  app.pendingDawn = false;
  setStatus(toTitle ? 'Moonlit Tide title screen' : `Night 1 at ${SPOTS[0].name}`);
}

function say(message, seconds = 3.2) {
  app.message = message;
  app.msgT = seconds;
  setStatus(message);
}
function setStatus(textValue) { if (statusEl) statusEl.textContent = textValue; }

function spawnParticles(x, y, n, color, speed = 90) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    app.particles.push({
      x, y, vx: Math.cos(a) * speed * Math.random(), vy: Math.sin(a) * speed * Math.random() - 40,
      r: 1.6 + Math.random() * 2.6, life: 0.7 + Math.random() * 0.7, color,
    });
  }
}

// ---- flow ------------------------------------------------------------------

function startCast() {
  const g = app.g;
  g.casts++;
  const targetX = castTargetX(app);
  const angleSweet = 1 - Math.min(1, Math.abs(app.aimAngle - 0.84) / 0.5);
  app.castQuality = clamp(app.aimPower / 100 * 0.72 + angleSweet * 0.28, 0.05, 1);
  app.proj = {
    u: 0, dur: 0.55 + app.aimPower / 170,
    sx: app.rodTip ? app.rodTip.x : BOAT_X + 150, sy: app.rodTip ? app.rodTip.y : SURFACE_Y - 150,
    tx: targetX, x: BOAT_X + 150, y: SURFACE_Y - 150,
    peak: SURFACE_Y - 190 - app.aimPower * 1.7,
  };
  app.bobberX = targetX;
  app.mode = 'casting';
  app.sound.cast();
}

function landCast() {
  app.mode = 'waiting';
  app.biteTimer = biteDelay(app.g, app.depth, app.castQuality);
  app.nextNibble = 1 + Math.random() * 2;
  const pool = SPECIES.filter((s) => s.spots.includes(app.g.spot) && Math.abs(s.depth - app.depth) <= 1);
  app.shadowSpecies = pool[Math.floor(Math.random() * pool.length)].id;
  app.sound.splash(false);
  spawnParticles(app.bobberX, SURFACE_Y, 16, '#dff4ff', 70);
  say(`Lure down in the ${['shallows', 'mid-water', 'deep'][app.depth]}…`, 1.8);
}

function hookFish() {
  const g = app.g;
  app.catchInfo = rollCatch(g, app.depth, app.castQuality);
  app.fight = createFight(g, app.catchInfo);
  app.mode = 'fight';
  app.reeling = false;
  app.sound.hook();
  const sp = speciesById(app.catchInfo.speciesId);
  say(`Hooked — something ${sp.rarity >= 2 ? 'rare and strong' : 'lively'} is on!`, 2.4);
  setStatus(`Fighting a fish, ${Math.round(app.fight.dist)} metres out`);
}

function endFight(outcome) {
  const g = app.g;
  const sp = speciesById(app.catchInfo.speciesId);
  if (outcome === 'caught') {
    app.catchNew = !g.codex[app.catchInfo.speciesId];
    app.mode = 'caught';
    app.sound.catchJingle(sp.rarity);
    spawnParticles(BOAT_X + 190, SURFACE_Y - 30, 34, '#ffe9a8', 130);
    setStatus(`Caught a ${sp.name}, ${app.catchInfo.cm} centimetres`);
  } else if (outcome === 'snapped') {
    g.snapped++;
    app.mode = 'aim';
    app.sound.snap();
    say('The line snapped! Ease off in the red, or buy stronger line.', 3.6);
    maybeDawn();
  } else {
    g.escaped++;
    app.mode = 'aim';
    app.sound.escape();
    say('It shook the hook free in the slack. Keep some tension on.', 3.6);
    maybeDawn();
  }
  app.fight = outcome === 'caught' ? app.fight : null;
  app.reeling = false;
}

function finishCatch(keep) {
  const g = app.g;
  const sp = speciesById(app.catchInfo.speciesId);
  if (keep) {
    keepCatch(g, app.catchInfo);
    say(`${sp.name} in the hold. ${g.hold.length} fish aboard.`, 2.6);
    app.sound.coin();
  } else {
    const { thanks } = releaseCatch(g, app.catchInfo);
    say(`Released the ${sp.name}. The naturalist thanks you: +${thanks}c.`, 3);
    app.sound.plip();
  }
  app.catchInfo = null;
  app.fight = null;
  app.mode = 'aim';
  maybeDawn();
}

function maybeDawn() {
  if (app.g.timeLeft > 0 || app.mode === 'fight' || app.mode === 'caught') return;
  enterDawn();
}

function enterDawn() {
  const g = app.g;
  app.overlay = null;
  if (g.night >= 7) {
    const sold = sellAll(g); // the harbour buys the last hold at dawn
    if (sold) say(`Final dawn: sold the last hold for ${sold}c.`, 4);
    g.finished = true;
    app.mode = 'end';
    app.sound.bell();
    setStatus('Expedition complete');
  } else {
    app.mode = 'dawn';
    app.sound.bell();
    setStatus(`Dawn after night ${g.night}`);
  }
}

// ---- update ----------------------------------------------------------------

function update(dt) {
  const g = app.g;
  if (app.msgT > 0) app.msgT -= dt;
  for (const p of app.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt; p.life -= dt;
  }
  app.particles = app.particles.filter((p) => p.life > 0);
  for (const fish of app.ambient) {
    fish.x += fish.dir * fish.speed * dt;
    if (fish.x > W + 90) fish.x = -90;
    if (fish.x < -90) fish.x = W + 90;
  }
  if (app.paused || app.overlay) return;

  const clockModes = ['aim', 'casting', 'waiting', 'bite', 'fight'];
  if (clockModes.includes(app.mode) && tickClock(g, dt) === 'dawn') {
    if (app.mode === 'aim' || app.mode === 'waiting') {
      if (app.mode === 'waiting') say('Dawn! You reel in as the sky pales.', 3);
      enterDawn();
      return;
    }
    app.pendingDawn = true; // let the fight / catch card finish first
  }

  if (app.mode === 'aim' && app.charging) {
    app.aimPower += app.chargeDir * dt * 78;
    if (app.aimPower >= 100) { app.aimPower = 100; app.chargeDir = -1; }
    if (app.aimPower <= 4) { app.aimPower = 4; app.chargeDir = 1; }
  }
  if (app.mode === 'casting' && app.proj) {
    const p = app.proj;
    p.u += dt / p.dur;
    const u = Math.min(1, p.u);
    p.x = p.sx + (p.tx - p.sx) * u;
    p.y = (1 - u) * (1 - u) * p.sy + 2 * (1 - u) * u * p.peak + u * u * SURFACE_Y;
    if (p.u >= 1) landCast();
  }
  if (app.mode === 'waiting') {
    app.biteTimer -= dt;
    app.jiggleCd = Math.max(0, app.jiggleCd - dt);
    app.nibbleT = Math.max(0, app.nibbleT - dt);
    app.nextNibble -= dt;
    if (app.nextNibble <= 0 && app.biteTimer > 0.7) {
      app.nibbleT = 0.8;
      app.nextNibble = 1.4 + Math.random() * 2.4;
      app.sound.plip();
    }
    if (app.biteTimer <= 0) {
      app.mode = 'bite';
      app.biteWindowTotal = hookWindow(g);
      app.biteWindowLeft = app.biteWindowTotal;
      app.sound.bite();
      setStatus('Bite! Hook it now');
    }
  }
  if (app.mode === 'bite') {
    app.biteWindowLeft -= dt;
    if (app.biteWindowLeft <= 0) {
      g.missedBites++;
      app.mode = 'aim';
      app.sound.escape();
      say('Too slow — it spat the lure and vanished.', 3);
      maybeDawn();
    }
  }
  if (app.mode === 'fight' && app.fight) {
    app.lean = (app.keys.has('a') || app.keys.has('arrowleft') ? -1 : 0)
      + (app.keys.has('d') || app.keys.has('arrowright') ? 1 : 0);
    const outcome = stepFight(g, app.fight, { reel: app.reeling, lean: app.lean }, dt);
    app.clickTimer -= dt;
    if (app.reeling && app.clickTimer <= 0) {
      app.sound.reelClick(app.fight.tension);
      app.clickTimer = 0.09;
    }
    if (app.fight.tension > 94 && Math.random() < dt * 3) app.sound.strain();
    if (outcome !== 'fighting') endFight(outcome);
  }
}

// ---- input -----------------------------------------------------------------

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / W, rect.height / H);
  return {
    x: (event.clientX - rect.left - (rect.width - W * scale) / 2) / scale,
    y: (event.clientY - rect.top - (rect.height - H * scale) / 2) / scale,
  };
}

function buttonAt(x, y) {
  for (let i = app.buttons.length - 1; i >= 0; i--) {
    const b = app.buttons[i];
    if (!b.disabled && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
  }
  return null;
}

function pressAction() {
  app.sound.ensure();
  if (app.overlay || app.paused) return;
  if (app.mode === 'aim' && !app.charging) {
    app.charging = true;
    app.aimPower = 6;
    app.chargeDir = 1;
  } else if (app.mode === 'bite') {
    hookFish();
  } else if (app.mode === 'waiting') {
    if (app.jiggleCd <= 0) {
      app.jiggleCd = 0.9;
      app.biteTimer = Math.max(0.35, app.biteTimer - 0.45);
      app.sound.plip();
      spawnParticles(app.bobberX, SURFACE_Y, 6, '#dff4ff', 45);
    }
  } else if (app.mode === 'fight') {
    app.reeling = true;
  }
}

function releaseAction() {
  if (app.mode === 'aim' && app.charging) {
    app.charging = false;
    startCast();
  }
  if (app.mode === 'fight') app.reeling = false;
}

canvas.addEventListener('mousemove', (event) => {
  app.mouse = toGameCoords(event);
  if (app.mode === 'aim' && !app.overlay) {
    const dx = app.mouse.x - (BOAT_X + 30);
    const dy = (SURFACE_Y - 64) - app.mouse.y;
    if (dx > 30) app.aimAngle = clamp(Math.atan2(dy, dx), 0.32, 1.22);
  }
});
canvas.addEventListener('mousedown', (event) => {
  app.sound.ensure();
  app.mouse = toGameCoords(event);
  const b = buttonAt(app.mouse.x, app.mouse.y);
  if (b) { dispatch(b.id); return; }
  pressAction();
});
window.addEventListener('mouseup', releaseAction);
canvas.addEventListener('touchstart', (event) => {
  event.preventDefault();
  const touch = event.changedTouches[0];
  app.mouse = toGameCoords(touch);
  const b = buttonAt(app.mouse.x, app.mouse.y);
  if (b) dispatch(b.id); else pressAction();
}, { passive: false });
canvas.addEventListener('touchend', (event) => { event.preventDefault(); releaseAction(); }, { passive: false });

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
  if (event.repeat) { app.keys.add(key); return; }
  app.keys.add(key);
  app.sound.ensure();
  const g = app.g;

  if (app.mode === 'title') {
    if (key === 'enter') { app.mode = 'aim'; app.sound.bell(); say(`Night 1 — ${g.weather.note}`, 4); }
    else if (key === 'backspace') reset(g.seed.slice(0, -1) || 'tide', true);
    else if (key.length === 1 && key !== ' ' && g.seed.length < 22) reset(g.seed + key, true);
    return;
  }
  if (key === 'escape') {
    if (app.overlay) app.overlay = null;
    else if (app.mode !== 'end') app.paused = !app.paused;
    return;
  }
  if (key === 'n') { say(app.sound.toggleMute() ? 'Sound off' : 'Sound on', 1.6); return; }
  if (key === 'p') { app.paused = !app.paused; return; }
  if (app.paused) return;
  if (key === 'h') { app.overlay = app.overlay === 'help' ? null : 'help'; return; }
  if (key === 'c') { app.overlay = app.overlay === 'codex' ? null : 'codex'; return; }
  if (key === 'b' && ['aim', 'caught', 'dawn'].includes(app.mode)) {
    app.overlay = app.overlay === 'shop' ? null : 'shop';
    return;
  }
  if (app.overlay) {
    if (key === 's' && app.overlay === 'shop') dispatch('sell');
    return;
  }
  if (key === ' ') { pressAction(); return; }
  if (app.mode === 'aim') {
    if (key === 'arrowleft') app.aimAngle = clamp(app.aimAngle + 0.05, 0.32, 1.22);
    if (key === 'arrowright') app.aimAngle = clamp(app.aimAngle - 0.05, 0.32, 1.22);
    const lure = LURES.find((l) => l.key === key);
    if (lure) dispatch(`lure:${lure.id}`);
  }
  if (app.mode === 'waiting' || app.mode === 'aim') {
    if (key === 'w' || key === 'arrowup') setDepth(app.depth - 1);
    if (key === 's' || key === 'arrowdown') setDepth(app.depth + 1);
  }
  if (key === 'x' && app.mode === 'waiting') {
    app.mode = 'aim';
    say('Reeled in. Cast again when ready.', 2);
  }
  if (app.mode === 'caught') {
    if (key === 'enter' || key === 'k') finishCatch(true);
    if (key === 'r') finishCatch(false);
  }
  if (app.mode === 'dawn' && key === 'enter') dispatch('nextNight');
  if (app.mode === 'end' && key === 'r') reset(randomSeed(), false);
});
window.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  app.keys.delete(key);
  if (key === ' ') releaseAction();
});

function setDepth(depth) {
  const next = clamp(depth, 0, 2);
  if (next === app.depth) return;
  app.depth = next;
  if (app.mode === 'waiting') {
    app.biteTimer = Math.max(app.biteTimer, 1.4);
    app.sound.plip();
  }
}

function dispatch(id) {
  const g = app.g;
  app.sound.ensure();
  const [kind, arg] = id.split(':');
  if (id === 'start') { app.mode = 'aim'; app.sound.bell(); say(`Night 1 — ${g.weather.note}`, 4); return; }
  if (id === 'close') { app.overlay = null; app.sound.ui(); return; }
  if (id === 'shop') { app.overlay = 'shop'; app.sound.ui(); return; }
  if (id === 'codex') { app.overlay = 'codex'; app.sound.ui(); return; }
  if (id === 'help') { app.overlay = 'help'; app.sound.ui(); return; }
  if (id === 'sound') { say(app.sound.toggleMute() ? 'Sound off' : 'Sound on', 1.6); return; }
  if (id === 'keep') { finishCatch(true); return; }
  if (id === 'release') { finishCatch(false); return; }
  if (id === 'sell') {
    const total = sellAll(g);
    if (total) { app.sound.coin(); say(`Sold the hold for ${total} coins.`, 2.6); }
    return;
  }
  if (id === 'nextNight') {
    nextNight(g);
    app.syncSpot();
    app.mode = 'aim';
    app.overlay = null;
    app.sound.bell();
    say(`Night ${g.night} — ${g.weather.name}. ${g.weather.note}`, 4.2);
    return;
  }
  if (id === 'again') { reset(randomSeed(), false); return; }
  if (kind === 'depth') { setDepth(Number(arg)); return; }
  if (kind === 'spot') {
    const i = Number(arg);
    if (!spotUnlocked(g, i)) {
      app.sound.denied();
      say(`${SPOTS[i].name} is locked — ${SPOTS[i].unlockText} to sail there.`, 3.2);
    } else if (sailTo(g, i)) {
      app.syncSpot();
      app.seedAmbient();
      app.sound.bell();
      say(`${SPOTS[i].name} — ${SPOTS[i].note}`, 3.4);
    }
    return;
  }
  if (kind === 'lure') {
    const result = buyLure(g, arg);
    if (result === 'poor') {
      app.sound.denied();
      const lure = LURES.find((l) => l.id === arg);
      say(`The ${lure.name} costs ${lure.cost}c — sell some fish first (shop, B).`, 3.2);
    } else {
      app.sound.coin();
      say(`${LURES.find((l) => l.id === arg).name} on the line.`, 2);
    }
    return;
  }
  if (kind === 'upgrade') {
    const result = buyUpgrade(g, arg);
    if (result === 'bought') app.sound.coin();
    else app.sound.denied();
    return;
  }
  if (kind === 'order') {
    if (deliverOrder(g, Number(arg))) {
      app.sound.coin();
      say('Order delivered — bonus paid!', 2.6);
    }
  }
}

// ---- frame loop --------------------------------------------------------------

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

reset(params.get('seed') || randomSeed(), true);
if (params.get('shot')) setupShot(app, params.get('shot'));

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!app.frozen) {
    app.t += dt;
    update(dt);
  }
  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#081426';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
  drawApp(ctx, app);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A handle for automated play-testing in a headless browser.
window.__moonlit = app;
