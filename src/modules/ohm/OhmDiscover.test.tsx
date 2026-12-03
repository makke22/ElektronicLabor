import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeUPlot, installBrowserStubs, instances, resetInstances } from '../../charts/test/uplotMock';
import { OhmDiscover } from './OhmDiscover';
import { R_VALUES } from '../shared/rValues';

vi.mock('uplot', () => ({ default: FakeUPlot }));

beforeEach(() => {
  resetInstances();
  installBrowserStubs();
});

const currentBadge = () => screen.getByText('Strom').parentElement!;

describe('Ohm – Entdecken', () => {
  it('rechnet mit der Engine: 9 V an 470 Ω → 19,1 mA und 172 mW', () => {
    render(<OhmDiscover />);
    expect(currentBadge()).toHaveTextContent('I = 19,1 mA');
    expect(screen.getByText('Leistung').parentElement).toHaveTextContent('P = 172 mW');
  });

  it('Regler ändern → I-Anzeige ändert sich; nur R ändert die Diagrammdaten', () => {
    render(<OhmDiscover />);
    const chart = instances[0]!;
    const before = chart.setDataCalls;
    const diamond = () => screen.getByTestId('chart-marker').getAttribute('transform');
    const at9 = diamond();
    const u = screen.getByRole('slider', { name: 'Spannung U' });
    fireEvent.change(u, { target: { value: '4.5' } });
    expect(currentBadge()).toHaveTextContent('I = 9,57 mA');
    // U verschiebt nur die Raute (Frame-Budget): keine neuen Daten, kein Neuzeichnen der Achsen
    expect(chart.setDataCalls).toBe(before);
    expect(diamond()).not.toBe(at9);
    const r = screen.getByRole('slider', { name: 'Widerstand R' });
    fireEvent.change(r, { target: { value: String(R_VALUES.indexOf(1000)) } });
    expect(r).toHaveAttribute('aria-valuetext', '1 Kiloohm');
    expect(currentBadge()).toHaveTextContent('I = 4,5 mA');
    expect(instances).toHaveLength(1);
    expect(chart.setDataCalls).toBeGreaterThan(before);
  });

  it('der R-Regler rastet auf E12-Werte von 10 Ω bis 10 kΩ', () => {
    expect(R_VALUES[0]).toBe(10);
    expect(R_VALUES.at(-1)).toBe(10_000);
    expect(R_VALUES).toHaveLength(37);
    expect(R_VALUES).toContain(4700);
  });

  it('setzt höchstens 12 Messpunkte und löscht sie wieder', () => {
    render(<OhmDiscover />);
    const add = screen.getByRole('button', { name: 'Messpunkt setzen' });
    const clear = screen.getByRole('button', { name: 'Messpunkte löschen' });
    expect(clear).toBeDisabled();
    fireEvent.click(add);
    expect(screen.getByText(/^Messpunkt 1 gesetzt/)).toHaveTextContent(
      'Messpunkt 1 gesetzt: U = 9 V, I = 19,1 mA.',
    );
    for (let k = 0; k < 11; k++) fireEvent.click(add);
    expect(add).toBeDisabled();
    expect(screen.getByText(/12 von 12 Messpunkten/)).toBeInTheDocument();
    fireEvent.click(clear);
    expect(screen.getByText(/^0 von 12 Messpunkten/)).toBeInTheDocument();
  });

  it('warnt, wenn der Widerstand mehr als 0,25 W umsetzt', () => {
    render(<OhmDiscover />);
    expect(screen.queryByText('Zu viel Leistung')).toBeNull();
    fireEvent.change(screen.getByRole('slider', { name: 'Spannung U' }), { target: { value: '24' } });
    expect(screen.getByText('Zu viel Leistung')).toBeInTheDocument();
  });

  it('meldet die Überlast einmal über eine Live-Region, nicht bei jedem Reglerschritt', () => {
    render(<OhmDiscover />);
    const live = screen
      .getAllByRole('status')
      .find((el) => el.textContent === '' && el.closest('section[aria-labelledby="ohm-circuit-title"]'))!;
    expect(live).toBeDefined();
    const u = screen.getByRole('slider', { name: 'Spannung U' });
    fireEvent.change(u, { target: { value: '20' } });
    const text = live.textContent;
    expect(text).toMatch(/^Achtung: zu viel Leistung/);
    fireEvent.change(u, { target: { value: '24' } });
    // gleicher Text → keine neue Ansage
    expect(live.textContent).toBe(text);
    fireEvent.change(u, { target: { value: '5' } });
    expect(live.textContent).toBe('');
  });
});
