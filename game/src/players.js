// Player entities: squads, movement, stamina, tackling, and the AI
// for teammates, opponents and goalkeepers.

import { AWAY, AWAY_SQUAD, DIFFICULTY, HOME, HOME_SQUAD, KEEPER_SHIRT, PITCH } from './config.js';

export const PLAYER_R = 13;

export function makePlayer(team, spec, flip) {
  const fx = flip ? 1 - spec.fx : spec.fx;
  const x = PITCH.x + PITCH.w * fx;
  const y = PITCH.y + PITCH.h * spec.fy;
  return {
    team: team.key,
    num: spec.num,
    name: spec.name,
    role: spec.role,
    isGK: spec.role === 'gk',
    shirt: team.shirt,
    shorts: team.shorts,
    skin: team.skin,
    x, y, vx: 0, vy: 0,
    homeX: x, homeY: y,
    faceX: team.attackDir, faceY: 0,
    stamina: 100,
    exhaustedUntil: 0,
    speed: spec.role === 'st' ? 172 : spec.role === 'gk' ? 150 : 162,
    tackleCooldown: 0,
    stumbleUntil: 0,
    lungeUntil: 0,
  };
}

export function buildSquads() {
  const home = HOME_SQUAD.map((s) => makePlayer(HOME, s, false));
  const away = AWAY_SQUAD.map((s) => makePlayer(AWAY, s, true));
  return [...home, ...away];
}

// Reset everyone to kickoff formation. `kickingOff` is the team with the ball.
export function resetFormation(players, kickingOff) {
  for (const p of players) {
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
    p.stamina = Math.max(p.stamina, 60);
    p.stumbleUntil = 0;
    p.lungeUntil = 0;
  }
  // The kicking-off striker stands a step behind the centre spot.
  const striker = players.find((p) => p.team === kickingOff && p.role === 'st');
  if (striker) {
    const dir = kickingOff === 'home' ? 1 : -1;
    striker.x = PITCH.x + PITCH.w / 2 - dir * 26;
    striker.y = PITCH.y + PITCH.h / 2 + 10;
  }
}

function clampToPitch(p, margin = 14) {
  p.x = Math.max(PITCH.x + margin, Math.min(PITCH.x + PITCH.w - margin, p.x));
  p.y = Math.max(PITCH.y + margin, Math.min(PITCH.y + PITCH.h - margin, p.y));
}

function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) { p.vx *= 0.8; p.vy *= 0.8; return; }
  const sp = Math.min(speed, (d / dt) * 0.9);
  p.vx = (dx / d) * sp;
  p.vy = (dy / d) * sp;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.faceX = dx / d;
  p.faceY = dy / d;
  clampToPitch(p);
}

// The human-controlled player: WASD/arrows, sprint drains stamina.
export function updateControlledPlayer(p, move, sprinting, dt, now) {
  const exhausted = now < p.exhaustedUntil;
  const wantSprint = sprinting && !exhausted && (move.x !== 0 || move.y !== 0);
  let speed = p.speed;
  if (wantSprint) {
    speed *= 1.45;
    p.stamina -= 26 * dt;
    if (p.stamina <= 0) {
      p.stamina = 0;
      p.exhaustedUntil = now + 2;
    }
  } else {
    p.stamina = Math.min(100, p.stamina + 11 * dt);
  }
  if (exhausted) speed *= 0.55;
  if (now < p.stumbleUntil) speed *= 0.4;
  p.vx = move.x * speed;
  p.vy = move.y * speed;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (move.x !== 0 || move.y !== 0) {
    p.faceX = move.x;
    p.faceY = move.y;
  }
  clampToPitch(p);
}

