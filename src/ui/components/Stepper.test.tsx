import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Stepper } from './Stepper';

// Ohne globals: Testing Library räumt nicht automatisch auf

function Harness() {
  const [n, setN] = useState(2);
  return <Stepper label="Anzahl Widerstände" value={n} min={2} max={4} onChange={setN} />;
}

describe('Stepper', () => {
  it('hat eine beschriftete Gruppe und beschriftete Buttons', () => {
    render(<Harness />);
    expect(screen.getByRole('group', { name: 'Anzahl Widerstände' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Anzahl Widerstände verringern' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Anzahl Widerstände erhöhen' })).toBeEnabled();
    expect(screen.getByRole('status')).toHaveTextContent('2');
  });

  it('zählt per Tastatur hoch bis zum Maximum', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const plus = screen.getByRole('button', { name: /erhöhen/ });
    plus.focus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(screen.getByRole('status')).toHaveTextContent('4');
    expect(plus).toBeDisabled();
    // Fokus springt auf den anderen Button statt auf <body>
    expect(screen.getByRole('button', { name: /verringern/ })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: /verringern/ }));
    expect(screen.getByRole('status')).toHaveTextContent('3');
  });
});
