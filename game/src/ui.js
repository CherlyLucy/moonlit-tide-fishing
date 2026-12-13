// Moonlit Tide — every screen drawn on the canvas: HUD, aiming, the bite,
// the tension fight, catch cards, harbour shop, codex, dawn summaries and
// the final grade. Buttons are registered as they are drawn so main.js can
// dispatch clicks against exactly what the player sees.

import { W, H, SURFACE_Y, BOAT_X, panel, text, bar, drawBackdrop, drawBoat, drawLine, drawBobber, drawFish, splash, coinIcon } from './art.js';
import { SPECIES, SPOTS, LURES, UPGRADES, RARITIES, DEPTHS, TOTAL_NIGHTS } from './data.js';
import { speciesById, lureById, holdCapacity, holdValue, safeBand, codexCount, scoreGame, moonName, tide, spotUnlocked, orderMatch } from './engine.js';
import { clamp } from './random.js';

export const lureY = (depth) => SURFACE_Y + 58 + depth * 84;

function button(app, ctx, id, x, y, w, h, label, { disabled = false, accent = false, size = 15 } = {}) {
  const hover = !disabled && app.mouse.x >= x && app.mouse.x <= x + w && app.mouse.y >= y && app.mouse.y <= y + h;
  app.buttons.push({ id, x, y, w, h, disabled });
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 9);
  ctx.fillStyle = disabled ? 'rgba(40,60,80,0.55)' : accent ? (hover ? '#e8a84c' : '#c98a34') : hover ? 'rgba(64,110,140,0.95)' : 'rgba(24,52,78,0.92)';
  ctx.fill();
  ctx.strokeStyle = accent ? '#ffe1a8' : 'rgba(170,220,240,0.5)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, { size, align: 'center', color: disabled ? '#8aa4b4' : accent ? '#2c1c08' : '#eaf4f2', weight: 700 });
  return hover;
}

function chip(ctx, x, y, label, active, locked = false) {
  const w = ctx.measureText(label).width;
  ctx.beginPath();
  ctx.roundRect(x, y, w + 22, 26, 13);
  ctx.fillStyle = active ? 'rgba(232,168,76,0.95)' : locked ? 'rgba(30,46,64,0.7)' : 'rgba(24,52,78,0.88)';
  ctx.fill();
  ctx.strokeStyle = active ? '#ffe1a8' : 'rgba(170,220,240,0.4)';
  ctx.stroke();
  text(ctx, label, x + (w + 22) / 2, y + 14, { size: 13, align: 'center', color: active ? '#2c1c08' : locked ? '#7e96a8' : '#dceef2', weight: 700 });
  return w + 30;
}

export function drawApp(ctx, app) {
  const g = app.g;
  app.buttons = [];
  const nightFrac = app.mode === 'title' ? 0.42 : clamp(1 - g.timeLeft / 150, 0, 1);
  drawBackdrop(ctx, g, app.t, nightFrac);
  drawAmbientFish(ctx, app);

  const rodAngle = rodAngleFor(app);
  const boat = drawBoat(ctx, app.t, rodAngle, g.upgrades.lantern, app.lean || 0);
  app.rodTip = { x: boat.tipX, y: boat.tipY };
  // Waterline wash over the hull so the boat sits in the water, not on it.
  ctx.fillStyle = 'rgba(24,74,104,0.38)';
  ctx.fillRect(BOAT_X - 132, SURFACE_Y + 3, 282, 30);
  ctx.strokeStyle = 'rgba(235,250,255,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(BOAT_X + 8, SURFACE_Y + 5 + Math.sin(app.t * 1.25) * 2, 142, 9, 0, 0.15, Math.PI - 0.15);
  ctx.stroke();

  if (app.mode === 'aim') drawAim(ctx, app, boat);
  if (app.mode === 'casting') drawCasting(ctx, app, boat);
  if (app.mode === 'waiting' || app.mode === 'bite') drawWaiting(ctx, app, boat);
  if (app.mode === 'fight') drawFightScene(ctx, app, boat);
  drawParticles(ctx, app);

  if (app.mode !== 'title') drawHud(ctx, app);
  if (app.mode === 'title') drawTitle(ctx, app);
  if (app.mode === 'fight') drawFightHud(ctx, app);
  if (app.mode === 'caught') drawCatchCard(ctx, app);
  if (app.mode === 'dawn') drawDawn(ctx, app);
  if (app.mode === 'end') drawEnd(ctx, app);
  if (app.overlay === 'shop') drawShop(ctx, app);
  if (app.overlay === 'codex') drawCodex(ctx, app);
  if (app.overlay === 'help') drawHelp(ctx, app);
  if (app.paused && !app.overlay) {
    ctx.fillStyle = 'rgba(4,12,24,0.55)';
    ctx.fillRect(0, 0, W, H);
    text(ctx, 'Paused — press P to return to the water', W / 2, H / 2, { size: 30, align: 'center', color: '#ffe9b0' });
  }
  if (app.message && app.msgT > 0 && app.mode !== 'title') {
    const w = Math.max(320, app.message.length * 9.4 + 44);
    panel(ctx, W / 2 - w / 2, 108, w, 40, { fill: 'rgba(10,30,48,0.92)' });
    text(ctx, app.message, W / 2, 129, { size: 17, align: 'center', color: '#ffe9b0' });
  }
}

function rodAngleFor(app) {
  if (app.mode === 'aim' || app.mode === 'title') return app.aimAngle;
  if (app.mode === 'casting') return 0.95;
  if (app.mode === 'fight') {
    const f = app.fight;
    return clamp(0.95 - f.tension / 130 + (app.lean || 0) * 0.07, 0.12, 1.05);
  }
  return 0.62;
}

