import { describe, expect, it } from 'vitest';
import { colorBands, normSeries } from './colorCode';

const names = (R: number, opts?: Parameters<typeof colorBands>[1]) => colorBands(R, opts).map((b) => b.name);

describe('colorBands (CEI EN 60062)', () => {
  it.each([
    [470, ['gelb', 'violett', 'braun', 'gold']],
    [4700, ['gelb', 'violett', 'rot', 'gold']],
    [1000, ['braun', 'schwarz', 'rot', 'gold']],
    [10, ['braun', 'schwarz', 'schwarz', 'gold']],
    [2.2, ['rot', 'rot', 'gold', 'gold']],
    [100e3, ['braun', 'schwarz', 'gelb', 'gold']],
    [1e6, ['braun', 'schwarz', 'grün', 'gold']],
    [0.47, ['gelb', 'violett', 'silber', 'gold']],
    [330, ['orange', 'orange', 'braun', 'gold']],
    [5600, ['grün', 'blau', 'rot', 'gold']],
  ])('%s Ω → %j', (R, expected) => {
    expect(names(R)).toEqual(expected);
  });

  it('kennzeichnet die Rolle der Ringe und liefert CSS-Farben', () => {
    const b = colorBands(470);
    expect(b.map((x) => x.role)).toEqual(['digit', 'digit', 'multiplier', 'tolerance']);
    for (const x of b) expect(x.css).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('5 Ringe: drei Ziffern, Standardtoleranz 1 % (braun)', () => {
    expect(names(470, { bands: 5 })).toEqual(['gelb', 'violett', 'schwarz', 'schwarz', 'braun']);
    expect(names(4700, { bands: 5 })).toEqual(['gelb', 'violett', 'schwarz', 'braun', 'braun']);
    expect(names(10, { bands: 5 })).toEqual(['braun', 'schwarz', 'schwarz', 'gold', 'braun']);
    expect(names(2.2, { bands: 5 })).toEqual(['rot', 'rot', 'schwarz', 'silber', 'braun']);
  });

  it('Toleranzringe', () => {
    expect(names(470, { tolerance: 10 }).at(-1)).toBe('silber');
    expect(names(470, { tolerance: 2 }).at(-1)).toBe('rot');
    expect(names(470, { bands: 5, tolerance: 0.5 }).at(-1)).toBe('grün');
    expect(names(470, { bands: 5, tolerance: 0.1 }).at(-1)).toBe('violett');
  });

  it('E24-Werte sind erlaubt', () => {
    expect(names(510)).toEqual(['grün', 'braun', 'braun', 'gold']);
    expect(names(2400)).toEqual(['rot', 'gelb', 'rot', 'gold']);
  });

  it('lehnt Werte außerhalb E12/E24 ab (CEI EN 60063)', () => {
    expect(() => colorBands(500)).toThrow(RangeError);
    expect(() => colorBands(500)).toThrow(/510/);
    expect(() => colorBands(0)).toThrow(RangeError);
    expect(() => colorBands(-470)).toThrow(RangeError);
    expect(() => colorBands(Number.NaN)).toThrow(RangeError);
  });

  it('lehnt nicht darstellbare Werte ab', () => {
    expect(() => colorBands(0.47, { bands: 5 })).toThrow(RangeError); // 10^-3 gibt es nicht
  });
});

describe('normSeries', () => {
  it('erkennt E12 und E24', () => {
    expect(normSeries(4700)).toBe('E12');
    expect(normSeries(2.2)).toBe('E12');
    expect(normSeries(5100)).toBe('E24');
    expect(normSeries(4800)).toBeNull();
  });
});
