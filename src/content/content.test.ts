/** Querschnittstests über alle Inhalte: KaTeX, Normbezüge, Textlänge, Vollständigkeit, Glossar. */
import katex from 'katex';
import { describe, expect, it } from 'vitest';
import type { SimEvent } from '../engine';
import { CONTENT, findTemplate, measurementTips } from './index';
import { BASE_ERRORS, eventMessage } from './errors';
import { glossary, searchGlossary } from './glossary';
import { parseInline, stripInline } from './markup';
import type { Block, ModuleContent, SimEventType } from './types';

const SIM_EVENT_TYPES: SimEventType[] = [
  'short-circuit',
  'fuse-blown',
  'floating-node',
  'singular',
  'meter-overload',
  'ohm-under-voltage',
  'ammeter-parallel',
  'led-burnt',
  'no-convergence',
];

const modules: ModuleContent[] = Object.values(CONTENT);

/** Alle Fließtexte (mit Inline-Auszeichnung) eines Blocks */
function blockTexts(b: Block): string[] {
  switch (b.type) {
    case 'p':
      return [b.text];
    case 'example':
      return [b.title, b.text];
    case 'note':
      return [b.text];
    case 'list':
      return b.items;
    case 'formula':
      return [b.spoken];
  }
}

/** Alle Texte mit Inline-Auszeichnung aus allen Inhalten (Aufgaben für einige Seeds) */
function allInlineTexts(): { where: string; text: string }[] {
  const out: { where: string; text: string }[] = [];
  for (const m of modules) {
    for (const s of m.explain) {
      out.push({ where: `${m.id}/${s.id}/title`, text: s.title });
      for (const b of s.body) for (const t of blockTexts(b)) out.push({ where: `${m.id}/${s.id}`, text: t });
    }
    for (const d of m.discover) {
      out.push({ where: `${m.id}/discover/${d.id}`, text: d.task });
      out.push({ where: `${m.id}/discover/${d.id}`, text: d.observation });
    }
    for (const [k, t] of Object.entries(m.errors)) out.push({ where: `${m.id}/errors/${k}`, text: t });
    for (const tpl of m.exercises) {
      out.push({ where: tpl.id, text: tpl.title });
      for (const seed of [1, 2, 3, 42, 4711]) {
        const ex = tpl.generate(seed);
        const where = ex.id;
        out.push({ where, text: ex.prompt });
        for (const h of ex.hints) out.push({ where: `${where}/hint`, text: h });
        for (const s of ex.solution) out.push({ where: `${where}/solution`, text: s });
      }
    }
  }
  for (const [k, t] of Object.entries(measurementTips)) out.push({ where: `meter/tips/${k}`, text: t });
  for (const g of glossary) {
    for (const t of [g.de, g.it, g.note, g.unit ?? '']) out.push({ where: `glossary/${g.id}`, text: t });
  }
  return out;
}

/** Alle reinen KaTeX-Ausdrücke (Formelblöcke, Lückenlabels, Formelzeichen) */
function allTex(): { where: string; tex: string; display: boolean }[] {
  const out: { where: string; tex: string; display: boolean }[] = [];
  for (const m of modules) {
    for (const s of m.explain) {
      for (const b of s.body) {
        if (b.type === 'formula') out.push({ where: `${m.id}/${s.id}`, tex: b.tex, display: true });
      }
    }
    for (const tpl of m.exercises) {
      const ex = tpl.generate(5);
      for (const g of ex.gaps) out.push({ where: `${ex.id}/gap`, tex: g.label, display: false });
      for (const g of ex.given) out.push({ where: `${ex.id}/given`, tex: g.symbol, display: false });
    }
  }
  for (const g of glossary)
    if (g.symbol) out.push({ where: `glossary/${g.id}`, tex: g.symbol, display: false });
  for (const { where, text } of allInlineTexts()) {
    for (const t of parseInline(text)) if (t.type === 'math') out.push({ where, tex: t.tex, display: false });
  }
  return out;
}

describe('parseInline', () => {
  it('zerlegt Formeln und Fettschrift', () => {
    expect(parseInline('Es gilt $U = R \\cdot I$, **immer**.')).toEqual([
      { type: 'text', text: 'Es gilt ' },
      { type: 'math', tex: 'U = R \\cdot I' },
      { type: 'text', text: ', ' },
      { type: 'bold', text: 'immer' },
      { type: 'text', text: '.' },
    ]);
  });
  it('lässt offene Auszeichnung als Text stehen', () => {
    expect(parseInline('5 $ und **x')).toEqual([{ type: 'text', text: '5 $ und **x' }]);
    expect(parseInline('')).toEqual([]);
  });
  it('stripInline entfernt die Auszeichnung', () => {
    expect(stripInline('**A** und $B$')).toBe('A und B');
  });
});

