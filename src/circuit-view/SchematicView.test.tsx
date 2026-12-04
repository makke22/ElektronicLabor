import { useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { solveDC } from '../engine';
import { SchematicView } from './SchematicView';
import { ohmScene, parallelScene, seriesScene } from './scene';
import { activeTickHandlers } from './flow/ticker';
import { ResistorSymbol, BatterySymbol, MeterSymbol, componentAriaLabel } from './symbols';

const series = seriesScene({ U: 9, R: [100, 220, 330, 470] });
const parallel = parallelScene({ U: 9, R: [100, 220, 470] });

describe('SchematicView – Darstellung und ARIA', () => {
  it('beschriftet Grafik und Bauteile mit Name und Wert (gesprochen)', () => {
    render(<SchematicView scene={series} />);
    expect(screen.getByRole('group', { name: 'Reihenschaltung mit 4 Widerständen' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Widerstand R4, 470 Ohm' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Widerstand R2, 220 Ohm' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Spannungsquelle U1, 9 Volt' })).toBeInTheDocument();
    // sichtbare Werte deutsch formatiert
    expect(screen.getByText('470 Ω')).toBeInTheDocument();
    expect(screen.getByText('R₄')).toBeInTheDocument();
  });

  it('blendet Bauteilwerte auf Wunsch aus (sichtbar und gesprochen)', () => {
    render(<SchematicView scene={ohmScene({ U: 12, R: 470 })} showValues={false} />);
    expect(screen.getByRole('img', { name: 'Widerstand R1' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Spannungsquelle U1' })).toBeInTheDocument();
    expect(screen.queryByText('470 Ω')).toBeNull();
    expect(screen.queryByText('12 V')).toBeNull();
  });

  it('zeigt ohne Lösung keine Zählpfeile', () => {
    render(<SchematicView scene={series} />);
    expect(screen.queryByRole('img', { name: /^Strom/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /^Spannung U/ })).not.toBeInTheDocument();
  });

  it('zeigt mit Lösung U₁…U₄ und I mit Formelzeichen und Wert', () => {
    render(<SchematicView scene={series} solution={solveDC(series.circuit)} />);
    expect(screen.getByRole('img', { name: 'Strom I: 8,04 Milliampere' })).toBeInTheDocument();
    expect(screen.getByText('I = 8,04 mA')).toBeInTheDocument();
    // U₄ = 470 Ω · 8,0357 mA = 3,777 V
    expect(
      screen.getByRole('img', { name: 'Spannung U₄ an R4: 3,78 Volt, Pfeil nach rechts' }),
    ).toBeInTheDocument();
    expect(screen.getByText('U₄ = 3,78 V')).toBeInTheDocument();
    expect(screen.getByText('U₁ = 804 mV')).toBeInTheDocument();
  });

  it('Parallelschaltung: Teilströme I₁…I₃ und Gesamtstrom I, Knotenpunkte', () => {
    const { container } = render(<SchematicView scene={parallel} solution={solveDC(parallel.circuit)} />);
    expect(screen.getByRole('img', { name: 'Strom I₁: 90 Milliampere' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Strom I₃: 19,1 Milliampere' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Strom I: 150 Milliampere' })).toBeInTheDocument();
    // 2 Abzweige oben + 2 unten
    expect(container.querySelectorAll('circle[r="4"]')).toHaveLength(4);
  });

  it('kann Spannungen oder Ströme einzeln ausblenden', () => {
    render(
      <SchematicView scene={series} solution={solveDC(series.circuit)} annotate={{ voltages: false }} />,
    );
    expect(screen.queryByRole('img', { name: /^Spannung U₁/ })).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: /^Strom I/ })).toBeInTheDocument();
  });

  it('nutzt eine viewBox und skaliert in den Container', () => {
    const { container } = render(<SchematicView scene={ohmScene({ U: 9, R: 470 })} />);
    const svg = container.querySelector('svg')!;
    expect(svg.getAttribute('viewBox')).toMatch(/^-?\d+ -?\d+ \d+ \d+$/);
    expect(svg.style.minWidth).toMatch(/px$/);
  });
});

describe('SchematicView – Auswahl', () => {
  function Harness({ spy }: { spy: (id: string) => void }) {
    const [sel, setSel] = useState<string | null>(null);
    return (
      <SchematicView
        scene={series}
        selectedId={sel}
        onSelect={(id) => {
          setSel(id);
          spy(id);
        }}
      />
    );
  }

  it('macht Bauteile zu Schaltflächen und wählt per Klick', () => {
    const spy = vi.fn();
    render(<Harness spy={spy} />);
    const r2 = screen.getByRole('button', { name: /^R₂ 220\sΩ: Widerstand R2, 220 Ohm$/ });
    expect(r2).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(r2);
    expect(spy).toHaveBeenCalledWith('R2');
    expect(r2).toHaveAttribute('aria-pressed', 'true');
  });

  it('wählt per Tab und Enter bzw. Leertaste', async () => {
    const user = userEvent.setup();
    const spy = vi.fn();
    render(<Harness spy={spy} />);
    await user.tab();
    expect(screen.getByRole('button', { name: /Spannungsquelle U1/ })).toHaveFocus();
    await user.tab();
    const r1 = screen.getByRole('button', { name: /Widerstand R1,/ });
    expect(r1).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(spy).toHaveBeenLastCalledWith('R1');
    expect(r1).toHaveAttribute('aria-pressed', 'true');
    await user.tab();
    await user.keyboard(' ');
    expect(spy).toHaveBeenLastCalledWith('R2');
  });

  it('ist ohne onSelect nicht fokussierbar', () => {
    render(<SchematicView scene={series} />);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });
});

describe('SchematicView – Stromfluss', () => {
  it('animiert mit einem gemeinsamen Loop und einem Pfad je Leiterzug', () => {
    const { container, unmount } = render(
      <SchematicView scene={parallel} solution={solveDC(parallel.circuit)} flow />,
    );
    const layer = container.querySelector('[data-flow="animated"]')!;
    expect(layer).toBeInTheDocument();
    // keine Einzelelemente pro Punkt: genau ein Pfad je stromführendem Zug/Bauteil
    const paths = layer.querySelectorAll('path');
    expect(paths.length).toBe(parallel.schematic.wires.length + 3);
    for (const p of paths) expect(p.getAttribute('stroke-dasharray')).toMatch(/^0 \d+$/);
    expect(activeTickHandlers()).toBe(1);
    unmount();
    expect(activeTickHandlers()).toBe(0);
  });

  it('zeigt bei reduzierter Bewegung statische Pfeile statt Animation', () => {
    const { container } = render(
      <MotionConfig reducedMotion="always">
        <SchematicView scene={parallel} solution={solveDC(parallel.circuit)} flow />
      </MotionConfig>,
    );
    expect(container.querySelector('[data-flow="animated"]')).not.toBeInTheDocument();
    const arrows = container.querySelector('[data-flow="static"]')!;
    expect(arrows).toBeInTheDocument();
    expect(arrows.querySelectorAll('path').length).toBeGreaterThan(0);
    expect(activeTickHandlers()).toBe(0);
  });

  it('bewegt bei I = 0 nichts', () => {
    const s = seriesScene({ U: 0, R: [100, 220] });
    const { container } = render(<SchematicView scene={s} solution={solveDC(s.circuit)} flow />);
    const layer = container.querySelector('[data-flow="animated"]');
    expect(layer?.querySelectorAll('path').length ?? 0).toBe(0);
    expect(activeTickHandlers()).toBe(0);
  });
});

describe('Symbole', () => {
  it('sind mit title ein beschriftetes Bild, sonst verborgen', () => {
    render(
      <svg>
        <ResistorSymbol title="Widerstand R1, 470 Ohm" />
        <BatterySymbol />
        <MeterSymbol letter="V" title="Voltmeter" rotation={90} />
      </svg>,
    );
    expect(screen.getByRole('img', { name: 'Widerstand R1, 470 Ohm' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Voltmeter' })).toHaveTextContent('V');
    expect(screen.getAllByRole('img')).toHaveLength(2);
  });

  it('componentAriaLabel nennt Art, Name und Wert', () => {
    expect(componentAriaLabel({ kind: 'resistor', id: 'R1', a: '1', b: '0', R: 4700 })).toBe(
      'Widerstand R1, 4,7 Kiloohm',
    );
    expect(componentAriaLabel({ kind: 'switch', id: 'S1', a: '1', b: '2', closed: false })).toBe(
      'Schalter S1, offen',
    );
    expect(componentAriaLabel({ kind: 'fuse', id: 'F1', a: '1', b: '2', Irated: 0.2 })).toBe(
      'Sicherung F1, Nennstrom 200 Milliampere',
    );
  });
});
