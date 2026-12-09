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

/** gesprochene Kennung: „RE“ → „R E“, „R23“ → „R 2 3“, „Rges“ → „R gesamt“, sonst unverändert */
export function spokenId(id: string): string {
  if (id === 'RE') return 'R E';
  if (/^[RI]ges$/.test(id)) return `${id[0]} gesamt`;
  if (/^R\d{2,}$/.test(id)) return `R ${id.slice(1).split('').join(' ')}`;
  // Lastwiderstand und nummerierte Messgeräte: „RL“ → „R L“, „A1“ → „A 1“
  if (/^R[A-Z]$|^[AV]\d$/.test(id)) return `${id[0]} ${id[1]}`;
  return id;
}

/** zugänglicher Name eines Bauteils, z. B. „Widerstand R1, 470 Ohm“ */
export function componentAriaLabel(c: Component): string {
  switch (c.kind) {
    case 'resistor':
      // Entladewiderstand RE: Kennung getrennt sprechen („R E“), nicht als Silbe „re“
      if (c.id === 'RE') return `Entladewiderstand R E, ${spoken(c.R, 'Ω')}`;
      // Ersatzwiderstände der gemischten Schaltung: „R23“ → „R 2 3“, „Rges“ → „R gesamt“
      if (c.id === 'Rges' || /^R\d{2,}$/.test(c.id)) {
        return `Ersatzwiderstand ${spokenId(c.id)}, ${spoken(c.R, 'Ω')}`;
      }
      return `Widerstand ${spokenId(c.id)}, ${spoken(c.R, 'Ω')}`;
    case 'vsource':
      if (c.ac) return `Funktionsgenerator ${c.id}, ${spoken(c.U, 'V')}`;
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
      return c.polarized
        ? `Superkondensator ${c.id}, ${spoken(c.C, 'F')}, gepolt`
        : `Kondensator ${c.id}, ${spoken(c.C, 'F')}`;
    case 'inductor':
      return `Spule ${c.id}, ${spoken(c.L, 'H')}`;
    case 'meter':
      return `${meterName(c.mode)} ${spokenId(c.id)}, ${METER_MODE[c.mode]}`;
    case 'transformer':
      return `Transformator ${c.id}, Primärwicklung ${c.N1} Windungen, Sekundärwicklung ${c.N2} Windungen`;
  }
}

/** Name des Messgeräts nach Betriebsart (wie im Gruppennamen des Schaltplans) */
function meterName(mode: MeterMode): string {
  if (mode === 'A_DC_mA' || mode === 'A_DC_10A') return 'Amperemeter';
  if (mode === 'V_DC') return 'Voltmeter';
  return 'Messgerät';
}

/** Kennbuchstabe eines Messgeräts nach Betriebsart */
export function meterLetter(mode: MeterMode): 'V' | 'A' | 'Ω' {
  if (mode === 'A_DC_mA' || mode === 'A_DC_10A') return 'A';
  if (mode === 'OHM') return 'Ω';
  return 'V';
}
