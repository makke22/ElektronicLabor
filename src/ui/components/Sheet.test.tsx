import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Sheet } from './Sheet';
import { Button } from './Button';

// Ohne globals: Testing Library räumt nicht automatisch auf

function Harness() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Öffnen</Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Einstellungen">
        <Button>Erste Aktion</Button>
        <Button>Zweite Aktion</Button>
      </Sheet>
    </>
  );
}

describe('Sheet', () => {
  it('öffnet als beschrifteter Dialog und setzt den Fokus hinein', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Öffnen' }));
    const dialog = screen.getByRole('dialog', { name: 'Einstellungen' });
    expect(dialog).toHaveAttribute('open');
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
  });

  it('hält den Fokus gefangen (Tab und Shift+Tab)', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Öffnen' }));
    const done = screen.getByRole('button', { name: 'Fertig' });
    const last = screen.getByRole('button', { name: 'Zweite Aktion' });
    expect(done).toHaveFocus();
    await user.tab({ shift: true });
    expect(last).toHaveFocus();
    await user.tab();
    expect(done).toHaveFocus();
  });

  it('schließt mit Escape und gibt den Fokus zurück', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'Öffnen' });
    await user.click(opener);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(opener).toHaveFocus();
  });

  it('schließt mit dem Fertig-Button', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Öffnen' }));
    await user.click(screen.getByRole('button', { name: 'Fertig' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
