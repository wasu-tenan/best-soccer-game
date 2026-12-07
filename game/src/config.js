// Senja Cup — Dusk Derby: shared constants for the whole game.
// One place for pitch size, teams, kits, colours and difficulty tuning,
// so every other module reads the same numbers.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// Pitch rectangle inside the stadium (stands live outside it).
export const PITCH = { x: 96, y: 128, w: 1088, h: 512 };
export const GOAL_HALF = 58; // half the goal-mouth height, in pitch units
export const GOAL_DEPTH = 26; // how deep the net box sticks out past the line
export const CROSSBAR_Z = 46; // ball height that still counts as under the bar

// A 90-second match: 1 real second = 1 match minute on the clock.
export const MATCH_SECONDS = 90;
export const GOLDEN_GOAL_CAP = 30;

export const HOME = {
  key: 'home',
  short: 'SEN',
  name: 'Senja Strikers',
  shirt: '#ff6b1a',
  shorts: '#f5f2ea',
  skin: '#c98d5f',
  attackDir: 1, // attacks the right-hand goal
};

export const AWAY = {
  key: 'away',
  short: 'TEL',
  name: 'Teluk Tide',
  shirt: '#0e7c7b',
  shorts: '#12343a',
  skin: '#8a5a34',
  attackDir: -1, // attacks the left-hand goal
};

export const KEEPER_SHIRT = '#ffd21f';

// Squad: [number, name, role, homeX fraction of pitch, homeY fraction of pitch]
// homeX is measured from the team's own goal line (0) to the opponent goal (1).
export const HOME_SQUAD = [
  { num: 1, name: 'Agus', role: 'gk', fx: 0.03, fy: 0.5 },
  { num: 2, name: 'Sari', role: 'df', fx: 0.24, fy: 0.72 },
  { num: 4, name: 'Bima', role: 'mf', fx: 0.42, fy: 0.5 },
  { num: 7, name: 'Dimas', role: 'wg', fx: 0.5, fy: 0.2 },
  { num: 9, name: 'Raka', role: 'st', fx: 0.58, fy: 0.62 },
];

export const AWAY_SQUAD = [
  { num: 1, name: 'Kiki', role: 'gk', fx: 0.03, fy: 0.5 },
  { num: 3, name: 'Nadia', role: 'df', fx: 0.24, fy: 0.28 },
  { num: 6, name: 'Fajar', role: 'mf', fx: 0.42, fy: 0.5 },
  { num: 8, name: 'Lukman', role: 'wg', fx: 0.5, fy: 0.8 },
  { num: 10, name: 'Omar', role: 'st', fx: 0.58, fy: 0.38 },
];

export const DIFFICULTY = {
  rookie: {
    label: 'Rookie',
    blurb: 'Slow press, a sleepy keeper. Learn the ropes.',
    aiSpeed: 0.82, keeperReact: 0.45, keeperReach: 46, press: 0.5, aiShoot: 0.55,
  },
  pro: {
    label: 'Pro',
    blurb: 'The derby as it should be. Even odds.',
    aiSpeed: 1.0, keeperReact: 0.68, keeperReach: 62, press: 0.8, aiShoot: 0.75,
  },
  legend: {
    label: 'Legend',
    blurb: 'Fast press, a wall in goal. Bring your best.',
    aiSpeed: 1.18, keeperReact: 0.88, keeperReach: 80, press: 1.0, aiShoot: 0.92,
  },
};

export const COLOURS = {
  skyTop: '#1b2340',
  skyMid: '#3a2b52',
  horizon: '#ff7a3c',
  flood: '#fff6d8',
  pitchA: '#2f9e4f',
  pitchB: '#2a8f47',
  chalk: '#f2f7f2',
  stand: '#232c47',
  boardA: '#10182e',
  boardB: '#ff6b1a',
  hud: '#10182ee6',
  accent: '#ff6b1a',
  white: '#ffffff',
};

export const ADS = ['SENJA CUP', 'TELUK SENJA', 'KOPI SENJA', 'MAKE.FUN', 'DERBY MALAM', 'SENJA FC'];
