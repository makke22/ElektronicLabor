/** Prüfung einer Netzliste ohne Rechnung. */
import type { Circuit, Component, ComponentId } from './types';
import { GROUND } from './types';
import { isValidRange } from '../meter/spec';
import { LED_UF } from '../led/spec';

export interface ValidationError {
  code: 'no-ground' | 'duplicate-id' | 'invalid-value' | 'self-loop';
  componentId?: ComponentId;
  message: string;
}

export interface ValidationResult {
  ok: boolean;
  errors: ValidationError[];
}

const finite = (x: number): boolean => typeof x === 'number' && Number.isFinite(x);
const positive = (x: number): boolean => finite(x) && x > 0;

/** Liefert eine Beschreibung des ungültigen Werts oder null */
function invalidValue(c: Component): string | null {
  switch (c.kind) {
    case 'resistor':
      return positive(c.R) ? null : 'Der Widerstand R muss größer als 0 sein.';
    case 'vsource':
      if (!finite(c.U)) return 'Die Spannung U muss eine Zahl sein.';
      return c.Ri === undefined || (finite(c.Ri) && c.Ri >= 0)
        ? null
        : 'Der Innenwiderstand Ri darf nicht negativ sein.';
    case 'isource':
      return finite(c.I) ? null : 'Der Strom I muss eine Zahl sein.';
    case 'fuse':
      return positive(c.Irated) ? null : 'Der Nennstrom der Sicherung muss größer als 0 sein.';
    case 'led':
      return c.color in LED_UF ? null : 'Diese LED-Farbe gibt es nicht.';
    case 'capacitor':
      if (!positive(c.C)) return 'Die Kapazität C muss größer als 0 sein.';
      return c.u0 === undefined || finite(c.u0) ? null : 'Die Anfangsspannung muss eine Zahl sein.';
    case 'inductor':
      if (!positive(c.L)) return 'Die Induktivität L muss größer als 0 sein.';
      return c.i0 === undefined || finite(c.i0) ? null : 'Der Anfangsstrom muss eine Zahl sein.';
    case 'transformer':
      if (!positive(c.N1) || !positive(c.N2)) return 'Die Windungszahlen N1 und N2 müssen größer als 0 sein.';
      if (c.k !== undefined && !(c.k > 0 && c.k <= 1))
        return 'Der Kopplungsfaktor k muss zwischen 0 und 1 liegen.';
      for (const v of [c.R1, c.R2, c.L1, c.RFe]) {
        if (v !== undefined && !(finite(v) && v >= 0))
          return 'Die Werte des Transformators dürfen nicht negativ sein.';
      }
      return null;
    case 'meter':
      if (c.mode === 'off') return null;
      return isValidRange(c.mode, c.range) ? null : 'Dieser Messbereich passt nicht zur Messart.';
    default:
      return null;
  }
}

function terminalPair(c: Component): [string | null, string | null] {
  switch (c.kind) {
    case 'vsource':
      return [c.pos, c.neg];
    case 'isource':
      return [c.from, c.to];
    case 'meter':
      return [c.plus, c.com];
    case 'transformer':
      return [c.p1, c.p2];
    default:
      return [c.a, c.b];
  }
}

/**
 * Prüft Masse, eindeutige Ids, gültige Werte und Bauteile, deren beide Anschlüsse am selben Knoten liegen.
 * Eine leere Schaltung ist gültig.
 */
export function validateCircuit(c: Circuit): ValidationResult {
  const errors: ValidationError[] = [];
  const seen = new Set<ComponentId>();
  let hasGround = false;

  for (const comp of c.components) {
    if (seen.has(comp.id)) {
      errors.push({
        code: 'duplicate-id',
        componentId: comp.id,
        message: `Die Id „${comp.id}“ kommt mehrfach vor.`,
      });
    }
    seen.add(comp.id);

    const msg = invalidValue(comp);
    if (msg !== null) errors.push({ code: 'invalid-value', componentId: comp.id, message: msg });

    const [a, b] = terminalPair(comp);
    if (a === GROUND || b === GROUND) hasGround = true;
    if (a !== null && a === b) {
      errors.push({
        code: 'self-loop',
        componentId: comp.id,
        message: 'Beide Anschlüsse des Bauteils liegen am selben Knoten.',
      });
    }
  }

  if (c.components.length > 0 && !hasGround) {
    errors.push({ code: 'no-ground', message: 'Die Schaltung hat keinen Masseknoten (0).' });
  }
  return { ok: errors.length === 0, errors };
}
