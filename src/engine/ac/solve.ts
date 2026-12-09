/**
 * Wechselstrom im eingeschwungenen Zustand (Zeigerrechnung) mit komplexer Knotenpotentialanalyse.
 *
 * Alle Spannungsquellen sind Sinusquellen derselben Frequenz f mit dem Effektivwert U und
 * Nullphase 0 (Innenwiderstand Ri wie im Gleichstrom). Die Beträge der Ergebnis-Zeiger sind
 * deshalb Effektivwerte, wie sie ein Multimeter (V AC, A AC) anzeigt.
 *
 * Bauteile: Widerstand R; Kondensator mit Y = jωC (X_C = 1/(ωC)); Spule mit Y = 1/(jωL);
 * Draht, geschlossener Schalter und intakte Sicherung als R_ON; Strommesser mit seinem `shunt`
 * (ohne: R_ON); Spannungsmesser mit VOLTMETER_R; Stromquelle als Zeiger I. LEDs (nichtlinear)
 * sind nicht vorgesehen: `ok: false`. Anfangswerte (u0, i0) spielen im eingeschwungenen
 * Zustand keine Rolle.
 */
import type { Circuit, ComponentId, NodeId } from '../model/types';
import { GROUND } from '../model/types';
import { VOLTMETER_R } from '../meter/spec';
import { R_ON } from '../mna/solve';
import { cabs, cadd, cdiv, cmul, csub, cx, type Complex } from './complex';

export interface ACSolution {
  f: number;
  /** Knotenpotentiale gegen GROUND als Effektivwert-Zeiger */
  nodeVoltages: Map<NodeId, Complex>;
  /**
   * Bauteilströme als Effektivwert-Zeiger: Zweipole von a nach b (Messgerät von plus nach com),
   * Spannungsquelle positiv bei Abgabe (in der Quelle von neg nach pos)
   */
  branchCurrents: Map<ComponentId, Complex>;
  ok: boolean;
}

/** kleiner Leitwert jedes Knotens gegen Masse, damit offene Knoten die Matrix nicht singulär machen */
const G_LEAK = 1e-12;

/** Lineares Gleichungssystem A·x = b mit Gauß-Elimination und Spaltenpivotsuche */
function solveLinear(A: Complex[][], b: Complex[]): Complex[] | null {
  const n = b.length;
  for (let k = 0; k < n; k++) {
    let p = k;
    for (let r = k + 1; r < n; r++) if (cabs(A[r]![k]!) > cabs(A[p]![k]!)) p = r;
    if (!(cabs(A[p]![k]!) > 1e-300)) return null;
    if (p !== k) {
      [A[p], A[k]] = [A[k]!, A[p]!];
      [b[p], b[k]] = [b[k]!, b[p]!];
    }
    const piv = A[k]![k]!;
    for (let r = k + 1; r < n; r++) {
      const m = cdiv(A[r]![k]!, piv);
      if (m.re === 0 && m.im === 0) continue;
      for (let c = k; c < n; c++) A[r]![c] = csub(A[r]![c]!, cmul(m, A[k]![c]!));
      b[r] = csub(b[r]!, cmul(m, b[k]!));
    }
  }
  const x: Complex[] = new Array<Complex>(n);
  for (let r = n - 1; r >= 0; r--) {
    let s = b[r]!;
    for (let c = r + 1; c < n; c++) s = csub(s, cmul(A[r]![c]!, x[c]!));
    x[r] = cdiv(s, A[r]![r]!);
  }
  return x;
}

