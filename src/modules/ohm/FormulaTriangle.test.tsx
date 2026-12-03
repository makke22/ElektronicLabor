import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FormulaTriangle } from './FormulaTriangle';

const props = { U: 9, I: 9 / 470, R: 470 };

describe('FormulaTriangle', () => {
  it('ist eine Auswahlgruppe; zu Beginn ist I gesucht', () => {
    render(<FormulaTriangle {...props} />);
    const group = screen.getByRole('radiogroup', { name: /Tippe die Größe an/ });
    expect(group).toBeInTheDocument();
    const i = screen.getByRole('radio', { name: /^I, Strom, 19,1 Milliampere/ });
    expect(i).toHaveAttribute('aria-checked', 'true');
    expect(i).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('radio', { name: /^U, Spannung/ })).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('img', { name: 'I gleich U durch R' })).toBeInTheDocument();
  });

  it('wechselt per Pfeiltasten, Pos1 und Ende und zeigt die umgestellte Formel', () => {
    render(<FormulaTriangle {...props} />);
    const i = screen.getByRole('radio', { name: /^I,/ });
    i.focus();
    fireEvent.keyDown(i, { key: 'ArrowRight' });
    const u = screen.getByRole('radio', { name: /^U,/ });
    expect(u).toHaveAttribute('aria-checked', 'true');
    expect(u).toHaveFocus();
    expect(screen.getByRole('img', { name: 'U gleich R mal I' })).toBeInTheDocument();
    fireEvent.keyDown(u, { key: 'ArrowRight' });
    expect(screen.getByRole('radio', { name: /^R,/ })).toHaveFocus();
    expect(screen.getByRole('img', { name: 'R gleich U durch I' })).toBeInTheDocument();
    fireEvent.keyDown(document.activeElement!, { key: 'End' });
    expect(screen.getByRole('radio', { name: /^I,/ })).toHaveFocus();
    fireEvent.keyDown(document.activeElement!, { key: 'Home' });
    expect(screen.getByRole('radio', { name: /^U,/ })).toHaveFocus();
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' });
    expect(screen.getByRole('radio', { name: /^I,/ })).toHaveAttribute('aria-checked', 'true');
  });

  it('wählt per Klick und setzt die aktuellen Werte ein', () => {
    render(<FormulaTriangle {...props} />);
    fireEvent.click(screen.getByRole('radio', { name: /^U,/ }));
    expect(screen.getByRole('img', { name: /U gleich 470 Ω mal 19,1 mA gleich 9 V/ })).toBeInTheDocument();
  });

  it('erklärt, warum R bei U = 0 nicht bestimmbar ist', () => {
    render(<FormulaTriangle U={0} I={0} R={470} initial="R" />);
    expect(screen.getByText(/Bei U = 0 fließt kein Strom/)).toBeInTheDocument();
  });
});
