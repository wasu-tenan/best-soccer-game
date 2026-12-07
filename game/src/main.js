// Senja Cup — Dusk Derby: boot, game loop and state machine.
// menu → countdown → play → goal → play … → full time → result.
// A ?shot=<name>&seed=1 query renders one frozen demo state instead.

import {
  DIFFICULTY, GOLDEN_GOAL_CAP, MATCH_SECONDS, PITCH, VIEW_H, VIEW_W,
} from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { drawPitch, drawStadium } from './pitch.js';
import {
  PLAYER_R, bestPassTarget, buildSquads, drawPlayer, keeperDive,
  resetFormation, updateControlledPlayer, updateKeeper, updateOpponentAI,
  updateTeammateAI,
} from './players.js';
import { dribbleBall, drawBall, makeBall, resetBall, stepBall, tryTrap } from './ball.js';
import {
  drawBanner, drawChargeMeter, drawControlHints, drawCountdown, drawMenu,
  drawPause, drawResult, drawScoreboard, formatClock,
} from './hud.js';
import { buildShotScene, makeConfettiBurst } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const input = createInput(canvas);
const audio = createAudio();
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const shotMode = Boolean(shotName);

let game;

function newGame(difficulty) {
  const players = buildSquads();
  const ball = makeBall();
  resetFormation(players, 'home');
  ball.carrier = players.find((p) => p.team === 'home' && p.role === 'st');
  dribbleBall(ball, ball.carrier, 0);
  return {
    state: 'menu',
    difficulty,
    difficultyDefs: DIFFICULTY,
    score: { home: 0, away: 0 },
    clockSec: 0,
    goldenGoal: false,
    goldenClock: 0,
    players,
    ball,
    controlled: ball.carrier, // you start on the ball at kickoff
    charge: 0,
    charging: false,
    chargeStart: 0,
    passHoldStart: 0,
    banner: null,
    bannerSub: null,
    bannerUntil: 0,
    countdown: 3,
    countdownT: 0,
    goalT: 0,
    crowdWave: 0,
    confetti: [],
    shake: 0,
    stats: { shotsHome: 0, shotsAway: 0, passesHome: 0, passesAway: 0, possHome: 0, possAway: 0, saves: 0 },
    hintT: 10,
    paused: false,
    lastKickoffTeam: 'home',
    kickInT: 0,
    shotMode: false,
  };
}

game = shotMode ? buildShotScene(shotName) : newGame('pro');
if (shotMode) game.difficultyDefs = DIFFICULTY;

// ---- actions ------------------------------------------------------------

// Ground pass to the best teammate in the facing direction.
function groundPass(from, through) {
  const target = bestPassTarget(from, game.players);
  if (!target) return false;
  const lead = through ? 1.7 : 1.15;
  const tx = target.x + target.vx * 0.35 * lead;
  const ty = target.y + target.vy * 0.35 * lead;
  const dx = tx - game.ball.x;
  const dy = ty - game.ball.y;
  const d = Math.hypot(dx, dy);
  const speed = through ? 640 : 480;
  game.ball.carrier = null;
  game.ball.vx = (dx / d) * speed;
  game.ball.vy = (dy / d) * speed;
  game.ball.vz = 0;
  game.ball.spin = through ? (Math.random() - 0.5) * 1.4 : 0;
  game.ball.lastTouch = from.team;
  game.ball.noTrapPlayer = from;
  game.ball.noTrapUntil = performance.now() / 1000 + 0.3;
  if (from.team === 'home') game.stats.passesHome += 1;
  else game.stats.passesAway += 1;
  audio.passTick();
  return true;
}

