import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { glossary } from '../content';
import { GlossaryPage } from './GlossaryPage';
import { filterGlossary } from './glossaryFilter';
import { ShellContext } from './shellContext';

const shell = { collapsed: false, sidebarOpen: false, toggleSidebar: () => {}, openSettings: () => {} };
const renderPage = () =>
  render(
    <ShellContext.Provider value={shell}>
      <GlossaryPage />
    </ShellContext.Provider>,
  );

describe('filterGlossary', () => {
  it('findet in beiden Sprachen, ohne Akzente und mit ß = ss', () => {
    expect(
      filterGlossary(glossary, 'tensione', 'de').groups.flatMap((g) => g.entries.map((e) => e.id)),
    ).toContain('spannung');
    expect(filterGlossary(glossary, 'aussenleiter', 'de').count).toBe(1);
    expect(filterGlossary(glossary, 'AUSSENLEITER', 'de').count).toBe(1);
  });
  it('gruppiert nach Anfangsbuchstaben der Sortiersprache, alphabetisch', () => {
    const { groups, count } = filterGlossary(glossary, '', 'it');
    expect(count).toBe(glossary.length);
    const letters = groups.map((g) => g.letter);
    expect([...letters].sort()).toEqual(letters);
    expect(new Set(letters).size).toBe(letters.length);
  });
});

describe('GlossaryPage', () => {
  it('zeigt alle Begriffe, Suche filtert und sagt die Anzahl an', () => {
    renderPage();
    expect(screen.getByRole('heading', { level: 1, name: 'Glossar' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(`${glossary.length} Begriffe`);
    fireEvent.change(screen.getByRole('searchbox', { name: 'Begriff suchen' }), {
      target: { value: 'tensione' },
    });
    const term = screen.getByRole('heading', { level: 3, name: 'Spannung' });
    expect(term).toHaveAttribute('lang', 'de');
    expect(within(term.parentElement!).getByText('tensione')).toHaveAttribute('lang', 'it');
  });
  it('Sortierung Italiano: italienischer Begriff als Überschrift', () => {
    renderPage();
    fireEvent.click(screen.getByRole('radio', { name: 'Italiano' }));
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Spannung' } });
    expect(screen.getByRole('heading', { level: 3, name: 'tensione' })).toHaveAttribute('lang', 'it');
  });
  it('kein Treffer: freundlicher Hinweis', () => {
    renderPage();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'xyzxyz' } });
    expect(screen.getByText(/^Kein Begriff gefunden/)).toBeInTheDocument();
  });
  it('Live-Region sagt die Anzahl erst an, wenn das Tippen ruht', () => {
    vi.useFakeTimers();
    renderPage();
    const search = screen.getByRole('searchbox');
    fireEvent.change(search, { target: { value: 'ten' } });
    fireEvent.change(search, { target: { value: 'tensione' } });
    expect(screen.getByRole('status')).toHaveTextContent(`${glossary.length} Begriffe`);
    act(() => vi.advanceTimersByTime(800));
    expect(screen.getByRole('status')).not.toHaveTextContent(`${glossary.length} Begriffe`);
    vi.useRealTimers();
  });
});
