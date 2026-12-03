import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from './Button';
import { IconButton } from './IconButton';
import { GearIcon } from '../icons';

// Ohne globals: Testing Library räumt nicht automatisch auf

describe('Button', () => {
  it('ist ein Button vom Typ „button“ und reagiert auf Enter und Leertaste', async () => {
    const user = userEvent.setup();
    const spy = vi.fn();
    render(<Button onClick={spy}>Weiter</Button>);
    const btn = screen.getByRole('button', { name: 'Weiter' });
    expect(btn).toHaveAttribute('type', 'button');
    btn.focus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it('ist deaktiviert nicht auslösbar', async () => {
    const user = userEvent.setup();
    const spy = vi.fn();
    render(
      <Button variant="tinted" disabled onClick={spy}>
        Prüfen
      </Button>,
    );
    await user.click(screen.getByRole('button', { name: 'Prüfen' }));
    expect(spy).not.toHaveBeenCalled();
  });
});

describe('IconButton', () => {
  it('hat einen zugänglichen Namen und ein dekoratives Icon', () => {
    const { container } = render(<IconButton label="Einstellungen" icon={<GearIcon />} />);
    expect(screen.getByRole('button', { name: 'Einstellungen' })).toBeInTheDocument();
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});
