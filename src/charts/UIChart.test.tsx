import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeUPlot, installBrowserStubs, instances, resetInstances } from './test/uplotMock';
import { UIChart } from './UIChart';

vi.mock('uplot', () => ({ default: FakeUPlot }));

const lines = [
  { R: 470, label: 'R = 470 Ω' },
  { R: 1000, label: 'R = 1 kΩ' },
];

let stubs: ReturnType<typeof installBrowserStubs>;

beforeEach(() => {
  resetInstances();
  stubs = installBrowserStubs();
});

afterEach(() => {
  vi.useRealTimers();
});

function openTable(container: HTMLElement) {
  const details = container.querySelector('details')!;
  details.open = true;
  fireEvent(details, new Event('toggle'));
  return within(container).getByRole('table');
}

describe('UIChart', () => {
  it('ist eine Abbildung mit Bildunterschrift; das Canvas ist für Screenreader verborgen', () => {
    const { container } = render(<UIChart lines={lines} Umax={12} />);
    const figure = container.querySelector('figure')!;
    expect(figure.querySelector('figcaption')).toHaveTextContent('U-I-Kennlinie');
    expect(figure.querySelector('figcaption')).toHaveTextContent('R = 470 Ω, R = 1 kΩ');
    expect(container.querySelector('[aria-hidden="true"] .uplot, [aria-hidden="true"]')).not.toBeNull();
    const app = screen.getByRole('application', { name: 'U-I-Kennlinie' });
    expect(app).toHaveAttribute('tabindex', '0');
    expect(app.querySelector('[aria-hidden="true"]')).not.toBeNull();
    expect(screen.getByText('Werte als Tabelle').tagName).toBe('SUMMARY');
  });

  it('beschriftet die Achsen mit Formelzeichen und Einheit und wählt den Präfix', () => {
    render(<UIChart lines={lines} Umax={12} />);
    const u = instances[0]!;
    expect(u.axisLabel(0)).toBe('U in V');
    expect(u.axisLabel(1)).toBe('I in mA');
    expect(u.axisValues(1, [0, 0.005, 0.01, 0.015])).toEqual(['0', '5', '10', '15']);
    expect(u.axisValues(0, [0, 2.5, 5])).toEqual(['0,0', '2,5', '5,0']);
    expect(screen.getByRole('application')).toHaveAccessibleDescription(
      /U in V nach rechts, I in mA nach oben/,
    );
  });

  it('wählt µA bzw. A je nach Stromstärke', () => {
    render(<UIChart lines={[{ R: 100_000, label: 'R = 100 kΩ' }]} Umax={5} />);
    expect(instances[0]!.axisLabel(1)).toBe('I in µA');
    render(<UIChart lines={[{ R: 4.7, label: 'R = 4,7 Ω' }]} Umax={12} />);
    expect(instances[1]!.axisLabel(1)).toBe('I in A');
  });

  it('enthält alle Werte als Tabelle (Geraden, Messpunkte, Arbeitspunkt)', () => {
    const { container } = render(
      <UIChart
        lines={lines}
        Umax={12}
        operatingPoint={{ U: 9, I: 9 / 470 }}
        measurements={[{ U: 3, I: 0.0066 }]}
      />,
    );
    expect(container.querySelector('table')).toBeNull(); // erst beim Aufklappen
    const table = openTable(container);
    const headers = within(table)
      .getAllByRole('columnheader')
      .map((h) => h.textContent);
    expect(headers).toEqual([
      'U in V',
      'R = 470 Ω: I in mA',
      'R = 1 kΩ: I in mA',
      'Messpunkte: I in mA',
      'Arbeitspunkt: I in mA',
    ]);
    const row6 = within(table).getByRole('rowheader', { name: '6' }).closest('tr')!;
    expect(
      within(row6)
        .getAllByRole('cell')
        .map((c) => c.textContent),
    ).toEqual(['12,8', '6', '–', '–']);
    const row3 = within(table).getByRole('rowheader', { name: '3' }).closest('tr')!;
    expect(
      within(row3)
        .getAllByRole('cell')
        .map((c) => c.textContent),
    ).toEqual(['6,38', '3', '6,6', '–']);
    const row9 = within(table).getByRole('rowheader', { name: '9' }).closest('tr')!;
    expect(within(row9).getAllByRole('cell')[3]).toHaveTextContent('19,1');
    // 11 Stützstellen + U = 3 V und U = 9 V liegen nicht auf dem Raster (1,2-V-Schritte)
    expect(within(table).getAllByRole('row')).toHaveLength(1 + 13);
  });

  it('Tastatur: Pfeiltasten bewegen den Cursor, die Live-Region liest gedrosselt mit Einheiten vor', () => {
    vi.useFakeTimers();
    const { container } = render(<UIChart lines={lines} Umax={12} measurements={[{ U: 6, I: 0.0125 }]} />);
    const app = screen.getByRole('application');
    const live = container.querySelector('[aria-live="polite"]')!;
    app.focus();

    fireEvent.keyDown(app, { key: 'ArrowRight' });
    expect(live).toHaveTextContent(
      'U gleich 0 Volt. R gleich 470 Ohm: I gleich 0 Ampere. R gleich 1 Kiloohm: I gleich 0 Ampere. Punkt 1 von 11.',
    );
    expect(instances[0]!.cursor.idx).toBe(0);

    // Weitere Tasten innerhalb von 300 ms: erst danach der letzte Stand
    fireEvent.keyDown(app, { key: 'ArrowRight' });
    fireEvent.keyDown(app, { key: 'ArrowRight' });
    expect(live).toHaveTextContent('Punkt 1 von 11');
    act(() => vi.advanceTimersByTime(300));
    expect(live).toHaveTextContent('U gleich 2,4 Volt. R gleich 470 Ohm: I gleich 5,11 Milliampere.');
    expect(screen.getByTestId('chart-readout')).toHaveTextContent('U = 2,4 V');

    act(() => vi.advanceTimersByTime(300));
    fireEvent.keyDown(app, { key: 'End' });
    expect(live).toHaveTextContent('U gleich 12 Volt');
    expect(live).toHaveTextContent('Punkt 11 von 11');

    act(() => vi.advanceTimersByTime(300));
    fireEvent.keyDown(app, { key: 'Home' });
    act(() => vi.advanceTimersByTime(300));
    fireEvent.keyDown(app, { key: 'ArrowLeft' }); // am Anfang bleibt der Cursor stehen
    expect(live).toHaveTextContent('Punkt 1 von 11');

    // Messpunkt bei 6 V wird mitgelesen
    act(() => vi.advanceTimersByTime(300));
    for (let i = 0; i < 5; i++) fireEvent.keyDown(app, { key: 'ArrowRight' });
    act(() => vi.advanceTimersByTime(300));
    expect(live).toHaveTextContent('Messpunkt: I gleich 12,5 Milliampere');
    expect(instances[0]!.cursor.idx).toBe(5);
  });

  it('aktualisiert Daten per setData ohne neue uPlot-Instanz', () => {
    const { rerender } = render(<UIChart lines={lines} Umax={12} />);
    expect(instances).toHaveLength(1);
    rerender(<UIChart lines={[{ R: 220, label: 'R = 220 Ω' }, lines[1]!]} Umax={12} />);
    rerender(<UIChart lines={[{ R: 330, label: 'R = 330 Ω' }, lines[1]!]} Umax={12} />);
    expect(instances).toHaveLength(1);
    expect(instances[0]!.setDataCalls).toBe(2);
    expect(instances[0]!.data[1]![10]).toBeCloseTo(12 / 330, 12);
  });

  it('zeichnet bei Theme-Wechsel neu, ohne Neuaufbau', async () => {
    render(<UIChart lines={lines} Umax={12} />);
    const u = instances[0]!;
    const before = u.redrawCalls;
    document.documentElement.setAttribute('data-theme', 'dark');
    await waitFor(() => expect(u.redrawCalls).toBeGreaterThan(before));
    const mid = u.redrawCalls;
    act(() => stubs.fireColorSchemeChange());
    expect(u.redrawCalls).toBeGreaterThan(mid);
    expect(instances).toHaveLength(1);
    document.documentElement.removeAttribute('data-theme');
  });

  it('jede Gerade hat ein eigenes Linienmuster, Mess- und Arbeitspunkt eigene Markierungen', () => {
    render(<UIChart lines={[...lines, { R: 2200, label: 'R = 2,2 kΩ' }]} Umax={12} />);
    const s = instances[0]!.opts.series;
    expect(s[1]!.dash).toEqual([]);
    expect(s[2]!.dash).toEqual([9, 5]);
    expect(s[3]!.dash).toEqual([0.01, 5]);
    expect(s[4]!.paths).toBeTypeOf('function'); // Messpunkte ohne Linie
  });

  it('räumt die Instanz beim Entfernen ab', () => {
    const { unmount } = render(<UIChart lines={lines} Umax={12} />);
    unmount();
    expect(instances[0]!.destroyed).toBe(true);
  });
});