// Charge shot: hold K/Space to fill the power meter, release to shoot.
function releaseShot(from, power) {
  const dir = from.team === 'home' ? 1 : -1;
  const goalX = dir === 1 ? PITCH.x + PITCH.w : PITCH.x;
  const cy = PITCH.y + PITCH.h / 2;
  // Aim at the far post side with a spread that grows with power.
  const aimY = cy + (Math.random() - 0.5) * 70 * (0.5 + power);
  const dx = goalX - game.ball.x;
  const dy = aimY - game.ball.y;
  const d = Math.hypot(dx, dy);
  const speed = 420 + power * 620;
  game.ball.carrier = null;
  game.ball.vx = (dx / d) * speed;
  game.ball.vy = (dy / d) * speed;
  game.ball.vz = 60 + power * 260; // the shot rises with power
  game.ball.spin = (Math.random() - 0.5) * 1.8;
  game.ball.lastTouch = from.team;
  game.ball.noTrapPlayer = from;
  game.ball.noTrapUntil = performance.now() / 1000 + 0.3;
  if (from.team === 'home') game.stats.shotsHome += 1;
  else game.stats.shotsAway += 1;
  audio.kickThump(power);
  // The keeper gets a chance to dive and save.
  const keeper = game.players.find((p) => p.team !== from.team && p.isGK);
  const saved = keeperDive(keeper, game.ball, DIFFICULTY[game.difficulty]);
  if (saved) {
    game.stats.saves += 1;
    setTimeout(() => {
      if (!game.ball.carrier && game.state === 'play') {
        game.ball.vx = -game.ball.vx * 0.25;
        game.ball.vy = (Math.random() - 0.5) * 300;
        game.ball.vz = 120;
      }
    }, 180);
  }
}

// Mouse click: attacking third = shot toward the point, own half = pass there.
function clickAction(pt) {
  const carrier = game.ball.carrier;
  if (!carrier || carrier.team !== 'home' || game.state !== 'play') return;
  const attackingThird = pt.x > PITCH.x + (PITCH.w * 2) / 3;
  if (attackingThird) {
    const dx = pt.x - game.ball.x;
    const dy = pt.y - game.ball.y;
    const d = Math.hypot(dx, dy);
    game.ball.carrier = null;
    game.ball.vx = (dx / d) * 780;
    game.ball.vy = (dy / d) * 780;
    game.ball.vz = 150;
    game.ball.lastTouch = 'home';
    game.ball.noTrapPlayer = carrier;
    game.ball.noTrapUntil = performance.now() / 1000 + 0.3;
    game.stats.shotsHome += 1;
    audio.kickThump(0.7);
  } else {
    game.ball.carrier = null;
    const dx = pt.x - game.ball.x;
    const dy = pt.y - game.ball.y;
    const d = Math.hypot(dx, dy);
    game.ball.vx = (dx / d) * 460;
    game.ball.vy = (dy / d) * 460;
    game.ball.lastTouch = 'home';
    game.ball.noTrapPlayer = carrier;
    game.ball.noTrapUntil = performance.now() / 1000 + 0.3;
    game.stats.passesHome += 1;
    audio.passTick();
  }
}

// Tackle: steal attempt near the carrier, 0.8 s cooldown; a mistimed
// tackle leaves the tackler stumbling.
function attemptTackle(now) {
  const me = game.controlled;
  if (me.tackleCooldown > now) return;
  me.tackleCooldown = now + 0.8;
  const carrier = game.ball.carrier;
  if (!carrier || carrier.team === me.team) return;
  const d = Math.hypot(carrier.x - me.x, carrier.y - me.y);
  if (d > PLAYER_R * 2.6) {
    me.stumbleUntil = now + 0.55;
    return;
  }
  me.lungeUntil = now + 0.3;
  if (Math.random() < 0.72) {
    game.ball.carrier = me;
    game.ball.lastTouch = me.team;
    audio.passTick();
  } else {
    me.stumbleUntil = now + 0.55;
  }
}

function switchPlayer() {
  const ball = game.ball;
  const mates = game.players.filter((p) => p.team === 'home' && !p.isGK && p !== game.controlled);
  mates.sort((a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y));
  if (mates[0]) game.controlled = mates[0];
}

function startCountdown() {
  game.state = 'countdown';
  game.countdown = 3;
  game.countdownT = 0;
  audio.whistleBlast(false);
}

