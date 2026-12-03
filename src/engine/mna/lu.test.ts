import { describe, expect, it } from 'vitest';
import { luFactor, luSolve } from './lu';
import { UnionFind } from './unionFind';

describe('LU-Zerlegung', () => {
  it('löst ein 3×3-System mit Zeilentausch exakt', () => {
    // erstes Pivot ist 0 → Zeilentausch nötig
    const A = Float64Array.from([0, 2, 1, 1, 1, 1, 2, 1, 3]);
    const x0 = [1, -2, 3];
    const b = Float64Array.from([0, 1, 2].map((i) => x0.reduce((s, v, j) => s + A[i * 3 + j]! * v, 0)));
    const f = luFactor(A, 3);
    expect(f.singular).toBe(false);
    const x = luSolve(f, b);
    x0.forEach((v, i) => expect(x[i]).toBeCloseTo(v, 12));
    // Eingaben bleiben unverändert
    expect(Array.from(A)).toEqual([0, 2, 1, 1, 1, 1, 2, 1, 3]);
  });

  it('erkennt eine singuläre Matrix', () => {
    expect(luFactor(Float64Array.from([1, 2, 2, 4]), 2).singular).toBe(true);
    expect(luFactor(Float64Array.from([NaN, 0, 0, 1]), 2).singular).toBe(true);
  });

  it('löst ein zufälliges diagonaldominantes 30×30-System', () => {
    const n = 30;
    let seed = 1;
    const rnd = (): number => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
    const A = new Float64Array(n * n);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) A[i * n + j] = rnd() + (i === j ? n : 0);
    const x0 = Array.from({ length: n }, () => rnd());
    const b = new Float64Array(n);
    for (let i = 0; i < n; i++) b[i] = x0.reduce((s, v, j) => s + A[i * n + j]! * v, 0);
    const x = luSolve(luFactor(A, n), b);
    x0.forEach((v, i) => expect(Math.abs(x[i]! - v)).toBeLessThan(1e-12));
  });
});

describe('UnionFind', () => {
  it('verbindet Mengen und meldet bereits verbundene Paare', () => {
    const u = new UnionFind(5);
    expect(u.union(0, 1)).toBe(true);
    expect(u.union(2, 3)).toBe(true);
    expect(u.union(1, 3)).toBe(true);
    expect(u.union(0, 2)).toBe(false);
    expect(u.find(3)).toBe(u.find(0));
    expect(u.find(4)).not.toBe(u.find(0));
  });
});