describe('KaTeX', () => {
  const items = allTex();
  it('findet genug Formeln zum Prüfen', () => {
    expect(items.length).toBeGreaterThan(300);
  });
  it('alle Formeln parsen fehlerfrei (throwOnError, strict)', () => {
    for (const { where, tex, display } of items) {
      expect(
        () => katex.renderToString(tex, { throwOnError: true, strict: 'error', displayMode: display }),
        `${where}: ${tex}`,
      ).not.toThrow();
    }
  });
  it('kein ungepaartes $ und keine leere Fettschrift', () => {
    for (const { where, text } of allInlineTexts()) {
      const rest = parseInline(text)
        .filter((t) => t.type === 'text')
        .map((t) => (t.type === 'text' ? t.text : ''))
        .join('');
      expect(rest, where).not.toMatch(/\$|\*\*/);
    }
  });
});

describe('Normbezüge', () => {
  const forbidden = new RegExp(['\\b', 'D', 'IN', '\\b|\\b', 'V', 'DE', '\\b'].join(''));
  it('keine fremden Normbezeichnungen in den Inhalten', () => {
    for (const { where, text } of allInlineTexts()) expect(text, where).not.toMatch(forbidden);
  });
  it('keine fremden Normbezeichnungen in den Quelltexten von src/content', () => {
    // Quelltexte als Rohtext über Vite einlesen (ohne Node-Typen im App-tsconfig)
    const files = import.meta.glob<string>('./**/*.ts', { query: '?raw', import: 'default', eager: true });
    expect(Object.keys(files).length).toBeGreaterThan(5);
    for (const [f, src] of Object.entries(files)) expect(src, f).not.toMatch(forbidden);
  });
  it('Normen werden als CEI EN zitiert', () => {
    const texts = allInlineTexts().map((t) => t.text);
    expect(texts.some((t) => t.includes('CEI EN 61010'))).toBe(true);
    for (const t of texts) {
      const m = t.match(/\b(EN|IEC) \d{4,5}/g) ?? [];
      for (const hit of m) expect(t, hit).toMatch(/CEI EN \d{4,5}|IEC \d{4,5}/);
    }
  });
});

describe.each(modules.map((m) => [m.id, m] as const))('Modul %s', (_id, m) => {
  it('Erklären: Abschnitte mit höchstens 150 Wörtern und höchstens einer Kernformel', () => {
    expect(m.explain.length).toBeGreaterThanOrEqual(3);
    const ids = m.explain.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of m.explain) {
      const words = s.body
        .filter((b) => b.type !== 'formula')
        .flatMap(blockTexts)
        .map(stripInline)
        .join(' ')
        .split(/\s+/)
        .filter((w) => w !== '');
      expect(words.length, `${m.id}/${s.id}: ${words.length} Wörter`).toBeLessThanOrEqual(150);
      expect(s.body.filter((b) => b.type === 'formula').length, s.id).toBeLessThanOrEqual(1);
    }
  });
  it('Erklären: Modul enthält ein Alltagsbeispiel und das Netz 230 V / 50 Hz', () => {
    const blocks = m.explain.flatMap((s) => s.body);
    expect(blocks.some((b) => b.type === 'example')).toBe(true);
    expect(blocks.flatMap(blockTexts).some((t) => /230\sV/.test(t) && /50\sHz/.test(t))).toBe(true);
  });
  it('Entdecken: 3–5 Forscheraufträge mit Beobachtung', () => {
    expect(m.discover.length).toBeGreaterThanOrEqual(3);
    expect(m.discover.length).toBeLessThanOrEqual(5);
    for (const d of m.discover) {
      expect(d.task.length).toBeGreaterThan(10);
      expect(d.observation.length).toBeGreaterThan(10);
    }
  });
  it('Fehlertexte für alle Simulationsereignisse', () => {
    expect(Object.keys(m.errors).sort()).toEqual([...SIM_EVENT_TYPES].sort());
    for (const t of Object.values(m.errors)) expect(t.length).toBeGreaterThan(40);
  });
});

