#!/usr/bin/env node
/**
 * Kontrastprüfung der Design Tokens (WCAG 2.1, relative Luminanz).
 *
 * Liest src/ui/tokens.css, baut je Theme (Light/Dark) eine Token-Tabelle, löst var()-Verweise auf
 * und prüft festgelegte Paare gegen die Mindestwerte (Text 4,5 : 1, Grafik/Linien 3 : 1).
 * Halbtransparente Vordergrundfarben werden über der jeweiligen Fläche verrechnet.
 * Zusätzlich: Der Dark-Block in @media (prefers-color-scheme: dark) muss mit [data-theme='dark'] übereinstimmen.
 *
 * Aufruf: node scripts/contrast-check.mjs   → Exit-Code 1 bei Verstößen.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const css = readFileSync(resolve(root, 'src/ui/tokens.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

/** Zerlegt CSS in Regeln: { context: ['@media …'], selector, body } (Body ohne verschachtelte Blöcke). */
function parseRules(text) {
  const rules = [];
  const stack = [];
  let buf = '';
  for (const ch of text) {
    if (ch === '{') {
      stack.push({ prelude: buf.trim(), body: '' });
      buf = '';
    } else if (ch === '}') {
      const frame = stack.pop();
      if (!frame) throw new Error('Unausgeglichene Klammern in tokens.css');
      frame.body += buf;
      buf = '';
      if (!frame.prelude.startsWith('@')) {
        rules.push({
          context: stack.map((f) => f.prelude),
          selector: frame.prelude.replace(/\s+/g, ' '),
          body: frame.body,
        });
      }
    } else if (ch === ';' && stack.length) {
      stack[stack.length - 1].body += buf + ';';
      buf = '';
    } else {
      buf += ch;
    }
  }
  return rules;
}

function declarations(body) {
  const map = new Map();
  for (const part of body.split(';')) {
    const m = part.match(/^\s*(--[\w-]+)\s*:\s*([\s\S]+?)\s*$/);
    if (m) map.set(m[1], m[2]);
  }
  return map;
}

const rules = parseRules(css);
const find = (selector, context = []) =>
  rules.find((r) => r.selector === selector && r.context.join('|') === context.join('|'));

const lightRule = find(":root, [data-theme='light']");
const darkRule = find("[data-theme='dark']");
const darkMediaRule = find(":root:not([data-theme='light'])", ['@media (prefers-color-scheme: dark)']);
const aliasRule = find(':root, [data-theme]');

const errors = [];
if (!lightRule || !darkRule || !darkMediaRule || !aliasRule) {
  console.error('tokens.css: erwartete Blöcke nicht gefunden (Light, Dark, Dark-Media, Aliasse).');
  process.exit(1);
}

// Dark-Blöcke müssen identisch sein
{
  const a = declarations(darkRule.body);
  const b = declarations(darkMediaRule.body);
  for (const [k, v] of a)
    if (b.get(k) !== v) errors.push(`Dark-Blöcke weichen ab bei ${k}: ${v} ≠ ${b.get(k)}`);
  for (const k of b.keys()) if (!a.has(k)) errors.push(`Dark-Media-Block hat zusätzliches Token ${k}`);
  // Jedes Light-Token braucht ein Dark-Gegenstück
  for (const k of declarations(lightRule.body).keys())
    if (!a.has(k)) errors.push(`Token ${k} fehlt im Dark-Block`);
}

function themeTokens(rule) {
  return new Map([...declarations(rule.body), ...declarations(aliasRule.body)]);
}

function resolveVar(tokens, value, depth = 0) {
  if (depth > 10) throw new Error(`Zirkulärer Verweis: ${value}`);
  const m = value.match(/^var\((--[\w-]+)\)$/);
  if (!m) return value;
  const next = tokens.get(m[1]);
  if (next === undefined) throw new Error(`Unbekanntes Token ${m[1]}`);
  return resolveVar(tokens, next, depth + 1);
}

function parseColor(value) {
  const v = value.trim().toLowerCase();
  let m = v.match(/^#([0-9a-f]{3,8})$/);
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join('');
    const n = (i) => parseInt(h.slice(i, i + 2), 16);
    return { r: n(0), g: n(2), b: n(4), a: h.length === 8 ? n(6) / 255 : 1 };
  }
  m = v.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)$/);
  if (m) {
    const alpha = m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
    return { r: +m[1], g: +m[2], b: +m[3], a: alpha };
  }
  throw new Error(`Farbe nicht lesbar: ${value}`);
}

const over = (fg, bg) => ({
  r: fg.r * fg.a + bg.r * (1 - fg.a),
  g: fg.g * fg.a + bg.g * (1 - fg.a),
  b: fg.b * fg.a + bg.b * (1 - fg.a),
  a: 1,
});

