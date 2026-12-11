import { describe, expect, it } from 'vitest';
import { discoverLink, exerciseLink } from './shareLink';
import { decodeTaskToken } from './taskToken';

const loc = { origin: 'https://example.org', pathname: '/ElektronicLabor/', hash: '#/ohm?seed=5&t=x&foo=1' };

describe('exerciseLink', () => {
  it('behält Seite und Modul-Route, ersetzt die Query', () => {
    expect(exerciseLink({ t: 'ohm-strom', seed: 42, lockSolution: false }, loc)).toBe(
      'https://example.org/ElektronicLabor/#/ohm?t=ohm-strom&seed=42',
    );
  });
  it('gesperrt: verpackt als ?a=…, Vorlage und Seed nicht lesbar', () => {
    const link = exerciseLink({ t: 'ohm-strom', seed: 42, lockSolution: true }, loc);
    expect(link).toMatch(/#\/ohm\?a=[A-Za-z0-9_-]+$/);
    expect(link).not.toContain('ohm-strom');
    expect(link).not.toContain('loesung');
    const token = new URL(link.replace('#/ohm', '')).searchParams.get('a')!;
    expect(decodeTaskToken(token)).toEqual({ t: 'ohm-strom', seed: 42, lock: true });
  });
  it('ohne Modul-Route: Startseite', () => {
    expect(exerciseLink({ t: 'a', seed: 1, lockSolution: false }, { ...loc, hash: '' })).toBe(
      'https://example.org/ElektronicLabor/#/?t=a&seed=1',
    );
  });
});

describe('discoverLink', () => {
  it('öffnet Entdecken, Schlüssel alphabetisch (gleicher Stand → gleicher Link)', () => {
    expect(discoverLink({ u: '9', r: '470' }, loc)).toBe(
      'https://example.org/ElektronicLabor/#/ohm?ansicht=entdecken&r=470&u=9',
    );
  });
  it('lässt reservierte Schlüssel von Üben und Ansicht weg', () => {
    expect(discoverLink({ t: 'x', seed: '1', loesung: 'aus', ansicht: 'y', u: '1' }, loc)).toBe(
      'https://example.org/ElektronicLabor/#/ohm?ansicht=entdecken&u=1',
    );
  });
  it('ohne Werte nur die Ansicht', () => {
    expect(discoverLink({}, loc)).toMatch(/#\/ohm\?ansicht=entdecken$/);
  });
});
