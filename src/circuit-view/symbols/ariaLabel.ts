import { formatQuantity, type Component, type MeterMode } from '../../engine';

const METER_MODE: Readonly<Record<MeterMode, string>> = {
  off: 'ausgeschaltet',
  V_DC: 'Spannungsmessung',
  A_DC_mA: 'Strommessung',
  A_DC_10A: 'Strommessung 10 Ampere',
  OHM: 'Widerstandsmessung',
};

/** Farbe der LED für Text und Screenreader */
export const LED_COLOR = { red: 'rot', green: 'grün', blue: 'blau' } as const;

const spoken = (v: number, unit: string) => formatQuantity(v, unit, { spoken: true });

/** zugänglicher Name eines Bauteils, z. B. „Widerstand R1, 470 Ohm“ */
export function componentAriaLabel(c: Component): string {
  switch (c.kind) {
    case 'resistor':
      // Entladewiderstand RE: Kennung getrennt sprechen („R E“), nicht als Silbe „re“
      return c.id === 'RE'
        ? `Entladewiderstand R E, ${spoken(c.R, 'Ω')}`
        : `Widerstand ${c.id}, ${spoken(c.R, 'Ω')}`;
    case 'vsource':
      return `Spannungsquelle ${c.id}, ${spoken(c.U, 'V')}`;
    case 'isource':
      return `Stromquelle ${c.id}, ${spoken(c.I, 'A')}`;
    case 'switch':
      return `Schalter ${c.id}, ${c.closed ? 'geschlossen' : 'offen'}`;
    case 'fuse':
      return `Sicherung ${c.id}, Nennstrom ${spoken(c.Irated, 'A')}${c.blown ? ', durchgebrannt' : ''}`;
    case 'wire':
      return `Drahtbrücke ${c.id}${c.removed ? ', gezogen' : ''}`;
    case 'led':
      return `Leuchtdiode ${c.id}, ${LED_COLOR[c.color]}${c.burnt ? ', durchgebrannt' : ''}`;
    case 'capacitor':
      return `Kondensator ${c.id}, ${spoken(c.C, 'F')}`;
    case 'inductor':
      return `Spule ${c.id}, ${spoken(c.L, 'H')}`;
    case 'meter':
      return `Messgerät ${c.id}, ${METER_MODE[c.mode]}`;
  }
}

/** Kennbuchstabe eines Messgeräts nach Betriebsart */
export function meterLetter(mode: MeterMode): 'V' | 'A' | 'Ω' {
  if (mode === 'A_DC_mA' || mode === 'A_DC_10A') return 'A';
  if (mode === 'OHM') return 'Ω';
  return 'V';
}