/** Eingeschwungener Zustand bei der Frequenz f in Hz */
export function solveAC(circuit: Circuit, f: number): ACSolution {
  const w = 2 * Math.PI * f;
  const nodes: NodeId[] = [];
  const index = new Map<NodeId, number>();
  const idx = (n: NodeId | null): number => {
    if (n === null || n === GROUND) return -1;
    let i = index.get(n);
    if (i === undefined) {
      i = nodes.length;
      index.set(n, i);
      nodes.push(n);
    }
    return i;
  };

  /** Leitwert (komplex) je Zweipol, null = offen; Spannungsquellen ohne Ri bekommen eine Stromunbekannte */
  type Two = { id: ComponentId; a: number; b: number; y: Complex | null; src?: Complex };
  const twos: Two[] = [];
  const ideal: { id: ComponentId; a: number; b: number; U: number }[] = [];
  let ok = true;
  for (const c of circuit.components) {
    switch (c.kind) {
      case 'resistor':
        twos.push({ id: c.id, a: idx(c.a), b: idx(c.b), y: cx(1 / c.R) });
        break;
      case 'capacitor':
        twos.push({ id: c.id, a: idx(c.a), b: idx(c.b), y: cx(0, w * c.C) });
        break;
      case 'inductor':
        twos.push({ id: c.id, a: idx(c.a), b: idx(c.b), y: cx(0, -1 / (w * c.L)) });
        break;
      case 'wire':
        twos.push({ id: c.id, a: idx(c.a), b: idx(c.b), y: c.removed ? null : cx(1 / R_ON) });
        break;
      case 'switch':
        twos.push({ id: c.id, a: idx(c.a), b: idx(c.b), y: c.closed ? cx(1 / R_ON) : null });
        break;
      case 'fuse':
        twos.push({ id: c.id, a: idx(c.a), b: idx(c.b), y: c.blown ? null : cx(1 / R_ON) });
        break;
      case 'meter': {
        const amm = c.mode === 'A_DC_mA' || c.mode === 'A_DC_10A';
        const y =
          c.plus === null || c.com === null || c.mode === 'off' || c.mode === 'OHM'
            ? null
            : amm
              ? cx(1 / Math.max(c.shunt ?? 0, R_ON))
              : cx(1 / VOLTMETER_R);
        twos.push({ id: c.id, a: idx(c.plus), b: idx(c.com), y });
        break;
      }
      case 'isource':
        twos.push({ id: c.id, a: idx(c.from), b: idx(c.to), y: null, src: cx(c.I) });
        break;
      case 'vsource':
        if (c.Ri && c.Ri > 0) {
          // Ersatzstromquelle: I = U/Ri fließt in der Quelle von neg nach pos, parallel 1/Ri
          twos.push({ id: c.id, a: idx(c.neg), b: idx(c.pos), y: cx(1 / c.Ri), src: cx(c.U / c.Ri) });
        } else ideal.push({ id: c.id, a: idx(c.pos), b: idx(c.neg), U: c.U });
        break;
      case 'led':
        ok = false;
        break;
    }
  }

  const n = nodes.length;
  const m = ideal.length;
  const size = n + m;
  const A: Complex[][] = Array.from({ length: size }, () => Array.from({ length: size }, () => cx(0)));
  const rhs: Complex[] = Array.from({ length: size }, () => cx(0));
  const add = (r: number, c: number, v: Complex) => {
    if (r >= 0 && c >= 0) A[r]![c] = cadd(A[r]![c]!, v);
  };
  for (let i = 0; i < n; i++) add(i, i, cx(G_LEAK));
  for (const t of twos) {
    if (t.y) {
      add(t.a, t.a, t.y);
      add(t.b, t.b, t.y);
      add(t.a, t.b, cx(-t.y.re, -t.y.im));
      add(t.b, t.a, cx(-t.y.re, -t.y.im));
    }
    if (t.src) {
      // Stromquelle im Element von a nach b: fließt aus a heraus, in b hinein
      if (t.a >= 0) rhs[t.a] = csub(rhs[t.a]!, t.src);
      if (t.b >= 0) rhs[t.b] = cadd(rhs[t.b]!, t.src);
    }
  }
  ideal.forEach((s, k) => {
    const r = n + k;
    add(s.a, r, cx(1));
    add(s.b, r, cx(-1));
    add(r, s.a, cx(1));
    add(r, s.b, cx(-1));
    rhs[r] = cx(s.U);
  });

  const x = size > 0 ? solveLinear(A, rhs) : [];
  const nodeVoltages = new Map<NodeId, Complex>([[GROUND, cx(0)]]);
  const branchCurrents = new Map<ComponentId, Complex>();
  if (!x || x.some((v) => !Number.isFinite(v.re) || !Number.isFinite(v.im))) {
    return { f, nodeVoltages, branchCurrents, ok: false };
  }
  nodes.forEach((nd, i) => nodeVoltages.set(nd, x[i]!));
  const phi = (i: number) => (i < 0 ? cx(0) : x[i]!);
  for (const t of twos) {
    const u = csub(phi(t.a), phi(t.b));
    let i = t.y ? cmul(t.y, u) : cx(0);
    if (t.src) {
      // Quelle mit Ri: Abgabe = Ersatzstrom minus Strom im Innenleitwert (a = neg, b = pos)
      i = t.y ? csub(t.src, cmul(t.y, csub(phi(t.b), phi(t.a)))) : t.src;
    }
    branchCurrents.set(t.id, i);
  }
  // Stromunbekannte der idealen Quelle: Strom von pos durch die Quelle nach neg → Abgabe = −x
  ideal.forEach((s, k) => branchCurrents.set(s.id, cx(-x[n + k]!.re, -x[n + k]!.im)));
  return { f, nodeVoltages, branchCurrents, ok };
}
