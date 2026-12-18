/**
 * Versuch „Leiter im Magnetfeld“ (Leiterschaukel, Labor B2): F = B · I · l, Richtung nach der
 * Linken-Hand-Regel. Das Feld läuft von N (links) nach S (rechts); positiver Strom fließt in das Blatt (×).
 */
import { useMemo, type ReactNode } from 'react';
import { conductorForce, formatQuantity } from '../../engine';
import { Card } from '../../ui/components/Card';
import { QuantityBadge } from '../../ui/components/QuantityBadge';
import { Slider } from '../../ui/components/Slider';
import { Toggle } from '../../ui/components/Toggle';
import { formatWithUnit } from '../../ui/format';
import { ModuleLayout } from '../shared/ModuleLayout';
import { flagCodec, numberCodec, usePreset } from '../shared/presets';
import { forceDown } from './direction';
import styles from './Magnetfeld.module.css';

const B_CODEC = numberCodec(0.05, 1, 0.05);
const I_CODEC = numberCodec(-10, 10, 1);
const L_CODEC = numberCodec(0.05, 0.2, 0.01);
/** größte Kraft im Versuch (1 T · 10 A · 0,2 m) für die Pfeillänge */
const F_MAX = 2;

const fmt = (v: number, unit: string, digits = 3) => formatQuantity(v, unit, { digits });
const spoken = (v: number, unit: string) => formatQuantity(v, unit, { spoken: true });
const cm = (l: number) => `${formatWithUnit(l * 100, 'cm', 0)}`;

export function LeiterImFeld({ selector }: { selector: ReactNode }) {
  const [B, setB] = usePreset('b', 0.2, B_CODEC);
  const [I, setI] = usePreset('strom', 5, I_CODEC);
  const [l, setL] = usePreset('l', 0.1, L_CODEC);
  const [flip, setFlip] = usePreset('feldum', false, flagCodec);

  const F = conductorForce(B, I, l);
  const down = forceDown(I, flip);
  const into = I > 0;
  const len = I === 0 ? 0 : 14 + (Math.abs(F) / F_MAX) * 66;
  const cy = 110;
  const tipY = down ? cy + 22 + len : cy - 22 - len;
  const dirText = I === 0 ? 'keine Kraft' : down ? 'nach unten' : 'nach oben';
  // Feldverstärkung auf der Seite, von der die Kraft weg zeigt
  const strongSide = down ? 'oben' : 'unten';
  const label = `Leiter zwischen Nordpol ${flip ? 'rechts' : 'links'} und Südpol ${flip ? 'links' : 'rechts'}. Strom ${
    I === 0 ? 'aus' : into ? 'fließt in das Blatt hinein' : 'kommt aus dem Blatt heraus'
  }. Kraft ${dirText}.`;

  const lines = useMemo(
    () =>
      [60, 85, 135, 160].map((y) => (
        <g key={y}>
          <line x1={78} y1={y} x2={282} y2={y} className={styles.fieldLine} />
          <path
            d={flip ? `M246 ${y - 4} L238 ${y} L246 ${y + 4}Z` : `M238 ${y - 4} L246 ${y} L238 ${y + 4}Z`}
            className={styles.fieldArrow}
          />
        </g>
      )),
    [flip],
  );

  return (
    <ModuleLayout
      simulation={
        <Card as="section" aria-labelledby="mf-lf-title" className={styles.card}>
          <h2 id="mf-lf-title" className={styles.cardTitle}>
            Leiterschaukel im Hufeisenmagneten
          </h2>
          <svg viewBox="0 0 360 230" className={styles.figure} role="img" aria-label={label}>
            <rect
              x={20}
              y={40}
              width={56}
              height={140}
              className={`${flip ? styles.poleS : styles.poleN} ${styles.magnetBody}`}
            />
            <rect
              x={284}
              y={40}
              width={56}
              height={140}
              className={`${flip ? styles.poleN : styles.poleS} ${styles.magnetBody}`}
            />
            <text x={48} y={118} textAnchor="middle" className={styles.poleText}>
              {flip ? 'S' : 'N'}
            </text>
            <text x={312} y={118} textAnchor="middle" className={styles.poleText}>
              {flip ? 'N' : 'S'}
            </text>
            {lines}
            <circle cx={180} cy={cy} r={18} className={styles.conductor} />
            {I !== 0 &&
              (into ? (
                <path
                  d={`M169 ${cy - 11} L191 ${cy + 11} M191 ${cy - 11} L169 ${cy + 11}`}
                  className={styles.conductorMark}
                />
              ) : (
                <circle cx={180} cy={cy} r={5} className={styles.conductorMark} />
              ))}
            {I !== 0 && (
              <>
                <line
                  x1={180}
                  y1={down ? cy + 20 : cy - 20}
                  x2={180}
                  y2={down ? tipY - 10 : tipY + 10}
                  className={styles.force}
                />
                <path
                  d={
                    down
                      ? `M170 ${tipY - 12} L180 ${tipY} L190 ${tipY - 12}Z`
                      : `M170 ${tipY + 12} L180 ${tipY} L190 ${tipY + 12}Z`
                  }
                  className={styles.forceHead}
                />
                <text x={200} y={(cy + tipY) / 2 + 5} className={styles.labelStrong}>
                  F
                </text>
              </>
            )}
            <text x={180} y={222} textAnchor="middle" className={styles.label}>
              {I === 0 ? 'Kein Strom – keine Kraft' : `Feld ${strongSide} verstärkt – Kraft ${dirText}`}
            </text>
          </svg>
          <ul className={styles.results} aria-label="Kraft auf den Leiter">
            <li>
              <QuantityBadge
                quantity="count"
                name="Kraft"
                symbol="F"
                value={fmt(Math.abs(F), 'N')}
                unit=""
                size="large"
              />
            </li>
            <li>
              <QuantityBadge
                quantity="count"
                name="Richtung"
                symbol="Richtung"
                value={dirText}
                unit=""
                size="large"
              />
            </li>
          </ul>
          <p className={styles.note}>
            F = B · I · l = {fmt(B, 'T')} · {fmt(Math.abs(I), 'A')} · {cm(l)} = {fmt(Math.abs(F), 'N')}.
            Linke-Hand-Regel: Feldlinien in die Handfläche, Finger in Stromrichtung, der Daumen zeigt die
            Kraft.
          </p>
        </Card>
      }
      inspector={
        <Card as="section" aria-labelledby="mf-lf-controls" className={styles.controls}>
          <h2 id="mf-lf-controls" className={styles.cardTitle}>
            Versuch
          </h2>
          {selector}
          <Slider
            label="Flussdichte B"
            value={B}
            min={0.05}
            max={1}
            step={0.05}
            onChange={setB}
            format={(v) => fmt(v, 'T')}
            formatSpoken={(v) => spoken(v, 'T')}
          />
          <Slider
            label="Strom I (positiv: in das Blatt)"
            quantity="current"
            value={I}
            min={-10}
            max={10}
            step={1}
            largeStep={5}
            onChange={setI}
            format={(v) => fmt(v, 'A')}
            formatSpoken={(v) => spoken(v, 'A')}
          />
          <Slider
            label="Leiterlänge l im Feld"
            value={l}
            min={0.05}
            max={0.2}
            step={0.01}
            onChange={setL}
            format={cm}
            formatSpoken={(v) => `${formatWithUnit(v * 100, 'Zentimeter', 0)}`}
          />
          <Toggle label="Magnet umdrehen (Feld umpolen)" checked={flip} onChange={setFlip} />
        </Card>
      }
    />
  );
}
