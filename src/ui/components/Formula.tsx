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

/** KaTeX-Formel; die Grafik ist für Screenreader durch den Klartext ersetzt. */
export function Formula({ tex, label, display = false, className }: FormulaProps) {
  const html = useMemo(
    () =>
      katex.renderToString(tex, { displayMode: display, throwOnError: false, output: 'html', strict: false }),
    [tex, display],
  );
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
