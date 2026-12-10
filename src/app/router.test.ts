import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import {
  buildHash,
  href,
  matchRoute,
  parseQuery,
  readPath,
  readQueryString,
  setQuery,
  useQuery,
} from './router';

const ids = ['ohm', 'series'];

describe('Hash-Router', () => {
  it('liest Pfade aus dem Hash', () => {
    expect(readPath('')).toBe('/');
    expect(readPath('#/ohm')).toBe('/ohm');
    expect(readPath('#/ohm/')).toBe('/ohm');
    expect(readPath('#/dev/ui?x=1')).toBe('/dev/ui');
  });

  it('ignoriert Sprungmarken ohne Schrägstrich', () => {
    readPath('#/series');
    expect(readPath('#main')).toBe('/series');
  });

  it('ordnet Routen zu', () => {
    expect(matchRoute('/', ids, false)).toEqual({ name: 'home' });
    expect(matchRoute('/glossar', ids, false)).toEqual({ name: 'glossary' });
    expect(matchRoute('/ohm', ids, false)).toEqual({ name: 'module', id: 'ohm' });
    expect(matchRoute('/dev/ui', ids, true)).toEqual({ name: 'dev-ui' });
    expect(matchRoute('/dev/ui', ids, false)).toEqual({ name: 'not-found', path: '/dev/ui' });
    expect(matchRoute('/xyz', ids, false)).toEqual({ name: 'not-found', path: '/xyz' });
  });

  it('baut Links', () => {
    expect(href('/ohm')).toBe('#/ohm');
    expect(href('ohm')).toBe('#/ohm');
  });
});

describe('Hash-Router: Query-Parameter', () => {
  afterEach(() => {
    window.history.replaceState(null, '', '#');
  });

  it('liest den Query-Teil nur aus Routen-Hashes', () => {
    expect(readQueryString('#/ohm?seed=123&t=ohm-strom')).toBe('seed=123&t=ohm-strom');
    expect(readQueryString('#/ohm')).toBe('');
    expect(readQueryString('#main?x=1')).toBe('');
    expect(readPath('#/ohm?seed=123')).toBe('/ohm');
  });

  it('zerlegt und baut Query-Parameter', () => {
    expect(parseQuery('seed=123&t=ohm-strom')).toEqual({ seed: '123', t: 'ohm-strom' });
    expect(parseQuery('')).toEqual({});
    expect(buildHash('/ohm', { seed: '123', t: 'ohm-strom' })).toBe('#/ohm?seed=123&t=ohm-strom');
    expect(buildHash('/ohm', { seed: undefined, t: '' })).toBe('#/ohm');
  });

  it('setQuery ersetzt den Verlaufseintrag und meldet die Änderung an useQuery', () => {
    window.location.hash = '#/ohm';
    const { result } = renderHook(() => useQuery());
    expect(result.current).toEqual({});
    const before = window.history.length;
    act(() => setQuery({ seed: '42', t: 'ohm-strom' }));
    expect(window.location.hash).toBe('#/ohm?seed=42&t=ohm-strom');
    expect(window.history.length).toBe(before);
    expect(result.current).toEqual({ seed: '42', t: 'ohm-strom' });
    expect(readPath()).toBe('/ohm');
  });
});
