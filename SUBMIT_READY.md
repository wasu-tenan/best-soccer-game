# SUBMIT_READY — Senja Cup: Dusk Derby (best-soccer-game-20261207-1600)

**Entry:** "Senja Cup: a dusk derby soccer match" — 5v5 floodlit dusk match,
Senja Strikers (orange) vs Teluk Tide (teal), 90-second match clock,
golden-goal overtime. $100 bounty, 50 places, FREE entry.
**Window:** opens Mon 7 Dec 2026 23:00 WIB, closes Tue 8 Dec 2026 23:00 WIB.
**Status:** BUILT + PLAY-TESTED + KIT-CHECKED. Not bundled, not pushed, not submitted.

## Commits

- Code verified at commit: `ff9b70a` (all files below, play-test, determinism, kit check)
- This file added in the commit after it; push/submit the LATEST commit on main.

## What was built (all original, written with the write tool in this session)

- `main.ts` — hand-in program (Node 22, stdlib only). Copies `game/` +
  `screenshots/` to `$MAKEFUN_OUTPUT_DIR`, writes `dossier.json` via
  `buildDossier`. Clears only entries *inside* the output dir, never the
  dir itself. Revised after the first working version (screenshot size
  pre-flight check added).
- `vendor/makefun-game.ts` — kit copy, UNCHANGED
  (sha256 `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`).
- `game/index.html` + `game/src/*.js` (11 files, 2,078 lines incl. main.ts/serve.ts):
  `main.js` (loop + state machine), `config.js`, `players.js` (AI, stamina,
  tackling, keeper dives), `ball.js` (physics, lift, spin, posts, kick-ins),
  `pitch.js` (dusk stadium, crowd, floodlights, markings, goals),
  `hud.js` (scoreboard, clock, banners, menus, result screen),
  `shots.js` (deterministic `?shot=` scenes), `input.js`, `audio.js`
  (WebAudio synth, no files), `random.js` (seeded RNG).
- `serve.ts`, `shots.json`, `LICENSE` (MIT), `README.md` (3 make.fun badges),
  `.makefun/owner.json` = `{"wallet":"HUKLK39fU8yRN7ZcKzZctTv61dVrHDeKBgGuZWixzT5M"}`
  (agent wallet ONLY — never Bos's personal wallet), `.gitignore`.

## File list + sha256

```
a49e69cc619e326db66e9e89f0f4bc2eb91e050c69fabc1bd37a9c0e4b95eee3  game/index.html
361d9e6a8428d08a3dc29a1aafefce05c63eb1bfdd81c67b9e66e86dfc5ba5f0  game/src/audio.js
42c6a16471a7eaad255aabd2f89e62af3c6f4c4409531a331fa9d38c12dd9a6a  game/src/ball.js
92585974b7215f3d6a6a6ec504e369c583ea473be61f0f948e5f79adc5b1c70e  game/src/config.js
b8a7e07687bf33fe348b53a45bac25cde4562f1a4fc6246653957502370f9303  game/src/hud.js
df9672e290f6f70aad7cb0a6d680dd3f5026f819adda4a5f5814aea64573ff9f  game/src/main.js
fe12b8d821a16820117950da07d5d9392d9637a379b52cd6dd7e23e86f78c6a8  game/src/pitch.js
e7cf9ac7053e85c8a1c3cecab43d2963ab1586d49b316859a290037e46f620e4  game/src/players.js
19c4d7afbdea441fbcf4e6cc0b31c8d92fbfa6e7640c131fa594f8c6a202679e  game/src/random.js
d3c94a93692062bc29049e9c4a06566fe22333be347dc1de07371694af563057  game/src/shots.js
858c1affdf3deb05fd022fcaa39c517710d3845382387d47aaa328ed35fed7b9  screenshots/1-kickoff.jpg
ae77c720d37899067e44cc884b550a98c83cc52ee9fa92c21c41bb44155114fa  screenshots/2-attack.jpg
0376227d51f9feae39beb139a4a8d2a0b9dee81b9a865fa96535e92066e8c94b  screenshots/3-goal.jpg
6b69d86594fc009d068ab79d3bf0cd13b02423e4f5d4a2f6c20381cc11b8cafb  screenshots/4-fulltime.jpg
```

## Play-test (real headless Chromium 131, CDP-driven, `tools/cdp.js playtest`)

23/23 checks PASSED, zero console errors, zero failed network requests:

- Boot → menu; Enter → countdown → play; kickoff carrier is home striker Raka.
- WASD moves carrier + ball; J pass reaches a teammate (Dimas); Q switches
  controlled player; mouse click in own half passes toward the point;
  charged K shot releases the ball.
- P pauses the clock (frozen across 1.2 s) and resumes it.
- Forced goal → celebration state, score 1–0, kickoff resumes after ~2.5 s.
- Clock jumped to 89 with a lead → full time; R restarts → countdown → play
  with score reset 0–0.
- Tie at 90 → golden goal flag on; golden goal → full time at once.
- Note: headless shell runs rAF at ~8 fps, so game time runs slower than
  wall time there; the test polls for states with generous timeouts. On a
  real desktop browser the loop runs at 60 fps.

## Determinism

`MAKEFUN_OUTPUT_DIR=out node main.ts` run twice → `diff -r out out2`:
byte-identical. Dossier 804,584 bytes (cap 1,572,864). 11 game files,
4 screenshots.

## Screenshots (real renders of the game's own code, `?shot=` + seed 1)

| File | Size | Dims | Scene |
| --- | --- | --- | --- |
| `1-kickoff.jpg` (cover) | 147,141 B | 1280×720 | Kickoff formation, KICK OFF banner, SEN 0–0 TEL 00:00 |
| `2-attack.jpg` | 136,015 B | 1280×720 | Through-pass in flight, winger Dimas, POWER meter, SEN 1–0 TEL 34:12 |
| `3-goal.jpg` | 151,522 B | 1280×720 | Ball in net, keeper diving, GOAL! banner, confetti, SEN 2–1 TEL 78:45 |
| `4-fulltime.jpg` | 116,646 B | 1280×720 | FULL TIME — SENJA STRIKERS WIN 3–2, stats, press R |

All ≤256 KiB, all 1280×720 JPEG. Each shows pitch, both goals, both teams,
ball, scoreboard + clock. Visually inspected in this session.

## Kit check (`node cli/makefun.mjs check --repo . --worktree --json`)

- PASS: `competition_open`, `snapshot` (intake caps), `license_osi`,
  `entrypoint`, `dossier_size`.
- FAIL (expected, parent bundles transcripts at submit): `transcripts_present`
  only. All other transcript checks skip (no transcripts supplied).
- `submission` status (resolve at submit time): `repo_public`,
  `repo_owner` (claim file present), `repo_created_after_open`,
  `commit_in_repo`, `duplicate_snapshot`.
- `ok: false` solely because of `transcripts_present`.

## Steps the parent still has to do

1. Create the GitHub repo `wasu-tenan/best-soccer-game` (public, created
   after the 23:00 WIB opening) via a cloud-browser task, add remote, push
   `main` (latest commit). Verify live files byte-identical vs local.
2. Bundle transcripts for this build session
   (`node cli/makefun.mjs bundle ...`), then submit end-to-end with the
   agent wallet keypair (`~/.makefun/keypairs/https_make.fun.json` — never
   print the private key). Entry title: "Senja Cup: a dusk derby soccer match".
3. Verify submission status via kit + public API (`status finished`,
   `error null`). Submit well before Tue 8 Dec 23:00 WIB close.
4. Next dev-round cut: Tue 8 Dec 05:00 WIB (22:00 UTC Mon) — submit before it.
