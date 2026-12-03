import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { GapInput, type GapStatus } from './GapInput';

function Harness({ status, feedback }: { status?: GapStatus; feedback?: string }) {
  const [v, setV] = useState('');
  return (
    <GapInput
      label="I"
      labelSpoken="I"
      displayUnit="mA"
      displayUnitSpoken="Milliampere"
      value={v}
      onChange={setV}
      status={status}
      feedback={feedback}
    />
  );
}

describe('GapInput', () => {
  it('ist ein beschriftetes Textfeld mit Dezimaltastatur und sichtbarer Einheit', () => {
    const { container } = render(<Harness />);
    const input = screen.getByRole('textbox', { name: 'I in Milliampere' });
    expect(input).toHaveAttribute('inputmode', 'decimal');
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(input).not.toHaveAttribute('aria-describedby');
    expect(container).toHaveTextContent('mA');
    // Formelzeichen als KaTeX mit Klartext
    expect(screen.getByRole('img', { name: 'I' })).toBeInTheDocument();
  });

  it('Antippen der Einheit setzt den Cursor ins Feld', () => {
    render(<Harness />);
    const input = screen.getByRole('textbox', { name: 'I in Milliampere' });
    expect(input).not.toHaveFocus();
    fireEvent.pointerDown(screen.getByText('mA'));
    expect(input).toHaveFocus();
  });

  it('meldet Eingaben', () => {
    const spy = vi.fn();
    render(<GapInput label="U" displayUnit="V" value="" onChange={spy} />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '4,5' } });
    expect(spy).toHaveBeenCalledWith('4,5');
  });

  it('zeigt „richtig“ mit Icon und Text, ohne aria-invalid', () => {
    const { container } = render(<Harness status="correct" feedback="Richtig!" />);
    const input = screen.getByRole('textbox');
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(input).toHaveAccessibleDescription('Richtig!');
    expect(container.querySelector('p svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('verknüpft Hinweis und Fehler per aria-describedby und setzt aria-invalid', () => {
    const { rerender } = render(<Harness status="hint" feedback="Prüf den Präfix." />);
    const input = screen.getByRole('textbox');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Hinweis: Prüf den Präfix.');
    rerender(<Harness status="wrong" feedback="Das stimmt noch nicht." />);
    expect(screen.getByRole('textbox')).toHaveAccessibleDescription('Falsch: Das stimmt noch nicht.');
  });
});
