/**
 * Transformator im Gleichstrom: Ohne Flussänderung wird nichts übertragen. Jede Wicklung ist dann
 * nur ihr Kupferwiderstand. `expandTransformers` ersetzt deshalb jeden Transformator durch zwei
 * Widerstände: `<id>` zwischen p1 und p2 (R1) und `<id>.2` zwischen s1 und s2 (R2). Ohne
 * Wicklungswiderstand steht dort R = 0, also ein Draht (R_ON).
 */
import type { Circuit, Component, Transformer } from './types';

/** Id des Sekundärzweigs eines Transformators in den Ergebnissen */
export const secondaryId = (id: string) => `${id}.2`;

export function expandTransformers(c: Circuit): Circuit {
  if (!c.components.some((x) => x.kind === 'transformer')) return c;
  const components: Component[] = [];
  for (const x of c.components) {
    if (x.kind !== 'transformer') {
      components.push(x);
      continue;
    }
    components.push({ kind: 'resistor', id: x.id, a: x.p1, b: x.p2, R: x.R1 ?? 0 });
    components.push({ kind: 'resistor', id: secondaryId(x.id), a: x.s1, b: x.s2, R: x.R2 ?? 0 });
  }
  return { ...c, components };
}

/** Übersetzungsverhältnis ü = N1/N2 */
export const turnsRatio = (t: Pick<Transformer, 'N1' | 'N2'>) => t.N1 / t.N2;