// Teammate AI: hold shape around the ball, make runs when we attack,
// press when we defend. Returns nothing; moves the player.
export function updateTeammateAI(p, game, dt) {
  const ball = game.ball;
  const weHaveIt = game.ball.carrier && game.ball.carrier.team === p.team;
  const shift = (ball.x - (PITCH.x + PITCH.w / 2)) / (PITCH.w / 2); // -1..1
  let tx = p.homeX + shift * 90;
  let ty = p.homeY + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.22;
  if (p.role === 'st' && weHaveIt) {
    // Striker makes a near-post run toward the opponent goal.
    const dir = p.team === 'home' ? 1 : -1;
    tx = ball.x + dir * 190;
    ty = PITCH.y + PITCH.h / 2 + (p.homeY < PITCH.y + PITCH.h / 2 ? -70 : 70);
  }
  if (p.role === 'wg' && weHaveIt) {
    const dir = p.team === 'home' ? 1 : -1;
    tx = ball.x + dir * 150;
    ty = p.role === 'wg' && p.num === 7 ? PITCH.y + 90 : PITCH.y + PITCH.h - 90;
  }
  if (!weHaveIt && !game.ball.carrier) {
    // Loose ball: nearest teammate closes in.
    const mates = game.players.filter((q) => q.team === p.team && !q.isGK && q !== game.controlled);
    const nearest = mates.reduce((a, q) => (Math.hypot(q.x - ball.x, q.y - ball.y) < Math.hypot(a.x - ball.x, a.y - ball.y) ? q : a), p);
    if (nearest === p) { tx = ball.x; ty = ball.y; }
  }
  const speed = p.speed * 0.86;
  moveToward(p, tx, ty, speed, dt);
  p.stamina = Math.min(100, p.stamina + 9 * dt);
}

// Opponent AI: press the carrier, track runners, fall back when beaten.
export function updateOpponentAI(p, game, dt) {
  const diff = DIFFICULTY[game.difficulty];
  const ball = game.ball;
  const theyHaveIt = ball.carrier && ball.carrier.team !== p.team;
  const weHaveIt = ball.carrier && ball.carrier.team === p.team;
  const shift = (ball.x - (PITCH.x + PITCH.w / 2)) / (PITCH.w / 2);
  let tx = p.homeX + shift * 80;
  let ty = p.homeY + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.2;
  if (theyHaveIt) {
    // Nearest outfield opponent presses the carrier.
    const foes = game.players.filter((q) => q.team === p.team && !q.isGK);
    const nearest = foes.reduce((a, q) => (Math.hypot(q.x - ball.carrier.x, q.y - ball.carrier.y) < Math.hypot(a.x - ball.carrier.x, a.y - ball.carrier.y) ? q : a), p);
    if (nearest === p) { tx = ball.carrier.x; ty = ball.carrier.y; }
  } else if (weHaveIt) {
    // We have it: push up and offer a passing lane.
    const dir = p.team === 'home' ? 1 : -1;
    tx = Math.min(PITCH.x + PITCH.w - 40, Math.max(PITCH.x + 40, p.homeX + dir * 120));
  } else {
    const foes = game.players.filter((q) => q.team === p.team && !q.isGK);
    const nearest = foes.reduce((a, q) => (Math.hypot(q.x - ball.x, q.y - ball.y) < Math.hypot(a.x - ball.x, a.y - ball.y) ? q : a), p);
    if (nearest === p) { tx = ball.x; ty = ball.y; }
  }
  moveToward(p, tx, ty, p.speed * diff.aiSpeed, dt);
  p.stamina = Math.min(100, p.stamina + 9 * dt);
}

// Goalkeeper: hold the line on the ball, rush out on close shots, dive.
export function keeperDive(keeper, ball, diff) {
  const goalX = keeper.team === 'home' ? PITCH.x : PITCH.x + PITCH.w;
  const dir = keeper.team === 'home' ? 1 : -1;
  const dist = Math.abs(ball.x - goalX);
  const closing = ball.vx * dir < -120; // ball travelling toward this goal
  if (!closing || dist > 420) return false;
  const shotPower = Math.hypot(ball.vx, ball.vy);
  const saveChance = diff.keeperReact * (1 - Math.min(0.5, shotPower / 2600));
  if (Math.random() > saveChance) return false; // beaten
  // Lunge laterally toward the ball's line, inside reach.
  const reach = diff.keeperReach;
  const targetY = Math.max(
    PITCH.y + PITCH.h / 2 - 90,
    Math.min(PITCH.y + PITCH.h / 2 + 90, ball.y + ball.vy * 0.12),
  );
  keeper.y += Math.max(-reach, Math.min(reach, targetY - keeper.y)) * 0.9;
  keeper.lungeUntil = performance.now() / 1000 + 0.45;
  return true;
}

