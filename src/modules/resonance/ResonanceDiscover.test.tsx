import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeUPlot, installBrowserStubs, resetInstances } from '../../charts/test/uplotMock';
import { ResonanceDiscover } from './ResonanceDiscover';

vi.mock('uplot', () => ({ default: FakeUPlot }));

beforeEach(() => {
  resetInstances();
  installBrowserStubs();
});
afterEach(() => vi.useRealTimers());

const energy = () => screen.getByRole('list', { name: 'Energie' });
const status = () => document.getElementById('rs-status')?.textContent ?? '';

describe('Schwingkreis – freie Schwingung', () => {
  it('Start: 1 H, 10 µF → f₀ = 50,3 Hz, alle Energie im Kondensator', () => {
    render(<ResonanceDiscover />);
    expect(screen.getByRole('list', { name: 'Kennwerte' })).toHaveTextContent(/f0 = 50,3\sHz/);
    expect(energy()).toHaveTextContent(/500\sµJ · 100\s%/);
    expect(screen.getByText(/^ungedämpft \(ohne Widerstand\)/)).toBeInTheDocument();
  });

  it('Schalter auf Schwingen meldet die Entladung; Zeitregler nach T/4 → Energie in der Spule', () => {
    render(<ResonanceDiscover />);
    fireEvent.click(screen.getByRole('radio', { name: 'Schwingen' }));
    expect(status()).toMatch(/entlädt sich über die Spule/);
    const t = screen.getByRole('slider', { name: /Zeit t/ });
    fireEvent.keyDown(t, { key: 'PageUp' });
    const rows = within(energy()).getAllByRole('listitem');
    expect(rows[1]).toHaveTextContent(/100\s%/);
    expect(rows[0]).toHaveTextContent(/ 0\s%/);
  });

  it('Schwingen startet die Wiedergabe, Anhalten meldet den Zeitpunkt', () => {
    vi.useFakeTimers();
    render(<ResonanceDiscover />);
    fireEvent.click(screen.getByRole('radio', { name: 'Schwingen' }));
    act(() => vi.advanceTimersByTime(500));
    fireEvent.click(screen.getByRole('button', { name: /Anhalten/ }));
    expect(status()).toMatch(/^Angehalten bei/);
  });

  it('R = 1 kΩ liegt über 2√(L/C) → Kriechfall', () => {
    render(<ResonanceDiscover />);
    const r = screen.getByRole('slider', { name: /Widerstand R/ });
    fireEvent.change(r, { target: { value: '7' } });
    expect(screen.getByText(/^Kriechfall/)).toBeInTheDocument();
  });
});

describe('Schwingkreis – Resonanz', () => {
  const values = () => screen.getByRole('list', { name: 'Werte bei der eingestellten Frequenz' });

  it('Reihe bei f₀: I = 1 V / 50 Ω = 20 mA, U_C = U_L = 6,32 V', () => {
    render(<ResonanceDiscover />);
    fireEvent.click(screen.getByRole('radio', { name: 'Resonanz' }));
    expect(values()).toHaveTextContent(/I = 20(,0)?\smA/);
    expect(values()).toHaveTextContent(/UL = 6,32\sV/);
    expect(values()).toHaveTextContent(/UC = 6,32\sV/);
    expect(screen.getByRole('list', { name: 'Kennwerte' })).toHaveTextContent(/Q = 6,32/);
  });

  it('Reihe neben f₀: Strom sinkt', () => {
    render(<ResonanceDiscover />);
    fireEvent.click(screen.getByRole('radio', { name: 'Resonanz' }));
    fireEvent.change(screen.getByRole('slider', { name: /Frequenz f/ }), { target: { value: '0' } });
    expect(values()).toHaveTextContent(/f = 10,1\sHz/);
    expect(values()).not.toHaveTextContent(/I = 20/);
  });

  it('Parallel bei f₀ ohne R: Generatorstrom fast null, Up fast 1 V', () => {
    render(<ResonanceDiscover />);
    fireEvent.click(screen.getByRole('radio', { name: 'Resonanz' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Parallel' }));
    expect(screen.getByRole('heading', { name: 'Parallelschwingkreis' })).toBeInTheDocument();
    expect(values()).toHaveTextContent(/I = 0\sA/);
    expect(values()).toHaveTextContent(/Up = 1\sV/);
    // R_p = 1 kΩ: bei f₀ wirkt der Kreis wie 1 kΩ → I = 1 V / 2050 Ω
    fireEvent.change(screen.getByRole('slider', { name: /Parallelwiderstand/ }), { target: { value: '4' } });
    expect(values()).toHaveTextContent(/I = 488\sµA/);
  });
});