function luminance({ r, g, b }) {
  const lin = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrast(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const TEXT = 4.5;
const GRAPHIC = 3;

const surfaces = [
  '--color-bg',
  '--color-bg-secondary',
  '--color-bg-tertiary',
  '--color-grouped-bg',
  '--color-grouped-bg-secondary',
  '--color-grouped-bg-tertiary',
  '--color-elevated-bg',
  '--color-elevated-group',
];
const quantities = ['voltage', 'current', 'resistance', 'power'];

/** [Vordergrund, Hintergrund, Mindestwert, Beschreibung] */
const checks = [];
for (const s of surfaces) {
  checks.push(['--color-label', s, TEXT, 'Text']);
  checks.push(['--color-label-secondary', s, TEXT, 'Text']);
  checks.push(['--color-label-tertiary', s, GRAPHIC, 'nur Deko/große Schrift']);
  checks.push(['--color-accent-fg', s, TEXT, 'Link/Text']);
  checks.push(['--color-accent', s, GRAPHIC, 'Fokus/Grafik']);
  checks.push(['--focus-ring-color', s, GRAPHIC, 'Fokus-Ring']);
  checks.push(['--color-control-border', s, GRAPHIC, 'Kontur Bedienelement']);
  for (const c of ['red', 'orange', 'green', 'yellow']) checks.push([`--color-${c}-fg`, s, TEXT, 'Text']);
  for (const q of quantities) {
    checks.push([`--q-${q}-fg`, s, TEXT, 'Physikfarbe Text']);
    checks.push([`--q-${q}`, s, TEXT, 'Physikfarbe (Alias)']);
  }
}
for (const q of quantities) {
  checks.push([`--q-${q}-fg`, `--q-${q}-fill`, TEXT, 'Physikfarbe Text auf Fläche']);
  checks.push(['--color-label', `--q-${q}-fill`, TEXT, 'Label auf Physikfläche']);
  checks.push([`--q-${q}-fg`, `--q-${q}-vivid`, 0, 'nur Info']);
}
checks.push(['--color-on-accent', '--color-accent-strong', TEXT, 'Text auf gefülltem Button']);
checks.push(['--color-on-accent', '--color-accent-strong-hover', TEXT, 'Text auf gefülltem Button (Hover)']);
checks.push(['--color-label', '--color-segment-thumb', TEXT, 'Text auf Segment-Thumb']);
checks.push(['--color-accent-fg', '--color-accent-tint', TEXT, 'Text auf getöntem Button']);
for (const c of ['red', 'orange', 'green', 'yellow']) {
  checks.push(['--color-label', `--color-${c}-tint`, TEXT, 'Callout-Text']);
  checks.push([`--color-${c}-fg`, `--color-${c}-tint`, GRAPHIC, 'Callout-Icon']);
}
checks.push(['--color-label', '--color-accent-tint', TEXT, 'Callout-Text']);
checks.push(['--color-accent-fg', '--color-accent-tint', GRAPHIC, 'Callout-Icon']);
for (const s of ['--material-opaque', '--material-translucent']) {
  checks.push(['--color-label', s, TEXT, 'Text auf Material']);
  checks.push(['--color-label-secondary', s, TEXT, 'Text auf Material']);
  checks.push(['--color-accent-fg', s, TEXT, 'Text auf Material']);
}

const report = {};
for (const [themeName, rule] of [
  ['Light', lightRule],
  ['Dark', darkRule],
]) {
  const tokens = themeTokens(rule);
  const pageBg = parseColor(resolveVar(tokens, tokens.get('--color-bg')));
  const results = [];
  for (const [fgName, bgName, min, note] of checks) {
    const bgRaw = parseColor(resolveVar(tokens, tokens.get(bgName) ?? bgName));
    const bg = bgRaw.a < 1 ? over(bgRaw, pageBg) : bgRaw;
    const fgRaw = parseColor(resolveVar(tokens, tokens.get(fgName) ?? fgName));
    const fg = fgRaw.a < 1 ? over(fgRaw, bg) : fgRaw;
    const ratio = contrast(fg, bg);
    results.push({ fgName, bgName, ratio, min, note });
    if (ratio + 1e-9 < min) {
      errors.push(`${themeName}: ${fgName} auf ${bgName} = ${ratio.toFixed(2)} : 1 (< ${min} : 1, ${note})`);
    }
  }
  report[themeName] = results;
}

// Übersicht der Physikfarben (schlechtester Wert über alle Flächen)
console.log('Physikfarben – kleinster Kontrast über alle Flächen:');
for (const themeName of Object.keys(report)) {
  const line = quantities
    .map((q) => {
      const onSurfaces = report[themeName].filter(
        (r) => r.fgName === `--q-${q}-fg` && surfaces.includes(r.bgName),
      );
      const minRatio = Math.min(...onSurfaces.map((r) => r.ratio));
      const onFill = report[themeName].find(
        (r) => r.fgName === `--q-${q}-fg` && r.bgName === `--q-${q}-fill`,
      );
      return `${q}: ${minRatio.toFixed(2)} (auf Fläche ${onFill.ratio.toFixed(2)})`;
    })
    .join(' · ');
  console.log(`  ${themeName.padEnd(5)} ${line}`);
}

const total = Object.values(report).reduce((n, r) => n + r.length, 0);
if (errors.length) {
  console.error(`\n${errors.length} Verstöße:`);
  for (const e of errors) console.error('  ✗ ' + e);
  process.exit(1);
}
console.log(`\n✓ ${total} Kontrastprüfungen bestanden (Light + Dark), Dark-Blöcke konsistent.`);