function drawAmbientFish(ctx, app) {
  for (const fish of app.ambient) {
    const sp = speciesById(fish.speciesId);
    drawFish(ctx, sp, fish.x, fish.y + Math.sin(app.t * 1.3 + fish.phase) * 6, fish.size, fish.dir, app.t + fish.phase,
      { alpha: 0.5, silhouette: true });
  }
}

function drawAim(ctx, app, boat) {
  const g = app.g;
  const targetX = castTargetX(app);
  // Dotted trajectory preview to the landing ring.
  const sx = boat.tipX;
  const sy = boat.tipY;
  const peak = sy - 36 - app.aimPower * 0.72;
  ctx.fillStyle = 'rgba(255,233,176,0.85)';
  for (let i = 1; i < 22; i++) {
    const u = i / 22;
    const x = sx + (targetX - sx) * u;
    const y = (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * peak + u * u * SURFACE_Y;
    ctx.globalAlpha = 0.25 + u * 0.6;
    ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const pulse = 1 + Math.sin(app.t * 4) * 0.12;
  ctx.strokeStyle = '#ffe9b0';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(targetX, SURFACE_Y + 4, 30 * pulse, 8 * pulse, 0, 0, 6.29); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(targetX, SURFACE_Y + 4, 14 * pulse, 4 * pulse, 0, 0, 6.29); ctx.stroke();
  text(ctx, targetX > 980 ? 'far water — richer, harder fights' : targetX > 720 ? 'mid water' : 'close water — gentle fish',
    targetX, SURFACE_Y - 26, { size: 14, align: 'center', color: 'rgba(255,240,210,0.9)' });
  drawBottomBar(ctx, app, app.charging
    ? 'Release to cast!'
    : 'Move mouse / ←→ to aim · HOLD mouse or SPACE to charge · release to cast');
  // Power meter.
  const x = W / 2 - 190;
  const y = H - 118;
  panel(ctx, x - 14, y - 30, 408, 62, { fill: 'rgba(8,24,40,0.85)' });
  text(ctx, `CAST POWER  ${Math.round(app.aimPower)}`, x, y - 12, { size: 14, color: '#ffd98a', weight: 700 });
  text(ctx, `angle ${Math.round(app.aimAngle * 57.3)}°`, x + 380, y - 12, { size: 14, align: 'right', color: '#bfe0ea' });
  bar(ctx, x, y + 2, 380, 16, app.aimPower / 100, app.aimPower > 88 ? '#e0704f' : app.aimPower > 52 ? '#8fd86a' : '#7ec8f7');
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillRect(x + 380 * 0.55, y, 2, 20);
  ctx.fillRect(x + 380 * 0.86, y, 2, 20);
  text(ctx, 'sweet spot', x + 380 * 0.7, y + 30, { size: 11, align: 'center', color: 'rgba(220,240,250,0.75)' });
  void g;
}

export function castTargetX(app) {
  return clamp(BOAT_X + 150 + app.aimPower * 6.4, 470, 1190);
}

function drawCasting(ctx, app, boat) {
  const p = app.proj;
  drawLine(ctx, { x: boat.tipX, y: boat.tipY }, { x: p.x, y: p.y }, 10, 0.2);
  drawBobber(ctx, p.x, p.y, app.t, lureColor(app));
  drawBottomBar(ctx, app, 'The lure sails…');
}

function lureColor(app) {
  return { moth: '#f2e3b0', shrimp: '#e88a6a', jig: '#c8d8e8', glow: '#a8f0e0' }[app.g.lure] || '#e0704f';
}

function drawWaiting(ctx, app, boat) {
  const bobX = app.bobberX;
  const ly = lureY(app.depth);
  drawLine(ctx, { x: boat.tipX, y: boat.tipY }, { x: bobX, y: SURFACE_Y }, 34, 0.1);
  ctx.setLineDash([2, 5]);
  drawLine(ctx, { x: bobX, y: SURFACE_Y }, { x: bobX, y: ly }, 0, 0.4);
  ctx.setLineDash([]);
  // The lure itself, glowing faintly at depth.
  const glow = ctx.createRadialGradient(bobX, ly, 1, bobX, ly, 34);
  glow.addColorStop(0, 'rgba(255,233,176,0.8)');
  glow.addColorStop(1, 'rgba(255,233,176,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(bobX - 36, ly - 36, 72, 72);
  ctx.fillStyle = lureColor(app);
  ctx.beginPath(); ctx.arc(bobX, ly, 5, 0, 6.29); ctx.fill();
  // A curious shadow circles the lure as the bite nears.
  if (app.mode === 'waiting') {
    const near = clamp(1 - app.biteTimer / 6, 0.15, 1);
    const sx = bobX + Math.cos(app.t * 0.9) * (120 - near * 78);
    const sy = ly + Math.sin(app.t * 1.7) * 16;
    drawFish(ctx, speciesById(app.shadowSpecies || 'perch'), sx, sy, 74, Math.cos(app.t * 0.9) > 0 ? -1 : 1, app.t,
      { alpha: 0.34 + near * 0.3, silhouette: true });
  }
  if (app.mode === 'bite') {
    splash(ctx, bobX, SURFACE_Y, 1.15, app.t);
    drawBobber(ctx, bobX, SURFACE_Y + 13, app.t, lureColor(app));
    const bounce = Math.abs(Math.sin(app.t * 9)) * 10;
    text(ctx, '!', bobX, SURFACE_Y - 58 - bounce, { size: 54, align: 'center', color: '#ffe066', weight: 900, font: 'Georgia, serif' });
    panel(ctx, W / 2 - 210, 118, 420, 52, { fill: 'rgba(60,32,8,0.92)', stroke: '#ffe066' });
    text(ctx, 'BITE!  Press SPACE or CLICK to hook!', W / 2, 145, { size: 21, align: 'center', color: '#ffe9b0', weight: 800 });
    bar(ctx, W / 2 - 180, 158, 360, 7, clamp(app.biteWindowLeft / app.biteWindowTotal, 0, 1), '#ffe066');
  } else {
    drawBobber(ctx, bobX, SURFACE_Y, app.t, lureColor(app));
    if (app.nibbleT > 0) text(ctx, '…nibble…', bobX, SURFACE_Y - 34, { size: 15, align: 'center', color: 'rgba(220,245,255,0.9)' });
  }
  drawBottomBar(ctx, app, app.mode === 'bite'
    ? 'HOOK IT — now!'
    : `Fishing the ${DEPTHS[app.depth].name} (${DEPTHS[app.depth].hint}) · W/S depth · click to jiggle · X reel in`);
  // Depth selector on the right edge.
  for (let d = 0; d < 3; d++) {
    const y = lureY(d) - 15;
    button(app, ctx, `depth:${d}`, W - 148, y, 132, 30, `${d === app.depth ? '● ' : ''}${DEPTHS[d].name}`, { accent: d === app.depth, size: 13 });
  }
}

function fightFishPos(app) {
  const f = app.fight;
  const x = clamp(BOAT_X + 210 + f.dist * 27 + Math.sin(app.t * 2.2) * 10, 520, 1185);
  const baseY = lureY(app.depth);
  const rise = clamp(1 - f.dist / 15, 0, 1);
  const y = baseY + (SURFACE_Y + 26 - baseY) * rise + Math.sin(app.t * 5) * (f.surging ? 9 : 4);
  return { x, y };
}

function drawFightScene(ctx, app, boat) {
  const f = app.fight;
  const pos = fightFishPos(app);
  const size = clamp(56 + f.info.cm * 0.85, 70, 215);
  drawLine(ctx, { x: boat.tipX, y: boat.tipY }, pos, 8, clamp(f.tension / 100, 0, 1));
  drawFish(ctx, f.sp, pos.x, pos.y, size, f.runDir > 0 ? 1 : -1, app.t, { thrash: f.surging ? 1 : 0.45 });
  if (pos.y < SURFACE_Y + 60) splash(ctx, pos.x, SURFACE_Y, f.surging ? 1.5 : 0.9, app.t);
  // Run-direction telegraph: the arrow you must lean against.
  const arrow = f.runDir > 0 ? 'runs RIGHT  →   lean LEFT (A)' : '←  runs LEFT   lean RIGHT (D)';
  panel(ctx, pos.x - 150, pos.y - size * 0.42 - 52, 300, 36, { fill: f.surging ? 'rgba(80,30,10,0.92)' : 'rgba(8,24,40,0.85)', stroke: f.surging ? '#ffb35c' : 'rgba(170,220,240,0.4)' });
  text(ctx, (f.surging ? 'SURGE! ' : '') + arrow, pos.x, pos.y - size * 0.42 - 33,
    { size: 15, align: 'center', color: f.surging ? '#ffd9a8' : '#dceef2', weight: 700 });
}

function drawFightHud(ctx, app) {
  const f = app.fight;
  const g = app.g;
  const band = safeBand(g);
  const x = W / 2 - 320;
  const y = H - 108;
  panel(ctx, x - 18, y - 44, 676, 128, { fill: 'rgba(6,20,36,0.92)' });
  text(ctx, `ON THE LINE: ${f.sp.name} · ${f.info.cm} cm`, x, y - 24, { size: 17, color: RARITIES[f.sp.rarity].color, weight: 800 });
  text(ctx, `${f.dist.toFixed(1)} m to the boat`, x + 640, y - 24, { size: 16, align: 'right', color: '#dceef2' });
  // Tension gauge with the safe band painted in.
  const gx = x;
  const gw = 640;
  const gy = y + 2;
  ctx.beginPath(); ctx.roundRect(gx, gy, gw, 24, 12);
  ctx.fillStyle = '#5e2a22'; ctx.fill();
  ctx.fillStyle = '#7a5a24';
  ctx.fillRect(gx + gw * 0.09, gy, gw * (band.lo / 118 - 0.09), 24);
  ctx.fillStyle = '#2e7a4a';
  ctx.fillRect(gx + gw * (band.lo / 118), gy, gw * ((band.hi - band.lo) / 118), 24);
  ctx.fillStyle = '#a83c2a';
  ctx.fillRect(gx + gw * (94 / 118), gy, gw * (24 / 118), 24);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.roundRect(gx, gy, gw, 24, 12); ctx.stroke();
  const nx = gx + gw * clamp(f.tension / 118, 0, 1);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(nx, gy - 7); ctx.lineTo(nx - 8, gy - 19); ctx.lineTo(nx + 8, gy - 19);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(nx - 2, gy - 4, 4, 32);
  text(ctx, 'SLACK', gx + 26, gy + 12, { size: 11, align: 'center', color: '#ffd9d0', weight: 800 });
  text(ctx, 'SAFE BAND — tire it here', gx + gw * ((band.lo + band.hi) / 2 / 118), gy + 12, { size: 12, align: 'center', color: '#eafff0', weight: 800 });
  text(ctx, 'SNAP!', gx + gw - 34, gy + 12, { size: 11, align: 'center', color: '#ffe0d8', weight: 800 });
  text(ctx, 'Fish stamina', x, y + 46, { size: 13, color: '#bfe0ea' });
  bar(ctx, x + 104, y + 39, 300, 13, f.stamina, f.stamina < 0.3 ? '#ffb35c' : '#7ec8f7');
  text(ctx, app.reeling ? 'REELING…' : 'HOLD SPACE / mouse to reel · release to ease · A/D lean', x + 640, y + 46,
    { size: 14, align: 'right', color: app.reeling ? '#8fd86a' : '#ffe9b0', weight: 700 });
  if (f.strain > 0.12) text(ctx, '⚠ LINE STRAINING', W / 2, 118, { size: 22, align: 'center', color: '#ff9a7a', weight: 900 });
  if (f.slack > 0.35) text(ctx, '⚠ TOO SLACK — it will shake free', W / 2, 118, { size: 22, align: 'center', color: '#ffd98a', weight: 900 });
}

function drawHud(ctx, app) {
  const g = app.g;
  panel(ctx, 14, 12, W - 28, 46, { fill: 'rgba(6,20,36,0.88)' });
  text(ctx, `☾ Night ${g.night}/${TOTAL_NIGHTS}`, 30, 36, { size: 19, color: '#ffe9b0', weight: 800 });
  text(ctx, `${moonName(g)} · ${g.weather.name} · ${tide(g).name}`, 196, 36, { size: 15, color: '#bfe0ea' });
  // Night clock as a moon-path bar.
  bar(ctx, 520, 28, 240, 14, clamp(g.timeLeft / 150, 0, 1), g.timeLeft < 25 ? '#e0704f' : '#f2d06b');
  text(ctx, `${Math.ceil(g.timeLeft)}s of night`, 640, 52, { size: 11, align: 'center', color: 'rgba(220,240,250,0.8)' });
  coinIcon(ctx, 806, 35, 10);
  text(ctx, `${g.coins}`, 822, 36, { size: 18, color: '#ffd98a', weight: 800 });
  text(ctx, `Hold ${g.hold.length}/${holdCapacity(g)} (${holdValue(g)}c)`, 892, 36, { size: 15, color: '#dceef2' });
  text(ctx, `Caught ${g.caught} · Codex ${codexCount(g)}/${SPECIES.length}`, 1080, 36, { size: 15, color: '#dceef2' });
  text(ctx, `seed ${g.seed}`, W - 28, 52, { size: 11, align: 'right', color: 'rgba(190,220,235,0.65)' });
  drawOrders(ctx, app);
}

function drawOrders(ctx, app) {
  const g = app.g;
  if (app.overlay || app.mode === 'dawn' || app.mode === 'end') return;
  const x = W - 296;
  const y = 68;
  panel(ctx, x, y, 282, 108, { fill: 'rgba(6,20,36,0.78)' });
  text(ctx, 'Harbour orders (deliver in shop, B)', x + 14, y + 18, { size: 13, color: '#ffd98a', weight: 700 });
  g.orders.forEach((order, i) => {
    const ready = orderMatch(g, order);
    text(ctx, `${ready ? '✓' : '·'} ${order.text} — ${order.reward}c`, x + 14, y + 42 + i * 22,
      { size: 14, color: ready ? '#8fd86a' : '#dceef2', weight: ready ? 800 : 600 });
    text(ctx, order.giver, x + 268, y + 42 + i * 22, { size: 11, align: 'right', color: 'rgba(190,220,235,0.7)' });
  });
}

function drawBottomBar(ctx, app, prompt) {
  if (app.overlay) return;
  const g = app.g;
  panel(ctx, 14, H - 64, W - 28, 52, { fill: 'rgba(6,20,36,0.9)' });
  // Lure chips.
  ctx.font = '700 13px Georgia, serif';
  let x = 26;
  for (const lure of LURES) {
    const owned = g.ownedLures.includes(lure.id);
    const label = owned ? `${lure.key} ${lure.name}` : `${lure.key} ${lure.name} ${lure.cost}c`;
    const w = chip(ctx, x, H - 51, label, g.lure === lure.id, !owned);
    app.buttons.push({ id: `lure:${lure.id}`, x, y: H - 51, w: w - 8, h: 26, disabled: false });
    x += w;
  }
  text(ctx, prompt, W / 2 + 70, H - 37, { size: 16, align: 'center', color: '#ffe9b0', weight: 700 });
  const canShop = ['aim', 'caught', 'dawn'].includes(app.mode);
  button(app, ctx, 'shop', W - 330, H - 54, 96, 34, 'Shop [B]', { disabled: !canShop, size: 14 });
  button(app, ctx, 'codex', W - 226, H - 54, 104, 34, 'Codex [C]', { size: 14 });
  button(app, ctx, 'help', W - 114, H - 54, 88, 34, 'Help [H]', { size: 14 });
  drawSpotBar(ctx, app);
}

function drawSpotBar(ctx, app) {
  const g = app.g;
  if (app.mode !== 'aim') return;
  ctx.font = '700 13px Georgia, serif';
  let x = 26;
  const y = 68;
  panel(ctx, 14, y - 8, 592, 44, { fill: 'rgba(6,20,36,0.78)' });
  for (let i = 0; i < SPOTS.length; i++) {
    const unlocked = spotUnlocked(g, i);
    const short = ['Lantern Cove', 'Kelp', 'Gull Rocks', 'Ember Reef', 'Trench'][i];
    const label = unlocked ? short : `🔒 ${short}`;
    const w = chip(ctx, x, y, label, g.spot === i, !unlocked);
    app.buttons.push({ id: `spot:${i}`, x, y, w: w - 8, h: 26, disabled: false });
    x += w;
    if (x > 580) break;
  }
  const spot = SPOTS[g.spot];
  text(ctx, `${spot.name} — ${spot.note}`, 26, y + 48, { size: 13, color: 'rgba(220,240,250,0.85)' });
}

function drawParticles(ctx, app) {
  for (const p of app.particles) {
    ctx.globalAlpha = clamp(p.life, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, app) {
  const g = app.g;
  ctx.fillStyle = 'rgba(4,14,30,0.34)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'MOONLIT TIDE', W / 2, 118, { size: 84, align: 'center', color: '#fdf3d0', weight: 900 });
  text(ctx, 'seven nights on a lantern boat · cast, hook, and fight what bites', W / 2, 168,
    { size: 21, align: 'center', color: '#bfe0ea', weight: 600 });
  // A parade of the archipelago's fish under the title.
  const parade = ['koi', 'sword', 'jelly', 'angler', 'tuna', 'ray'];
  parade.forEach((id, i) => {
    const sp = speciesById(id);
    const x = 330 + i * 124;
    const y = 238 + Math.sin(app.t * 1.6 + i * 1.4) * 7;
    drawFish(ctx, sp, x, y, 96, i % 2 ? -1 : 1, app.t + i, {});
    text(ctx, sp.name, x, y + 52, { size: 12, align: 'center', color: RARITIES[sp.rarity].color });
  });
  panel(ctx, W / 2 - 400, 318, 800, 196, { fill: 'rgba(6,20,36,0.9)' });
  const lines = [
    ['Aim & cast', 'mouse / ←→ aim · HOLD mouse or SPACE to charge · release to cast'],
    ['Fish the depths', '1–4 lures · W/S depth (shallows / mid-water / the deep) · click to jiggle'],
    ['Hook the bite', 'when the bobber plunges and “!” flashes, SPACE or click — fast!'],
    ['Fight it in', 'HOLD to reel, ease off before the line snaps, lean A/D against its runs'],
    ['Grow rich', 'sell your hold, fill harbour orders, upgrade rod / line / lantern / boat,'],
    ['', 'sail to richer spots — and meet the Queen of the Seventh Night'],
  ];
  lines.forEach(([head, body], i) => {
    text(ctx, head, W / 2 - 372, 348 + i * 27, { size: 16, color: '#ffd98a', weight: 800 });
    text(ctx, body, W / 2 - 196, 348 + i * 27, { size: 16, color: '#eaf4f2' });
  });
  button(app, ctx, 'start', W / 2 - 170, 532, 340, 58, '⛵  Set sail — Night 1', { accent: true, size: 22 });
  text(ctx, `seed “${g.seed}”  ·  type to change it, R for a random seed, Enter to sail`, W / 2, 622,
    { size: 15, align: 'center', color: 'rgba(220,240,250,0.85)' });
  text(ctx, '22 species · 5 spots · weather, tides and a turning moon · every sound synthesised, every fish drawn in code',
    W / 2, 652, { size: 14, align: 'center', color: 'rgba(190,220,235,0.75)' });
  drawBottomBarTitle(ctx, app);
}

function drawBottomBarTitle(ctx, app) {
  button(app, ctx, 'help', W - 114, H - 54, 88, 34, 'Help [H]', { size: 14 });
  button(app, ctx, 'sound', 26, H - 54, 110, 34, app.sound.muted ? 'Sound off [N]' : 'Sound on [N]', { size: 14 });
}

function drawCatchCard(ctx, app) {
  const info = app.catchInfo;
  const sp = speciesById(info.speciesId);
  const g = app.g;
  ctx.fillStyle = 'rgba(4,14,30,0.42)';
  ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 330;
  const y = 92;
  panel(ctx, x, y, 660, 452, { fill: 'rgba(8,26,44,0.96)', stroke: RARITIES[sp.rarity].color });
  text(ctx, app.catchNew ? '★ NEW SPECIES FOR THE CODEX ★' : 'CAUGHT!', W / 2, y + 36,
    { size: 17, align: 'center', color: '#ffd98a', weight: 800 });
  text(ctx, sp.name, W / 2, y + 74, { size: 40, align: 'center', color: '#fdf3d0', weight: 900 });
  text(ctx, `${RARITIES[sp.rarity].name}${info.trophy ? ' · TROPHY SIZE' : ''} · ${DEPTHS[sp.depth].name} · loves the ${lureById(sp.lure).name}`,
    W / 2, y + 106, { size: 15, align: 'center', color: RARITIES[sp.rarity].color, weight: 700 });
  // Water tank the fish swims in.
  ctx.beginPath(); ctx.roundRect(x + 60, y + 126, 540, 158, 16);
  const tank = ctx.createLinearGradient(0, y + 126, 0, y + 284);
  tank.addColorStop(0, g.spotData.water[0]);
  tank.addColorStop(1, g.spotData.water[1]);
  ctx.fillStyle = tank; ctx.fill();
  ctx.strokeStyle = 'rgba(170,220,240,0.5)'; ctx.stroke();
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 60, y + 126, 540, 158, 16); ctx.clip();
  drawFish(ctx, sp, W / 2 + Math.sin(app.t * 0.8) * 26, y + 205, clamp(120 + info.cm * 1.15, 150, 330), 1, app.t, { thrash: 0.25 });
  ctx.restore();
  text(ctx, `“${sp.blurb}”`, W / 2, y + 308, { size: 15, align: 'center', color: '#bfe0ea' });
  const stats = [
    [`${info.cm} cm`, 'length'], [`${info.kg} kg`, 'weight'],
    [`${info.value} coins`, 'harbour value'], [`${g.caught} caught`, 'this expedition'],
  ];
  stats.forEach(([value, label], i) => {
    const sx = x + 96 + i * 156;
    text(ctx, value, sx, y + 346, { size: 21, align: 'center', color: '#ffe9b0', weight: 800 });
    text(ctx, label, sx, y + 370, { size: 12, align: 'center', color: 'rgba(190,220,235,0.8)' });
  });
  const holdFull = g.hold.length >= holdCapacity(g);
  button(app, ctx, 'keep', x + 70, y + 392, 240, 46, holdFull ? 'Keep (hold full: rail sale)' : 'Keep in hold  [Enter]', { accent: true, size: 16 });
  button(app, ctx, 'release', x + 350, y + 392, 240, 46, `Release (+${3 + sp.rarity * 6}c thanks)  [R]`, { size: 16 });
  drawNightLog(ctx, app);
}

function drawNightLog(ctx, app) {
  const g = app.g;
  const x = 24;
  const y = 120;
  panel(ctx, x, y, 272, 252, { fill: 'rgba(6,20,36,0.86)' });
  text(ctx, `Night ${g.night} log`, x + 16, y + 24, { size: 16, color: '#ffd98a', weight: 800 });
  const rows = g.nightCatch.slice(-7);
  if (!rows.length) text(ctx, 'nothing yet — the night is young', x + 16, y + 56, { size: 13, color: '#bfe0ea' });
  rows.forEach((c, i) => {
    const sp = speciesById(c.speciesId);
    text(ctx, sp.name, x + 16, y + 56 + i * 26, { size: 14, color: RARITIES[sp.rarity].color });
    text(ctx, `${c.cm}cm · ${c.value}c`, x + 256, y + 56 + i * 26, { size: 13, align: 'right', color: '#dceef2' });
  });
  const nightValue = g.nightCatch.reduce((s, c) => s + c.value, 0);
  text(ctx, `tonight: ${g.nightCatch.length} fish · ${nightValue}c`, x + 16, y + 228, { size: 14, color: '#ffe9b0', weight: 700 });
}

function drawShop(ctx, app) {
  const g = app.g;
  ctx.fillStyle = 'rgba(4,14,30,0.55)';
  ctx.fillRect(0, 0, W, H);
  const x = 90;
  const y = 56;
  panel(ctx, x, y, W - 180, H - 112, { fill: 'rgba(8,26,44,0.97)' });
  text(ctx, '⚓ Harbour Shop & Orders', x + 28, y + 34, { size: 28, color: '#fdf3d0', weight: 900 });
  coinIcon(ctx, x + 470, y + 34, 11);
  text(ctx, `${g.coins} coins`, x + 490, y + 35, { size: 19, color: '#ffd98a', weight: 800 });
  text(ctx, 'the night clock is paused while you shop', x + 640, y + 35, { size: 14, color: 'rgba(190,220,235,0.8)' });
  button(app, ctx, 'close', W - 90 - 150, y + 16, 122, 38, 'Back [Esc]', { accent: true, size: 15 });

  // Hold + sell.
  text(ctx, `Your hold — ${g.hold.length}/${holdCapacity(g)} fish, worth ${holdValue(g)}c`, x + 28, y + 78, { size: 17, color: '#ffd98a', weight: 800 });
  const holdRows = g.hold.slice(0, 6);
  holdRows.forEach((c, i) => {
    const sp = speciesById(c.speciesId);
    drawFish(ctx, sp, x + 66, y + 112 + i * 34, 52, 1, app.t + i, {});
    text(ctx, `${sp.name} · ${c.cm}cm · ${c.kg}kg`, x + 104, y + 112 + i * 34, { size: 14, color: RARITIES[sp.rarity].color });
    text(ctx, `${c.value}c`, x + 400, y + 112 + i * 34, { size: 14, align: 'right', color: '#dceef2' });
  });
  if (g.hold.length > 6) text(ctx, `…and ${g.hold.length - 6} more`, x + 104, y + 112 + 6 * 34, { size: 13, color: '#bfe0ea' });
  if (!g.hold.length) text(ctx, 'Empty. The fish are still out there, judging you kindly.', x + 28, y + 112, { size: 14, color: '#bfe0ea' });
  button(app, ctx, 'sell', x + 28, y + 330, 250, 44, `Sell all for ${holdValue(g)}c  [S]`, { accent: g.hold.length > 0, disabled: !g.hold.length, size: 16 });

  // Orders.
  text(ctx, 'Harbour orders — bonus over market price', x + 28, y + 402, { size: 17, color: '#ffd98a', weight: 800 });
  g.orders.forEach((order, i) => {
    const oy = y + 426 + i * 42;
    const ready = orderMatch(g, order);
    text(ctx, `${order.giver}: ${order.text}`, x + 28, oy + 14, { size: 15, color: '#eaf4f2' });
    text(ctx, `${order.reward}c`, x + 330, oy + 14, { size: 15, color: '#ffd98a', weight: 700 });
    button(app, ctx, `order:${i}`, x + 386, oy, 110, 30, ready ? 'Deliver ✓' : 'Deliver', { disabled: !ready, accent: !!ready, size: 14 });
  });

  // Gear upgrades.
  const gx = x + 560;
  text(ctx, 'Gear', gx, y + 78, { size: 17, color: '#ffd98a', weight: 800 });
  UPGRADES.forEach((track, i) => {
    const tier = g.upgrades[track.id];
    const oy = y + 100 + i * 66;
    text(ctx, `${track.name}: ${track.tiers[tier]}`, gx, oy, { size: 16, color: '#eaf4f2', weight: 700 });
    text(ctx, track.note, gx, oy + 22, { size: 13, color: 'rgba(190,220,235,0.85)' });
    for (let p = 0; p < 3; p++) {
      ctx.beginPath(); ctx.arc(gx + 300 + p * 20, oy, 6, 0, 6.29);
      ctx.fillStyle = p < tier ? '#f2c94c' : 'rgba(255,255,255,0.18)'; ctx.fill();
    }
    if (tier < 3) {
      button(app, ctx, `upgrade:${track.id}`, gx + 372, oy - 6, 150, 40,
        `${track.tiers[tier + 1]} · ${track.costs[tier]}c`, { disabled: g.coins < track.costs[tier], size: 13 });
    } else {
      text(ctx, 'finest on the coast', gx + 447, oy + 14, { size: 13, align: 'center', color: '#8fd86a' });
    }
  });

  // Lures.
  text(ctx, 'Lures', gx, y + 402, { size: 17, color: '#ffd98a', weight: 800 });
  LURES.forEach((lure, i) => {
    const oy = y + 426 + i * 42;
    const owned = g.ownedLures.includes(lure.id);
    text(ctx, `${lure.key} ${lure.name}`, gx, oy + 14, { size: 15, color: g.lure === lure.id ? '#ffe9b0' : '#eaf4f2', weight: 700 });
    text(ctx, lure.note, gx + 146, oy + 14, { size: 11, color: 'rgba(190,220,235,0.85)' });
    button(app, ctx, `lure:${lure.id}`, gx + 372, oy, 150, 30,
      owned ? (g.lure === lure.id ? 'Equipped ●' : 'Equip') : `Buy · ${lure.cost}c`,
      { disabled: !owned && g.coins < lure.cost, accent: g.lure === lure.id, size: 14 });
  });
}

function drawCodex(ctx, app) {
  const g = app.g;
  ctx.fillStyle = 'rgba(4,14,30,0.55)';
  ctx.fillRect(0, 0, W, H);
  const x = 70;
  const y = 44;
  panel(ctx, x, y, W - 140, H - 88, { fill: 'rgba(8,26,44,0.97)' });
  text(ctx, `📖 Tide Codex — ${codexCount(g)}/${SPECIES.length} species met`, x + 28, y + 34, { size: 27, color: '#fdf3d0', weight: 900 });
  button(app, ctx, 'close', W - 70 - 150, y + 16, 122, 38, 'Back [Esc]', { accent: true, size: 15 });
  const cols = 4;
  SPECIES.forEach((sp, i) => {
    const cx = x + 28 + (i % cols) * 272;
    const cy = y + 64 + Math.floor(i / cols) * 92;
    const entry = g.codex[sp.id];
    panel(ctx, cx, cy, 256, 82, { fill: entry ? 'rgba(16,44,68,0.9)' : 'rgba(12,28,46,0.7)', stroke: entry ? RARITIES[sp.rarity].color : 'rgba(120,150,170,0.3)' });
    drawFish(ctx, sp, cx + 58, cy + 38, 84, 1, app.t + i, { silhouette: !entry, alpha: entry ? 1 : 0.8 });
    text(ctx, entry ? sp.name : '???', cx + 112, cy + 22, { size: 15, color: entry ? RARITIES[sp.rarity].color : '#7e96a8', weight: 800 });
    text(ctx, entry ? `${RARITIES[sp.rarity].name} · ×${entry.count} · best ${entry.bestCm}cm`
      : `${RARITIES[sp.rarity].name} · ${DEPTHS[sp.depth].name}`,
      cx + 112, cy + 44, { size: 12, color: '#bfe0ea' });
    text(ctx, entry ? sp.spots.map((s) => SPOTS[s].name.split(' ')[0]).join(' · ') : 'not yet met',
      cx + 112, cy + 62, { size: 11, color: 'rgba(190,220,235,0.75)' });
  });
}

function drawHelp(ctx, app) {
  ctx.fillStyle = 'rgba(4,14,30,0.6)';
  ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 430;
  const y = 64;
  panel(ctx, x, y, 860, 592, { fill: 'rgba(8,26,44,0.97)' });
  text(ctx, 'How to fish the Moonlit Tide', W / 2, y + 38, { size: 29, align: 'center', color: '#fdf3d0', weight: 900 });
  const rows = [
    ['Aim', 'Mouse or ←/→ sets the rod angle. HOLD mouse / SPACE to charge power, release to cast. Far casts land in richer water but the fight starts further out.'],
    ['Lure & depth', 'Keys 1–4 swap lures (buy better ones in the shop). W/S or the depth buttons choose shallows, mid-water or the deep — species live at their own depth and love their own lure.'],
    ['The bite', 'Watch the bobber and the circling shadow. Nibbles are lies; when “!” flashes and the bobber plunges, press SPACE or click inside the shrinking bar to hook.'],
    ['The fight', 'HOLD SPACE / mouse to reel: the fish comes closer but tension climbs. Release to ease. Keep the needle in the green band to tire the fish. Red pins strain the line until it snaps; slack lets the hook shake free.'],
    ['Lean', 'The fish telegraphs its run — lean the rod the other way with A/D (or ←/→) to bleed tension during surges.'],
    ['Spots', 'Sail between five spots from the top-left chips as your catch total grows. Sailing costs a little night; a better boat sails faster.'],
    ['Money', 'Keep fish in the hold, sell them in the shop [B], and deliver harbour orders for bonuses. Upgrade rod, line, lantern and boat. Release a fish for a naturalist’s thanks instead.'],
    ['Seven nights', 'Each night is 150 seconds with its own weather, tide and moon. Fog and a full moon draw rarities; the Queen inspects lanterns on the seventh night. Dawn pauses the clock for shopping.'],
    ['Keys', 'B shop · C codex · H help · N sound · P pause · X reel in early · Esc close. Seed in the URL (?seed=…) replays an expedition.'],
  ];
  rows.forEach(([head, body], i) => {
    const ry = y + 82 + i * 56;
    text(ctx, head, x + 30, ry, { size: 16, color: '#ffd98a', weight: 800 });
    wrapText(ctx, body, x + 150, ry, 680, 15, 19, '#eaf4f2');
  });
  button(app, ctx, 'close', W / 2 - 90, y + 592 - 56, 180, 42, 'Back to the water', { accent: true, size: 16 });
}

function wrapText(ctx, str, x, y, maxW, size, lineH, color) {
  ctx.font = `600 ${size}px Georgia, serif`;
  const words = str.split(' ');
  let line = '';
  let ly = y;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxW && line) {
      text(ctx, line, x, ly, { size, color });
      line = word;
      ly += lineH;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) text(ctx, line, x, ly, { size, color });
}

function drawDawn(ctx, app) {
  const g = app.g;
  ctx.fillStyle = 'rgba(70,44,30,0.28)';
  ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 360;
  const y = 96;
  panel(ctx, x, y, 720, 470, { fill: 'rgba(10,28,46,0.96)', stroke: '#f2c94c' });
  text(ctx, `🌅 Dawn after Night ${g.night}`, W / 2, y + 44, { size: 34, align: 'center', color: '#fdf3d0', weight: 900 });
  text(ctx, g.nightCatch.length
    ? `You landed ${g.nightCatch.length} fish worth ${g.nightCatch.reduce((s, c) => s + c.value, 0)} coins.`
    : 'An empty hold, but the sunrise was free.', W / 2, y + 84, { size: 17, align: 'center', color: '#bfe0ea' });
  const rows = g.nightCatch.slice(-8);
  rows.forEach((c, i) => {
    const sp = speciesById(c.speciesId);
    drawFish(ctx, sp, x + 110, y + 128 + i * 34, 58, 1, app.t + i, {});
    text(ctx, `${sp.name} · ${c.cm} cm · ${c.kg} kg`, x + 152, y + 128 + i * 34, { size: 15, color: RARITIES[sp.rarity].color });
    text(ctx, `${c.value}c`, x + 640, y + 128 + i * 34, { size: 15, align: 'right', color: '#ffe9b0' });
  });
  text(ctx, `Coins ${g.coins} · hold ${g.hold.length}/${holdCapacity(g)} (${holdValue(g)}c) · codex ${codexCount(g)}/${SPECIES.length} · orders done ${g.ordersDone}`,
    W / 2, y + 128 + Math.max(rows.length, 1) * 34 + 16, { size: 15, align: 'center', color: '#dceef2' });
  button(app, ctx, 'shop', x + 90, y + 392, 250, 50, 'Harbour shop [B]', { size: 17 });
  button(app, ctx, 'nextNight', x + 380, y + 392, 250, 50, `Sail into Night ${g.night + 1} →`, { accent: true, size: 17 });
}

function drawEnd(ctx, app) {
  const g = app.g;
  const score = scoreGame(g);
  ctx.fillStyle = 'rgba(4,14,30,0.5)';
  ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 380;
  const y = 66;
  panel(ctx, x, y, 760, 560, { fill: 'rgba(8,26,44,0.97)', stroke: '#f2c94c' });
  text(ctx, 'The seventh dawn', W / 2, y + 44, { size: 34, align: 'center', color: '#fdf3d0', weight: 900 });
  text(ctx, score.grade, W / 2 - 250, y + 150, { size: 120, align: 'center', color: '#f2c94c', weight: 900 });
  text(ctx, 'expedition grade', W / 2 - 250, y + 216, { size: 15, align: 'center', color: '#bfe0ea' });
  const rows = [
    ['Coins earned', score.parts.earned],
    [`Codex ${codexCount(g)}/${SPECIES.length} species`, score.parts.codex],
    [`${g.caught} fish landed`, score.parts.caught],
    [`${g.ordersDone} harbour orders`, score.parts.orders],
    [`Best catch${g.best ? `: ${g.best.name} ${g.best.cm}cm` : ''}`, score.parts.best],
    [`${g.released} fish released kindly`, score.parts.released],
  ];
  rows.forEach(([label, value], i) => {
    text(ctx, label, x + 330, y + 104 + i * 36, { size: 16, color: '#eaf4f2' });
    text(ctx, `${value}`, x + 700, y + 104 + i * 36, { size: 16, align: 'right', color: '#ffe9b0', weight: 700 });
  });
  text(ctx, `TOTAL  ${score.total}`, x + 700, y + 104 + rows.length * 36 + 8, { size: 22, align: 'right', color: '#ffd98a', weight: 900 });
  if (g.best) {
    const sp = speciesById(g.best.speciesId);
    drawFish(ctx, sp, W / 2 - 250, y + 300, 170, 1, app.t, {});
    text(ctx, `finest catch: ${g.best.name}`, W / 2 - 250, y + 356, { size: 14, align: 'center', color: RARITIES[sp.rarity].color });
  }
  text(ctx, `snapped lines ${g.snapped} · escaped ${g.escaped} · missed bites ${g.missedBites} · seed “${g.seed}”`,
    W / 2, y + 448, { size: 14, align: 'center', color: 'rgba(190,220,235,0.85)' });
  button(app, ctx, 'again', W / 2 - 260, y + 478, 240, 50, 'New expedition [R]', { accent: true, size: 17 });
  button(app, ctx, 'codex', W / 2 + 20, y + 478, 240, 50, 'Admire the codex [C]', { size: 17 });
}
