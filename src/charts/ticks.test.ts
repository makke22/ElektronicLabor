import { describe, expect, it } from 'vitest';
import { stepSplits } from './ticks';

describe('stepSplits', () => {
  it('feste Teilung wie im Arbeitsblatt: 0 … 0,8 V in 0,1 V', () => {
    expect(stepSplits(0, 0.8, 0.1, 20)).toEqual([0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]);
  });
  it('zu dicht (240 min in 1 min): schöne Teilung statt keiner Teilstriche', () => {
    expect(stepSplits(0, 240, 1, 17)).toEqual([0, 50, 100, 150, 200]);
  });
  it('ohne Teilung: 1-2-5-Raster', () => {
    expect(stepSplits(0, 3, undefined, 20)).toEqual([0, 0.5, 1, 1.5, 2, 2.5, 3]);
  });
  it('leerer Bereich', () => {
    expect(stepSplits(1, 1, 0.1, 10)).toEqual([1]);
  });
});
