import { useMemo, useSyncExternalStore } from 'react';

/**
 * Kleiner Hash-Router (GitHub Pages kennt keine Rewrites): #/ohm, #/dev/ui …
 * Hashes ohne „/“ (z. B. Sprungmarken) ändern die Route nicht.
 * Query-Parameter hinter dem Pfad (#/ohm?seed=123&t=ohm-strom) ändern die Route nicht.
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

/** Eigenes Ereignis für Query-Änderungen per replaceState (die lösen kein „hashchange“ aus) */
const QUERY_EVENT = 'elektrolab:query';

function subscribe(callback: () => void) {
  window.addEventListener('hashchange', callback);
  window.addEventListener(QUERY_EVENT, callback);
  return () => {
    window.removeEventListener('hashchange', callback);
    window.removeEventListener(QUERY_EVENT, callback);
  };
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

export type QueryParams = Readonly<Record<string, string>>;

/** Query-Teil eines Routen-Hashes: '#/ohm?seed=1&t=x' → 'seed=1&t=x' (Sprungmarken haben keinen) */
export function readQueryString(hash: string = window.location.hash): string {
  if (!hash.startsWith('#/')) return '';
  const i = hash.indexOf('?');
  return i < 0 ? '' : hash.slice(i + 1);
}

/** 'seed=1&t=x' → { seed: '1', t: 'x' } (bei doppelten Schlüsseln gilt der letzte) */
export function parseQuery(query: string): QueryParams {
  const out: Record<string, string> = {};
  for (const [k, v] of new URLSearchParams(query)) out[k] = v;
  return out;
}

/** Hash zu Pfad und Parametern; leere oder fehlende Werte entfallen: buildHash('/ohm', { seed: '1' }) → '#/ohm?seed=1' */
export function buildHash(path: string, params: Readonly<Record<string, string | undefined>> = {}): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') q.set(k, v);
  const query = q.toString();
  return query ? `${href(path)}?${query}` : href(path);
}

/** Aktuelle Query-Parameter der Route (reagiert auf Hash- und Query-Änderungen). */
export function useQuery(): QueryParams {
  const query = useSyncExternalStore(
    subscribe,
    () => readQueryString(),
    () => '',
  );
  return useMemo(() => parseQuery(query), [query]);
}

/**
 * Setzt die Query-Parameter der aktuellen Route. Standard: ersetzt den Verlaufseintrag
 * (z. B. „Neue Werte“ soll den Zurück-Knopf nicht mit Aufgaben füllen).
 */
export function setQuery(params: Readonly<Record<string, string | undefined>>, replace = true) {
  const next = buildHash(readPath(), params);
  if (next === window.location.hash) return;
  if (replace) {
    window.history.replaceState(window.history.state, '', next);
    window.dispatchEvent(new Event(QUERY_EVENT));
  } else {
    window.location.hash = next;
  }
}

export type Route =
  | { name: 'home' }
  | { name: 'module'; id: string }
  | { name: 'glossary' }
  | { name: 'dev-ui' }
  | { name: 'not-found'; path: string };

export function matchRoute(path: string, moduleIds: readonly string[], dev: boolean): Route {
  if (path === '/') return { name: 'home' };
  if (path === '/glossar') return { name: 'glossary' };
  if (dev && path === '/dev/ui') return { name: 'dev-ui' };
  const id = path.slice(1);
  if (moduleIds.includes(id)) return { name: 'module', id };
  return { name: 'not-found', path };
}
