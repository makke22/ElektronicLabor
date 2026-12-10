import { cleanup, render } from '@testing-library/react';
import type { ComponentType } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeUPlot, installBrowserStubs, resetInstances } from '../charts/test/uplotMock';
import Breadboard from './breadboard';
import Capacitor from './capacitor';
import Inductor from './inductor';
import Led from './led';
import Meter from './meter';
import Mixed from './mixed';
import Ohm from './ohm';
import Parallel from './parallel';
import Resonance from './resonance';
import Series from './series';
import { ModuleParamsContext } from './shared/moduleParams';
import { PresetContext, type PresetRegistry } from './shared/presets';
import { RESERVED_PARAMS } from './shared/shareLink';
import Supercap from './supercap';
import Transformer from './transformer';
import type { ModuleProps } from './types';

vi.mock('uplot', () => ({ default: FakeUPlot }));

beforeEach(() => {
  resetInstances();
  installBrowserStubs();
});

const MODULES: [string, ComponentType<ModuleProps>][] = [
  ['ohm', Ohm],
  ['series', Series],
  ['parallel', Parallel],
  ['mixed', Mixed],
  ['meter', Meter],
  ['breadboard', Breadboard],
  ['led', Led],
  ['capacitor', Capacitor],
  ['supercap', Supercap],
  ['inductor', Inductor],
  ['transformer', Transformer],
  ['resonance', Resonance],
];

function snapshot(Module: ComponentType<ModuleProps>, params: Record<string, string>) {
  const registry: PresetRegistry = new Map();
  render(
    <ModuleParamsContext.Provider value={{ params, setParams: () => {} }}>
      <PresetContext.Provider value={registry}>
        <Module view="discover" />
      </PresetContext.Provider>
    </ModuleParamsContext.Provider>,
  );
  const out = Object.fromEntries(registry);
  cleanup();
  return out;
}

describe('Versuch teilen: jedes Modul liest seinen eigenen Link wieder ein', () => {
  it.each(MODULES)('%s', (_id, Module) => {
    const shared = snapshot(Module, {});
    expect(Object.keys(shared).length).toBeGreaterThan(0);
    for (const key of Object.keys(shared)) expect(RESERVED_PARAMS).not.toContain(key);
    expect(snapshot(Module, shared)).toEqual(shared);
  });

  it('Werte aus dem Link kommen an (Ohm: 12 V an 1 kΩ)', () => {
    const shared = snapshot(Ohm, { u: '12', r: '1000' });
    expect(shared).toEqual({ u: '12', r: '1000' });
  });

  it('Werte aus dem Link kommen an (Schwingkreis: Resonanzversuch, Parallelkreis)', () => {
    const shared = snapshot(Resonance, { versuch: 'resonance', kreis: 'parallel', rp: '2200' });
    expect(shared).toMatchObject({ versuch: 'resonance', kreis: 'parallel', rp: '2200' });
  });
});
