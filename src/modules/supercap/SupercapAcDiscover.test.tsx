import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeUPlot, installBrowserStubs, resetInstances } from '../../charts/test/uplotMock';
import { SupercapExperiments } from './SupercapExperiments';

vi.mock('uplot', () => ({ default: FakeUPlot }));

beforeEach(() => {
  resetInstances();
  installBrowserStubs();
});

const pick = (name: RegExp) => fireEvent.click(screen.getByRole('radio', { name }));
const meters = () => screen.getByRole('list', { name: 'Messgeräte' });
const table = () => screen.getByRole('table', { name: /Reihenschaltung|Parallelschaltung/ });
const slider = (name: string, value: string) =>
  fireEvent.change(screen.getByRole('slider', { name }), { target: { value } });

describe('Superkondensator – Wechselstrom', () => {
  it('Abb. 4: Messspitzen wählen, Werte übernehmen, X_C und C nur auf Wunsch', () => {
    render(<SupercapExperiments />);
    pick(/^Abb\. 4/);
    expect(
      screen.getByRole('heading', { name: 'Abb. 4: Kondensatoren in Reihe am Generator' }),
    ).toBeVisible();
    expect(meters()).toHaveTextContent(/1,901\sV/);
    fireEvent.click(screen.getByRole('button', { name: 'Messwert A–B übernehmen' }));
    pick(/^B–C/);
    expect(meters()).toHaveTextContent(/1,375\sV/);
    fireEvent.click(screen.getByRole('button', { name: 'Messwert B–C übernehmen' }));
    const rows = within(table()).getAllByRole('row');
    expect(rows[1]).toHaveTextContent(/U in V\s*1,901\s*1,375/);
    expect(rows[2]).toHaveTextContent(/1,90/);
    expect(rows[3]).toHaveTextContent(/selbst rechnen/);
    fireEvent.click(screen.getByRole('switch', { name: 'Rechnung zum Vergleich zeigen' }));
    expect(within(table()).getAllByRole('row')[3]).toHaveTextContent(/723/);
    expect(within(table()).getAllByRole('row')[4]).toHaveTextContent(/0,220/);
    // A–E ist die Generatorspannung, nicht in der Tabelle
    pick(/^A–E/);
    expect(screen.getByRole('button', { name: 'Messwert A–E übernehmen' })).toBeDisabled();
    // Frequenz ändern leert die Tabelle
    slider('Frequenz f', '7');
    expect(screen.getByRole('status')).toHaveTextContent(/Tabelle wurde geleert/);
    expect(within(table()).getAllByRole('row')[1]).not.toHaveTextContent(/1,901/);
  });

  it('Abb. 5: Ströme und realistischer Generator mit Hinweis zum Nachregeln', () => {
    render(<SupercapExperiments />);
    pick(/^Abb\. 5/);
    expect(meters()).toHaveTextContent(/Iges = 31,86\smA/);
    expect(meters()).toHaveTextContent(/I1 = 4,15\smA/);
    fireEvent.click(screen.getByRole('button', { name: 'Messwerte übernehmen' }));
    expect(within(table()).getAllByRole('row')[2]).toHaveTextContent(/4,15\s*8,86\s*18,85\s*31,86/);
    pick(/^Realistisch/);
    expect(screen.getByText('Generator nachregeln')).toBeVisible();
    slider('Spannung (Leerlauf)', '3.1');
    expect(screen.queryByText('Generator nachregeln')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Tabelle leeren' }));
    expect(within(table()).getAllByRole('row')[2]).not.toHaveTextContent(/4,15/);
  });

  it('Abb. 8: Cursor nach 2 ms zeigt die Kondensatorspannung, Tabelle alle halben Teile', () => {
    render(<SupercapExperiments />);
    pick(/^Abb\. 8/);
    expect(screen.getByRole('img', { name: /Oszilloskop: Rechteck 6,0\sV/ })).toBeInTheDocument();
    const cursor = screen.getByRole('list', { name: 'Cursor' });
    expect(cursor).toHaveTextContent(/t = 2,00\sms/);
    expect(cursor).toHaveTextContent(/uC = 5,1[34]\d\sV/);
    expect(cursor).toHaveTextContent(/u1 = 6,000\sV/);
    slider('Cursor t', '5');
    expect(cursor).toHaveTextContent(/uC = 5,9\d\d\sV/);
    expect(screen.getByRole('table', { name: /Oszilloskop/ }).querySelectorAll('tbody tr')).toHaveLength(21);
    pick(/^Sinus/);
    expect(screen.getByRole('img', { name: /Sinus/ })).toBeInTheDocument();
    slider('Widerstand R', '0');
    expect(screen.getAllByText('10 Ω').length).toBeGreaterThan(0);
  });

  it('Wechsel zurück zu Gleichstrom: Rechenmodell bleibt, Fokus auf der Auswahl', () => {
    render(<SupercapExperiments />);
    pick(/^Realistisch/);
    pick(/^Abb\. 4/);
    expect(screen.getByRole('radio', { name: 'Realistisch' })).toBeChecked();
    expect(screen.getByRole('radio', { name: /^Abb\. 4/ })).toHaveFocus();
    pick(/^Abb\. 2/);
    expect(screen.getByRole('heading', { name: 'Abb. 2: Entladen über Widerstand' })).toBeVisible();
    expect(screen.getByRole('radio', { name: 'Realistisch' })).toBeChecked();
    expect(screen.getByRole('radio', { name: /^Abb\. 2/ })).toHaveFocus();
  });
});