function kickoff(team) {
  game.lastKickoffTeam = team;
  resetFormation(game.players, team);
  resetBall(game.ball, team);
  game.ball.carrier = game.players.find((p) => p.team === team && p.role === 'st');
  game.controlled = game.ball.carrier.team === 'home'
    ? game.ball.carrier
    : game.players.find((p) => p.team === 'home' && p.role === 'mf');
  game.banner = null;
  game.bannerSub = null;
  dribbleBall(game.ball, game.ball.carrier, 0);
  game.state = 'play';
}

function onGoal(scoringTeam) {
  const scorer = game.players.find((p) => p.team === scoringTeam && p.role === 'st');
  if (scoringTeam === 'home') game.score.home += 1;
  else game.score.away += 1;
  game.state = 'goal';
  game.goalT = 0;
  game.banner = 'GOAL!';
  game.bannerSub = `${scorer ? scorer.name : ''} scores — Senja ${game.score.home}–${game.score.away} Teluk`;
  game.bannerUntil = 2.5;
  game.crowdWave = 1;
  game.confetti = makeConfettiBurst(110, 2);
  game.shake = 6;
  audio.goalCheer();
  if (game.goldenGoal) {
    // Golden goal ends the match on the spot.
    game.state = 'fulltime';
    game.banner = null;
  }
}

function onFullTime() {
  game.state = 'fulltime';
  game.confetti = makeConfettiBurst(160, 3);
  audio.whistleBlast(true);
}

function kickIn() {
  // Ball to the nearest player of the team that did NOT touch it last.
  const team = game.ball.lastTouch === 'home' ? 'away' : 'home';
  const mates = game.players.filter((p) => p.team === team && !p.isGK);
  mates.sort((a, b) => Math.hypot(a.x - game.ball.x, a.y - game.ball.y) - Math.hypot(b.x - game.ball.x, b.y - game.ball.y));
  const taker = mates[0];
  game.ball.x = Math.max(PITCH.x + 24, Math.min(PITCH.x + PITCH.w - 24, game.ball.x));
  game.ball.y = Math.max(PITCH.y + 24, Math.min(PITCH.y + PITCH.h - 24, game.ball.y));
  game.ball.vx = 0;
  game.ball.vy = 0;
  game.ball.vz = 0;
  game.ball.z = 0;
  game.ball.carrier = taker;
  dribbleBall(game.ball, taker, 0);
  game.kickInT = 0;
}

// ---- update -------------------------------------------------------------

