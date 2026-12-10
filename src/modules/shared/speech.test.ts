import { describe, expect, it } from 'vitest';
import { texToSpeech } from './speech';

describe('texToSpeech', () => {
  it('liest einfache Formeln vor', () => {
    expect(texToSpeech('U = R \\cdot I')).toBe('U gleich R mal I');
    expect(texToSpeech('I = \\dfrac{U}{R}')).toBe('I gleich U durch R');
    expect(texToSpeech('P = I^2 \\cdot R')).toBe('P gleich I hoch 2 mal R');
    expect(texToSpeech('U_\\text{max}')).toBe('U max');
    expect(texToSpeech('I_2')).toBe('I 2');
  });

  it('löst Einheiten und verschachtelte Brüche auf', () => {
    expect(texToSpeech('I = \\frac{9\\,\\mathrm{V}}{470\\,\\Omega} \\approx 19{,}1\\,\\mathrm{mA}')).toBe(
      'I gleich 9 V durch 470 Ω ungefähr gleich 19,1 mA',
    );
    expect(texToSpeech('U = \\sqrt{P \\cdot R}')).toBe('U gleich Wurzel aus P mal R');
  });

  it('liest Parallelzeichen, Auslassungspunkte, Gesamt und mehrstellige Indizes', () => {
    expect(texToSpeech('R_1 \\parallel R_2')).toBe('R 1 parallel zu R 2');
    expect(texToSpeech('\\frac{1}{R_1} + \\dots')).toBe('1 durch R 1 plus und so weiter');
    expect(texToSpeech('R_\\text{ges} = R_{12} + R_{34}')).toBe('R gesamt gleich R 1 2 plus R 3 4');
    expect(texToSpeech('U_{23} = R_{23} \\cdot I')).toBe('U 2 3 gleich R 2 3 mal I');
  });

  it('liest pi, µ, Schrägstrich und Wurzel im Nenner', () => {
    expect(texToSpeech('X_C = \\dfrac{1}{2\\pi f C}')).toBe('X C gleich 1 durch 2 pi f C');
    expect(texToSpeech('1\\,\\mu\\mathrm{F}')).toBe('1 µF');
    expect(texToSpeech('\\dfrac{1}{1/470 + 1/1000}')).toBe('1 durch 1 durch 470 plus 1 durch 1000');
    expect(texToSpeech('I = \\dfrac{U}{\\sqrt{R_M^2 + X_C^2}}')).toBe(
      'I gleich U durch Wurzel aus R M hoch 2 plus X C hoch 2',
    );
    expect(
      texToSpeech('I = \\dfrac{4\\,\\mathrm{V}}{\\sqrt{(1\\,\\mathrm{k\\Omega})^2 + (498\\,\\Omega)^2}}'),
    ).toBe('I gleich 4 V durch Wurzel aus (1 kΩ) hoch 2 plus (498 Ω) hoch 2');
  });

  it('Vergleiche und Minus', () => {
    expect(texToSpeech('N_2 < N_1')).toBe('N 2 kleiner als N 1');
    expect(texToSpeech('\\ddot{u} > 1')).toBe('ü größer als 1');
    expect(texToSpeech('P_\\text{V} = P_1 - P_2')).toBe('P V gleich P 1 minus P 2');
    expect(texToSpeech('U \\le 50')).toBe('U kleiner oder gleich 50');
  });
});

describe('texToSpeech – Schwingkreis', () => {
  it('Scheitelwert und Wurzel mit Zahl davor', () => {
    expect(texToSpeech('\\hat{i} = U_0 \\sqrt{C/L}')).toBe('i Dach gleich U 0 Wurzel aus C durch L');
    expect(texToSpeech('R = 2\\sqrt{L/C}')).toBe('R gleich 2 Wurzel aus L durch C');
    expect(texToSpeech('\\varphi')).toBe('phi');
    expect(texToSpeech('\\omega = 2\\pi f')).toBe('omega gleich 2 pi f');
  });
});
