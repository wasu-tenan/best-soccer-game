// Ball physics: dribble, friction, height/z lift, spin curve, post and
// net collision, goal detection and kick-ins.

import { CROSSBAR_Z, GOAL_DEPTH, GOAL_HALF, PITCH } from './config.js';
import { PLAYER_R } from './players.js';

export function makeBall() {
  return {
    x: PITCH.x + PITCH.w / 2,
    y: PITCH.y + PITCH.h / 2,
    z: 0, // height above the pitch; a rising shot lifts the ball
    vx: 0, vy: 0, vz: 0,
    spin: 0,
    carrier: null,
    trail: [],
    lastTouch: 'home',
    noTrapPlayer: null, // the passer/shooter cannot re-trap for a beat
    noTrapUntil: 0,
  };
}

export function resetBall(ball, kickingOff) {
  ball.x = PITCH.x + PITCH.w / 2;
  ball.y = PITCH.y + PITCH.h / 2;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  ball.spin = 0;
  ball.carrier = null;
  ball.trail = [];
  ball.lastTouch = kickingOff;
}

// The carrier dribbles: the ball sits a step ahead in the facing direction.
export function dribbleBall(ball, carrier, dt) {
  if (!carrier) return;
  const ahead = 16;
  ball.x = carrier.x + carrier.faceX * ahead;
  ball.y = carrier.y + carrier.faceY * ahead;
  ball.z = 0;
  ball.vx = carrier.vx;
  ball.vy = carrier.vy;
}

// Loose-ball step. Returns 'goal-home' | 'goal-away' | 'out' | null.
export function stepBall(ball, dt, onPost) {
  if (ball.carrier) return null;
  ball.vx *= Math.pow(0.4, dt); // rolling friction
  ball.vy *= Math.pow(0.4, dt);
  ball.vz -= 520 * dt; // gravity on the lift
  ball.z += ball.vz * dt;
  if (ball.z < 0) { ball.z = 0; ball.vz = 0; }
  // Spin curves the flight a little.
  const sp = ball.spin;
  ball.vx += -ball.vy * sp * dt * 0.4;
  ball.vy += ball.vx * sp * dt * 0.4;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  // Trail for fast balls (a pass that travels, a shot that rises).
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 260) {
    ball.trail.push({ x: ball.x, y: ball.y, z: ball.z, a: 0.5 });
    if (ball.trail.length > 14) ball.trail.shift();
  }
  for (const t of ball.trail) t.a -= dt * 1.4;
  ball.trail = ball.trail.filter((t) => t.a > 0);

  const cy = PITCH.y + PITCH.h / 2;
  const inMouth = Math.abs(ball.y - cy) < GOAL_HALF - 4;
  const underBar = ball.z < CROSSBAR_Z;

  // Goal detection: crossing a goal line inside the mouth, under the bar.
  if (ball.x <= PITCH.x && inMouth && underBar) return 'goal-away';
  if (ball.x >= PITCH.x + PITCH.w && inMouth && underBar) return 'goal-home';

  // Post clang: ball hits a post edge.
  for (const [px, py] of postPoints()) {
    const d = Math.hypot(ball.x - px, ball.y - py);
    if (d < 12 && ball.z < CROSSBAR_Z) {
      ball.vx = -ball.vx * 0.55;
      ball.vy = -ball.vy * 0.55 + (Math.random() - 0.5) * 120;
      ball.x = px + ((ball.x - px) / (d || 1)) * 13;
      if (onPost) onPost();
      break;
    }
  }

  // Keep the ball inside the net box once it is in.
  if (ball.x < PITCH.x - GOAL_DEPTH) { ball.x = PITCH.x - GOAL_DEPTH; ball.vx = Math.abs(ball.vx) * 0.2; }
  if (ball.x > PITCH.x + PITCH.w + GOAL_DEPTH) { ball.x = PITCH.x + PITCH.w + GOAL_DEPTH; ball.vx = -Math.abs(ball.vx) * 0.2; }

  // Out of bounds: touchline or goal line outside the mouth.
  if (
    ball.y <= PITCH.y + 2 || ball.y >= PITCH.y + PITCH.h - 2 ||
    (ball.x <= PITCH.x + 2 && !inMouth) || (ball.x >= PITCH.x + PITCH.w - 2 && !inMouth)
  ) {
    return 'out';
  }
  return null;
}

function postPoints() {
  const cy = PITCH.y + PITCH.h / 2;
  return [
    [PITCH.x, cy - GOAL_HALF],
    [PITCH.x, cy + GOAL_HALF],
    [PITCH.x + PITCH.w, cy - GOAL_HALF],
    [PITCH.x + PITCH.w, cy + GOAL_HALF],
  ];
}

// A loose ball close to a player is trapped by them — except the player
// who just passed or shot it, for a short grace beat.
export function tryTrap(ball, players, now) {
  if (ball.carrier) return null;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 620 && ball.z > 10) return null; // too hot to trap
  for (const p of players) {
    if (now < p.stumbleUntil) continue;
    if (ball.noTrapPlayer === p && now < ball.noTrapUntil) continue;
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < PLAYER_R + 10) {
      ball.carrier = p;
      ball.vx = 0;
      ball.vy = 0;
      ball.vz = 0;
      ball.z = 0;
      ball.trail = [];
      ball.lastTouch = p.team;
      return p;
    }
  }
  return null;
}

export function drawBall(ctx, ball) {
  // Trail first, under the ball.
  for (const t of ball.trail) {
    ctx.fillStyle = `rgba(255,255,255,${Math.max(0, t.a * 0.5)})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y - t.z * 0.5, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Shadow shrinks as the ball rises — the shot visibly lifts.
  const shadowScale = Math.max(0.35, 1 - ball.z / 140);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 6, 9 * shadowScale, 4 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ball: white with black pentagon dots, drawn larger as it rises.
  const r = 8 + ball.z * 0.06;
  const bx = ball.x;
  const by = ball.y - ball.z * 0.55;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(bx, by, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(bx, by, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.6;
    ctx.beginPath();
    ctx.arc(bx + Math.cos(a) * r * 0.62, by + Math.sin(a) * r * 0.62, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }
}
