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
});
