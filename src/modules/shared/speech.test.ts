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
});
