import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { installBrowserStubs } from '../../charts/test/uplotMock';
import { MixedDiscover } from './MixedDiscover';

beforeEach(() => {
  installBrowserStubs();
});

const results = () => screen.getByRole('list', { name: 'Werte der Schaltung' });
const table = () => screen.getByRole('table');
const next = () => screen.getByRole('button', { name: 'Zusammenfassen' });
const status = () => screen.getAllByRole('status').find((e) => /Schritt|^$/.test(e.textContent ?? ''))!;

describe('Gemischte Schaltungen – Entdecken', () => {
  it('Start: R₁ + (R₂ ∥ R₃) mit 100/220/330 Ω an 12 V, R_ges = 232 Ω, I = 51,7 mA', () => {
    render(<MixedDiscover />);
    expect(results()).toHaveTextContent(/232\sΩ/);
    expect(results()).toHaveTextContent(/I = 51,7\smA/);
    expect(table()).toHaveTextContent(/R₁100\sΩ5,17\sV51,7\smA/);
    expect(table()).toHaveTextContent(/R₂220\sΩ6,83\sV31\smA/);
    expect(screen.getByText(/Als Nächstes:/).parentElement).toHaveTextContent(
      /R₂ und R₃ sind parallel geschaltet/,
    );
  });

  it('Zusammenfassen: R₂₃ = 132 Ω, dann R_ges; I bleibt gleich; Ansage je Schritt', () => {
    render(<MixedDiscover />);
    fireEvent.click(next());
    expect(table()).toHaveTextContent(/R₂₃132\sΩ6,83\sV51,7\smA/);
    expect(status()).toHaveTextContent(
      /Schritt 1 von 2: R 2 und R 3 parallel zusammengefasst zu R 2 3 gleich 132 Ohm/,
    );
    expect(status()).toHaveTextContent(/Der Strom I bleibt 51,7 Milliampere/);
    const plan = screen.getByRole('group', { name: /Schritt 1 von 2/ });
    expect(within(plan).getByRole('img', { name: /^Ersatzwiderstand R 2 3, 132 Ohm/ })).toBeInTheDocument();
    expect(
      within(plan).getByRole('img', { name: /^Spannung U 2 3 an R 2 3: 6,83 Volt/ }),
    ).toBeInTheDocument();
    fireEvent.click(next());
    expect(screen.getByText('Fertig vereinfacht')).toBeInTheDocument();
    expect(table()).toHaveTextContent(/Rges232\sΩ12\sV51,7\smA/);
    expect(next()).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Zurück' }));
    expect(table()).toHaveTextContent(/R₂₃132\sΩ/);
    expect(status()).toHaveTextContent('Schritt 1 von 2: R gesamt wieder aufgeteilt in R 1 und R 2 3.');
  });

  it('Fokus bleibt erhalten, wenn sich der gedrückte Knopf deaktiviert', () => {
    render(<MixedDiscover />);
    const back = screen.getByRole('button', { name: 'Zurück' });
    next().focus();
    fireEvent.click(next());
    fireEvent.click(next());
    expect(next()).toBeDisabled();
    expect(document.activeElement).toBe(back);
    fireEvent.click(back);
    fireEvent.click(back);
    expect(back).toBeDisabled();
    expect(document.activeElement).toBe(next());
    fireEvent.click(next());
    screen.getByRole('button', { name: 'Von vorn' }).focus();
    fireEvent.click(screen.getByRole('button', { name: 'Von vorn' }));
    expect(document.activeElement).toBe(next());
  });

  it('Regler U: keine Ansage; Grundschaltung wechseln nach einem Schritt wird angesagt', () => {
    render(<MixedDiscover />);
    fireEvent.keyDown(screen.getByRole('slider', { name: /Spannung U/ }), { key: 'ArrowRight' });
    expect(status()).toHaveTextContent(/^$/);
    fireEvent.click(next());
    fireEvent.click(screen.getByRole('radio', { name: /^\(R₁ \+ R₂\) ∥ R₃/ }));
    expect(status()).toHaveTextContent('Neue Schaltung: Schritt 0 von 2.');
  });

  it('Schrittformel zweizeilig, gesprochene Fassung vollständig', () => {
    render(<MixedDiscover />);
    expect(
      screen.getByRole('img', { name: /^R 2 3 gleich R 2 mal R 3 durch R 2 plus R 3 gleich 132 Ohm/ }),
    ).toBeInTheDocument();
  });

  it('Grundschaltung wechseln setzt auf Schritt 0; (R₁ ∥ R₂) + (R₃ ∥ R₄) hat drei Schritte', () => {
    render(<MixedDiscover />);
    fireEvent.click(next());
    fireEvent.click(screen.getByRole('radio', { name: /^\(R₁ ∥ R₂\) \+ \(R₃ ∥ R₄\)/ }));
    expect(screen.getByText(/^Schritt 0 von 3\./)).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'R₄' })).toBeInTheDocument();
    fireEvent.click(next());
    fireEvent.click(next());
    expect(screen.getByText(/Als Nächstes:/).parentElement).toHaveTextContent(
      /R₁₂ und R₃₄ liegen in Reihe\. Fasse sie zum Gesamtwiderstand zusammen/,
    );
  });

  it('Widerstand ändern: Werte folgen, Schritt bleibt', () => {
    render(<MixedDiscover />);
    fireEvent.click(next());
    const r3 = screen.getByRole('group', { name: 'R₃' });
    fireEvent.click(within(r3).getByRole('button', { name: /erhöhen|plus|\+/i }));
    expect(table()).toHaveTextContent(/R₂₃/);
    expect(results()).not.toHaveTextContent(/232\sΩ/);
  });
});
