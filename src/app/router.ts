import { useSyncExternalStore } from 'react';

/**
 * Kleiner Hash-Router (GitHub Pages kennt keine Rewrites): #/ohm, #/dev/ui …
 * Hashes ohne „/“ (z. B. Sprungmarken) ändern die Route nicht.
 */
let lastPath = '/';

function normalize(path: string): string {
  let p = path;
  try {
    p = decodeURIComponent(p);
  } catch {
    /* ungültige Kodierung: unverändert lassen */
  }
  p = p.split('?')[0] ?? '/';
  if (p.length > 1 && p.endsWith('/')) p = p.slice(0, -1);
  return p || '/';
}

export function readPath(hash: string = window.location.hash): string {
  if (hash.startsWith('#/')) lastPath = normalize(hash.slice(1));
  else if (hash === '' || hash === '#') lastPath = '/';
  return lastPath;
}

function subscribe(callback: () => void) {
  window.addEventListener('hashchange', callback);
  return () => window.removeEventListener('hashchange', callback);
}

/** Aktueller Pfad, z. B. „/“ oder „/ohm“. */
export function usePath(): string {
  return useSyncExternalStore(
    subscribe,
    () => readPath(),
    () => '/',
  );
}

/** Link-Ziel für einen Pfad: href('/ohm') → „#/ohm“ */
export const href = (path: string) => `#${path.startsWith('/') ? path : `/${path}`}`;

export function navigate(path: string) {
  window.location.hash = href(path);
}

export type Route =
  | { name: 'home' }
  | { name: 'module'; id: string }
  | { name: 'dev-ui' }
  | { name: 'not-found'; path: string };

export function matchRoute(path: string, moduleIds: readonly string[], dev: boolean): Route {
  if (path === '/') return { name: 'home' };
  if (dev && path === '/dev/ui') return { name: 'dev-ui' };
  const id = path.slice(1);
  if (moduleIds.includes(id)) return { name: 'module', id };
  return { name: 'not-found', path };
}