function update(dt, now) {
  if (game.state === 'menu') {
    if (input.wasPressed('diff1')) { game.difficulty = 'rookie'; audio.uiBlip(); }
    if (input.wasPressed('diff2')) { game.difficulty = 'pro'; audio.uiBlip(); }
    if (input.wasPressed('diff3')) { game.difficulty = 'legend'; audio.uiBlip(); }
    const click = input.takeClick();
    if (click) {
      audio.unlock();
      const cx = VIEW_W / 2;
      const diffs = ['rookie', 'pro', 'legend'];
      diffs.forEach((key, i) => {
        const x = cx - 330 + i * 230;
        if (click.x >= x && click.x <= x + 200 && click.y >= 330 && click.y <= 434) {
          game.difficulty = key;
          startCountdown();
        }
      });
    }
    if (input.wasPressed('confirm')) { audio.unlock(); startCountdown(); }
    return;
  }

  if (input.wasPressed('mute')) audio.setMuted(!audio.isMuted());
  if (input.wasPressed('pause') && (game.state === 'play' || game.paused)) {
    game.paused = !game.paused;
    audio.uiBlip();
  }
  if (game.paused) return;

  if (game.state === 'countdown') {
    game.countdownT += dt;
    const n = 3 - Math.floor(game.countdownT);
    if (n !== game.countdown) {
      game.countdown = n;
      audio.countdownBeep(n <= 0);
    }
    if (game.countdownT >= 3.2) kickoff(game.lastKickoffTeam);
    return;
  }

  if (game.state === 'goal') {
    game.goalT += dt;
    updateConfetti(dt);
    if (game.crowdWave > 0) game.crowdWave = Math.max(0, game.crowdWave - dt * 0.45);
    if (game.goalT >= 2.5) {
      game.banner = null;
      kickoff(game.score.home > game.score.away ? 'away' : 'home');
    }
    return;
  }

  if (game.state === 'fulltime') {
    updateConfetti(dt);
    if (game.crowdWave > 0) game.crowdWave = Math.max(0, game.crowdWave - dt * 0.3);
    if (input.wasPressed('restart')) {
      game = newGame(game.difficulty);
      startCountdown();
    }
    if (input.wasPressed('confirm')) game = newGame(game.difficulty);
    return;
  }

  // state === 'play'
  if (game.hintT > 0) game.hintT -= dt;
  game.clockSec += dt;
  if (game.goldenGoal) {
    game.goldenClock += dt;
    if (game.goldenClock >= GOLDEN_GOAL_CAP) onFullTime();
  } else if (game.clockSec >= MATCH_SECONDS) {
    if (game.score.home === game.score.away) {
      game.goldenGoal = true;
      game.goldenClock = 0;
      game.banner = 'GOLDEN GOAL';
      game.bannerSub = 'Next goal wins';
      game.bannerUntil = 2;
      audio.whistleBlast(false);
    } else {
      onFullTime();
      return;
    }
  }
  if (game.banner && game.bannerUntil > 0) {
    game.bannerUntil -= dt;
    if (game.bannerUntil <= 0) game.banner = null;
  }

  // Possession stats.
  if (game.ball.carrier) {
    if (game.ball.carrier.team === 'home') game.stats.possHome += dt;
    else game.stats.possAway += dt;
  }

  // Controlled player movement + sprint.
  const move = input.moveVector();
  updateControlledPlayer(game.controlled, move, input.isHeld('sprint'), dt, now);

  // Auto-switch to the nearest teammate when possession changes.
  if (game.ball.carrier && game.ball.carrier.team === 'home' && game.ball.carrier !== game.controlled) {
    const d = Math.hypot(game.controlled.x - game.ball.x, game.controlled.y - game.ball.y);
    if (d > 260) switchPlayer();
  }
  if (input.wasPressed('switch')) switchPlayer();

  // Pass: tap J = short pass, hold J 0.4 s = through-ball.
  if (input.wasPressed('pass')) game.passHoldStart = now;
  if (!input.isHeld('pass') && game.passHoldStart > 0) {
    const held = now - game.passHoldStart;
    game.passHoldStart = 0;
    if (game.ball.carrier === game.controlled) groundPass(game.controlled, held >= 0.4);
  }

  // Shoot: hold K/Space to charge, release to shoot.
  if (input.wasPressed('shoot')) {
    game.charging = true;
    game.charge = 0;
    game.chargeStart = now;
  }
  if (game.charging) {
    game.charge = Math.min(1, (now - game.chargeStart) / 0.9);
    if (!input.isHeld('shoot')) {
      game.charging = false;
      if (game.ball.carrier === game.controlled) releaseShot(game.controlled, game.charge);
      game.charge = 0;
    }
  }

  if (input.wasPressed('tackle')) attemptTackle(now);
  const click = input.takeClick();
  if (click) { audio.unlock(); clickAction(click); }

  // AI for everyone else.
  for (const p of game.players) {
    if (p === game.controlled) continue;
    if (p.isGK) updateKeeper(p, game, dt);
    else if (p.team === 'home') updateTeammateAI(p, game, dt);
    else updateOpponentAI(p, game, dt);
  }

  // Opponent AI shoots when close to our goal with the ball.
  const aiCarrier = game.ball.carrier;
  if (aiCarrier && aiCarrier.team === 'away' && !aiCarrier.isGK) {
    const dist = Math.hypot(aiCarrier.x - PITCH.x, aiCarrier.y - (PITCH.y + PITCH.h / 2));
    const diff = DIFFICULTY[game.difficulty];
    if (dist < 300 && Math.random() < dt * diff.aiShoot * 1.4) {
      releaseShot(aiCarrier, 0.45 + Math.random() * 0.45);
    } else if (Math.random() < dt * 0.25) {
      // AI keeps the move alive with a pass.
      groundPass(aiCarrier, Math.random() < 0.4);
    }
  }

  // Ball: dribble or loose physics, then traps and goals.
  if (game.ball.carrier) {
    dribbleBall(game.ball, game.ball.carrier, dt);
  } else {
    const result = stepBall(game.ball, dt, () => {
      audio.postClang();
      audio.crowdSwell(0.5);
    });
    if (result === 'goal-home') onGoal('home');
    else if (result === 'goal-away') onGoal('away');
    else if (result === 'out') kickIn();
    tryTrap(game.ball, game.players, now);
  }

  updateConfetti(dt);
  if (game.crowdWave > 0) game.crowdWave = Math.max(0, game.crowdWave - dt * 0.4);
  if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 14);
}

