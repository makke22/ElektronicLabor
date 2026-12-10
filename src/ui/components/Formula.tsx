import { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { cx } from '../cx';
import styles from './Formula.module.css';

export interface FormulaProps {
  /** TeX-Quelltext, z. B. "U = R \\cdot I" */
  tex: string;
  /** Klartext für Screenreader, z. B. „U gleich R mal I“ */
  label: string;
  /** Abgesetzte Formel (eigene Zeile, zentriert) */
  display?: boolean;
  className?: string | undefined;
}

/** Fertig gesetzte Formeln: dieselbe Formel (z. B. im Glossar nach dem Umsortieren) wird nicht neu berechnet */
const cache = new Map<string, string>();
const CACHE_MAX = 500;

function render(tex: string, display: boolean): string {
  const key = `${display ? 'd' : 'i'}:${tex}`;
  let html = cache.get(key);
  if (html === undefined) {
    html = katex.renderToString(tex, {
      displayMode: display,
      throwOnError: false,
      output: 'html',
      strict: false,
    });
    if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value!);
    cache.set(key, html);
  }
  return html;
}

/** KaTeX-Formel; die Grafik ist für Screenreader durch den Klartext ersetzt. */
export function Formula({ tex, label, display = false, className }: FormulaProps) {
  const html = useMemo(() => render(tex, display), [tex, display]);
  const Tag = display ? 'div' : 'span';
  return (
    <Tag
      role="img"
      aria-label={label}
      className={cx(styles.formula, display && styles.display, className)}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
