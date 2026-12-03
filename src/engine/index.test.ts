import { describe, expect, it } from 'vitest';
import * as engine from './index';

describe('öffentliche Exporte', () => {
  it('enthält genau die Funktionen aus docs/engine-api.md', () => {
    for (const name of [
      'validateCircuit',
      'solveDC',
      'readMeter',
      'formatQuantity',
      'parseQuantity',
      'siPrefix',
      'nearestE',
    ]) {
      expect(typeof (engine as Record<string, unknown>)[name]).toBe('function');
    }
    expect(engine.E12).toHaveLength(12);
    expect(engine.E24).toHaveLength(24);
    expect(engine.GROUND).toBe('0');
  });
});
