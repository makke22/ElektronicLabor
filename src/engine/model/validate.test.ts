import { describe, expect, it } from 'vitest';
import { validateCircuit } from './validate';
import { F, G, I, M, R, S, V, W, circuit } from '../test-utils/builders';

describe('validateCircuit', () => {
  it('gültige Schaltung und leere Schaltung', () => {
    expect(validateCircuit(circuit(V('U1', 'n1', G, 9), R('R1', 'n1', G, 100)))).toEqual({
      ok: true,
      errors: [],
    });
    expect(validateCircuit(circuit())).toEqual({ ok: true, errors: [] });
  });
  it('fehlende Masse', () => {
    const r = validateCircuit(circuit(V('U1', 'a', 'b', 9), R('R1', 'a', 'b', 100)));
    expect(r.ok).toBe(false);
    expect(r.errors.map((e) => e.code)).toEqual(['no-ground']);
  });
  it('doppelte Id', () => {
    const r = validateCircuit(circuit(R('R1', 'n1', G, 1), R('R1', 'n1', G, 2)));
    expect(r.errors).toEqual([
      { code: 'duplicate-id', componentId: 'R1', message: expect.any(String) as string },
    ]);
  });
  it('ungültige Werte', () => {
    const r = validateCircuit(
      circuit(
        R('R0', 'n1', G, 0),
        R('Rn', 'n1', G, NaN),
        V('Un', 'n1', G, Infinity),
        V('Ri', 'n1', G, 1, -1),
        I('In', 'n1', G, NaN),
        F('F0', 'n1', G, 0),
        M('M1', 'n1', G, 'V_DC', 10),
        M('M2', 'n1', G, 'off', 0),
        M('M3', 'n1', G, 'OHM', 2000),
        S('S1', 'n1', G, false),
        W('W1', 'n1', G),
        V('Ok', 'n1', G, 1, 0.5),
      ),
    );
    expect(r.errors.filter((e) => e.code === 'invalid-value').map((e) => e.componentId)).toEqual([
      'R0',
      'Rn',
      'Un',
      'Ri',
      'In',
      'F0',
      'M1',
    ]);
  });
  it('Selbstschleife', () => {
    const r = validateCircuit(
      circuit(R('R1', 'n1', 'n1', 10), M('M1', null, null, 'V_DC', 20), R('R2', 'n1', G, 1)),
    );
    expect(r.errors).toEqual([
      { code: 'self-loop', componentId: 'R1', message: expect.any(String) as string },
    ]);
  });
});
