import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DiscoverShare } from './DiscoverShare';

describe('DiscoverShare', () => {
  it('Link mit den Reglerwerten zum Zeitpunkt des Öffnens', () => {
    const registry = new Map([['u', '9']]);
    render(<DiscoverShare registry={registry} moduleTitle="Ohmsches Gesetz" />);
    registry.set('r', '1000');
    fireEvent.click(screen.getByRole('button', { name: 'Versuch teilen' }));
    const link = screen.getByRole<HTMLInputElement>('textbox', { name: 'Link' });
    expect(link.value).toMatch(/\?ansicht=entdecken&r=1000&u=9$/);
    expect(screen.getByText(/mit denselben Reglerstellungen/)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'QR-Code zum Versuch Ohmsches Gesetz' })).toBeInTheDocument();
    registry.set('u', '12');
    expect(link.value).toMatch(/u=9$/);
  });

  it('ohne Regler: Hinweis auf die Grundwerte', () => {
    render(<DiscoverShare registry={new Map()} moduleTitle="Test" />);
    fireEvent.click(screen.getByRole('button', { name: 'Versuch teilen' }));
    expect(screen.getByText(/starten bei den Grundwerten/)).toBeInTheDocument();
  });
});
