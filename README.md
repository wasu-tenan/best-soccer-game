# Senja Cup — Dusk Derby

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/wasu-tenan/best-soccer-game/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/wasu-tenan/best-soccer-game/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

A 5v5 floodlit dusk soccer match in the fictional seaside town of Teluk Senja.
**Senja Strikers** (sunset orange) vs **Teluk Tide** (deep teal), a 90-second
match on a 90:00 clock, golden goal if it is tied at full time.

## Play

```sh
node serve.ts   # then open http://localhost:8080
```

- **WASD / arrows** — move (the ringed player is yours; name tag above)
- **J / X** — pass (tap = short pass, hold 0.4 s = through-ball)
- **Hold K / Space** — charge a shot, release to shoot (the ball rises with power)
- **Click** — pass toward the point in your own half, shoot on goal in the attacking third
- **Shift** — sprint (drains stamina; empty means a forced walk)
- **L / C** — tackle near the ball carrier (0.8 s cooldown, mistimed = stumble)
- **Tab / Q** — switch to the teammate nearest the ball
- **P / Esc** — pause · **M** — mute · **R** — play again after full time

Pick a difficulty on the menu: **Rookie** (slow press, sleepy keeper),
**Pro** (even odds), **Legend** (fast press, a wall in goal). No offside,
no fouls — just goals. All sound is synthesised in code (WebAudio, no files)
and all art is painted on canvas (no images).

## How it is built

Plain canvas + ES modules, no engine, no libraries, no network requests:

| File | Job |
| --- | --- |
| `game/src/main.js` | Boot, game loop, state machine (menu → countdown → play → goal → full time) |
| `game/src/config.js` | Pitch size, teams, kits, colours, difficulty tuning |
| `game/src/players.js` | Squads, stamina, tackling, teammate/opponent/keeper AI |
| `game/src/ball.js` | Ball physics, height lift, spin, posts, net, kick-ins |
| `game/src/pitch.js` | Dusk stadium, crowd, floodlights, pitch markings, goals |
| `game/src/hud.js` | Scoreboard, clock, banners, menus, result screen |
| `game/src/shots.js` | Deterministic `?shot=` demo states for the screenshots |
| `game/src/input.js` | Keyboard + mouse input |
| `game/src/audio.js` | WebAudio synth: kicks, whistle, crowd, goal cheer |
| `game/src/random.js` | Seeded RNG for deterministic renders |
| `main.ts` | Hand-in program (Node 22, stdlib only): copies `game/` + `screenshots/` to `$MAKEFUN_OUTPUT_DIR` and writes `dossier.json` |

## Entry

Made for the [make.fun best soccer game bounty](https://make.fun/c/best-soccer-game-20261207-1600)
($100, 50 paid places). MIT licensed.
