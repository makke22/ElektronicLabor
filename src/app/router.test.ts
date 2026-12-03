import { describe, expect, it } from 'vitest';
import { href, matchRoute, readPath } from './router';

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
