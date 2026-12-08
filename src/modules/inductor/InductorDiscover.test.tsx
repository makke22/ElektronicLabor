import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeUPlot, installBrowserStubs, resetInstances } from '../../charts/test/uplotMock';
import { InductorDiscover } from './InductorDiscover';

vi.mock('uplot', () => ({ default: FakeUPlot }));

beforeEach(() => {
  resetInstances();
  installBrowserStubs();
});
afterEach(() => vi.useRealTimers());

const values = () => screen.getByRole('list', { name: 'Werte zum Zeitpunkt t' });
const timeSlider = () => screen.getByRole('slider', { name: 'Zeit t' });
const setT = (k: number) => fireEvent.change(timeSlider(), { target: { value: String(k) } });
const status = () => screen.getAllByRole('status').find((e) => e.id === 'ind-status')!;
const table = () => screen.getByRole('table', { name: /Vielfachen der Zeitkonstante/ });

describe('Spule – Entdecken', () => {
  it('Start: stromlos, die ganze Spannung an der Spule, τ = L/R = 1 H / 100 Ω = 10 ms', () => {
    render(<InductorDiscover />);
    expect(values()).toHaveTextContent(/i = 0\sA/);
    expect(values()).toHaveTextContent(/uL = 12\sV/);
    expect(values()).toHaveTextContent(/τ = 10\sms/);
  });

  it('nach 1 τ etwa 63 % des Endstroms 120 mA, nach 5 τ über 99 %', () => {
    render(<InductorDiscover />);
    expect(table()).toHaveTextContent(/1\sτ = 10\sms75,8\smA/);
    expect(table()).toHaveTextContent(/5\sτ = 50\sms119\smA/);
    setT(80);
    expect(screen.getByText(/^Strom: .*des Endstroms/)).toHaveTextContent(/63\s%/);
  });

  it('Abschalten: Strom läuft weiter, Spannungsspitze −i · (R + R_E) wird angezeigt und angesagt', () => {
    render(<InductorDiscover />);
    setT(400);
    fireEvent.click(screen.getByRole('radio', { name: 'Aus' }));
    // 119,2 mA · (100 Ω + 1 kΩ) ≈ 131 V
    expect(values()).toHaveTextContent(/uL = -131\sV|uL = −131\sV/);
    expect(values()).toHaveTextContent(/i = 119\smA/);
    expect(values()).toHaveTextContent(/τ = 909\sµs/);
    expect(screen.getByText(/Spannungsspitze beim Abschalten/)).toHaveTextContent(/10,9-mal so groß wie U/);
    expect(status()).toHaveTextContent(
      /Schalter auf Aus gestellt\. Spannungsspitze an der Spule: minus 131 Volt/,
    );
  });

  it('größerer Entladewiderstand: höhere Spitze, schnellerer Abbau', () => {
    render(<InductorDiscover />);
    setT(400);
    fireEvent.click(screen.getByRole('radio', { name: /^10\skΩ/ }));
    fireEvent.click(screen.getByRole('radio', { name: 'Aus' }));
    expect(values()).toHaveTextContent(/uL = [-−]1,2\skV/);
    expect(values()).toHaveTextContent(/τ = 99\sµs/);
  });

  it('Wiedergabe mit Ansage am Ende, auch beim zweiten Mal; Spule stromlos', () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'performance', 'Date'] });
    render(<InductorDiscover />);
    fireEvent.click(screen.getByRole('button', { name: 'Abspielen' }));
    act(() => vi.advanceTimersByTime(5200));
    expect(status()).toHaveTextContent(/volle Strom/);
    fireEvent.click(screen.getByRole('button', { name: 'Nochmal abspielen' }));
    expect(status()).toHaveTextContent(/^$/);
    act(() => vi.advanceTimersByTime(5200));
    expect(status()).toHaveTextContent(/volle Strom/);
    fireEvent.click(screen.getByRole('button', { name: 'Spule stromlos' }));
    expect(values()).toHaveTextContent(/i = 0\sA/);
    expect(status()).toHaveTextContent('Spule stromlos');
  });

  it('Fokus auf dem Zeitregler hält an; valuetext nennt i', () => {
    render(<InductorDiscover />);
    fireEvent.click(screen.getByRole('button', { name: 'Abspielen' }));
    act(() => timeSlider().focus());
    expect(screen.getByRole('button', { name: /Abspielen/ })).toBeInTheDocument();
    setT(80);
    expect(timeSlider()).toHaveAttribute('aria-valuetext', expect.stringMatching(/tau, i 75,8 Milliampere$/));
  });

  it('Abschalten: Spannungspfeil an der Spule dreht sich um, der Name nennt die Richtung', () => {
    render(<InductorDiscover />);
    setT(400);
    expect(screen.getByRole('img', { name: /^Spannung u L an L1: .*Pfeil nach unten$/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: 'Aus' }));
    expect(
      screen.getByRole('img', { name: /^Spannung u L an L1: 131 Volt, Pfeil nach oben$/ }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Spannungspfeil an der Spule um/)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /^Entladewiderstand R E, 1 Kiloohm/ })).toBeInTheDocument();
  });

  it('Start: keine Rundungsreste im Schaltplan (u R und i sind 0)', () => {
    render(<InductorDiscover />);
    expect(screen.getByRole('img', { name: /^Spannung u R an R1: 0 Volt/ })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /^Strom i: 0 Ampere/ })).toBeInTheDocument();
  });

  it('L ändern macht die Spule stromlos und sagt das einmal an', () => {
    render(<InductorDiscover />);
    setT(400);
    const l = screen.getByRole('slider', { name: 'Induktivität L' });
    fireEvent.change(l, { target: { value: '5' } });
    expect(values()).toHaveTextContent(/i = 0\sA/);
    expect(status()).toHaveTextContent('Neue Spule eingesetzt: Die Spule ist stromlos.');
  });

  it('Aus bei stromloser Spule: keine Spannungsspitze', () => {
    render(<InductorDiscover />);
    fireEvent.click(screen.getByRole('radio', { name: 'Aus' }));
    expect(status()).toHaveTextContent('Es fließt kein Strom, deshalb gibt es keine Spannungsspitze.');
  });

  it('reduzierte Bewegung (bzw. Kontrastdesign): Umschalten startet nicht von selbst', () => {
    const mm = window.matchMedia;
    window.matchMedia = ((q: string) => ({
      ...mm(q),
      matches: /forced-colors|reduced-motion/.test(q),
    })) as typeof window.matchMedia;
    render(<InductorDiscover />);
    setT(400);
    fireEvent.click(screen.getByRole('radio', { name: 'Aus' }));
    expect(screen.getByRole('button', { name: 'Abspielen' })).toBeInTheDocument();
    expect(timeSlider()).toHaveValue('0');
  });
});
