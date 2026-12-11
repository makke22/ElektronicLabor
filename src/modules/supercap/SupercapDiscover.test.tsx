import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeUPlot, installBrowserStubs, resetInstances } from '../../charts/test/uplotMock';
import { SupercapDiscover } from './SupercapDiscover';

vi.mock('uplot', () => ({ default: FakeUPlot }));

beforeEach(() => {
  resetInstances();
  installBrowserStubs();
});
afterEach(() => vi.useRealTimers());

const meters = () => screen.getByRole('list', { name: 'Messgeräte' });
const power = () => screen.getByRole('switch', { name: /Netzgerät ein|Schalter S geschlossen/ });
const skip = () => fireEvent.click(screen.getByRole('button', { name: '10 min überspringen' }));
const table = () => screen.getByRole('table', { name: /Ablesung|Leuchtdauer/ });
const pick = (name: RegExp) => fireEvent.click(screen.getByRole('radio', { name }));
/** Regler setzen und loslassen (der Versuch übernimmt den Wert beim Loslassen) */
const setSlider = (name: string, value: string) => {
  const s = screen.getByRole('slider', { name });
  fireEvent.change(s, { target: { value } });
  fireEvent.focusOut(s);
};

describe('Superkondensator – Entdecken', () => {
  it('Stufe 1: Laden über 22 Ω, nach 10 min 0,597 V und 86,5 mA, Tabelle alle 2 min', () => {
    render(<SupercapDiscover />);
    expect(meters()).toHaveTextContent(/UC = 0,000\sV/);
    fireEvent.click(power());
    expect(meters()).toHaveTextContent(/I = 113,6\smA/);
    skip();
    expect(meters()).toHaveTextContent(/Stoppuhr = 10:00/);
    expect(meters()).toHaveTextContent(/UC = 0,597\sV/);
    expect(meters()).toHaveTextContent(/I = 86,5\smA/);
    const rows = within(table()).getAllByRole('row');
    expect(rows).toHaveLength(7);
    expect(rows[2]).toHaveTextContent(/2\s*0,133\s*107,6/);
    expect(rows[6]).toHaveTextContent(/10\s*0,597\s*86,5/);
  });

  it('Stufe 2B: Entladen ab 2,5 V, Summe mit den Werten aus Stufe 1 ergibt 2,50 V', () => {
    render(<SupercapDiscover />);
    fireEvent.click(power());
    skip();
    pick(/^Abb\. 2/);
    expect(meters()).toHaveTextContent(/UC = 2,500\sV/);
    fireEvent.click(power());
    skip();
    expect(meters()).toHaveTextContent(/UC = 1,903\sV/);
    const rows = within(table()).getAllByRole('row');
    expect(rows[6]).toHaveTextContent(/10\s*1,903\s*86,5\s*0,597\s*2,50/);
  });

  it('Stufe 2A: LED über 33 Ω leuchtet mit etwa 7,6 mA, nach 70 min nur noch schwach', () => {
    render(<SupercapDiscover />);
    pick(/^Abb\. 3/);
    fireEvent.click(power());
    expect(meters()).toHaveTextContent(/I = 7,[56]\smA/);
    expect(screen.getByText('LED leuchtet gut sichtbar')).toBeInTheDocument();
    // auch im Schaltplan leuchtet die LED (Füllung in der Lichtfarbe)
    const glow = () => document.querySelector<SVGPathElement>('svg path[class*="ledGlow"]');
    expect(glow()).not.toBeNull();
    for (let j = 0; j < 7; j++) skip();
    expect(screen.getByText(/LED leuchtet schwach/)).toBeInTheDocument();
    expect(glow()).not.toBeNull();
  });

  it('Stufe 2A: Schalter offen → LED im Schaltplan aus', () => {
    render(<SupercapDiscover />);
    pick(/^Abb\. 3/);
    expect(screen.getByText('LED aus')).toBeInTheDocument();
    expect(document.querySelector('svg path[class*="ledGlow"]')).toBeNull();
  });

  it('Stufe 3b: in Reihe nach 5 min 0,597 V gesamt, je Supercap etwa 0,298 V', () => {
    render(<SupercapDiscover />);
    pick(/^Abb\. 7/);
    fireEvent.click(power());
    skip();
    const rows = within(table()).getAllByRole('row');
    expect(rows[2]).toHaveTextContent(/5\s*0,597\s*0,29[89]\s*0,29[89]/);
  });

  it('Netzgerät 3 V: Warnung über 2,5 V, über 2,7 V beschädigt und gesperrt', () => {
    render(<SupercapDiscover />);
    setSlider('Netzgerät U', '3');
    fireEvent.click(power());
    for (let j = 0; j < 7; j++) skip();
    expect(screen.getByText('Nennspannung überschritten')).toBeInTheDocument();
    for (let j = 0; j < 3; j++) skip();
    expect(screen.getByRole('alert')).toHaveTextContent('Supercap beschädigt');
    expect(screen.getByRole('button', { name: '10 min überspringen' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Zurücksetzen' }));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('Kurzschluss: Entladen ohne Widerstand zeigt etwa 71 A und den Merksatz', () => {
    render(<SupercapDiscover />);
    pick(/^Abb\. 2/);
    setSlider('Entladewiderstand', '0');
    fireEvent.click(power());
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Kurzschluss');
    expect(alert).toHaveTextContent(/71\sA/);
    expect(alert).toHaveTextContent('Darum immer einen Vorwiderstand ≥ 22 Ω verwenden.');
    expect(power()).toHaveAttribute('aria-checked', 'false');
  });

  it('Laden ohne Vorwiderstand: Strombegrenzung 0,3 A', () => {
    render(<SupercapDiscover />);
    setSlider('Vorwiderstand', '0');
    fireEvent.click(power());
    expect(screen.getByText('Strombegrenzung aktiv')).toBeInTheDocument();
    expect(meters()).toHaveTextContent(/I = 300,0\smA/);
  });

  it('falsch gepolt: Fehler beim Einschalten', () => {
    render(<SupercapDiscover />);
    fireEvent.click(screen.getByRole('switch', { name: 'Supercap C₁ falsch herum' }));
    fireEvent.click(power());
    expect(screen.getByRole('alert')).toHaveTextContent('Supercap falsch herum angeschlossen');
  });

  it('Entladestation: vorgeladener Supercap wird bis 0,05 V entladen', () => {
    render(<SupercapDiscover />);
    pick(/^Voll \(2,5 V\)/);
    expect(screen.getByText('Supercap entladen?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Entladestation' }));
    for (let j = 0; j < 8; j++) skip();
    expect(screen.queryByText('Supercap entladen?')).toBeNull();
    const u = Number(/UC = (\d,\d+)/.exec(meters().textContent ?? '')![1]!.replace(',', '.'));
    expect(u).toBeLessThanOrEqual(0.05);
  });

  it('Zeitraffer: ×60 lässt in 1 s eine Minute vergehen', () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'performance', 'Date'] });
    render(<SupercapDiscover />);
    pick(/^×60:/);
    fireEvent.click(power());
    act(() => vi.advanceTimersByTime(1000));
    expect(meters()).toHaveTextContent(/Stoppuhr = 1:0\d/);
  });

  it('Fehler beim Einschalten: keine Ansage „eingeschaltet“, Stoppuhr läuft nicht', () => {
    render(<SupercapDiscover />);
    fireEvent.click(screen.getByRole('switch', { name: 'Supercap C₁ falsch herum' }));
    fireEvent.click(power());
    const status = screen.getAllByRole('status').find((e) => e.id === 'sc-status')!;
    expect(status).not.toHaveTextContent('eingeschaltet');
    expect(power()).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument();
  });

  it('beschädigt: Fokus wandert vom gesperrten Knopf auf „Zurücksetzen“', () => {
    render(<SupercapDiscover />);
    setSlider('Netzgerät U', '3');
    fireEvent.click(power());
    const skipBtn = screen.getByRole('button', { name: '10 min überspringen' });
    skipBtn.focus();
    for (let j = 0; j < 10; j++) fireEvent.click(skipBtn);
    expect(screen.getByRole('alert')).toHaveTextContent('Supercap beschädigt');
    expect(screen.getByRole('button', { name: 'Zurücksetzen' })).toHaveFocus();
  });

  it('Regler: mehrere Schritte ohne Zeitablauf häufen keine Abschnitte an', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    render(<SupercapDiscover />);
    const slider = screen.getByRole('slider', { name: 'Netzgerät U' });
    for (const v of ['2', '2.1', '2.2', '2.3']) fireEvent.change(slider, { target: { value: v } });
    act(() => vi.advanceTimersByTime(300));
    fireEvent.click(power());
    // 2,3 V über 22 Ω: I₀ = 104,5 mA
    expect(meters()).toHaveTextContent(/I = 104,5\smA/);
  });
});
