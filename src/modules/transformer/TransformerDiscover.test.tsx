import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeUPlot, installBrowserStubs, resetInstances } from '../../charts/test/uplotMock';
import { TransformerDiscover } from './TransformerDiscover';

vi.mock('uplot', () => ({ default: FakeUPlot }));

beforeEach(() => {
  resetInstances();
  installBrowserStubs();
});

const values = () => screen.getByRole('list', { name: 'Messwerte' });
const more = () => screen.getByRole('list', { name: 'Leistung und Übersetzung' });

describe('Transformator – Entdecken', () => {
  it('Start: 500 : 250 Windungen, 6 V, Leerlauf → U₂ = 3 V, ü = 2', () => {
    render(<TransformerDiscover />);
    expect(values()).toHaveTextContent(/U₁ = 6,00\sV/);
    expect(values()).toHaveTextContent(/U₂ = 3,00\sV/);
    expect(more()).toHaveTextContent(/ü = 2,00/);
    expect(screen.getByRole('img', { name: /^Oszilloskop/ })).toBeInTheDocument();
  });

  it('Last 10 Ω: I₂ doppelt so groß wie I₁', () => {
    render(<TransformerDiscover />);
    fireEvent.click(screen.getByRole('radio', { name: '10 Ohm' }));
    expect(values()).toHaveTextContent(/I₁ = 150,0\smA/);
    expect(values()).toHaveTextContent(/I₂ = 300,0\smA/);
  });

  it('Spulen tauschen: 250 → 1000 setzt auf 24 V hoch und warnt', () => {
    render(<TransformerDiscover />);
    fireEvent.click(
      within(screen.getByRole('radiogroup', { name: /Primärspule/ })).getByRole('radio', { name: '250' }),
    );
    fireEvent.click(
      within(screen.getByRole('radiogroup', { name: /Sekundärspule/ })).getByRole('radio', { name: '1000' }),
    );
    expect(values()).toHaveTextContent(/U₂ = 24,00\sV/);
    expect(screen.getByText(/24\sV~ oder mehr/)).toBeInTheDocument();
  });

  it('Gleichspannung: Kurzschluss im Idealmodell, realistisch begrenzt der Kupferwiderstand', () => {
    render(<TransformerDiscover />);
    fireEvent.click(screen.getByRole('radio', { name: 'Gleich' }));
    expect(screen.getByText('Kurzschluss')).toBeInTheDocument();
    expect(screen.getByText(/nur waagrechte Linien/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: 'Realistisch' }));
    expect(screen.getByText('Gleichspannung am Trafo')).toBeInTheDocument();
    expect(values()).toHaveTextContent(/U₂ = 0,00\sV/);
  });

  it('realistisch mit Last: Wirkungsgrad wird angezeigt', () => {
    render(<TransformerDiscover />);
    fireEvent.click(screen.getByRole('radio', { name: 'Realistisch' }));
    fireEvent.click(screen.getByRole('radio', { name: '10 Ohm' }));
    expect(more()).toHaveTextContent(/η = \d+,\d\s%/);
  });

  it('Live-Regionen melden Hochsetzen über 24 V und Kurzschluss mit festem Text', () => {
    render(<TransformerDiscover />);
    const texts = () => screen.getAllByRole('status').map((e) => e.textContent ?? '');
    expect(texts().join('')).not.toMatch(/Achtung/);
    fireEvent.click(
      within(screen.getByRole('radiogroup', { name: /Primärspule/ })).getByRole('radio', { name: '250' }),
    );
    fireEvent.click(
      within(screen.getByRole('radiogroup', { name: /Sekundärspule/ })).getByRole('radio', { name: '1000' }),
    );
    expect(texts()).toContain('Achtung: Auf der Sekundärseite liegen 24 Volt Wechselspannung oder mehr.');
    fireEvent.click(screen.getByRole('radio', { name: 'Gleich' }));
    expect(texts()).toContain('Achtung: Kurzschluss. Das Netzgerät ist in der Strombegrenzung.');
    expect(screen.getByText(/Übersetzungsverhältnis/)).toBeInTheDocument();
  });
});
