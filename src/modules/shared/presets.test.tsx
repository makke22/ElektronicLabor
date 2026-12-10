import { act, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ModuleParamsContext, type ModuleParams } from './moduleParams';
import {
  choiceCodec,
  flagCodec,
  indexCodec,
  listArrayCodec,
  listCodec,
  numberCodec,
  PresetContext,
  usePreset,
  type PresetRegistry,
} from './presets';

describe('Codecs', () => {
  it('numberCodec: begrenzt, rundet aufs Raster, ohne Rundungsrauschen', () => {
    const c = numberCodec(0, 24, 0.1);
    expect(c.parse('9')).toBe(9);
    expect(c.parse('0.30000000000000004')).toBe(0.3);
    expect(c.parse('7.26')).toBe(7.3);
    expect(c.parse('99')).toBe(24);
    expect(c.parse('-3')).toBe(0);
    expect(c.parse('abc')).toBeUndefined();
    expect(c.parse('')).toBeUndefined();
    expect(c.format(0.1 + 0.2)).toBe('0.3');
    expect(numberCodec(0, 10).parse('3.14159')).toBe(3.14159);
  });

  it('indexCodec: nur ganze Zahlen im Bereich', () => {
    const c = indexCodec(3);
    expect(c.parse('2')).toBe(2);
    expect(c.parse('3')).toBeUndefined();
    expect(c.parse('1.5')).toBeUndefined();
    expect(c.parse('-1')).toBeUndefined();
  });

  it('listCodec: lesbarer Wert in der URL, Index im Zustand, tolerant bei Rundungsrauschen', () => {
    const values = [1e-6, 2.2e-6, 4.7e-6, 0.1 + 0.2];
    const c = listCodec(values);
    expect(c.format(1)).toBe('0.0000022');
    expect(c.parse('0.0000022')).toBe(1);
    expect(c.parse('4.7e-6')).toBe(2);
    expect(c.parse(c.format(3))).toBe(3);
    expect(c.parse('5')).toBeUndefined();
    expect(c.parse('')).toBeUndefined();
    expect(c.parse('x')).toBeUndefined();
  });

  it('listArrayCodec: Anzahl muss passen, jeder Wert muss in der Liste stehen', () => {
    const c = listArrayCodec([100, 220, 470], 2, 3);
    expect(c.format([0, 2])).toBe('100,470');
    expect(c.parse('100,470')).toEqual([0, 2]);
    expect(c.parse('100,220,470')).toEqual([0, 1, 2]);
    expect(c.parse('100')).toBeUndefined();
    expect(c.parse('100,220,470,100')).toBeUndefined();
    expect(c.parse('100,330')).toBeUndefined();
  });

  it('choiceCodec und flagCodec', () => {
    const c = choiceCodec(['a', 'b'] as const);
    expect(c.parse('b')).toBe('b');
    expect(c.parse('c')).toBeUndefined();
    expect(choiceCodec([250, 500]).parse('500')).toBe(500);
    expect(flagCodec.parse('1')).toBe(true);
    expect(flagCodec.parse('0')).toBe(false);
    expect(flagCodec.parse('ja')).toBeUndefined();
    expect(flagCodec.format(true)).toBe('1');
  });
});

const U = numberCodec(0, 24, 0.5);

function Probe({ k = 'u' }: { k?: string }) {
  const [u, setU] = usePreset(k, 9, U);
  return (
    <button type="button" onClick={() => setU(12)}>
      {u}
    </button>
  );
}

function renderProbe(params: ModuleParams, registry: PresetRegistry | null, show = true) {
  return render(
    <ModuleParamsContext.Provider value={{ params, setParams: () => {} }}>
      <PresetContext.Provider value={registry}>{show && <Probe />}</PresetContext.Provider>
    </ModuleParamsContext.Provider>,
  );
}

describe('usePreset', () => {
  it('Startwert aus der URL, aktueller Wert im Register, Abmelden beim Verlassen', () => {
    const registry: PresetRegistry = new Map();
    const { rerender } = renderProbe({ u: '4.5' }, registry);
    expect(screen.getByRole('button')).toHaveTextContent('4.5');
    expect(registry.get('u')).toBe('4.5');
    act(() => screen.getByRole('button').click());
    expect(registry.get('u')).toBe('12');
    rerender(
      <ModuleParamsContext.Provider value={{ params: {}, setParams: () => {} }}>
        <PresetContext.Provider value={registry} />
      </ModuleParamsContext.Provider>,
    );
    expect(registry.has('u')).toBe(false);
  });

  it('ungültiger URL-Wert → Grundwert; ohne Register (Tests, Vorschau) ganz normal', () => {
    renderProbe({ u: 'quatsch' }, null);
    expect(screen.getByRole('button')).toHaveTextContent('9');
  });
});
