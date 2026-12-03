import { useCallback, useState } from 'react';

const NBSP = String.fromCharCode(0xa0);

/**
 * Text für eine feste Status-Region (`role="status"`). Wiederholt sich eine Meldung (z. B. zweimal
 * „Prüfen“ mit demselben Ergebnis), wird ein geschütztes Leerzeichen angehängt bzw. entfernt –
 * sonst ändert sich der Inhalt nicht und Screenreader schweigen.
 */
export function useAnnounce(): [string, (message: string) => void] {
  const [text, setText] = useState('');
  const announce = useCallback(
    (message: string) => setText((prev) => (prev === message ? `${message}${NBSP}` : message)),
    [],
  );
  return [text, announce];
}
