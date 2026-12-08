#!/usr/bin/env node
// Claude-Code-Hook (PostToolUse auf Edit/MultiEdit/Write), eingetragen in .claude/settings.json.
//   1. Formatiert die geänderte Datei mit Prettier (respektiert .prettierignore).
//   2. Prüft die Projektregeln (scripts/check-rules.mjs). Bei Verstößen Exit-Code 2:
//      Claude bekommt die Meldung zurück und muss die Datei korrigieren.

import { readFileSync, existsSync } from 'node:fs';
import { join, relative, resolve, isAbsolute } from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = resolve(process.env.CLAUDE_PROJECT_DIR ?? process.cwd());

let input = {};
try {
  input = JSON.parse(readFileSync(0, 'utf8') || '{}');
} catch {
  process.exit(0);
}

const filePath = input?.tool_input?.file_path;
if (!filePath) process.exit(0);

const abs = isAbsolute(filePath) ? filePath : resolve(ROOT, filePath);
const rel = relative(ROOT, abs);
if (rel.startsWith('..') || !existsSync(abs)) process.exit(0);

// 1. Prettier – Fehler (z. B. Syntaxfehler mitten im Bearbeiten) ignorieren, das fangen lint/typecheck ab.
const prettierBin = join(ROOT, 'node_modules', 'prettier', 'bin', 'prettier.cjs');
if (existsSync(prettierBin)) {
  spawnSync(process.execPath, [prettierBin, '--write', '--ignore-unknown', '--log-level', 'silent', rel], {
    cwd: ROOT,
    stdio: 'ignore',
  });
}

// 2. Projektregeln
const { checkFile } = await import(join(ROOT, 'scripts', 'check-rules.mjs'));
const problems = checkFile(rel);
if (problems.length) {
  console.error(`Projektregeln aus CLAUDE.md verletzt – bitte korrigieren:\n${problems.join('\n')}`);
  process.exit(2);
}