function updateConfetti(dt) {
  for (const c of game.confetti) {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.vy += 30 * dt;
    c.rot += c.vr * dt;
  }
  game.confetti = game.confetti.filter((c) => c.y < VIEW_H + 10);
}

function drawConfetti() {
  for (const c of game.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.c;
    ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
    ctx.restore();
  }
}

// ---- render -------------------------------------------------------------

function render(now) {
  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  drawStadium(ctx, now, game.clockSec, game.crowdWave);
  drawPitch(ctx);

  // Players, sorted so lower ones draw over higher ones.
  const sorted = [...game.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, p, p === game.controlled && game.state === 'play', now);
  drawBall(ctx, game.ball);
  drawConfetti();

  // HUD: scoreboard is always on screen during a match.
  if (game.state !== 'menu') drawScoreboard(ctx, game);
  if (game.charging) {
    drawChargeMeter(ctx, game.controlled, game.charge);
  }
  if (game.state === 'play' && game.hintT > 0) {
    ctx.fillStyle = 'rgba(16,24,46,0.75)';
    ctx.fillRect(0, VIEW_H - 34, VIEW_W, 34);
    drawControlHints(ctx, VIEW_W / 2, VIEW_H - 12);
  }
  if (game.banner && game.state !== 'fulltime') {
    drawBanner(ctx, game.banner, game.bannerSub, now);
  }
  if (game.state === 'menu') drawMenu(ctx, game, now);
  if (game.state === 'countdown') drawCountdown(ctx, Math.max(0, game.countdown));
  if (game.state === 'fulltime') drawResult(ctx, game);
  if (game.paused) drawPause(ctx);
  ctx.restore();

  // Clock text for the page title, handy for debugging.
  document.title = `Senja Cup — ${game.score.home}-${game.score.away} ${formatClock(game.clockSec)}`;
}

// ---- loop ---------------------------------------------------------------

let last = performance.now();
function frame(nowMs) {
  const now = nowMs / 1000;
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  if (!shotMode) update(dt, now);
  render(now);
  input.endFrame();
  if (shotMode) window.__shotReady = true;
  requestAnimationFrame(frame);
}

if (shotMode) {
  // One deterministic render, then signal readiness for the screenshot.
  render(0.5);
  window.__shotReady = true;
  // Keep rendering so the page stays alive for the capture.
  requestAnimationFrame(frame);
} else {
  requestAnimationFrame(frame);
}

// Expose a little state for play-testing from the console.
window.__senja = {
  get state() { return game.state; },
  get score() { return { ...game.score }; },
  get clock() { return game.clockSec; },
  get goldenGoal() { return game.goldenGoal; },
  get ball() { return { x: game.ball.x, y: game.ball.y, carrier: game.ball.carrier?.name ?? null }; },
  get controlled() { return game.controlled?.name; },
};

// Test hooks used by the headless play-test only: jump the clock, or
// trigger a goal, so a full match arc can be verified without waiting
// out the whole 90 seconds by hand. Not part of normal play.
window.__senjaDebug = {
  setClock(sec) { game.clockSec = sec; },
  goal(team) { if (game.state === 'play') onGoal(team); },
  state() { return game.state; },
  giveBall() {
    game.ball.carrier = game.controlled;
    game.ball.vx = 0; game.ball.vy = 0; game.ball.vz = 0; game.ball.z = 0;
    dribbleBall(game.ball, game.controlled, 0);
  },
};
