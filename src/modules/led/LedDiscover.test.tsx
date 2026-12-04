import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeUPlot, installBrowserStubs, resetInstances } from '../../charts/test/uplotMock';
import { R_VALUES } from '../shared/rValues';
import { LedDiscover } from './LedDiscover';

vi.mock('uplot', () => ({ default: FakeUPlot }));

beforeEach(() => {
  resetInstances();
  installBrowserStubs();
});

const results = () => screen.getByRole('list', { name: 'Messwerte' });
const status = () => screen.getAllByRole('status').find((s) => s.textContent?.startsWith('Die LED'))!;
const setR = (ohm: number) =>
  fireEvent.change(screen.getByRole('slider', { name: 'Vorwiderstand R' }), {
    target: { value: String(R_VALUES.indexOf(ohm)) },
  });

describe('LED – Entdecken', () => {
  it('rote LED, 9 V, 390 Ω: etwa 18,5 mA, U_F ≈ 1,8 V, U_R ≈ 7,2 V', () => {
    render(<LedDiscover />);
    expect(results()).toHaveTextContent(/I = 18,5\smA/);
    expect(results()).toHaveTextContent(/UF = 1,8\sV/);
    expect(results()).toHaveTextContent(/UR = 7,2\sV/);
    expect(status()).toHaveTextContent('Die LED leuchtet hell.');
  });

  it('blau hat die größere Durchlassspannung und etwas weniger Strom', () => {
    render(<LedDiscover />);
    fireEvent.click(screen.getByRole('radio', { name: 'Blau' }));
    expect(results()).toHaveTextContent(/UF = 2,98\sV|UF = 2,99\sV|UF = 3\sV/);
    expect(results()).toHaveTextContent(/I = 15,\d\smA/);
  });

  it('umgedreht: kein Strom, Zustand wird angesagt; über 5 V Warnung zur Sperrspannung', () => {
    render(<LedDiscover />);
    fireEvent.click(screen.getByRole('switch', { name: /LED umdrehen/ }));
    expect(results()).toHaveTextContent(/I = 0\sA/);
    expect(status()).toHaveTextContent('Die LED sperrt');
    expect(screen.getByText('Sperrspannung überschritten')).toBeInTheDocument();
    fireEvent.change(screen.getByRole('slider', { name: 'Spannung U' }), { target: { value: '4.5' } });
    expect(screen.queryByText('Sperrspannung überschritten')).toBeNull();
  });

  it('zu kleiner Vorwiderstand: LED brennt durch und bleibt kaputt, bis du sie ersetzt', () => {
    render(<LedDiscover />);
    setR(100);
    expect(status()).toHaveTextContent('Die LED ist durchgebrannt.');
    expect(results()).toHaveTextContent(/I = 0\sA/);
    const replace = screen.getByRole('button', { name: 'LED ersetzen' });
    // Mit 100 Ω würde auch die neue LED durchbrennen
    expect(replace).toBeDisabled();
    expect(screen.getByText(/brennt auch eine neue LED durch/)).toBeInTheDocument();
    // größerer Widerstand: LED bleibt trotzdem kaputt
    setR(470);
    expect(status()).toHaveTextContent('Die LED ist durchgebrannt.');
    expect(replace).toBeEnabled();
    fireEvent.click(replace);
    expect(status()).toHaveTextContent('Die LED leuchtet');
    expect(results()).toHaveTextContent(/I = 15,\d\smA/);
    expect(screen.queryByRole('button', { name: 'LED ersetzen' })).toBeNull();
  });

  it('Schaltplan: LED als Bild mit Farbe, Anzeige des Zustands', () => {
    render(<LedDiscover />);
    const plan = screen.getByRole('group', { name: /^Stromkreis: Quelle mit 9 Volt/ });
    expect(within(plan).getByRole('img', { name: /Leuchtdiode D1, rot/ })).toBeInTheDocument();
    expect(within(plan).getByRole('img', { name: /^Spannung U F an D1/ })).toBeInTheDocument();
  });

  it('wenig Spannung: LED leuchtet nicht', () => {
    render(<LedDiscover />);
    fireEvent.change(screen.getByRole('slider', { name: 'Spannung U' }), { target: { value: '1.2' } });
    expect(status()).toHaveTextContent('Die LED leuchtet nicht.');
  });

  it('durchgebrannt: Badge zeigt U_LED statt U_F (keine Durchlassspannung)', () => {
    render(<LedDiscover />);
    setR(100);
    expect(results()).toHaveTextContent(/ULED = 9\sV/);
  });

  it('12 V, rot, 390 Ω: Vorwiderstand über 0,25 W → Warnung', () => {
    render(<LedDiscover />);
    fireEvent.change(screen.getByRole('slider', { name: 'Spannung U' }), { target: { value: '12' } });
    expect(screen.getByText('Vorwiderstand zu heiß')).toBeInTheDocument();
    expect(status()).toHaveTextContent('Achtung: Der Vorwiderstand wird zu heiß.');
  });
});
