import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeUPlot, installBrowserStubs, resetInstances } from '../../charts/test/uplotMock';
import { SeriesDiscover } from './SeriesDiscover';

vi.mock('uplot', () => ({ default: FakeUPlot }));

beforeEach(() => {
  resetInstances();
  installBrowserStubs();
});

const meter = () => screen.getByRole('img', { name: /^Amperemeter:/ });
const gap = (name: string) => screen.getByRole('textbox', { name: `${name} in Milliampere` });

describe('Reihenschaltung – Entdecken', () => {
  it('startet mit dem Arbeitsblatt: 9 V, 100/220/330/470 Ω, Amperemeter bei I zeigt 7.96 mA', () => {
    render(<SeriesDiscover />);
    expect(meter()).toHaveAccessibleName('Amperemeter: 7,96 Milliampere');
    expect(screen.getByText(/Bereich 20 mA/)).toBeInTheDocument();
    for (const g of ['I', 'I 2', 'I 3', 'I 4']) expect(gap(g)).toBeInTheDocument();
    // Maschenregel: Summe der Teilspannungen
    expect(screen.getByText(/U₁/, { selector: 'span' }).closest('p')).toHaveTextContent('= 9 V');
  });

  it('Messstelle wählen: per Auswahl und durch Antippen eines Widerstands', () => {
    render(<SeriesDiscover />);
    fireEvent.click(screen.getByRole('radio', { name: 'Ohne' }));
    expect(meter()).toHaveAccessibleName('Amperemeter: nicht eingesetzt');
    fireEvent.click(screen.getByRole('radio', { name: 'I₃' }));
    expect(meter()).toHaveAccessibleName('Amperemeter: 7,96 Milliampere');
    expect(screen.getByText(/an Messstelle I 3 eingesetzt, vor R 3/)).toBeInTheDocument();
  });

  it('prüft die Messwerte und erklärt, warum das Messgerät etwas weniger zeigt', () => {
    render(<SeriesDiscover />);
    for (const g of ['I', 'I 2', 'I 3', 'I 4']) fireEvent.change(gap(g), { target: { value: '7,96' } });
    fireEvent.click(screen.getByRole('button', { name: 'Prüfen' }));
    const callout = screen.getByText('Überall derselbe Strom').closest('[role]')!;
    expect(callout).toHaveTextContent('nur einen Weg');
    // 8,04 mA gerechnet, Shunt im 20-mA-Bereich 10 Ω
    expect(callout).toHaveTextContent('8,04 mA');
    expect(callout).toHaveTextContent('10 Ω');
  });

  it('der gerechnete Wert gilt als „fast“ (gemessen wird, nicht gerechnet), falsche Werte als falsch', () => {
    render(<SeriesDiscover />);
    fireEvent.change(gap('I'), { target: { value: '8,04' } });
    fireEvent.change(gap('I 2'), { target: { value: '5' } });
    fireEvent.change(gap('I 3'), { target: { value: '7,96 mA' } });
    fireEvent.click(screen.getByRole('button', { name: 'Prüfen' }));
    expect(gap('I')).toHaveAccessibleDescription(/Trag genau ab, was das Messgerät zeigt/);
    expect(gap('I 3')).not.toHaveAttribute('aria-invalid');
    expect(gap('I 2')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByText('Überall derselbe Strom')).toBeNull();
  });

  it('mehr Widerstände → weitere Messstelle, kleinerer Strom', () => {
    render(<SeriesDiscover />);
    const count = screen.getByRole('group', { name: 'Anzahl Widerstände' });
    fireEvent.click(within(count).getByRole('button', { name: 'Anzahl Widerstände erhöhen' }));
    expect(gap('I 5')).toBeInTheDocument();
    // 9 V / (1120 + 680 + 10) Ω = 4,97 mA
    expect(meter()).toHaveAccessibleName('Amperemeter: 4,97 Milliampere');
  });

  it('warnt, wenn die Sicherung im Messgerät durchbrennt', () => {
    render(<SeriesDiscover />);
    for (const name of ['R₁', 'R₂', 'R₃', 'R₄']) {
      const g = screen.getByRole('group', { name });
      const dec = within(g).getByRole('button', { name: `${name} verringern` });
      for (let k = 0; k < 40; k++) if (!(dec as HTMLButtonElement).disabled) fireEvent.click(dec);
    }
    // 4 × 10 Ω an 9 V → 225 mA > 200 mA
    expect(screen.getByText('Sicherung durchgebrannt')).toBeInTheDocument();
    expect(screen.getByText(/Es floss mehr als 200 mA/)).toBeInTheDocument();
    expect(
      screen.getAllByRole('status').some((el) => el.textContent?.startsWith('Achtung: Die Sicherung')),
    ).toBe(true);
    expect(meter()).toHaveAccessibleName('Amperemeter: keine Anzeige, die Sicherung ist durchgebrannt');
    // Ohne Strom wird nicht geprüft (Sollwert 0 → jede kleine Eingabe wäre „richtig“)
    for (const g of ['I', 'I 2', 'I 3', 'I 4']) fireEvent.change(gap(g), { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: 'Prüfen' }));
    expect(screen.getByText('Noch nichts zu prüfen')).toBeInTheDocument();
    expect(screen.queryByText('Überall derselbe Strom')).not.toBeInTheDocument();
  });

  it('Prüfen sagt das Ergebnis an und setzt den Fokus ins erste falsche Feld', () => {
    render(<SeriesDiscover />);
    fireEvent.change(gap('I'), { target: { value: '7,96' } });
    fireEvent.change(gap('I 2'), { target: { value: '7,96' } });
    fireEvent.change(gap('I 3'), { target: { value: '3' } });
    fireEvent.change(gap('I 4'), { target: { value: '7,96' } });
    fireEvent.click(screen.getByRole('button', { name: 'Prüfen' }));
    expect(gap('I 3')).toHaveFocus();
    expect(
      screen.getAllByRole('status').some((el) => el.textContent?.startsWith('3 von 4 Werten richtig')),
    ).toBe(true);
  });

  it('nur Widerstände sind im Schaltplan bedienbar', () => {
    render(<SeriesDiscover />);
    expect(screen.getByRole('button', { name: /^R₂ 220/ })).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Quelle|Spannungsquelle|Amperemeter|Messgerät/ }),
    ).not.toBeInTheDocument();
  });

  it('bei 0 V wird nicht geprüft', () => {
    render(<SeriesDiscover />);
    const slider = screen.getByRole('slider', { name: /Spannung U/ });
    fireEvent.change(slider, { target: { value: '0' } });
    for (const g of ['I', 'I 2', 'I 3', 'I 4']) fireEvent.change(gap(g), { target: { value: '5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Prüfen' }));
    expect(screen.getByText('Noch nichts zu prüfen').closest('[class]')!.parentElement).toHaveTextContent(
      /Es fließt kein Strom/,
    );
    expect(
      screen.getAllByRole('status').some((el) => /Es fließt kein Strom/.test(el.textContent ?? '')),
    ).toBe(true);
    expect(screen.queryByText('Überall derselbe Strom')).not.toBeInTheDocument();
  });

  it('Strom und Teilspannungen passen zum Schaltplan: Spannung am Amperemeter eigener Abschnitt', () => {
    render(<SeriesDiscover />);
    const sum = screen.getByText(/U₁/, { selector: 'span' }).closest('p')!;
    // 7,9646 mA · 10 Ω = 79,6 mV am Shunt; Summe bleibt 9 V
    expect(sum).toHaveTextContent(/UA\s?79,6\smV/);
    expect(sum).toHaveTextContent('= 9 V');
    fireEvent.click(screen.getByRole('radio', { name: 'Ohne' }));
    expect(sum.textContent).not.toMatch(/UA/);
  });
});
