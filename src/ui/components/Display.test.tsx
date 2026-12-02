import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { Card } from './Card';
import { Callout } from './Callout';
import { QuantityBadge } from './QuantityBadge';
import { Legend } from './Legend';
import { Formula } from './Formula';

// Ohne globals: Testing Library räumt nicht automatisch auf

describe('Card', () => {
  it('rendert Titel als Überschrift der gewählten Ebene', () => {
    render(
      <Card as="section" title="Messwerte" titleAs="h3" aria-label="Messwerte">
        Inhalt
      </Card>,
    );
    expect(screen.getByRole('heading', { level: 3, name: 'Messwerte' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Messwerte' })).toHaveTextContent('Inhalt');
  });
});

describe('Callout', () => {
  it('zeigt Icon und Text, nicht nur Farbe', () => {
    const { container } = render(<Callout variant="warning">Die Sicherung ist durchgebrannt.</Callout>);
    const note = screen.getByRole('note');
    expect(note).toHaveTextContent('Achtung');
    expect(note).toHaveTextContent('Die Sicherung ist durchgebrannt.');
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('kann als Live-Region melden', () => {
    render(
      <Callout variant="error" live="assertive" title="Kurzschluss">
        Text
      </Callout>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Kurzschluss (Fehler)');
  });
});

describe('QuantityBadge', () => {
  it('zeigt Formelzeichen, deutsch formatierten Wert und Einheit', () => {
    const { container } = render(<QuantityBadge quantity="voltage" value={9} />);
    expect(container.textContent).toBe('Spannung U = 9,00\u202FV');
    expect(container.querySelector('.visually-hidden')).toHaveTextContent('Spannung');
  });

  it('übernimmt eigene Formelzeichen und Einheiten', () => {
    const { container } = render(
      <QuantityBadge quantity="current" value={0.025} unit="A" symbol="I₁" fractionDigits={3} />,
    );
    expect(container.textContent).toBe('Strom I₁ = 0,025\u202FA');
  });
});

describe('Legend', () => {
  it('listet alle vier Größen mit Formelzeichen', () => {
    render(<Legend />);
    const list = screen.getByRole('list', { name: 'Farben der Größen' });
    const items = within(list).getAllByRole('listitem');
    expect(items).toHaveLength(4);
    expect(items[0]).toHaveTextContent('USpannung in Volt (V)');
    expect(items[3]).toHaveTextContent('PLeistung in Watt (W)');
  });
});

describe('Formula', () => {
  it('rendert KaTeX und stellt Klartext für Screenreader bereit', () => {
    const { container } = render(<Formula tex="U = R \cdot I" label="U gleich R mal I" />);
    expect(screen.getByRole('img', { name: 'U gleich R mal I' })).toBeInTheDocument();
    expect(container.querySelector('.katex')).not.toBeNull();
  });
});
