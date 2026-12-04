/** Hilfsfunktionen für Engine-Tests (keine Produktionslogik). */
import type { Circuit, Component, Meter, MeterMode } from '../model/types';
import { expect } from 'vitest';

export const G = '0';

export const R = (id: string, a: string, b: string, value: number): Component => ({
  kind: 'resistor',
  id,
  a,
  b,
  R: value,
});
export const V = (id: string, pos: string, neg: string, U: number, Ri?: number): Component =>
  Ri === undefined ? { kind: 'vsource', id, pos, neg, U } : { kind: 'vsource', id, pos, neg, U, Ri };
export const I = (id: string, from: string, to: string, value: number): Component => ({
  kind: 'isource',
  id,
  from,
  to,
  I: value,
});
export const W = (id: string, a: string, b: string, removed?: boolean): Component =>
  removed === undefined ? { kind: 'wire', id, a, b } : { kind: 'wire', id, a, b, removed };
export const S = (id: string, a: string, b: string, closed: boolean): Component => ({
  kind: 'switch',
  id,
  a,
  b,
  closed,
});
export const F = (id: string, a: string, b: string, Irated: number, blown?: boolean): Component =>
  blown === undefined ? { kind: 'fuse', id, a, b, Irated } : { kind: 'fuse', id, a, b, Irated, blown };
export const M = (
  id: string,
  plus: string | null,
  com: string | null,
  mode: MeterMode,
  range: number,
): Meter => ({
  kind: 'meter',
  id,
  plus,
  com,
  mode,
  range,
});

export const L = (
  id: string,
  a: string,
  b: string,
  color: 'red' | 'green' | 'blue',
  burnt?: boolean,
): Component =>
  burnt === undefined ? { kind: 'led', id, a, b, color } : { kind: 'led', id, a, b, color, burnt };
export const circuit = (...components: Component[]): Circuit => ({ id: 'test', components });

/** relativer Fehler < tol (bei Sollwert 0: absoluter Fehler) */
export function expectClose(actual: number | undefined, expected: number, tol = 1e-9): void {
  expect(actual).toBeTypeOf('number');
  const a = actual as number;
  const err = expected === 0 ? Math.abs(a) : Math.abs((a - expected) / expected);
  expect(err, `Ist ${a}, Soll ${expected}`).toBeLessThan(tol);
}
