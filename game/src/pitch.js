// Stadium and pitch drawing: dusk sky, floodlights, dot-matrix crowds,
// advertising boards, mown stripes and chalk markings, goals with nets.
// Everything is painted in code — no image files.
//
// The whole static scene (sky, stands, crowd at rest, boards, pitch,
// goals) is painted once onto an offscreen layer and blitted each frame,
// so the live loop only draws players, the ball, confetti and the HUD.

import { ADS, COLOURS, GOAL_DEPTH, GOAL_HALF, PITCH, VIEW_H, VIEW_W } from './config.js';
import { makeRng, pick } from './random.js';

const CROWD_COLOURS = ['#ff6b1a', '#0e7c7b', '#f5f2ea', '#ffd21f', '#e84a5f', '#7ec8e3', '#ffb347'];

// A fixed dot layout per stand, seeded once so the crowd never shimmers.
const crowdDots = (() => {
  const rng = makeRng(20261207);
  const dots = [];
  const bands = [
    { x: 20, y: 14, w: VIEW_W - 40, h: 52 }, // top stand
    { x: 20, y: VIEW_H - 66, w: VIEW_W - 40, h: 52 }, // bottom stand
    { x: 14, y: 128, w: 46, h: 512 }, // left stand
    { x: VIEW_W - 60, y: 128, w: 46, h: 512 }, // right stand
  ];
  for (const b of bands) {
    for (let y = b.y + 4; y < b.y + b.h - 4; y += 7) {
      for (let x = b.x + 4; x < b.x + b.w - 4; x += 7) {
        if (rng() < 0.82) dots.push({ x, y, c: pick(rng, CROWD_COLOURS), ph: rng() * 6.28 });
      }
    }
  }
  return dots;
})();

