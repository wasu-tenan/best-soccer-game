// Deterministic ?shot= demo states for the screenshots. Each one builds a
// frozen, scripted scene from the game's own renderers — same seed, same
// pixels every run — so the screenshots are real renders of the game code.

import { PITCH } from './config.js';
import { buildSquads, resetFormation } from './players.js';
import { makeBall } from './ball.js';
import { makeRng, pick } from './random.js';

const CONFETTI_COLOURS = ['#ff6b1a', '#ffd21f', '#ffffff', '#0e7c7b', '#e84a5f', '#7ec8e3'];

// A burst of confetti pieces; `seed` keeps the ?shot= scenes identical.
export function makeConfettiBurst(count, seed) {
  const rng = makeRng(9000 + seed * 131);
  const pieces = [];
  for (let i = 0; i < count; i++) {
    pieces.push({
      x: 140 + rng() * 1000,
      y: 60 + rng() * 420,
      vx: (rng() - 0.5) * 60,
      vy: 40 + rng() * 90,
      rot: rng() * 6.28,
      vr: (rng() - 0.5) * 6,
      c: pick(rng, CONFETTI_COLOURS),
      size: 4 + rng() * 5,
    });
  }
  return pieces;
}

const CX = PITCH.x + PITCH.w / 2;
const CY = PITCH.y + PITCH.h / 2;

// Place a player at an absolute pitch position.
function place(players, team, role, fx, fy) {
  const p = players.find((q) => q.team === team && q.role === role);
  if (!p) return;
  p.x = PITCH.x + PITCH.w * fx;
  p.y = PITCH.y + PITCH.h * fy;
  p.faceX = team === 'home' ? 1 : -1;
  p.faceY = 0;
}

export function buildShotScene(name) {
  const players = buildSquads();
  const ball = makeBall();
  const game = {
    state: 'play',
    difficulty: 'pro',
    score: { home: 0, away: 0 },
    clockSec: 0,
    goldenGoal: false,
    goldenClock: 0,
    players,
    ball,
    controlled: players.find((p) => p.team === 'home' && p.role === 'mf'),
    charge: 0,
    charging: false,
    banner: null,
    bannerSub: null,
    crowdWave: 0,
    confetti: [],
    shake: 0,
    stats: { shotsHome: 0, shotsAway: 0, passesHome: 0, possHome: 0, possAway: 0, saves: 0 },
    hintT: 0,
    shotMode: true,
  };

  if (name === 'kickoff') {
    resetFormation(players, 'home');
    ball.x = CX;
    ball.y = CY;
    ball.carrier = players.find((p) => p.team === 'home' && p.role === 'st');
    game.state = 'play';
    game.banner = 'KICK OFF';
    game.bannerSub = 'Senja Cup — Dusk Derby';
    game.score = { home: 0, away: 0 };
    game.clockSec = 0;
    game.controlled = players.find((p) => p.team === 'home' && p.role === 'st');
    return game;
  }

  if (name === 'attack') {
    game.score = { home: 1, away: 0 };
    game.clockSec = 34.2; // 34:12 on the match clock
    place(players, 'home', 'gk', 0.03, 0.5);
    place(players, 'home', 'df', 0.3, 0.7);
    place(players, 'home', 'mf', 0.55, 0.55);
    place(players, 'home', 'wg', 0.78, 0.22);
    place(players, 'home', 'st', 0.72, 0.62);
    place(players, 'away', 'gk', 0.97, 0.5);
    place(players, 'away', 'df', 0.82, 0.3);
    place(players, 'away', 'mf', 0.6, 0.45);
    place(players, 'away', 'wg', 0.5, 0.8);
    place(players, 'away', 'st', 0.4, 0.4);
    // Through-ball in flight toward the sprinting winger, with a trail.
    ball.x = CX + 130;
    ball.y = CY - 90;
    ball.vx = 520;
    ball.vy = -180;
    ball.trail = [];
    for (let i = 0; i < 12; i++) {
      ball.trail.push({ x: ball.x - i * 14, y: ball.y + i * 5, z: 0, a: 0.5 - i * 0.035 });
    }
    game.controlled = players.find((p) => p.team === 'home' && p.role === 'wg');
    game.controlled.stamina = 58;
    game.charging = true;
    game.charge = 0.62;
    game.stats = { shotsHome: 4, shotsAway: 2, passesHome: 11, possHome: 58, possAway: 42, saves: 1 };
    game.hintT = 12; // hints still visible, first 10 s of play
    return game;
  }

  if (name === 'goal') {
    game.score = { home: 2, away: 1 };
    game.clockSec = 78.75; // 78:45
    game.state = 'goal';
    game.banner = 'GOAL!';
    game.bannerSub = 'Raka scores — Senja Strikers 2–1';
    game.crowdWave = 0.55;
    game.shake = 5;
    game.confetti = makeConfettiBurst(90, 1);
    place(players, 'home', 'gk', 0.03, 0.5);
    place(players, 'home', 'df', 0.35, 0.68);
    place(players, 'home', 'mf', 0.6, 0.5);
    place(players, 'home', 'wg', 0.82, 0.25);
    place(players, 'home', 'st', 0.9, 0.5);
    place(players, 'away', 'gk', 0.96, 0.62); // keeper diving, beaten
    place(players, 'away', 'df', 0.85, 0.32);
    place(players, 'away', 'mf', 0.62, 0.48);
    place(players, 'away', 'wg', 0.5, 0.78);
    place(players, 'away', 'st', 0.38, 0.42);
    const keeper = players.find((p) => p.team === 'away' && p.role === 'gk');
    keeper.lungeUntil = 1e9; // frozen mid-dive for the shot
    // Ball inside the net, past the goal line.
    ball.x = PITCH.x + PITCH.w + 14;
    ball.y = CY + 6;
    ball.z = 12;
    ball.trail = [];
    for (let i = 0; i < 8; i++) {
      ball.trail.push({ x: ball.x - i * 18, y: ball.y - i * 2, z: 12 - i, a: 0.5 - i * 0.05 });
    }
    game.stats = { shotsHome: 9, shotsAway: 6, passesHome: 24, possHome: 55, possAway: 45, saves: 3 };
    return game;
  }

  if (name === 'fulltime') {
    game.score = { home: 3, away: 2 };
    game.clockSec = 90;
    game.state = 'fulltime';
    game.confetti = makeConfettiBurst(140, 1);
    game.crowdWave = 0.3;
    resetFormation(players, 'home');
    ball.x = CX;
    ball.y = CY;
    game.stats = { shotsHome: 12, shotsAway: 9, passesHome: 31, possHome: 56, possAway: 44, saves: 4 };
    return game;
  }

  // Unknown shot name: fall back to kickoff.
  return buildShotScene('kickoff');
}
