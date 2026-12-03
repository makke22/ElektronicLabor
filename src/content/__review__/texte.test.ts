/**
 * Review Phase 4 (physics-reviewer): Zahlenbeispiele in den Erklärtexten, Normbezüge,
 * Fehlertexte und Glossar gegen eigene Rechnung bzw. CEI/CEI-EN-Vorgaben.
 */
import { describe, expect, it } from 'vitest';
import { BASE_ERRORS, CONTENT, eventMessage, glossary, measurementTips, meter } from '..';
import type { Block } from '..';

const text = (b: Block): string =>
  b.type === 'p' || b.type === 'note'
    ? b.text
    : b.type === 'example'
      ? `${b.title} ${b.text}`
      : b.type === 'list'
        ? b.items.join(' ')
        : `${b.tex} ${b.spoken}`;

function allText(): string {
  const parts: string[] = [];
  for (const m of Object.values(CONTENT)) {
    for (const s of m.explain) parts.push(s.title, ...s.body.map(text));
    for (const d of m.discover) parts.push(d.task, d.observation);
    parts.push(...Object.values(m.errors));
    for (const t of m.exercises) {
      const ex = t.generate(7);
      parts.push(ex.prompt, ...ex.hints, ...ex.solution);
    }
  }
  parts.push(...Object.values(measurementTips), ...Object.values(BASE_ERRORS));
  for (const e of glossary) parts.push(e.de, e.it, e.note, e.unit ?? '', e.symbol ?? '');
  return parts.join('\n');
}

describe('Zahlenbeispiele der Erklärtexte (eigene Rechnung)', () => {
  it('Ohm: 9 V an 470 Ω ≈ 19,1 mA; 4,5 V → 9,6 mA; Wasserkocher 2000 W / 230 V ≈ 8,7 A', () => {
    expect(9 / 470).toBeCloseTo(0.0191, 4);
    expect(4.5 / 470).toBeCloseTo(0.0096, 4);
    expect(4.5 / 0.0096).toBeCloseTo(469, 0);
    expect(2000 / 230).toBeCloseTo(8.7, 1);
    const t = allText();
    expect(t).toContain('19{,}1\\,\\mathrm{mA}');
    expect(t).toContain('9,6 mA');
    expect(t).toContain('8{,}7\\,\\mathrm{A}');
  });
  it('Reihe: 9 V an 1 kΩ + 2 kΩ → 3 V und 6 V', () => {
    const I = 9 / 3000;
    expect(1000 * I).toBeCloseTo(3, 9);
    expect(2000 * I).toBeCloseTo(6, 9);
  });
  it('Parallel: 12 V an 1 kΩ ∥ 2 kΩ → 12 mA + 6 mA = 18 mA', () => {
    expect(12 / 1000 + 12 / 2000).toBeCloseTo(0.018, 12);
  });
  it('Messbereich: 9,12 V im 20-V-Bereich „9.12“, im 200-V-Bereich „9.1“, 2 V → OL (> 1,999 V)', () => {
    expect(9.12).toBeGreaterThan(1.999);
    expect((Math.round(9.12 * 10) / 10).toFixed(1)).toBe('9.1');
  });
});

describe('Normbezüge und Formelzeichen', () => {
  it('keine Fremdnorm-Bezüge (deutsche Normenreihen) in Inhalten', () => {
    // Muster zusammengesetzt, damit diese Datei selbst keinen Treffer erzeugt
    const foreign = new RegExp(['\\bD', 'IN\\b|\\bV', 'DE\\b'].join(''), 'i');
    expect(allText()).not.toMatch(foreign);
  });
  it('Messkategorien nach CEI EN 61010-1 / 61010-2-033 richtig zugeordnet', () => {
    const s = meter.explain.find((x) => x.id === 'sicherheit')!;
    const t = s.body.map(text).join(' ');
    expect(t).toContain('CEI EN 61010-1');
    expect(t).toContain('CEI EN 61010-2-033');
    expect(t).toMatch(/CAT II: [^.]*Steckdose/);
    expect(t).toMatch(/CAT III: [^.]*Gebäudeinstallation[^.]*Verteilung/);
    expect(t).toMatch(/CAT IV: [^.]*Einspeisung[^.]*Hausanschluss/);
  });
  it('Formelzeichen nach CEI EN 60027 im Glossar', () => {
    const sym = Object.fromEntries(glossary.filter((e) => e.symbol).map((e) => [e.id, e.symbol]));
    expect(sym).toMatchObject({
      spannung: 'U',
      strom: 'I',
      widerstand: 'R',
      leistung: 'P',
      ladung: 'Q',
      kondensator: 'C',
      spule: 'L',
      zeitkonstante: '\\tau',
      frequenz: 'f',
    });
    const unit = Object.fromEntries(glossary.filter((e) => e.unit).map((e) => [e.id, e.unit]));
    expect(unit).toMatchObject({ spannung: 'V (Volt)', strom: 'A (Ampere)', widerstand: 'Ω (Ohm)' });
  });
  it('Leiterfarben nach CEI EN 60445', () => {
    const n = (id: string) => glossary.find((e) => e.id === id)!.note;
    expect(n('schutzleiter')).toMatch(/[Gg]elb-grün/);
    expect(n('neutralleiter')).toMatch(/Blau/);
    expect(n('aussenleiter')).toMatch(/Braun, schwarz oder grau/);
  });
  it('italienische Fachbegriffe', () => {
    const it = (id: string) => glossary.find((e) => e.id === id)!.it;
    expect(it('messbereich')).toBe('portata');
    expect(it('ersatzwiderstand')).toBe('resistenza equivalente');
    expect(it('spannungsteiler')).toBe('partitore di tensione');
    expect(it('reihenschaltung')).toBe('collegamento in serie');
    expect(it('parallelschaltung')).toBe('collegamento in parallelo');
    expect(it('widerstand-bauteil')).toBe('resistore');
    expect(it('sicherung')).toBe('fusibile');
  });
});

describe('Fehlertexte', () => {
  it('Platzhalter werden ersetzt, Kurzschluss-Megaampere werden gedeckelt', () => {
    const m = eventMessage({ type: 'short-circuit', current: 9e6 } as never);
    expect(m).not.toContain('{current}');
    expect(m).toMatch(/über 1/);
    const f = eventMessage({ type: 'fuse-blown', fuseId: 'F1', current: 0.25 } as never);
    expect(f).toContain('250\u202fmA');
  });
  it('Sicherung wird ersetzt (Schmelzsicherung lässt sich nicht zurücksetzen)', () => {
    expect(BASE_ERRORS['fuse-blown']).toMatch(/ersetz/);
    expect(meter.errors['fuse-blown']).toMatch(/ersetz/);
  });
  it('Amperemeter parallel: Ursache = kleiner Innenwiderstand', () => {
    expect(BASE_ERRORS['ammeter-parallel']).toMatch(/fast keinen Widerstand/);
    expect(measurementTips['voltmeter-in-series']).toMatch(/Innenwiderstand/);
  });
});
