/**
 * Physikalische Größen mit fester Farbe (Spannung Blau, Strom Rot/Orange, Widerstand Grau, Leistung Gelb).
 * Kapazität und Zeit haben keine eigene Physikfarbe und erscheinen neutral.
 */
export type Quantity = 'voltage' | 'current' | 'resistance' | 'power' | 'capacitance' | 'time';

export interface QuantityInfo {
  /** Formelzeichen nach CEI EN 60027 */
  symbol: string;
  name: string;
  unit: string;
  unitName: string;
}

export const QUANTITIES: Readonly<Record<Quantity, QuantityInfo>> = {
  voltage: { symbol: 'U', name: 'Spannung', unit: 'V', unitName: 'Volt' },
  current: { symbol: 'I', name: 'Strom', unit: 'A', unitName: 'Ampere' },
  resistance: { symbol: 'R', name: 'Widerstand', unit: 'Ω', unitName: 'Ohm' },
  power: { symbol: 'P', name: 'Leistung', unit: 'W', unitName: 'Watt' },
  capacitance: { symbol: 'C', name: 'Kapazität', unit: 'F', unitName: 'Farad' },
  time: { symbol: 't', name: 'Zeit', unit: 's', unitName: 'Sekunde' },
};

export const QUANTITY_ORDER: readonly Quantity[] = ['voltage', 'current', 'resistance', 'power'];
