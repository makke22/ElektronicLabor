import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeUPlot, installBrowserStubs, resetInstances } from '../../charts/test/uplotMock';
import { CapacitorDiscover } from './CapacitorDiscover';

vi.mock('uplot', () => ({ default: FakeUPlot }));

beforeEach(() => {
  resetInstances();
  installBrowserStubs();
});
afterEach(() => vi.useRealTimers());

const values = () => screen.getByRole('list', { name: 'Werte zum Zeitpunkt t' });
const timeSlider = () => screen.getByRole('slider', { name: 'Zeit t' });
const setT = (k: number) => fireEvent.change(timeSlider(), { target: { value: String(k) } });
const status = () => screen.getAllByRole('status').find((e) => e.id === 'cap-status')!;
const table = () => screen.getByRole('table', { name: /Vielfachen der Zeitkonstante/ });

describe('Kondensator – Entdecken', () => {
  it('Start: leer, τ = R·C = 10 kΩ · 100 µF = 1 s', () => {
    render(<CapacitorDiscover />);
    expect(values()).toHaveTextContent(/uC = 0\sV/);
    expect(values()).toHaveTextContent(/τ = 1\ss/);
    // Ladestrom am Anfang: U/R = 900 µA
    expect(values()).toHaveTextContent(/i = 900\sµA/);
  });

  it('nach 1 τ etwa 63 %, nach 5 τ über 99 % (Tabelle und Zeitregler)', () => {
    render(<CapacitorDiscover />);
    expect(table()).toHaveTextContent(/1\sτ = 1\ss5,69\sV/);
    expect(table()).toHaveTextContent(/5\sτ = 5\ss8,94\sV/);
    setT(80);
    expect(values()).toHaveTextContent(/uC = 5,69\sV/);
    expect(screen.getByText(/Ladezustand/)).toHaveTextContent(/63\s%/);
    setT(400);
    expect(screen.getByText(/Ladezustand/)).toHaveTextContent(/99\s%/);
  });

  it('Umschalten auf Entladen startet bei der aktuellen Spannung, Strom ist negativ', () => {
    render(<CapacitorDiscover />);
    setT(400);
    fireEvent.click(screen.getByRole('radio', { name: 'Entladen' }));
    expect(values()).toHaveTextContent(/uC = 8,94\sV/);
    expect(values()).toHaveTextContent(/i = −894\sµA|i = -894\sµA/);
    expect(status()).toHaveTextContent('Schalter auf Entladen gestellt.');
    expect(screen.getByRole('button', { name: 'Anhalten' })).toBeInTheDocument();
  });

  it('Wiedergabe: 1 τ pro Sekunde, am Ende Ansage', () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'performance', 'Date'] });
    render(<CapacitorDiscover />);
    fireEvent.click(screen.getByRole('button', { name: 'Abspielen' }));
    act(() => vi.advanceTimersByTime(1000));
    expect(Number((timeSlider() as HTMLInputElement).value)).toBeGreaterThanOrEqual(76);
    act(() => vi.advanceTimersByTime(5000));
    expect(status()).toHaveTextContent(/praktisch voll/);
    expect(screen.getByRole('button', { name: 'Nochmal abspielen' })).toBeInTheDocument();
  });

  it('parallel: Kapazitäten addieren sich; Reihe: kleiner als die kleinste', () => {
    render(<CapacitorDiscover />);
    fireEvent.click(screen.getByRole('radio', { name: 'Zwei Kondensatoren parallel' }));
    expect(values()).toHaveTextContent(/Cges = 200\sµF/);
    expect(values()).toHaveTextContent(/τ = 2\ss/);
    fireEvent.click(screen.getByRole('radio', { name: 'Zwei Kondensatoren in Reihe' }));
    expect(values()).toHaveTextContent(/Cges = 50\sµF/);
    setT(400);
    expect(screen.getByText(/Spannungen in Reihe/)).toHaveTextContent(/UC1 = 4,47\sV, UC2 = 4,47\sV/);
  });

  it('Kondensator leeren setzt auf 0 V zurück', () => {
    render(<CapacitorDiscover />);
    setT(400);
    fireEvent.click(screen.getByRole('radio', { name: 'Entladen' }));
    fireEvent.click(screen.getByRole('button', { name: 'Kondensator leeren' }));
    expect(values()).toHaveTextContent(/uC = 0\sV/);
  });
});
