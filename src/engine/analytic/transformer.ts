/**
 * Analytische Referenz für den Transformator an einer Sinusquelle mit Lastwiderstand RL
 * (geschlossene Formeln über die Eingangsimpedanz, unabhängig von der Knotenpotentialanalyse).
 * Effektivwert-Zeiger, Quelle ideal mit U1 (Nullphase 0).
 */
import { cadd, cdiv, cmul, cx, type Complex } from '../ac/complex';

export interface TransformerCase {
  U1: number;
  f: number;
  N1: number;
  N2: number;
  /** Lastwiderstand in Ω; Infinity = Leerlauf */
  RL: number;
  R1?: number;
  R2?: number;
  /** Selbstinduktivität der Primärwicklung; ohne Angabe ideal */
  L1?: number;
  k?: number;
  RFe?: number;
}

export interface TransformerResult {
  /** Strom aus der Quelle in die Primärwicklung */
  I1: Complex;
  /** Strom aus der Sekundärwicklung in die Last */
  I2: Complex;
  /** Spannung an der Last */
  U2: Complex;
}

const par = (a: Complex, b: Complex) => cdiv(cmul(a, b), cadd(a, b));

export function transformerAC(p: TransformerCase): TransformerResult {
  const w = 2 * Math.PI * p.f;
  const R1 = p.R1 ?? 0;
  const R2 = p.R2 ?? 0;
  const u = p.N1 / p.N2;
  const open = !Number.isFinite(p.RL);
  if (open && !(p.L1 && p.L1 > 0)) {
    // idealer Leerlauf: Wicklung nimmt keinen Strom auf, nur R_Fe (falls angegeben)
    const I1 = p.RFe ? cx(p.U1 / (R1 + p.RFe)) : cx(0);
    const Uw1 = p.RFe ? (p.U1 * p.RFe) / (R1 + p.RFe) : p.U1;
    return { I1, I2: cx(0), U2: cx(Uw1 / u) };
  }
  const Zs = cx(R2 + (open ? 0 : p.RL));
  // Wicklungsimpedanz Zw = Uw1/Ia und Verhältnis Ib/Ia (Ib fließt in den Sekundäranfang)
  let Zw: Complex;
  let ratio: Complex;
  let jwM = cx(0);
  if (p.L1 && p.L1 > 0) {
    const L2 = p.L1 * (p.N2 / p.N1) ** 2;
    const M = (p.k ?? 1) * Math.sqrt(p.L1 * L2);
    jwM = cx(0, w * M);
    const Zsec = cadd(cx(0, w * L2), Zs);
    if (open) {
      Zw = cx(0, w * p.L1);
      ratio = cx(0);
    } else {
      Zw = cadd(cx(0, w * p.L1), cdiv(cx((w * M) ** 2), Zsec));
      ratio = cdiv(cx(-jwM.re, -jwM.im), Zsec);
    }
  } else {
    Zw = cx(u * u * Zs.re);
    ratio = cx(-u);
  }
  const Zp = p.RFe ? par(Zw, cx(p.RFe)) : Zw;
  const Uw1 = cmul(cx(p.U1), cdiv(Zp, cadd(cx(R1), Zp)));
  const Ia = cdiv(Uw1, Zw);
  const I1 = p.RFe ? cadd(Ia, cdiv(Uw1, cx(p.RFe))) : Ia;
  const Ib = cmul(ratio, Ia);
  const I2 = cx(-Ib.re, -Ib.im);
  // Leerlauf: Sekundärspannung = jωM·Ia
  const U2 = open ? cmul(jwM, Ia) : cmul(I2, cx(p.RL));
  return { I1, I2, U2 };
}
