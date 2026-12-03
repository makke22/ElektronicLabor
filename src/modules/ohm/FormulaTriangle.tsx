import { memo, useDeferredValue, useId, useRef, useState, type KeyboardEvent } from 'react';
import { tex } from '../../content';
import { formatQuantity } from '../../engine';
import { Formula } from '../../ui/components/Formula';
import { cx } from '../../ui/cx';
import { texToSpeech } from '../shared/speech';
import styles from './FormulaTriangle.module.css';

export type TriangleQuantity = 'U' | 'R' | 'I';

export interface FormulaTriangleProps {
  /** aktuelle Werte in SI (aus der Engine) */
  U: number;
  I: number;
  R: number;
  /** zu Beginn abgedeckte (gesuchte) Größe */
  initial?: TriangleQuantity;
}

interface Meta {
  name: string;
  unit: string;
  className: string | undefined;
  /** umgestellte Formel */
  formula: string;
  spoken: string;
}

const META: Record<TriangleQuantity, Meta> = {
  U: {
    name: 'Spannung',
    unit: 'V',
    className: styles.voltage,
    formula: 'U = R \\cdot I',
    spoken: 'U gleich R mal I',
  },
  R: {
    name: 'Widerstand',
    unit: 'Ω',
    className: styles.resistance,
    formula: 'R = \\dfrac{U}{I}',
    spoken: 'R gleich U durch I',
  },
  I: {
    name: 'Strom',
    unit: 'A',
    className: styles.current,
    formula: 'I = \\dfrac{U}{R}',
    spoken: 'I gleich U durch R',
  },
};

/** Reihenfolge für die Pfeiltasten: oben, unten links, unten rechts */
const ORDER: readonly TriangleQuantity[] = ['U', 'R', 'I'];

/* Geometrie im viewBox 0 0 240 200: Spitze oben, Bruchstrich bei y = 110, Malstrich bei x = 120 */
const APEX = { x: 120, y: 12 };
const BL = { x: 12, y: 190 };
const BR = { x: 228, y: 190 };
const BAR_Y = 112;
const xOnLeft = (y: number) => APEX.x - ((y - APEX.y) * (APEX.x - BL.x)) / (BL.y - APEX.y);
const xOnRight = (y: number) => APEX.x + ((y - APEX.y) * (BR.x - APEX.x)) / (BR.y - APEX.y);
const barL = xOnLeft(BAR_Y);
const barR = xOnRight(BAR_Y);

const REGION: Record<TriangleQuantity, { path: string; at: { x: number; y: number } }> = {
  U: { path: `M${APEX.x} ${APEX.y}L${barR} ${BAR_Y}L${barL} ${BAR_Y}Z`, at: { x: 120, y: 80 } },
  R: { path: `M${barL} ${BAR_Y}L120 ${BAR_Y}L120 ${BL.y}L${BL.x} ${BL.y}Z`, at: { x: 80, y: 150 } },
  I: { path: `M120 ${BAR_Y}L${barR} ${BAR_Y}L${BR.x} ${BR.y}L120 ${BR.y}Z`, at: { x: 160, y: 150 } },
};

function valueTex(q: TriangleQuantity, U: number, I: number, R: number): string | null {
  const u = tex(U, 'V');
  const i = tex(I, 'A');
  const r = tex(R, 'Ω');
  if (q === 'U') return `U = ${r} \\cdot ${i} = ${u}`;
  if (q === 'I') return `I = \\dfrac{${u}}{${r}} = ${i}`;
  // Ohne Strom lässt sich R nicht aus U und I bestimmen
  return I > 0 ? `R = \\dfrac{${u}}{${i}} = ${r}` : null;
}

/**
 * Live-Formeldreieck: Antippen (oder Pfeiltasten) deckt die gesuchte Größe ab und zeigt die
 * umgestellte Formel – mit den aktuellen Werten aus der Simulation.
 */
