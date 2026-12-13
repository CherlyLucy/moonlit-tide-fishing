// Moonlit Tide — all art is drawn in code on one canvas: the moonlit
// archipelago, the lantern boat, and every fish from its shape and colours.
// No image files, no fonts, no network: gradients, silhouettes and light.

export const W = 1280;
export const H = 720;
export const SURFACE_Y = 428;
export const BOAT_X = 308;

const STARS = (() => {
  let s = 987654321;
  const rnd = () => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  return Array.from({ length: 170 }, () => ({ x: rnd() * W, y: rnd() * 360, r: 0.6 + rnd() * 1.7, tw: rnd() * 6.28 }));
})();

export function panel(ctx, x, y, w, h, { fill = 'rgba(8,24,40,0.88)', stroke = 'rgba(255,209,130,0.45)', r = 14 } = {}) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function text(ctx, str, x, y, { size = 16, color = '#eaf4f2', weight = 600, align = 'left', font = 'Georgia, serif', alpha = 1 } = {}) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}

export function bar(ctx, x, y, w, h, frac, color, back = 'rgba(255,255,255,0.14)') {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fillStyle = back;
  ctx.fill();
  if (frac > 0) {
    ctx.beginPath();
    ctx.roundRect(x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
}

function island(ctx, baseY, peaks, color) {
  ctx.beginPath();
  ctx.moveTo(-20, baseY);
  for (const [x, y] of peaks) ctx.quadraticCurveTo(x - 60, y, x, y + 6);
  ctx.lineTo(W + 20, baseY);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

export function drawBackdrop(ctx, g, t, nightFrac) {
  const spot = g.spotData;
  const sky = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  sky.addColorStop(0, spot.sky[0]);
  sky.addColorStop(1, spot.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, SURFACE_Y);

  for (const star of STARS) {
    const a = 0.35 + 0.55 * Math.abs(Math.sin(t * 0.7 + star.tw));
    ctx.globalAlpha = a * (g.weather.id === 'fog' ? 0.25 : 1);
    ctx.fillStyle = '#e8f2ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, 6.29);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The moon crosses the sky as the night burns; its phase is the night's.
  const moonX = 240 + nightFrac * 800;
  const moonY = 128 - Math.sin(nightFrac * Math.PI) * 52;
  const glow = ctx.createRadialGradient(moonX, moonY, 10, moonX, moonY, 150);
  glow.addColorStop(0, 'rgba(255,240,200,0.5)');
  glow.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(moonX - 160, moonY - 160, 320, 320);
  // Lit fraction by night: crescent, half, full on night 5, then waning.
  const lit = [0.2, 0.38, 0.55, 0.78, 1, 0.78, 0.55][Math.min(6, g.night - 1)];
  const waxing = g.night <= 5;
  const side = waxing ? 1 : -1;
  const terminator = (2 * lit - 1) * 44;
  const litPath = () => {
    ctx.beginPath();
    ctx.moveTo(moonX, moonY - 44);
    ctx.quadraticCurveTo(moonX + side * 92, moonY, moonX, moonY + 44);
    ctx.quadraticCurveTo(moonX + side * terminator * 2, moonY, moonX, moonY - 44);
    ctx.closePath();
  };
  ctx.beginPath();
  ctx.arc(moonX, moonY, 44, 0, 6.29);
  ctx.fillStyle = 'rgba(190,205,230,0.20)';
  ctx.fill();
  litPath();
  ctx.fillStyle = '#fdf3d0';
  ctx.fill();
  ctx.save();
  litPath();
  ctx.clip();
  ctx.fillStyle = 'rgba(214,196,150,0.55)';
  for (const [dx, dy, r] of [[-14, -8, 8], [12, 14, 6], [18, -16, 5], [-4, 20, 4]]) {
    ctx.beginPath(); ctx.arc(moonX + dx, moonY + dy, r, 0, 6.29); ctx.fill();
  }
  ctx.restore();

  // Layered island silhouettes with harbour lanterns.
  island(ctx, SURFACE_Y + 4, [[90, 330], [330, 372], [620, 318], [930, 366], [1200, 326]], 'rgba(16,34,64,0.75)');
  island(ctx, SURFACE_Y + 4, [[-40, 392], [210, 356], [1050, 352], [1330, 398]], spot.hill);
  ctx.fillStyle = '#ffd98a';
  for (const [x, y] of [[150, 372], [196, 384], [1010, 372], [1088, 384], [1146, 368], [70, 398]]) {
    const flicker = 0.7 + 0.3 * Math.sin(t * 3 + x);
    ctx.globalAlpha = flicker;
    ctx.beginPath(); ctx.arc(x, y, 3, 0, 6.29); ctx.fill();
    ctx.globalAlpha = flicker * 0.25;
    ctx.beginPath(); ctx.arc(x, y, 9, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // A lighthouse on the far rock, sweeping slowly.
  ctx.fillStyle = '#0e2242';
  ctx.fillRect(1162, 292, 16, 74);
  ctx.fillStyle = '#ffe9b0';
  ctx.fillRect(1164, 284, 12, 10);
  const sweep = Math.sin(t * 0.22) * 0.5;
  const beam = ctx.createLinearGradient(1170, 289, 1170 - 340, 289 + sweep * 160);
  beam.addColorStop(0, 'rgba(255,233,176,0.20)');
  beam.addColorStop(1, 'rgba(255,233,176,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(1170, 289);
  ctx.lineTo(820, 252 + sweep * 170);
  ctx.lineTo(820, 330 + sweep * 170);
  ctx.closePath(); ctx.fill();

  drawWater(ctx, g, t, moonX);
  if (g.weather.id === 'rain' || g.weather.id === 'storm') drawRain(ctx, t, g.weather.id === 'storm' ? 130 : 80);
  if (g.weather.id === 'fog') {
    const fog = ctx.createLinearGradient(0, 240, 0, SURFACE_Y + 40);
    fog.addColorStop(0, 'rgba(200,220,230,0)');
    fog.addColorStop(1, 'rgba(200,220,230,0.34)');
    ctx.fillStyle = fog;
    ctx.fillRect(0, 240, W, SURFACE_Y - 200);
  }
}

function drawWater(ctx, g, t, moonX) {
  const spot = g.spotData;
  const water = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  water.addColorStop(0, spot.water[0]);
  water.addColorStop(1, spot.water[1]);
  ctx.fillStyle = water;
  ctx.fillRect(0, SURFACE_Y, W, H - SURFACE_Y);

  // Light shafts slanting down from the lantern side.
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = '#ffe9b0';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    const x = BOAT_X + i * 150 + Math.sin(t * 0.4 + i) * 12;
    ctx.moveTo(x, SURFACE_Y);
    ctx.lineTo(x + 70, SURFACE_Y);
    ctx.lineTo(x + 190, H);
    ctx.lineTo(x + 60, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  // Moon-glitter column.
  for (let i = 0; i < 46; i++) {
    const y = SURFACE_Y + 6 + i * 6.2;
    const spread = 14 + i * 2.6;
    const x = moonX + Math.sin(t * 1.7 + i * 1.93) * spread;
    ctx.globalAlpha = Math.max(0, 0.5 - i * 0.01) * (0.6 + 0.4 * Math.sin(t * 3 + i * 2.7));
    ctx.fillStyle = '#fdf0c0';
    ctx.fillRect(x - 9 - i * 0.22, y, 18 + i * 0.44, 2.2);
  }
  ctx.globalAlpha = 1;

  // Depth-zone guides, faint, with labels on the right.
  const zones = [[SURFACE_Y + 62, 'Shallows'], [SURFACE_Y + 152, 'Mid-water'], [SURFACE_Y + 242, 'The Deep']];
  ctx.setLineDash([3, 9]);
  ctx.strokeStyle = 'rgba(190,230,240,0.20)';
  ctx.lineWidth = 1;
  for (const [y] of zones) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.setLineDash([]);
  for (const [y, label] of zones) text(ctx, label, W - 16, y - 13, { size: 12, color: 'rgba(190,230,240,0.55)', align: 'right', weight: 600 });

  drawSeabed(ctx, g, t);

  // Surface wavelets.
  ctx.strokeStyle = 'rgba(220,245,255,0.5)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 26; i++) {
    const x = ((i * 173 + t * 22) % (W + 80)) - 40;
    const y = SURFACE_Y + 2 + Math.sin(t * 1.6 + i * 2.1) * 2.4;
    ctx.globalAlpha = 0.25 + 0.3 * Math.abs(Math.sin(i * 1.7 + t));
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 16, y - 3.5, x + 34, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(235,250,255,0.75)';
  ctx.fillRect(0, SURFACE_Y - 1, W, 2);
}

function drawSeabed(ctx, g, t) {
  const spot = g.spotData;
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.quadraticCurveTo(300, H - 44, 640, H - 26);
  ctx.quadraticCurveTo(980, H - 52, W, H - 30);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fillStyle = 'rgba(4,18,30,0.85)';
  ctx.fill();
  // Rocks and kelp, denser in the shallows spots, ember vents on the reef.
  const kelpCount = [5, 14, 6, 4, 3][g.spot] || 5;
  for (let i = 0; i < kelpCount; i++) {
    const x = 60 + ((i * 211) % 1160);
    const hgt = 60 + ((i * 67) % 90);
    ctx.strokeStyle = 'rgba(46,140,96,0.75)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, H - 18);
    ctx.quadraticCurveTo(x + Math.sin(t * 0.9 + i) * 16, H - 18 - hgt * 0.6, x + Math.sin(t * 0.9 + i + 1) * 24, H - 18 - hgt);
    ctx.stroke();
    ctx.fillStyle = 'rgba(70,180,120,0.8)';
    ctx.beginPath(); ctx.ellipse(x + Math.sin(t * 0.9 + i + 1) * 24, H - 18 - hgt, 6, 11, 0.4, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = 'rgba(20,44,66,0.95)';
  for (const [x, w, h] of [[120, 130, 42], [560, 170, 34], [980, 200, 48], [760, 90, 26]]) {
    ctx.beginPath(); ctx.ellipse(x, H - 12, w / 2, h / 2, 0, Math.PI, 6.29); ctx.fill();
  }
  if (spot.id === 'ember') {
    for (const x of [430, 700, 1020]) {
      const glow = ctx.createRadialGradient(x, H - 26, 2, x, H - 26, 60);
      glow.addColorStop(0, 'rgba(255,140,60,0.55)');
      glow.addColorStop(1, 'rgba(255,140,60,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 62, H - 90, 124, 70);
    }
  }
  if (spot.id === 'trench') {
    ctx.fillStyle = 'rgba(150,240,230,0.8)';
    for (let i = 0; i < 26; i++) {
      const x = (i * 167) % W;
      const y = SURFACE_Y + 90 + ((i * 89) % 180) + Math.sin(t + i) * 5;
      ctx.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(t * 1.4 + i * 2));
      ctx.beginPath(); ctx.arc(x, y, 2, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function drawRain(ctx, t, count) {
  ctx.strokeStyle = 'rgba(190,220,245,0.45)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const x = ((i * 137 + t * 260) % (W + 60)) - 30;
    const y = ((i * 211 + t * 620) % (SURFACE_Y + 30));
    ctx.moveTo(x, y);
    ctx.lineTo(x - 5, y + 15);
  }
  ctx.stroke();
}

/** The lantern boat and its fisher. rodAngle in radians from horizontal. */
export function drawBoat(ctx, t, rodAngle, lanternTier = 0, lean = 0) {
  const bob = Math.sin(t * 1.25) * 3.2;
  const x = BOAT_X;
  const y = SURFACE_Y + bob;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 1.25 + 0.6) * 0.016 + lean * 0.02);

  // Lantern glow on the water and in the air.
  const glowR = 130 + lanternTier * 36;
  const glow = ctx.createRadialGradient(66, -96, 4, 66, -96, glowR);
  glow.addColorStop(0, 'rgba(255,214,130,0.55)');
  glow.addColorStop(1, 'rgba(255,214,130,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(66 - glowR, -96 - glowR, glowR * 2, glowR * 2);

  // Hull.
  ctx.beginPath();
  ctx.moveTo(-118, -16);
  ctx.quadraticCurveTo(-96, 20, -44, 26);
  ctx.lineTo(84, 26);
  ctx.quadraticCurveTo(126, 18, 138, -22);
  ctx.lineTo(112, -26);
  ctx.quadraticCurveTo(0, -12, -92, -24);
  ctx.closePath();
  const hull = ctx.createLinearGradient(0, -28, 0, 28);
  hull.addColorStop(0, '#7a4a2c');
  hull.addColorStop(1, '#452712');
  ctx.fillStyle = hull;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,170,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#96633a';
  ctx.fillRect(-96, -27, 216, 7);
  // Crates and the hold.
  ctx.fillStyle = '#5e3a20';
  ctx.fillRect(-92, -48, 34, 22);
  ctx.fillRect(-54, -42, 26, 16);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.strokeRect(-92, -48, 34, 22);

  // Mast + lantern(s).
  ctx.strokeStyle = '#3a2412';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(64, -24); ctx.lineTo(64, -122); ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(64, -122); ctx.lineTo(88, -112); ctx.stroke();
  const lanternAt = (lx, ly, s) => {
    ctx.strokeStyle = '#2c1a0c';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(lx, ly - 14 * s); ctx.lineTo(lx, ly - 6 * s); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(lx - 8 * s, ly - 7 * s, 16 * s, 20 * s, 5 * s);
    ctx.fillStyle = '#ffd98a';
    ctx.fill();
    ctx.strokeStyle = '#6b4423';
    ctx.stroke();
    ctx.fillStyle = '#fff3c8';
    ctx.beginPath(); ctx.arc(lx, ly + 3 * s, 4.4 * s, 0, 6.29); ctx.fill();
  };
  lanternAt(88, -98, 1.15);
  if (lanternTier >= 2) lanternAt(40, -104, 0.9);
  if (lanternTier >= 3) lanternAt(64, -136, 0.8);

  // The fisher: hooded silhouette, scarf, hands on the rod.
  const fx = 6;
  const fy = -26;
  ctx.fillStyle = '#22344e';
  ctx.beginPath(); // coat
  ctx.moveTo(fx - 17, fy);
  ctx.quadraticCurveTo(fx - 15, fy - 44, fx + 2, fy - 52);
  ctx.quadraticCurveTo(fx + 20, fy - 44, fx + 19, fy);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(fx + 3, fy - 60, 13, 0, 6.29); // head
  ctx.fillStyle = '#e8b98f'; ctx.fill();
  ctx.beginPath(); // wide hat
  ctx.ellipse(fx + 3, fy - 68, 24, 6, -0.08, 0, 6.29);
  ctx.fillStyle = '#31465e'; ctx.fill();
  ctx.beginPath(); ctx.arc(fx + 3, fy - 69, 12, Math.PI, 6.29); ctx.fill();
  ctx.strokeStyle = '#e0704f'; // scarf, fluttering
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(fx - 4, fy - 48);
  ctx.quadraticCurveTo(fx - 26, fy - 44 + Math.sin(t * 3) * 3, fx - 38, fy - 34 + Math.sin(t * 3 + 1) * 4);
  ctx.stroke();
  // Arms to the rod grip.
  const gripX = fx + 26;
  const gripY = fy - 38;
  ctx.strokeStyle = '#22344e';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(fx + 10, fy - 42); ctx.lineTo(gripX, gripY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(fx + 8, fy - 34); ctx.lineTo(gripX - 8, gripY + 8); ctx.stroke();
  ctx.fillStyle = '#e8b98f';
  ctx.beginPath(); ctx.arc(gripX, gripY, 5, 0, 6.29); ctx.fill();

  // Rod, bent by the caller's angle; tip position is returned for the line.
  const rodLen = 168;
  const tipX = gripX + Math.cos(rodAngle) * rodLen;
  const tipY = gripY - Math.sin(rodAngle) * rodLen;
  const bend = Math.max(0, 0.55 - rodAngle) * 46;
  ctx.strokeStyle = '#8a5a34';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(gripX - Math.cos(rodAngle) * 26, gripY + Math.sin(rodAngle) * 26);
  ctx.quadraticCurveTo(gripX + Math.cos(rodAngle) * rodLen * 0.55, gripY - Math.sin(rodAngle) * rodLen * 0.55 + bend * 0.4, tipX, tipY + bend);
  ctx.stroke();
  ctx.fillStyle = '#c8d4dc';
  ctx.beginPath(); ctx.arc(gripX - 4, gripY + 9, 7, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#5a6a74'; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
  return { tipX: x + tipX, tipY: y + tipY + bend, gripX: x + gripX, gripY: y + gripY };
}

export function drawLine(ctx, from, to, sag = 26, taut = 0) {
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  const midX = (from.x + to.x) / 2;
  const midY = (from.y + to.y) / 2 + sag * (1 - taut);
  ctx.quadraticCurveTo(midX, midY, to.x, to.y);
  ctx.strokeStyle = taut > 0.7 ? 'rgba(255,240,210,0.95)' : 'rgba(230,245,255,0.8)';
  ctx.lineWidth = taut > 0.7 ? 1.8 : 1.3;
  ctx.stroke();
}

export function drawBobber(ctx, x, y, t, lureColor = '#e0704f') {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 2.4) * 1.6);
  ctx.beginPath(); ctx.arc(0, 0, 7, 0, 6.29);
  ctx.fillStyle = '#f7f2e8'; ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, 7, Math.PI, 6.29);
  ctx.fillStyle = lureColor; ctx.fill();
  ctx.fillRect(-1.2, -15, 2.4, 9);
  ctx.beginPath(); ctx.arc(0, -16, 3, 0, 6.29);
  ctx.fillStyle = '#ffd98a'; ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(220,245,255,0.4)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 2; i++) {
    const r = 12 + ((t * 16 + i * 14) % 28);
    ctx.globalAlpha = 0.45 * (1 - r / 42);
    ctx.beginPath(); ctx.ellipse(x, y + 5, r, r * 0.26, 0, 0, 6.29); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function splash(ctx, x, y, power, t) {
  ctx.fillStyle = 'rgba(235,250,255,0.9)';
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI - Math.PI;
    const d = (14 + ((i * 37) % 30)) * power;
    const px = x + Math.cos(a) * d;
    const py = y + Math.sin(a) * d * 0.75 - Math.abs(Math.sin(t * 6 + i)) * 8 * power;
    ctx.globalAlpha = 0.75;
    ctx.beginPath(); ctx.arc(px, py, 1.8 + (i % 3), 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(235,250,255,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(x, y + 4, 34 * power, 8 * power, 0, 0, 6.29); ctx.stroke();
}

/** Draw one fish. size = body length in px; dir = 1 faces right, -1 left. */
export function drawFish(ctx, sp, x, y, size, dir, t, { alpha = 1, silhouette = false, thrash = 0 } = {}) {
  const [body, belly, fin] = silhouette ? ['#0d2c44', '#0d2c44', '#0d2c44'] : sp.colors;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  ctx.rotate(Math.sin(t * (3 + thrash * 7)) * (0.05 + thrash * 0.16));
  const L = size;
  const wag = Math.sin(t * (5 + thrash * 9)) * (0.16 + thrash * 0.3);
  ctx.fillStyle = body;
  ctx.strokeStyle = fin;

  if (sp.shape === 'jelly') {
    ctx.beginPath(); ctx.arc(0, 0, L * 0.34, Math.PI, 6.29);
    ctx.quadraticCurveTo(0, L * 0.2, -L * 0.34, 0);
    ctx.fillStyle = body; ctx.globalAlpha = alpha * 0.85; ctx.fill();
    ctx.strokeStyle = fin; ctx.lineWidth = 2.4;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * L * 0.13, L * 0.08);
      ctx.quadraticCurveTo(i * L * 0.13 + Math.sin(t * 3 + i) * 6, L * 0.34, i * L * 0.11, L * 0.58);
      ctx.stroke();
    }
    ctx.fillStyle = belly;
    ctx.beginPath(); ctx.arc(-L * 0.1, -L * 0.14, L * 0.07, 0, 6.29); ctx.fill();
    ctx.restore(); return;
  }
  if (sp.shape === 'squid') {
    ctx.beginPath();
    ctx.moveTo(L * 0.42, 0);
    ctx.quadraticCurveTo(L * 0.1, -L * 0.3, -L * 0.24, -L * 0.16);
    ctx.lineTo(-L * 0.24, L * 0.16);
    ctx.quadraticCurveTo(L * 0.1, L * 0.3, L * 0.42, 0);
    ctx.fill();
    ctx.fillStyle = fin;
    ctx.beginPath(); ctx.moveTo(-L * 0.1, -L * 0.2); ctx.lineTo(-L * 0.34, -L * 0.36); ctx.lineTo(-L * 0.24, -L * 0.08); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-L * 0.1, L * 0.2); ctx.lineTo(-L * 0.34, L * 0.36); ctx.lineTo(-L * 0.24, L * 0.08); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = body; ctx.lineWidth = Math.max(2, L * 0.045); ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(-L * 0.24, i * L * 0.06);
      ctx.quadraticCurveTo(-L * 0.48, i * L * 0.1 + Math.sin(t * 6 + i) * 5, -L * 0.62, i * L * 0.13);
      ctx.stroke();
    }
    ctx.fillStyle = '#14202e';
    ctx.beginPath(); ctx.arc(L * 0.16, -L * 0.06, L * 0.055, 0, 6.29); ctx.fill();
    ctx.restore(); return;
  }
  if (sp.shape === 'ray') {
    const flap = Math.sin(t * 3.2) * L * 0.1;
    ctx.beginPath();
    ctx.moveTo(L * 0.5, 0);
    ctx.quadraticCurveTo(L * 0.05, -L * 0.42 - flap, -L * 0.34, -L * 0.08);
    ctx.quadraticCurveTo(-L * 0.1, L * 0.05, -L * 0.34, L * 0.1);
    ctx.quadraticCurveTo(L * 0.05, L * 0.4 + flap, L * 0.5, 0);
    ctx.fill();
    ctx.fillStyle = belly;
    ctx.beginPath(); ctx.ellipse(L * 0.08, L * 0.05, L * 0.26, L * 0.12, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = fin; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-L * 0.34, 0);
    ctx.quadraticCurveTo(-L * 0.7, Math.sin(t * 4) * 8, -L * 0.95, Math.sin(t * 4 + 1) * 12);
    ctx.stroke();
    ctx.fillStyle = '#14202e';
    ctx.beginPath(); ctx.arc(L * 0.34, -L * 0.05, L * 0.04, 0, 6.29); ctx.fill();
    ctx.restore(); return;
  }
  if (sp.shape === 'turtle') {
    ctx.fillStyle = fin;
    for (const [fx, fy, a] of [[L * 0.3, L * 0.2, 0.7], [-L * 0.3, L * 0.2, -0.7], [L * 0.3, -L * 0.2, -0.7], [-L * 0.3, -L * 0.2, 0.7]]) {
      ctx.save(); ctx.translate(fx, fy); ctx.rotate(a + Math.sin(t * 3) * 0.18);
      ctx.beginPath(); ctx.ellipse(0, 0, L * 0.17, L * 0.07, 0, 0, 6.29); ctx.fill(); ctx.restore();
    }
    ctx.beginPath(); ctx.ellipse(0, 0, L * 0.42, L * 0.3, 0, 0, 6.29);
    ctx.fillStyle = body; ctx.fill();
    ctx.strokeStyle = fin; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.strokeStyle = 'rgba(20,40,30,0.5)';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.ellipse(i * L * 0.2, 0, L * 0.13, L * 0.2, 0, 0, 6.29); ctx.stroke();
    }
    ctx.fillStyle = belly;
    ctx.beginPath(); ctx.arc(L * 0.52, -L * 0.04, L * 0.11, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#14202e';
    ctx.beginPath(); ctx.arc(L * 0.57, -L * 0.07, L * 0.03, 0, 6.29); ctx.fill();
    ctx.restore(); return;
  }
  if (sp.shape === 'eel') {
    ctx.strokeStyle = body;
    ctx.lineWidth = L * 0.13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 20; i++) {
      const px = L * 0.5 - (i / 20) * L;
      const py = Math.sin(t * 6 - i * 0.55) * L * 0.09 * (i / 20 + 0.3);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.strokeStyle = belly; ctx.lineWidth = L * 0.05;
    ctx.beginPath();
    for (let i = 0; i <= 20; i++) {
      const px = L * 0.5 - (i / 20) * L;
      const py = Math.sin(t * 6 - i * 0.55) * L * 0.09 * (i / 20 + 0.3) + L * 0.035;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.fillStyle = '#14202e';
    ctx.beginPath(); ctx.arc(L * 0.42, -L * 0.03, L * 0.04, 0, 6.29); ctx.fill();
    ctx.restore(); return;
  }

  // Fin fish: slim / round / flat / long share a body plan, tuned by shape.
  const depthRatio = { slim: 0.26, round: 0.44, flat: 0.62, long: 0.3 }[sp.shape] || 0.36;
  const bh = L * depthRatio;
  // Tail.
  ctx.fillStyle = fin;
  ctx.save();
  ctx.translate(-L * 0.42, 0);
  ctx.rotate(wag);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-L * 0.24, -bh * 0.62);
  ctx.quadraticCurveTo(-L * 0.14, 0, -L * 0.24, bh * 0.62);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-L * 0.16, -bh * 0.42);
  ctx.quadraticCurveTo(L * 0.02, -bh * 0.95, L * 0.2, -bh * 0.4);
  ctx.quadraticCurveTo(0, -bh * 0.28, -L * 0.16, -bh * 0.42);
  ctx.fill();
  // Body.
  const grad = ctx.createLinearGradient(0, -bh / 2, 0, bh / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.72, body);
  grad.addColorStop(1, belly);
  ctx.beginPath();
  ctx.moveTo(L * 0.5, 0);
  ctx.quadraticCurveTo(L * 0.28, -bh * 0.58, -L * 0.05, -bh * 0.5);
  ctx.quadraticCurveTo(-L * 0.4, -bh * 0.34, -L * 0.46, 0);
  ctx.quadraticCurveTo(-L * 0.4, bh * 0.34, -L * 0.05, bh * 0.5);
  ctx.quadraticCurveTo(L * 0.28, bh * 0.58, L * 0.5, 0);
  ctx.fillStyle = grad;
  ctx.fill();
  if (!silhouette) {
    // Scale arcs and a lateral stripe.
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(L * (0.22 - i * 0.17), 0, bh * 0.34, -1.1, 1.1);
      ctx.stroke();
    }
    ctx.strokeStyle = fin;
    ctx.lineWidth = Math.max(2, L * 0.035);
    ctx.beginPath();
    ctx.moveTo(L * 0.44, bh * 0.05);
    ctx.quadraticCurveTo(0, bh * 0.16, -L * 0.42, 0);
    ctx.stroke();
    // Pectoral fin, gill, eye, mouth.
    ctx.fillStyle = fin;
    ctx.save();
    ctx.translate(L * 0.14, bh * 0.18);
    ctx.rotate(0.7 + Math.sin(t * 6) * 0.25);
    ctx.beginPath(); ctx.ellipse(0, L * 0.08, L * 0.05, L * 0.13, 0, 0, 6.29); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(20,40,55,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(L * 0.3, 0, bh * 0.36, -1.2, 1.2); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(L * 0.36, -bh * 0.14, Math.max(2.6, L * 0.045), 0, 6.29); ctx.fill();
    ctx.fillStyle = '#14202e';
    ctx.beginPath(); ctx.arc(L * 0.375, -bh * 0.14, Math.max(1.5, L * 0.026), 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(20,40,55,0.6)';
    ctx.beginPath(); ctx.arc(L * 0.47, bh * 0.08, L * 0.045, 0.4, 2.2); ctx.stroke();
    if (sp.id === 'sword') { // the bill it fences the moon glitter with
      ctx.fillStyle = fin;
      ctx.beginPath();
      ctx.moveTo(L * 0.46, -bh * 0.1);
      ctx.lineTo(L * 0.98, -bh * 0.02);
      ctx.lineTo(L * 0.46, bh * 0.14);
      ctx.closePath(); ctx.fill();
    }
    if (sp.id === 'catfish') { // harbour whiskers
      ctx.strokeStyle = fin; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(L * 0.46, bh * 0.1);
        ctx.quadraticCurveTo(L * 0.66, bh * (0.1 + s * 0.22), L * 0.8, bh * (0.05 + s * 0.4));
        ctx.stroke();
      }
    }
    if (sp.id === 'angler') { // its own little lantern
      ctx.strokeStyle = fin; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(L * 0.3, -bh * 0.4);
      ctx.quadraticCurveTo(L * 0.52, -bh * 0.95, L * 0.66, -bh * 0.7); ctx.stroke();
      const lg = ctx.createRadialGradient(L * 0.66, -bh * 0.66, 1, L * 0.66, -bh * 0.66, L * 0.24);
      lg.addColorStop(0, 'rgba(255,230,160,0.95)');
      lg.addColorStop(1, 'rgba(255,230,160,0)');
      ctx.fillStyle = lg;
      ctx.fillRect(L * 0.4, -bh * 0.66 - L * 0.24, L * 0.52, L * 0.48);
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.arc(L * 0.66, -bh * 0.66, L * 0.05, 0, 6.29); ctx.fill();
    }
    if (sp.rarity >= 3) { // epic and legendary fish shed sparkles
      ctx.fillStyle = '#ffe9a8';
      for (let i = 0; i < 5; i++) {
        const sx = Math.sin(t * 2.4 + i * 2.2) * L * 0.42;
        const sy = Math.cos(t * 3.1 + i * 1.7) * bh * 0.55;
        ctx.globalAlpha = alpha * (0.4 + 0.6 * Math.abs(Math.sin(t * 3 + i)));
        ctx.beginPath(); ctx.arc(sx, sy, 2.2, 0, 6.29); ctx.fill();
      }
      ctx.globalAlpha = alpha;
    }
  }
  ctx.restore();
}

export function coinIcon(ctx, x, y, r = 9) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29);
  ctx.fillStyle = '#f2c94c'; ctx.fill();
  ctx.strokeStyle = '#b8862a'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#8a5f14';
  ctx.font = `700 ${r * 1.15}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('c', x, y + 1);
}
