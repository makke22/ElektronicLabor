import { describe, expect, it } from 'vitest';
import { adviceFor, INITIAL, readBench, spanOf, step, type BenchAction, type BenchState } from './bench';

const run = (...actions: BenchAction[]) => {
  let s: BenchState = INITIAL;
  const log: ReturnType<typeof step>[] = [];
  for (const a of actions) {
    const t = step(s, a);
    log.push(t);
    s = t.state;
  }
  return { s, log, last: log[log.length - 1]! };
};
const set = (patch: Extract<BenchAction, { type: 'set' }>['patch']): BenchAction => ({ type: 'set', patch });

describe('Messplatz', () => {
  it('Voltmeter an R₁ (A, B): 2,81 V, Auftrag U₁ erfüllt', () => {
    const { s, last } = run(set({ red: 'A', black: 'B' }));
    expect(readBench(s).display).toBe('2.81');
    expect(last.achieved).toEqual(['u-r1']);
    expect(adviceFor(s, readBench(s))).toEqual({ kind: 'ok', what: 'Spannung an R₁' });
  });

  it('B und C sind mit gesteckter Brücke derselbe Punkt', () => {
    const { s } = run(set({ red: 'A', black: 'C' }));
    expect(spanOf(s)).toBe('R1');
    expect(spanOf({ ...s, red: 'B' })).toBe('same');
  });

  it('vertauschte Leitungen und zu großer Bereich werden erkannt', () => {
    const swapped = run(set({ red: 'B', black: 'A' })).s;
    expect(adviceFor(swapped, readBench(swapped)).kind).toBe('leads-swapped');
    const big = run(set({ red: 'A', black: 'B' }), { type: 'range', index: 3 }).s; // 200 V
    expect(adviceFor(big, readBench(big)).kind).toBe('range-too-large');
    const small = run(set({ red: 'A', black: 'B' }), { type: 'range', index: 1 }).s; // 2 V
    expect(adviceFor(small, readBench(small)).kind).toBe('overload');
  });

  it('Amperemeter parallel zur Quelle: Sicherung brennt und bleibt durchgebrannt, bis man sie ersetzt', () => {
    const { s, last } = run(set({ red: 'A', black: 'D' }), set({ func: 'mA' }));
    expect(last.blew).toBe('parallel');
    expect(s.blown.mA).toBe('parallel');
    // auch richtig in Reihe gesteckt zeigt es nichts mehr
    const series = run(
      set({ red: 'A', black: 'D' }),
      set({ func: 'mA' }),
      set({ bridge: false, red: 'B', black: 'C' }),
    );
    expect(readBench(series.s).value).toBe(0);
    expect(adviceFor(series.s, readBench(series.s)).kind).toBe('fuse');
    expect(series.s.done).not.toContain('i');
    const fixed = step(series.s, { type: 'replace-fuse' });
    expect(fixed.state.blown.mA).toBeNull();
    expect(readBench(fixed.state).value).toBeCloseTo(9 / 3201, 8); // 200-mA-Bereich: 1 Ω
    expect(fixed.achieved).toEqual(['i']);
  });

  it('10-A-Buchse hat eine eigene Sicherung', () => {
    const { s } = run(set({ red: 'A', black: 'D' }), set({ func: 'mA' }), set({ func: 'A10' }));
    expect(s.blown.mA).toBe('parallel');
    expect(s.blown.A10).toBe('parallel');
  });

  it('Amperemeter parallel zu R₁ (Sicherung hält): Hinweis', () => {
    const { s, last } = run(set({ red: 'A', black: 'B', func: 'mA' }));
    expect(last.blew).toBeNull();
    expect(adviceFor(s, readBench(s)).kind).toBe('ammeter-parallel');
  });

  it('Strom in Reihe: Brücke ziehen, Messgerät in die Lücke', () => {
    const { s, last } = run(set({ func: 'mA', bridge: false, red: 'B', black: 'C' }));
    expect(last.blew).toBeNull();
    expect(readBench(s).value).toBeCloseTo(9 / 3201, 8);
    expect(last.achieved).toEqual(['i']);
    expect(adviceFor(s, readBench(s)).what).toBe('Strom in der Lücke der Drahtbrücke');
  });

  it('Voltmeter in Reihe wird erkannt', () => {
    const { s } = run(set({ bridge: false, red: 'B', black: 'C' }));
    expect(adviceFor(s, readBench(s)).kind).toBe('voltmeter-in-series');
  });

  it('Ohmmeter: unter Spannung Err, spannungsfrei R₂ (Auftrag erfüllt)', () => {
    const on = run(set({ func: 'OHM', red: 'C', black: 'D' })).s;
    const a = adviceFor(on, readBench(on));
    expect(a.kind).toBe('ohm-under-voltage');
    expect(a.voltage).toBeCloseTo((9 * 2200) / 3200, 6);
    const off = run(set({ func: 'OHM', red: 'C', black: 'D', sourceOn: false }), { type: 'range', index: 2 });
    expect(readBench(off.s).display).toBe('2.20');
    expect(off.s.done).toContain('r2');
  });

  it('Messgerät aus bzw. Messspitze fehlt', () => {
    expect(adviceFor({ ...INITIAL, func: 'off' }, readBench({ ...INITIAL, func: 'off' })).kind).toBe(
      'meter-off',
    );
    expect(adviceFor(INITIAL, readBench(INITIAL)).kind).toBe('probe-missing');
  });

  it('Aufträge zählen nur einmal; Zurücksetzen behält erledigte Aufträge', () => {
    const { s, log } = run(set({ red: 'A', black: 'B' }), set({ U: 10 }), { type: 'reset' });
    expect(log[1]!.achieved).toEqual([]);
    expect(s.done).toEqual(['u-r1']);
    expect(s.red).toBeNull();
  });
});