export function FormulaTriangle({ U, I, R, initial = 'I' }: FormulaTriangleProps) {
  const [sought, setSought] = useState<TriangleQuantity>(initial);
  const refs = useRef<Partial<Record<TriangleQuantity, HTMLButtonElement | null>>>({});
  const id = useId();
  const values: Record<TriangleQuantity, number> = { U, I, R };
  const meta = META[sought];
  // KaTeX ist teuer: die Formel mit Werten folgt dem Regler mit niedriger Priorität.
  // Beim schnellen Ziehen überspringt React Zwischenstände, Regler und Werte bleiben flüssig.
  const withValues = useDeferredValue(valueTex(sought, U, I, R));

  const move = (delta: number) => {
    const k = ORDER.indexOf(sought);
    const next = ORDER[(k + delta + ORDER.length) % ORDER.length]!;
    setSought(next);
    refs.current[next]?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') move(1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') move(-1);
    else if (e.key === 'Home') move(-ORDER.indexOf(sought));
    else if (e.key === 'End') move(ORDER.length - 1 - ORDER.indexOf(sought));
    else return;
    e.preventDefault();
  };

  return (
    <div className={styles.root}>
      <p id={`${id}-label`} className={styles.instruction}>
        Tippe die Größe an, die du suchst. Das Dreieck deckt sie ab.
      </p>
      <div className={styles.triangle}>
        <svg viewBox="0 0 240 200" className={styles.svg} aria-hidden="true" focusable="false">
          <defs>
            <pattern
              id={`${id}-hatch`}
              width="8"
              height="8"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <line x1="0" y1="0" x2="0" y2="8" className={styles.hatchLine} />
            </pattern>
          </defs>
          {ORDER.map((q) => {
            const covered = q === sought;
            const r = REGION[q];
            return (
              <g key={q} className={cx(styles.region, META[q].className, covered && styles.covered)}>
                <path d={r.path} className={styles.fill} />
                {covered && <path d={r.path} fill={`url(#${id}-hatch)`} className={styles.hatch} />}
                <text x={r.at.x} y={r.at.y} className={styles.symbol} textAnchor="middle">
                  {q}
                </text>
                <text x={r.at.x} y={r.at.y + 24} className={styles.value} textAnchor="middle">
                  {covered ? 'gesucht' : formatQuantity(values[q], META[q].unit)}
                </text>
              </g>
            );
          })}
          <path
            d={`M${APEX.x} ${APEX.y}L${BR.x} ${BR.y}L${BL.x} ${BL.y}Z M${barL} ${BAR_Y}H${barR} M120 ${BAR_Y}V${BL.y}`}
            className={styles.outline}
          />
          <circle cx="120" cy="150" r="5" className={styles.dot} />
        </svg>
        <div role="radiogroup" aria-labelledby={`${id}-label`} className={styles.hits}>
          {ORDER.map((q) => {
            const selected = q === sought;
            return (
              <button
                key={q}
                ref={(el) => {
                  refs.current[q] = el;
                }}
                type="button"
                role="radio"
                aria-checked={selected}
                tabIndex={selected ? 0 : -1}
                aria-label={`${q}, ${META[q].name}, ${formatQuantity(values[q], META[q].unit, { spoken: true })}`}
                className={cx(styles.hit, styles[`hit${q}`])}
                onClick={() => setSought(q)}
                onKeyDown={onKeyDown}
              />
            );
          })}
        </div>
      </div>
      <div className={styles.result}>
        <div aria-live="polite" className={styles.formula}>
          {/* key: neues Element statt geändertem aria-label – sonst melden Screenreader den Wechsel nicht */}
          <Formula key={sought} tex={meta.formula} label={meta.spoken} display />
        </div>
        {withValues ? (
          <ValueFormula tex={withValues} />
        ) : (
          <p className={styles.note}>Bei U = 0 fließt kein Strom. Dann kannst du R so nicht bestimmen.</p>
        )}
      </div>
    </div>
  );
}

/** Formel mit Werten; memo, damit nur ein neuer TeX-Text KaTeX erneut aufruft. */
const ValueFormula = memo(function ValueFormula({ tex: t }: { tex: string }) {
  return <Formula tex={t} label={texToSpeech(t)} display className={styles.values} />;
});
