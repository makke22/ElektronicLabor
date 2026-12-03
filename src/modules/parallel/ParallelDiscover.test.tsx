import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeUPlot, installBrowserStubs, resetInstances } from '../../charts/test/uplotMock';
import { ParallelDiscover } from './ParallelDiscover';

vi.mock('uplot', () => ({ default: FakeUPlot }));

beforeEach(() => {
  resetInstances();
  installBrowserStubs();
});

const meter = () => screen.getByRole('img', { name: /^Amperemeter:/ });
const gap = (name: string) => screen.getByRole('textbox', { name: `${name} in Milliampere` });
const GAPS = ['I', 'I 1', 'I 2', 'I 3'];
/** Anzeigen bei 12 V, 1 kΩ / 2,2 kΩ / 4,7 kΩ mit 10-Ω-Shunt (20-mA-Bereich) */
const SHOWN = ['19,68', '11,88', '5,43', '2,55'];

describe('Parallelschaltung – Entdecken', () => {
  it('startet mit 12 V an 1 kΩ, 2,2 kΩ, 4,7 kΩ; Amperemeter in der Hauptleitung', () => {
    render(<ParallelDiscover />);
    expect(meter()).toHaveAccessibleName('Amperemeter: 19,68 Milliampere');
    expect(screen.getByText(/Bereich 20 mA/)).toBeInTheDocument();
    for (const g of GAPS) expect(gap(g)).toBeInTheDocument();
    // Knotenregel als Summe der Teilströme
    const section = screen.getByRole('heading', { name: 'Teilströme' }).closest('section')!;
    const sum = [...section.querySelectorAll('p')].find((p) => p.textContent?.includes(' = '));
    // mit Messgerät in der Hauptleitung (10 Ω) liegen an den Zweigen nur 11,8 V
    expect(sum).toHaveTextContent(/^I₁\s?11,8\smA \+ I₂\s?5,37\smA \+ I₃\s?2,51\smA = 19,7\smA$/);
  });

  it('Messstelle wählen: per Auswahl und durch Antippen eines Widerstands', () => {
    render(<ParallelDiscover />);
    fireEvent.click(screen.getByRole('radio', { name: 'I₂' }));
    expect(meter()).toHaveAccessibleName('Amperemeter: 5,43 Milliampere');
    expect(screen.getByText(/im Zweig von R 2 eingesetzt/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^R₁ 1\skΩ/ }));
    expect(screen.getByRole('radio', { name: 'I₁' })).toHaveAttribute('aria-checked', 'true');
    expect(meter()).toHaveAccessibleName('Amperemeter: 11,88 Milliampere');
    fireEvent.click(screen.getByRole('radio', { name: 'Ohne' }));
    expect(meter()).toHaveAccessibleName('Amperemeter: nicht eingesetzt');
  });

  it('prüft die Messwerte und zeigt die Knotenregel mit der Abweichung durch das Messgerät', () => {
    render(<ParallelDiscover />);
    GAPS.forEach((g, k) => fireEvent.change(gap(g), { target: { value: SHOWN[k] } }));
    fireEvent.click(screen.getByRole('button', { name: 'Prüfen' }));
    const callout = screen.getByText('Knotenregel').closest('[role]')!;
    expect(callout).toHaveTextContent('Am Knoten geht kein Strom verloren');
    // 11,88 + 5,43 + 2,55 = 19,86 mA gegen 19,68 mA
    expect(callout).toHaveTextContent(/19,9\smA/);
    expect(callout).toHaveTextContent(/19,7\smA/);
  });

  it('meldet falsche Werte, sagt das Ergebnis an und setzt den Fokus ins erste falsche Feld', () => {
    render(<ParallelDiscover />);
    GAPS.forEach((g, k) => fireEvent.change(gap(g), { target: { value: k === 2 ? '12' : SHOWN[k] } }));
    fireEvent.click(screen.getByRole('button', { name: 'Prüfen' }));
    expect(gap('I 2')).toHaveFocus();
    expect(screen.queryByText('Knotenregel')).not.toBeInTheDocument();
    expect(
      screen.getAllByRole('status').some((el) => el.textContent?.startsWith('3 von 4 Werten richtig')),
    ).toBe(true);
  });

  it('weiterer Zweig: neue Messstelle, größerer Gesamtstrom, Teilströme bleiben', () => {
    render(<ParallelDiscover />);
    const count = screen.getByRole('group', { name: 'Anzahl Zweige' });
    fireEvent.click(within(count).getByRole('button', { name: 'Anzahl Zweige erhöhen' }));
    expect(gap('I 4')).toBeInTheDocument();
    // + 10 kΩ: 12 V / (599,8 Ω ∥ 10 kΩ + 10 Ω) = 20,8 mA → 200-mA-Bereich
    expect(screen.getByText(/Bereich 200 mA/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: 'I₁' }));
    expect(meter()).toHaveAccessibleName('Amperemeter: 11,88 Milliampere');
  });

  it('der 6. Zweig bekommt einen Normwert aus dem Regelbereich (6,8 kΩ)', () => {
    render(<ParallelDiscover />);
    const inc = screen.getByRole('button', { name: 'Anzahl Zweige erhöhen' });
    for (let k = 0; k < 3; k++) fireEvent.click(inc);
    expect(within(screen.getByRole('group', { name: 'R₆' })).getByText(/6,8\skΩ/)).toBeInTheDocument();
    expect(screen.queryByText('Sicherung durchgebrannt')).not.toBeInTheDocument();
  });

  it('kleine Spannung: großer Unterschied zur Knotenregel wird erklärt (Innenwiderstand)', () => {
    render(<ParallelDiscover />);
    fireEvent.change(screen.getByRole('slider', { name: /Spannung U/ }), { target: { value: '0.3' } });
    const shown: string[] = [];
    for (const [k, point] of ['I', 'I₁', 'I₂', 'I₃'].entries()) {
      fireEvent.click(screen.getByRole('radio', { name: point }));
      const name = meter().getAttribute('aria-label')!;
      const [, num, unit] = /: ([\d,]+) (Mikro|Milli)ampere/.exec(name)!;
      const mA = Number(num!.replace(',', '.')) / (unit === 'Mikro' ? 1000 : 1);
      shown[k] = String(mA).replace('.', ',');
    }
    GAPS.forEach((g, k) => fireEvent.change(gap(g), { target: { value: shown[k] } }));
    fireEvent.click(screen.getByRole('button', { name: 'Prüfen' }));
    const callout = screen.getByText('Knotenregel').closest('[role]')!;
    expect(callout).toHaveTextContent(/Der Unterschied ist groß/);
    expect(callout).toHaveTextContent(/Innenwiderstand/);
  });

  it('der gerechnete Gesamtstrom (ohne Messgerät) gilt nicht als abgelesen', () => {
    render(<ParallelDiscover />);
    fireEvent.change(gap('I'), { target: { value: '20' } });
    fireEvent.click(screen.getByRole('button', { name: 'Prüfen' }));
    expect(gap('I')).toHaveAccessibleDescription(/Trag genau ab/);
  });

  it('weniger Zweige: Das Amperemeter wandert und das wird angesagt', () => {
    render(<ParallelDiscover />);
    fireEvent.click(screen.getByRole('radio', { name: 'I₃' }));
    fireEvent.click(screen.getByRole('button', { name: 'Anzahl Zweige verringern' }));
    expect(screen.getByRole('radio', { name: 'I₂' })).toHaveAttribute('aria-checked', 'true');
    expect(
      screen
        .getAllByRole('status')
        .some((el) => el.textContent?.startsWith('Der Zweig ist weg. Amperemeter jetzt im Zweig von R 2')),
    ).toBe(true);
  });

  it('nur Widerstände sind im Schaltplan bedienbar', () => {
    render(<ParallelDiscover />);
    expect(screen.getByRole('button', { name: /^R₃ 4,7\skΩ/ })).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Spannungsquelle|Amperemeter|Messgerät/ }),
    ).not.toBeInTheDocument();
  });

  it('warnt bei durchgebrannter Sicherung und prüft dann nicht', () => {
    render(<ParallelDiscover />);
    for (const name of ['R₁', 'R₂', 'R₃']) {
      const g = screen.getByRole('group', { name });
      const dec = within(g).getByRole('button', { name: `${name} verringern` });
      for (let k = 0; k < 60; k++) if (!(dec as HTMLButtonElement).disabled) fireEvent.click(dec);
    }
    // 3 × 10 Ω parallel an 12 V → 3,6 A in der Hauptleitung
    expect(screen.getByText('Sicherung durchgebrannt')).toBeInTheDocument();
    expect(screen.getByText(/Summe aller Teilströme/)).toBeInTheDocument();
    expect(meter()).toHaveAccessibleName('Amperemeter: keine Anzeige, die Sicherung ist durchgebrannt');
    fireEvent.click(screen.getByRole('button', { name: 'Prüfen' }));
    expect(screen.getByText('Noch nichts zu prüfen')).toBeInTheDocument();
  });
});
