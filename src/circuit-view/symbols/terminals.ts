/** halber Anschlussabstand der Schaltzeichen (wie in Symbols.tsx) */
const H = 32;

/** Lage der vier Anschlüsse des Transformators relativ zur Mitte */
export const TRANSFORMER_TERMINALS = {
  p1: { x: -16, y: -H },
  p2: { x: -16, y: H },
  s1: { x: 16, y: -H },
  s2: { x: 16, y: H },
} as const;