describe('spanOf mit gezogener Brücke', () => {
  it('B–D und A–C liegen nicht mehr an einem einzelnen Bauteil', () => {
    const base = { ...INITIAL, bridge: false };
    expect(spanOf({ ...base, red: 'B', black: 'D' })).toBe('mixed');
    expect(spanOf({ ...base, red: 'A', black: 'C' })).toBe('mixed');
    expect(spanOf({ ...base, red: 'C', black: 'D' })).toBe('R2');
    expect(spanOf({ ...INITIAL, red: 'B', black: 'D' })).toBe('R2');
  });

  it('R₂ mit gezogener Brücke messen zählt als spannungsfrei', () => {
    let s = step(INITIAL, { type: 'set', patch: { bridge: false, func: 'OHM', red: 'C', black: 'D' } }).state;
    s = step(s, { type: 'range', index: 2 }).state;
    expect(s.done).toContain('r2');
  });
});

describe('Review Physik: Aufträge nur bei sichtbarem Messwert', () => {
  it('10-A-Buchse zeigt 0.00 A: Auftrag I nicht erfüllt, Hinweis „zero“', () => {
    const { s: s } = run({ type: 'set', patch: { bridge: false, red: 'B', black: 'C', func: 'A10' } });
    const r = readBench(s);
    expect(r.display).toMatch(/^0\.0+$/);
    expect(s.done).not.toContain('i');
    expect(adviceFor(s, r).kind).toBe('zero');
  });

  it('R₂ im 20-MΩ-Bereich zeigt 0.00: Auftrag R₂ nicht erfüllt', () => {
    const { s: s } = run(
      { type: 'set', patch: { sourceOn: false, func: 'OHM', red: 'C', black: 'D' } },
      { type: 'range', index: 5 },
    );
    expect(s.done).not.toContain('r2');
  });

  it('Ohmmeter bei geschlossenem S₁ und 0 V: Warnung statt „Gute Messung“', () => {
    const { s: s } = run({ type: 'set', patch: { U: 0, func: 'OHM', red: 'C', black: 'D' } });
    expect(adviceFor(s, readBench(s)).kind).toBe('ohm-in-circuit');
  });

  it('B–C bei gesteckter Brücke: Hinweis auf die Brücke', () => {
    const { s: s } = run({ type: 'set', patch: { func: 'mA', red: 'B', black: 'C' } });
    expect(adviceFor(s, readBench(s)).kind).toBe('bridge-in');
  });

  it('gezogene Brücke, B–D: Voltmeter in Reihe, Amperemeter überbrückt R₂', () => {
    const { s: v } = run({ type: 'set', patch: { bridge: false, red: 'B', black: 'D' } });
    expect(adviceFor(v, readBench(v)).kind).toBe('voltmeter-in-series');
    const { s: a } = run({ type: 'set', patch: { bridge: false, red: 'B', black: 'D', func: 'mA' } });
    expect(adviceFor(a, readBench(a)).kind).toBe('ammeter-bypass');
  });
});