export function drawStadium(ctx, now, clockSec, crowdWave) {
  if (!staticLayer) staticLayer = buildStaticLayer();
  ctx.drawImage(staticLayer, 0, 0);
  // Stars appear as the match clock advances.
  const stars = Math.floor(clockSec / 6);
  const rng = makeRng(77);
  ctx.fillStyle = '#fff6d8';
  for (let i = 0; i < stars && i < 26; i++) {
    const sx = rng() * VIEW_W;
    const sy = rng() * 70;
    ctx.globalAlpha = 0.35 + rng() * 0.5;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Goal wave: lift the dots near the travelling front, painting over
  // their rest position first so no double dot shows.
  if (crowdWave > 0) {
    const waveFront = (1 - crowdWave) * (VIEW_W + 200) - 100;
    for (const d of crowdDots) {
      const lift = Math.max(0, 5 - Math.abs(d.x - waveFront) / 14);
      if (lift <= 0) continue;
      ctx.fillStyle = COLOURS.stand;
      ctx.fillRect(d.x, d.y, 4, 4);
      ctx.fillStyle = d.c;
      ctx.fillRect(d.x, d.y - lift, 4, 4);
    }
  }
  void now;
}

// The pitch lives in the static layer; kept as a named step so the
// render order in main.js still reads stadium → pitch → players.
export function drawPitch(ctx) {
  void ctx;
}

let staticLayer = null;

function buildStaticLayer() {
  const layer = document.createElement('canvas');
  layer.width = VIEW_W;
  layer.height = VIEW_H;
  const ctx = layer.getContext('2d');
  paintStaticScene(ctx);
  return layer;
}

function paintStaticScene(ctx) {
  // Dusk sky over the top stand.
  const sky = ctx.createLinearGradient(0, 0, 0, 128);
  sky.addColorStop(0, COLOURS.skyTop);
  sky.addColorStop(0.55, COLOURS.skyMid);
  sky.addColorStop(1, COLOURS.horizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, 128);

  // Floodlight pylons at the four corners, with glow cones.
  const pylons = [[70, 60], [VIEW_W - 70, 60], [70, VIEW_H - 60], [VIEW_W - 70, VIEW_H - 60]];
  for (const [px, py] of pylons) {
    const glow = ctx.createRadialGradient(px, py, 4, px, py, 90);
    glow.addColorStop(0, 'rgba(255,246,216,0.55)');
    glow.addColorStop(1, 'rgba(255,246,216,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(px - 90, py - 90, 180, 180);
    ctx.fillStyle = '#3a435f';
    ctx.fillRect(px - 3, py - 8, 6, 16);
    ctx.fillStyle = COLOURS.flood;
    ctx.fillRect(px - 14, py - 16, 28, 10);
  }

  // Stands: dark banks behind the crowd dots.
  ctx.fillStyle = COLOURS.stand;
  ctx.fillRect(12, 8, VIEW_W - 24, 64);
  ctx.fillRect(12, VIEW_H - 72, VIEW_W - 24, 64);
  ctx.fillRect(8, PITCH.y, 54, PITCH.h);
  ctx.fillRect(VIEW_W - 62, PITCH.y, 54, PITCH.h);

  // Crowd dots at rest.
  for (const d of crowdDots) {
    ctx.fillStyle = d.c;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(d.x, d.y, 4, 4);
  }
  ctx.globalAlpha = 1;

  // Advertising boards around the pitch, original slogans only.
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const boards = [
    { x: PITCH.x + 140, y: PITCH.y - 14, w: 180 },
    { x: PITCH.x + 544, y: PITCH.y - 14, w: 180 },
    { x: PITCH.x + 948, y: PITCH.y - 14, w: 180 },
    { x: PITCH.x + 140, y: PITCH.y + PITCH.h + 14, w: 180 },
    { x: PITCH.x + 544, y: PITCH.y + PITCH.h + 14, w: 180 },
    { x: PITCH.x + 948, y: PITCH.y + PITCH.h + 14, w: 180 },
  ];
  boards.forEach((b, i) => {
    ctx.fillStyle = i % 2 === 0 ? COLOURS.boardA : COLOURS.boardB;
    ctx.fillRect(b.x - b.w / 2, b.y - 11, b.w, 22);
    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#10182e';
    ctx.fillText(ADS[i % ADS.length], b.x, b.y + 1);
  });

  // Sea haze beyond the far stand, bottom edge.
  ctx.fillStyle = 'rgba(126,200,227,0.10)';
  ctx.fillRect(0, VIEW_H - 8, VIEW_W, 8);

  paintPitch(ctx);
}

function paintPitch(ctx) {
  const { x, y, w, h } = PITCH;
  // Mown stripes.
  for (let i = 0; i < 11; i++) {
    ctx.fillStyle = i % 2 === 0 ? COLOURS.pitchA : COLOURS.pitchB;
    ctx.fillRect(x + (w / 11) * i, y, w / 11 + 1, h);
  }
  // Vignette: darker edges so the floodlit centre pops.
  const vg = ctx.createRadialGradient(x + w / 2, y + h / 2, h * 0.35, x + w / 2, y + h / 2, w * 0.62);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = vg;
  ctx.fillRect(x, y, w, h);

  ctx.strokeStyle = COLOURS.chalk;
  ctx.fillStyle = COLOURS.chalk;
  ctx.lineWidth = 3;
  // Boundary, halfway line, centre circle and spot.
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 4, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes, six-yard boxes, arcs, corner arcs.
  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(gx, gx + dir * 150), y + h / 2 - 130, 150, 260);
    ctx.strokeRect(Math.min(gx, gx + dir * 58), y + h / 2 - 82, 58, 164);
    ctx.beginPath();
    ctx.arc(gx + dir * 150, y + h / 2, 62, side === 0 ? -0.9 : Math.PI - 0.9, side === 0 ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(gx + dir * 52, y + h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const [cx, cy, a0] of [
    [x, y, 0], [x + w, y, Math.PI / 2], [x, y + h, -Math.PI / 2], [x + w, y + h, Math.PI],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 14, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }

  drawGoal(ctx, x, y + h / 2, -1);
  drawGoal(ctx, x + w, y + h / 2, 1);
}

// One goal: white frame, net grid, depth box. `side` -1 = left goal.
export function drawGoal(ctx, gx, cy, side) {
  const top = cy - GOAL_HALF;
  const depth = GOAL_DEPTH;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(side === -1 ? gx - depth : gx, top, depth, GOAL_HALF * 2);
  // Net grid.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 6; i++) {
    const ny = top + (GOAL_HALF * 2 * i) / 6;
    ctx.beginPath();
    ctx.moveTo(side === -1 ? gx - depth : gx, ny);
    ctx.lineTo(gx, ny);
    ctx.stroke();
  }
  for (let i = 0; i <= 3; i++) {
    const nx = side === -1 ? gx - (depth * i) / 3 : gx + (depth * i) / 3;
    ctx.beginPath();
    ctx.moveTo(nx, top);
    ctx.lineTo(nx, top + GOAL_HALF * 2);
    ctx.stroke();
  }
  // Posts and crossbar, thick white bars with a shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(gx - 4 + (side === -1 ? -2 : 2), top - 2, 8, GOAL_HALF * 2 + 8);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(gx - 4, top - 4, 8, 8);
  ctx.fillRect(gx - 4, top + GOAL_HALF * 2 - 4, 8, 8);
  ctx.fillRect(gx - 4, top - 4, 8, GOAL_HALF * 2 + 8);
}
