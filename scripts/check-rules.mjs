#!/usr/bin/env node
// Prüft die nicht verhandelbaren Projektregeln aus CLAUDE.md, die ESLint nicht abdeckt:
//   1. Keine DIN-/VDE-Bezeichnungen in src/ und e2e/ (nur CEI / CEI EN / IEC) – auch nicht in Kommentaren.
//   2. Keine Farbwerte in CSS außerhalb von src/ui/tokens.css. Erlaubt sind nur lokale
//      Custom Properties (`--bb-board: #f2f1ec;`), die dann per var() benutzt werden.
//
// Aufruf:  node scripts/check-rules.mjs            → prüft alle Dateien in src/ und e2e/
//          node scripts/check-rules.mjs a.ts b.css → prüft nur diese Dateien
// Exit-Code 1 bei Verstößen. Wird von CI und vom Claude-Code-Hook (.claude/hooks/after-edit.mjs) benutzt.

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const SCAN_DIRS = ['src', 'e2e'];
const TEXT_EXT = /\.(ts|tsx|js|mjs|css|json|md|html)$/;
const NORM_RE = /\b(DIN|VDE)\b/;
const COLOR_RE = /#[0-9a-fA-F]{3,8}\b|\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/;
const CUSTOM_PROP_DEF_RE = /^\s*--[\w-]+\s*:/;

/** @param {string} file relativer Pfad mit „/“ */
export function checkFile(file) {
  const rel = file.split(sep).join('/');
  const inScope = SCAN_DIRS.some((d) => rel.startsWith(`${d}/`));
  if (!inScope || !TEXT_EXT.test(rel)) return [];
  const abs = join(ROOT, rel);
  if (!existsSync(abs)) return [];

  const problems = [];
  const lines = readFileSync(abs, 'utf8').split('\n');
  const isCss = rel.endsWith('.css');
  const isTokens = rel === 'src/ui/tokens.css';

  lines.forEach((line, i) => {
    const where = `${rel}:${i + 1}`;
    const norm = line.match(NORM_RE);
    if (norm) {
      problems.push(
        `${where}  „${norm[1]}“ gefunden – nur CEI / CEI EN / IEC verwenden, auch nicht in Kommentaren.`,
      );
    }
    if (isCss && !isTokens && COLOR_RE.test(line) && !CUSTOM_PROP_DEF_RE.test(line)) {
      problems.push(
        `${where}  Farbwert direkt im CSS – Token aus src/ui/tokens.css benutzen (oder lokale Custom Property oben definieren).`,
      );
    }
  });
  return problems;
}

function walk(dir) {
  const out = [];
  for (const name of readdirSync(join(ROOT, dir))) {
    const rel = `${dir}/${name}`;
    if (statSync(join(ROOT, rel)).isDirectory()) out.push(...walk(rel));
    else out.push(rel);
  }
  return out;
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2);
  const files = args.length
    ? args.map((f) => relative(ROOT, resolve(f)))
    : SCAN_DIRS.filter((d) => existsSync(join(ROOT, d))).flatMap(walk);
  const problems = files.flatMap(checkFile);
  if (problems.length) {
    console.error(`Projektregeln verletzt (${problems.length}):\n${problems.join('\n')}`);
    process.exit(1);
  }
  if (!args.length) console.log(`Projektregeln: ${files.length} Dateien geprüft, alles in Ordnung.`);
}
