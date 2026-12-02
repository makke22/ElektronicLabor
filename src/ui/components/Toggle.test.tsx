import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Toggle } from './Toggle';

// Ohne globals: Testing Library räumt nicht automatisch auf

function Harness() {
  const [on, setOn] = useState(false);
  return <Toggle label="Sparmodus" description="Weniger Effekte" checked={on} onChange={setOn} />;
}

describe('Toggle', () => {
  it('ist ein beschrifteter Schalter mit Beschreibung', () => {
    render(<Harness />);
    const sw = screen.getByRole('switch', { name: 'Sparmodus' });
    expect(sw).toHaveAttribute('aria-checked', 'false');
    expect(sw).toHaveAccessibleDescription('Weniger Effekte');
  });

  it('schaltet per Leertaste, Enter und Klick auf das Label', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const sw = screen.getByRole('switch');
    sw.focus();
    await user.keyboard(' ');
    expect(sw).toHaveAttribute('aria-checked', 'true');
    await user.keyboard('{Enter}');
    expect(sw).toHaveAttribute('aria-checked', 'false');
    await user.click(screen.getByText('Sparmodus'));
    expect(sw).toHaveAttribute('aria-checked', 'true');
  });
});