describe('Fehlertexte', () => {
  it('Amperemeter parallel: Ursache und nächster Schritt', () => {
    const t = CONTENT.meter!.errors['ammeter-parallel'];
    expect(t).toMatch(/Kurzschluss/);
    expect(t).toMatch(/in Reihe/);
    expect(t).toMatch(/Drahtbrücke/);
  });
  it('eventMessage setzt Strom und Spannung ein', () => {
    const fuse: SimEvent = { type: 'fuse-blown', fuseId: 'F1', current: 0.35 };
    expect(eventMessage(fuse)).toContain('350 mA');
    const ohm: SimEvent = { type: 'ohm-under-voltage', meterId: 'M1', voltage: -9 };
    expect(eventMessage(ohm, CONTENT.meter!.errors)).toContain('9 V');
    const sc: SimEvent = { type: 'short-circuit', sourceId: 'U1', current: 9e6 };
    expect(eventMessage(sc)).toContain('über 1 kA');
    const fl: SimEvent = { type: 'floating-node', node: 'n3' };
    expect(eventMessage(fl)).toBe(BASE_ERRORS['floating-node']);
  });
  it('keine Platzhalter bleiben stehen', () => {
    const events: SimEvent[] = [
      { type: 'short-circuit', sourceId: 'U1', current: 12 },
      { type: 'fuse-blown', fuseId: 'F1', current: 0.3 },
      { type: 'floating-node', node: 'n2' },
      { type: 'singular', detail: 'x' },
      { type: 'meter-overload', meterId: 'M1' },
      { type: 'ohm-under-voltage', meterId: 'M1', voltage: 4.5 },
      { type: 'ammeter-parallel', meterId: 'M1', current: 4 },
    ];
    for (const m of modules) for (const e of events) expect(eventMessage(e, m.errors)).not.toMatch(/\{\w+\}/);
  });
  it('Fehlertexte sprechen mit du an und beschämen nicht', () => {
    for (const m of modules) {
      for (const t of Object.values(m.errors)) {
        expect(t).toMatch(/\b(du|dein|deine|Prüf|Setz|Schalte|Stell|Dreh|Steck|Entferne|Such)\b/);
        expect(t).not.toMatch(/\b(Sie|Ihr|falsch gemacht|dumm)\b/);
      }
    }
  });
});

describe('Glossar', () => {
  it('hat mindestens 30 Einträge mit eindeutigen IDs', () => {
    expect(glossary.length).toBeGreaterThanOrEqual(30);
    expect(new Set(glossary.map((g) => g.id)).size).toBe(glossary.length);
  });
  it.each([
    ['Spannung', 'tensione'],
    ['Strom (Stromstärke)', 'corrente (intensità di corrente)'],
    ['Widerstand (Größe)', 'resistenza'],
    ['Leistung', 'potenza'],
    ['Reihenschaltung', 'collegamento in serie'],
    ['Parallelschaltung', 'collegamento in parallelo'],
    ['Knoten', 'nodo'],
    ['Masche', 'maglia'],
    ['Ersatzwiderstand', 'resistenza equivalente'],
    ['Spannungsteiler', 'partitore di tensione'],
    ['Multimeter', 'multimetro'],
    ['Amperemeter', 'amperometro'],
    ['Voltmeter', 'voltmetro'],
    ['Ohmmeter', 'ohmmetro'],
    ['Messbereich', 'portata'],
    ['Sicherung', 'fusibile'],
    ['Kurzschluss', 'cortocircuito'],
    ['Kondensator', 'condensatore'],
    ['Spule', 'induttore (bobina)'],
    ['Schwingkreis', 'circuito oscillante'],
    ['Transformator', 'trasformatore'],
    ['LED', 'LED (diodo a emissione luminosa)'],
    ['Farbcode', 'codice colori'],
    ['Steckbrett', 'breadboard'],
    ['Innenwiderstand', 'resistenza interna'],
  ])('%s ↔ %s', (de, it_) => {
    expect(glossary.find((g) => g.de === de)?.it).toBe(it_);
  });
  it('Grundgrößen haben Formelzeichen und Einheit', () => {
    for (const [id, sym] of [
      ['spannung', 'U'],
      ['strom', 'I'],
      ['widerstand', 'R'],
      ['leistung', 'P'],
      ['kondensator', 'C'],
      ['spule', 'L'],
    ] as const) {
      const e = glossary.find((g) => g.id === id)!;
      expect(e.symbol).toBe(sym);
      expect(e.unit).toBeTruthy();
    }
  });
  it('Suche in beiden Sprachen', () => {
    expect(searchGlossary('tensione').map((g) => g.id)).toContain('spannung');
    expect(searchGlossary('SPANNUNGSTEILER').map((g) => g.id)).toContain('spannungsteiler');
    expect(searchGlossary('  ').length).toBe(glossary.length);
    expect(searchGlossary('xyz')).toEqual([]);
  });
});

describe('findTemplate', () => {
  it('findet Vorlagen modulübergreifend', () => {
    expect(findTemplate('series-strom')?.moduleId).toBe('series');
    expect(findTemplate('gibt-es-nicht')).toBeUndefined();
  });
});
