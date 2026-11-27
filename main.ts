// DealBeacon entry program (Node 22, standard library only).
//
// The site is the plain static files in app/ next to this file: no build
// step, no network at run time, deals in app/data.js. This program hands
// the entry in: it copies app/ and screenshots/ into the output directory
// and writes output/dossier.json with the vendored make.fun library, which
// the gate re-runs and compares byte for byte. Leave
// vendor/makefun-frontend.ts untouched.
//
// Run it outside the grader with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const repoRoot = fileURLToPath(new URL(".", import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Copy the site as-is.
mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, "app"), join(outDir, "app"), { recursive: true });

// Copy the screenshots, if there are any yet.
const shotsDir = join(repoRoot, "screenshots");
mkdirSync(join(outDir, "screenshots"), { recursive: true });
if (existsSync(shotsDir)) {
  cpSync(shotsDir, join(outDir, "screenshots"), { recursive: true });
}
const shotCount = readdirSync(join(outDir, "screenshots")).length;

// The dossier: screenshots, first-load bytes, and source.
// Caps match the gate (see the kit's RULES.txt): at most 4 screenshots of
// at most 256 KiB each, app/ at most 993 entries and 16 MiB, text at most
// 160 KiB.
writeFileSync(
  join(outDir, "dossier.json"),
  buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);

console.log(`DealBeacon handed in: ${shotCount} screenshot(s) + dossier.json in ${outDir}`);
