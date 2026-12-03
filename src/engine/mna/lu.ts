/**
 * Dichte LU-Zerlegung mit Teilpivotisierung (Zeilentausch), ADR 0002.
 * Matrizen werden zeilenweise in einem Float64Array der Länge n·n gespeichert.
 */

export interface LUFactor {
  /** L (unterhalb der Diagonale, Einsen implizit) und U (ab Diagonale) in einer Matrix */
  lu: Float64Array;
  /** Zeilenpermutation: Zeile i der zerlegten Matrix stammt aus Zeile perm[i] des Originals */
  perm: Int32Array;
  n: number;
  /** true, wenn ein Pivotelement 0 oder nicht endlich war */
  singular: boolean;
}

/**
 * Zerlegt A (wird nicht verändert) in P·A = L·U.
 */
export function luFactor(a: Float64Array, n: number): LUFactor {
  const lu = Float64Array.from(a);
  const perm = new Int32Array(n);
  for (let i = 0; i < n; i++) perm[i] = i;
  let singular = false;

  for (let k = 0; k < n; k++) {
    // Pivotsuche: betragsgrößtes Element in Spalte k ab Zeile k
    let p = k;
    let max = Math.abs(lu[k * n + k]!);
    for (let i = k + 1; i < n; i++) {
      const v = Math.abs(lu[i * n + k]!);
      if (v > max) {
        max = v;
        p = i;
      }
    }
    // `!(max > 0)` fängt auch NaN ab
    if (!(max > 0) || !Number.isFinite(max)) {
      singular = true;
      break;
    }
    if (p !== k) {
      for (let j = 0; j < n; j++) {
        const t = lu[k * n + j]!;
        lu[k * n + j] = lu[p * n + j]!;
        lu[p * n + j] = t;
      }
      const t = perm[k]!;
      perm[k] = perm[p]!;
      perm[p] = t;
    }
    const pivot = lu[k * n + k]!;
    for (let i = k + 1; i < n; i++) {
      const f = lu[i * n + k]! / pivot;
      if (f === 0) continue;
      lu[i * n + k] = f;
      for (let j = k + 1; j < n; j++) lu[i * n + j] = lu[i * n + j]! - f * lu[k * n + j]!;
    }
  }
  return { lu, perm, n, singular };
}

/**
 * Löst L·U·x = P·b durch Vorwärts- und Rückwärtseinsetzen. b wird nicht verändert.
 */
export function luSolve(f: LUFactor, b: Float64Array): Float64Array {
  const { lu, perm, n } = f;
  const x = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let s = b[perm[i]!]!;
    for (let j = 0; j < i; j++) s -= lu[i * n + j]! * x[j]!;
    x[i] = s;
  }
  for (let i = n - 1; i >= 0; i--) {
    let s = x[i]!;
    for (let j = i + 1; j < n; j++) s -= lu[i * n + j]! * x[j]!;
    x[i] = s / lu[i * n + i]!;
  }
  return x;
}
