// Tidebound hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json there with the kit's buildDossier.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the bounty's scorer passes buildDossier: only text_max_bytes
// shapes the dossier bytes; the rest make this program refuse exactly
// where the gate would.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function emptyDirectory(dir: string): void {
  // Never remove the output directory itself: in the grader it is a bind
  // mount and removing it fails with EBUSY. Empty its contents instead.
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function copyTree(name: string): void {
  const from = join(repoRoot, name);
  if (!existsSync(from)) {
    throw new Error(`main.ts: ${name}/ is missing from the repository`);
  }
  cpSync(from, join(outputDir, name), { recursive: true });
}

function handIn(): void {
  emptyDirectory(outputDir);
  copyTree('game');
  copyTree('screenshots');
  const dossier = buildDossier(outputDir, CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  const shots = readdirSync(join(outputDir, 'screenshots'))
    .filter(name => !name.startsWith('.'))
    .sort();
  console.log(`main.ts: handed in game/, ${shots.length} screenshots (${shots.join(', ')}) and dossier.json (${dossier.length} bytes) to ${outputDir}`);
}

handIn();
