import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SegmentedControl } from './SegmentedControl';

// Ohne globals: Testing Library räumt nicht automatisch auf

type V = 'a' | 'b' | 'c';
const options = [
  { value: 'a', label: 'Entdecken' },
  { value: 'b', label: 'Erklären' },
  { value: 'c', label: 'Üben' },
] as const;

function Harness({ variant }: { variant: 'radio' | 'tabs' }) {
  const [v, setV] = useState<V>('a');
  return <SegmentedControl label="Ansicht" options={options} value={v} onChange={setV} variant={variant} />;
}

describe('SegmentedControl', () => {
  it('ist eine Radiogruppe mit Pfeiltasten-Navigation (Auswahl folgt dem Fokus)', async () => {
    const user = userEvent.setup();
    render(<Harness variant="radio" />);
    expect(screen.getByRole('radiogroup', { name: 'Ansicht' })).toBeInTheDocument();
    const first = screen.getByRole('radio', { name: 'Entdecken' });
    expect(first).toHaveAttribute('aria-checked', 'true');
    expect(first).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('radio', { name: 'Üben' })).toHaveAttribute('tabindex', '-1');

    await user.tab();
    expect(first).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    const second = screen.getByRole('radio', { name: 'Erklären' });
    expect(second).toHaveAttribute('aria-checked', 'true');
    expect(second).toHaveFocus();
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(screen.getByRole('radio', { name: 'Üben' })).toHaveAttribute('aria-checked', 'true');
    await user.keyboard('{Home}');
    expect(first).toHaveAttribute('aria-checked', 'true');
    await user.keyboard('{End}');
    expect(screen.getByRole('radio', { name: 'Üben' })).toHaveFocus();
  });

  it('kann als Tabliste verwendet werden', async () => {
    const user = userEvent.setup();
    render(<Harness variant="tabs" />);
    expect(screen.getByRole('tablist', { name: 'Ansicht' })).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Üben' }));
    expect(screen.getByRole('tab', { name: 'Üben' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Entdecken' })).toHaveAttribute('aria-selected', 'false');
  });
});
