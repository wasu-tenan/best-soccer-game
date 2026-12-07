// Senja Cup — Dusk Derby: the hand-in program (Node 22, stdlib only).
//
// It copies game/ and screenshots/ from beside this file into the output
// directory and writes /output/dossier.json with buildDossier from the
// vendored make.fun library. The grader runs it twice; both runs must
// write the same bytes.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.
// The output directory itself is never removed — only the entries inside
// it are cleared, so a grader-owned mount is never unlinked.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Clear only the entries inside the output directory, never the dir itself.
mkdirSync(out, { recursive: true });
for (const entry of readdirSync(out)) {
  rmSync(join(out, entry), { recursive: true, force: true });
}

// Hand in the game and its screenshots, exactly as they sit in the repo.
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Fail fast on a screenshot the gate would refuse, with a plain message,
// instead of letting buildDossier report it as a dossier refusal.
const shotsDir = join(out, 'screenshots');
if (existsSync(shotsDir)) {
  for (const shot of readdirSync(shotsDir)) {
    const { size } = statSync(join(shotsDir, shot));
    if (size > 262144) {
      console.error(`screenshot too big: screenshots/${shot} is ${size} bytes (cap 262144).`);
      process.exitCode = 1;
      process.exit(1);
    }
  }
}

// The scorer's own caps: the dossier text is capped at 160 KiB, at most
// 4 screenshots of 256 KiB each, game/ at most 993 files and 48 MiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const gameFiles = countFiles(join(out, 'game'));
  const shots = existsSync(join(out, 'screenshots')) ? readdirSync(join(out, 'screenshots')) : [];
  console.log(`Senja Cup handed in: ${gameFiles} game files, ${shots.length} screenshots, dossier ${dossier.length} bytes.`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}

function countFiles(dir: string): number {
  let n = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    n += entry.isDirectory() ? countFiles(join(dir, entry.name)) : 1;
  }
  return n;
}