export function updateKeeper(p, game, dt) {
  const ball = game.ball;
  const goalX = p.team === 'home' ? PITCH.x + 16 : PITCH.x + PITCH.w - 16;
  const dir = p.team === 'home' ? 1 : -1;
  const ballDist = Math.abs(ball.x - goalX);
  let tx = goalX;
  let ty = PITCH.y + PITCH.h / 2 + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.55;
  if (ballDist < 260 && (!ball.carrier || ball.carrier.team !== p.team)) {
    // Rush out a few steps on a close threat.
    tx = goalX + dir * 42;
  }
  moveToward(p, tx, ty, p.speed, dt);
}

// Pick the best teammate to receive a pass in the facing direction.
export function bestPassTarget(carrier, players) {
  const mates = players.filter((q) => q.team === carrier.team && q !== carrier && !q.isGK);
  if (mates.length === 0) return null;
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    const dx = m.x - carrier.x;
    const dy = m.y - carrier.y;
    const d = Math.hypot(dx, dy);
    const align = (dx * carrier.faceX + dy * carrier.faceY) / (d || 1);
    const score = align * 2 - d / 420;
    if (score > bestScore) { bestScore = score; best = m; }
  }
  return best;
}

// Draw one player: kit circle, shorts wedge, head dot, number, ring + tag
// for the controlled player, stamina micro-bar for everyone.
export function drawPlayer(ctx, p, isControlled, now) {
  const lunging = now < p.lungeUntil;
  const stumbling = now < p.stumbleUntil;
  // Drop shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(p.x + 2, p.y + PLAYER_R * 0.8, PLAYER_R * 0.9, PLAYER_R * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();

  const stretch = lunging ? 1.25 : stumbling ? 0.8 : 1;
  // Controlled-player ring.
  if (isControlled) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = COLOURS_ACCENT;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R + 10, now * 2 % 6.28, (now * 2 % 6.28) + 4.4);
    ctx.stroke();
  }

  // Body: shirt circle with a shorts wedge at the back.
  ctx.fillStyle = p.isGK ? KEEPER_SHIRT : p.shirt;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_R * stretch, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.shorts;
  ctx.beginPath();
  ctx.arc(p.x - p.faceX * 5, p.y - p.faceY * 5, PLAYER_R * 0.45, 0, Math.PI * 2);
  ctx.fill();
  // Head dot and facing tick.
  ctx.fillStyle = p.skin;
  ctx.beginPath();
  ctx.arc(p.x + p.faceX * 4, p.y + p.faceY * 4, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x + p.faceX * PLAYER_R, p.y + p.faceY * PLAYER_R);
  ctx.lineTo(p.x + p.faceX * (PLAYER_R + 6), p.y + p.faceY * (PLAYER_R + 6));
  ctx.stroke();

  // Shirt number.
  ctx.fillStyle = p.isGK ? '#10182e' : '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 0.5);

  // Stamina micro-bar.
  const bw = 26;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(p.x - bw / 2, p.y + PLAYER_R + 4, bw, 3);
  ctx.fillStyle = p.stamina > 30 ? '#7ee081' : '#ff5a4e';
  ctx.fillRect(p.x - bw / 2, p.y + PLAYER_R + 4, bw * (p.stamina / 100), 3);

  // Name tag + big stamina bar for the controlled player.
  if (isControlled) {
    ctx.font = 'bold 12px system-ui, sans-serif';
    const label = `${p.num} ${p.name}`;
    const tw = ctx.measureText(label).width + 12;
    ctx.fillStyle = 'rgba(16,24,46,0.85)';
    ctx.fillRect(p.x - tw / 2, p.y - PLAYER_R - 26, tw, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, p.x, p.y - PLAYER_R - 18);
  }
}

const COLOURS_ACCENT = '#ff6b1a';
