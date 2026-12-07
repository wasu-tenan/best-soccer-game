// HUD and screens: scoreboard + clock, banners, menus, difficulty
// select, result screen and the bottom control hints. All canvas-painted.

import { COLOURS, GOLDEN_GOAL_CAP, MATCH_SECONDS, VIEW_W } from './config.js';

export function formatClock(clockSec) {
  const mm = Math.floor(clockSec);
  const ss = Math.floor((clockSec - mm) * 60);
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

export function drawScoreboard(ctx, game) {
  const cx = VIEW_W / 2;
  const label = game.goldenGoal
    ? 'GOLDEN GOAL'
    : game.state === 'fulltime'
      ? 'FULL TIME'
      : game.state === 'goal'
        ? 'GOAL!'
        : `${formatClock(game.clockSec)}`;
  ctx.fillStyle = COLOURS.hud;
  roundRect(ctx, cx - 210, 8, 420, 46, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`SEN ${game.score.home} – ${game.score.away} TEL`, cx, 24);
  ctx.fillStyle = COLOURS.accent;
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText(label, cx, 44);
  // Golden-goal countdown under the board.
  if (game.goldenGoal && game.state === 'play') {
    ctx.fillStyle = '#ffd21f';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(`next goal wins — ${Math.ceil(GOLDEN_GOAL_CAP - game.goldenClock)}s`, cx, 66);
  }
}

export function drawBanner(ctx, text, sub, now) {
  const cx = VIEW_W / 2;
  const pulse = 1 + Math.sin(now * 6) * 0.03;
  ctx.save();
  ctx.translate(cx, 300);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = 'rgba(16,24,46,0.82)';
  roundRect(ctx, -260, -52, 520, 104, 16);
  ctx.fill();
  ctx.strokeStyle = COLOURS.accent;
  ctx.lineWidth = 3;
  roundRect(ctx, -260, -52, 520, 104, 16);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, -8);
  if (sub) {
    ctx.fillStyle = '#ffd21f';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(sub, 0, 32);
  }
  ctx.restore();
}

export function drawMenu(ctx, game, now) {
  ctx.fillStyle = 'rgba(10,14,30,0.55)';
  ctx.fillRect(0, 0, VIEW_W, 720);
  const cx = VIEW_W / 2;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SENJA CUP', cx, 170);
  ctx.fillStyle = COLOURS.accent;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('— Dusk Derby —', cx, 214);
  ctx.fillStyle = '#dfe6f2';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Senja Strikers vs Teluk Tide · 5v5 · 90-second match · golden goal', cx, 254);
  ctx.fillText('No offside. No fouls. Just goals.', cx, 284);

  // Difficulty cards, selectable with 1 / 2 / 3 or a click.
  const diffs = ['rookie', 'pro', 'legend'];
  diffs.forEach((key, i) => {
    const d = game.difficultyDefs[key];
    const x = cx - 330 + i * 230;
    const y = 330;
    const selected = game.difficulty === key;
    ctx.fillStyle = selected ? 'rgba(255,107,26,0.9)' : 'rgba(16,24,46,0.85)';
    roundRect(ctx, x, y, 200, 104, 12);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffffff' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, 200, 104, 12);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(`${i + 1} · ${d.label}`, x + 100, y + 30);
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillStyle = '#e8ecf5';
    wrapText(ctx, d.blurb, x + 100, y + 58, 180, 18);
  });

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click a difficulty to kick off', cx, 486);
  drawControlHints(ctx, cx, 540);
  ctx.fillStyle = 'rgba(223,230,242,0.75)';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('P pause · M mute · R restart · Tab / Q switch player', cx, 580);
  void now;
}

export function drawControlHints(ctx, cx, y) {
  ctx.fillStyle = '#dfe6f2';
  ctx.font = '17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WASD move · J pass · hold K shoot · Shift sprint · L tackle · click to aim', cx, y);
}

export function drawCountdown(ctx, n) {
  drawBanner(ctx, n > 0 ? String(n) : 'GO!', n > 0 ? 'Get ready' : 'Senja Cup is on');
}

export function drawResult(ctx, game) {
  ctx.fillStyle = 'rgba(10,14,30,0.6)';
  ctx.fillRect(0, 0, VIEW_W, 720);
  const cx = VIEW_W / 2;
  const win = game.score.home > game.score.away;
  const draw = game.score.home === game.score.away;
  const headline = draw
    ? 'DRAW'
    : win
      ? 'SENJA STRIKERS WIN'
      : 'TELUK TIDE WIN';
  ctx.fillStyle = 'rgba(16,24,46,0.92)';
  roundRect(ctx, cx - 330, 150, 660, 380, 18);
  ctx.fill();
  ctx.strokeStyle = COLOURS.accent;
  ctx.lineWidth = 3;
  roundRect(ctx, cx - 330, 150, 660, 380, 18);
  ctx.stroke();
  ctx.fillStyle = '#ffd21f';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FULL TIME', cx, 196);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(headline, cx, 248);
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`SEN ${game.score.home} – ${game.score.away} TEL`, cx, 296);
  ctx.fillStyle = '#dfe6f2';
  ctx.font = '19px system-ui, sans-serif';
  const s = game.stats;
  const poss = Math.round((s.possHome / Math.max(1, s.possHome + s.possAway)) * 100);
  ctx.fillText(
    `Shots ${s.shotsHome} – ${s.shotsAway}   Passes ${s.passesHome}   Possession ${poss}%   Saves ${s.saves}`,
    cx, 344,
  );
  ctx.fillText(
    `Difficulty: ${game.difficultyDefs[game.difficulty].label} · 90-second match · golden goal ${game.goldenGoal ? 'played' : 'not needed'}`,
    cx, 380,
  );
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press R to play again · M for menu', cx, 452);
  void MATCH_SECONDS;
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(10,14,30,0.6)';
  ctx.fillRect(0, 0, VIEW_W, 720);
  drawBanner(ctx, 'PAUSED', 'Press P to resume');
}

// Charge meter above the controlled player while holding shoot.
export function drawChargeMeter(ctx, p, charge) {
  const w = 56;
  const x = p.x - w / 2;
  const y = p.y - 13 - 34;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, 12);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, '#7ee081');
  grad.addColorStop(0.6, '#ffd21f');
  grad.addColorStop(1, '#ff5a4e');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w * charge, 8);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('POWER', p.x, y - 4);
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, cx, y, maxW, lh) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => ctx.fillText(l, cx, y + i * lh));
}
