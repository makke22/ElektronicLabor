import { describe, expect, it } from 'vitest';
import { exerciseLink } from './shareLink';

const loc = { origin: 'https://example.org', pathname: '/ElektronicLabor/', hash: '#/ohm?seed=5&t=x&foo=1' };

describe('exerciseLink', () => {
  it('behält Seite und Modul-Route, ersetzt die Query', () => {
    expect(exerciseLink({ t: 'ohm-strom', seed: 42, lockSolution: false }, loc)).toBe(
      'https://example.org/ElektronicLabor/#/ohm?t=ohm-strom&seed=42',
    );
  });
  it('Sperre als loesung=aus', () => {
    expect(exerciseLink({ t: 'ohm-strom', seed: 42, lockSolution: true }, loc)).toMatch(/&loesung=aus$/);
  });
  it('ohne Modul-Route: Startseite', () => {
    expect(exerciseLink({ t: 'a', seed: 1, lockSolution: false }, { ...loc, hash: '' })).toBe(
      'https://example.org/ElektronicLabor/#/?t=a&seed=1',
    );
  });
});
