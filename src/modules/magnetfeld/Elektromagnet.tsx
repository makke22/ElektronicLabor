/**
 * Versuch „Elektromagnet“ (Labor A und B1 im Lernpfad Magnetismus): hps-Spule 300 oder 900 Windungen,
 * Gleichstrom bis 150 mA, Kern: ohne, U-Teil, geschlossen (U + I) oder mit 1 bzw. 2 Blatt Papier.
 * Zeigt Θ, H, B, μ_r und die Haltekraft, dazu den Arbeitspunkt auf der Magnetisierungskennlinie.
 */
import { useDeferredValue, useMemo, type ReactNode } from 'react';
import { Chart, type ChartAxis, type ChartMarker, type ChartSeries } from '../../charts';
import {
  electromagnet,
  ELECTRICAL_STEEL,
  formatQuantity,
  HPS_CORE,
  type HpsCoil,
  type MagnetCore,
} from '../../engine';
import { Callout } from '../../ui/components/Callout';
import { Card } from '../../ui/components/Card';
import { QuantityBadge } from '../../ui/components/QuantityBadge';
import { SegmentedControl } from '../../ui/components/SegmentedControl';
import { Slider } from '../../ui/components/Slider';
import { Toggle } from '../../ui/components/Toggle';
import { formatWithUnit } from '../../ui/format';
import { ModuleLayout } from '../shared/ModuleLayout';
import { choiceCodec, flagCodec, numberCodec, usePreset } from '../shared/presets';
import styles from './Magnetfeld.module.css';

const COILS = HPS_CORE.coils;
const COIL_OPTIONS = COILS.map((n) => ({ value: String(n) as `${HpsCoil}`, label: String(n) }));
const CORES: readonly MagnetCore[] = ['air', 'half', 'closed', 'paper1', 'paper2'];
const CORE_LABEL: Readonly<Record<MagnetCore, string>> = {
  air: 'ohne Kern',
  half: 'U-Teil',
  closed: 'geschlossen',
  paper1: '1 Blatt Papier',
  paper2: '2 Blatt Papier',
};
type CoreBase = 'air' | 'half' | 'closed';
const BASE_OPTIONS: { value: CoreBase; label: string; ariaLabel: string }[] = [
  { value: 'air', label: 'ohne', ariaLabel: 'ohne Kern' },
  { value: 'half', label: 'U-Teil', ariaLabel: 'nur U-Teil' },
  { value: 'closed', label: 'U + I', ariaLabel: 'geschlossen, U- und I-Teil' },
];
const PAPER_OPTIONS = [
  { value: '0', label: 'kein', ariaLabel: 'kein Papier' },
  { value: '1', label: '1 Blatt', ariaLabel: '1 Blatt Papier' },
  { value: '2', label: '2 Blatt', ariaLabel: '2 Blatt Papier' },
];
const baseOf = (c: MagnetCore): CoreBase => (c === 'air' || c === 'half' ? c : 'closed');
const papersOf = (c: MagnetCore) => (c === 'paper1' ? 1 : c === 'paper2' ? 2 : 0);
const coreOf = (base: CoreBase, papers: number): MagnetCore =>
  base !== 'closed' ? base : papers === 1 ? 'paper1' : papers === 2 ? 'paper2' : 'closed';
const I_CODEC = numberCodec(0, HPS_CORE.iMax, 0.01);
const N_CODEC = choiceCodec<HpsCoil>(COILS);
const CORE_CODEC = choiceCodec<MagnetCore>(CORES);

const fmt = (v: number, unit: string, digits = 3) => formatQuantity(v, unit, { digits });
const spoken = (v: number, unit: string) => formatQuantity(v, unit, { spoken: true });

/** Kennlinie als Diagramm bis 2500 A/m (wie im Arbeitsblatt) */
const H_MAX = 2500;
const CURVE = ELECTRICAL_STEEL.filter(([h]) => h <= H_MAX);
const AXIS_H: ChartAxis = { symbol: 'H', unit: 'A/m', color: 'label', range: [0, H_MAX] };
const AXIS_B: ChartAxis = { symbol: 'B', unit: 'T', color: 'label', range: [0, 2] };
const SERIES: readonly ChartSeries[] = [
  { label: 'Elektroblech', color: 'label', values: CURVE.map(([, b]) => b) },
];
const X_VALUES = CURVE.map(([h]) => h);

/** Anzahl der gezeichneten Feldlinien: wächst mit dem Logarithmus von B */
function lineCount(B: number): number {
  if (B <= 0) return 0;
  return Math.max(1, Math.min(6, Math.round(Math.log10(B / 1e-4) * 1.6)));
}

function Arrow({ x, y, dir }: { x: number; y: number; dir: 'l' | 'r' | 'u' | 'd' }) {
  const d = {
    r: `M${x - 5} ${y - 4} L${x + 3} ${y} L${x - 5} ${y + 4}Z`,
    l: `M${x + 5} ${y - 4} L${x - 3} ${y} L${x + 5} ${y + 4}Z`,
    d: `M${x - 4} ${y - 5} L${x} ${y + 3} L${x + 4} ${y - 5}Z`,
    u: `M${x - 4} ${y + 5} L${x} ${y - 3} L${x + 4} ${y + 5}Z`,
  }[dir];
  return <path d={d} className={styles.fieldArrow} />;
}

function Pole({ x, y, north }: { x: number; y: number; north: boolean }) {
  return (
    <g>
      <circle cx={x} cy={y} r={13} className={north ? styles.poleN : styles.poleS} />
      <text x={x} y={y + 6} textAnchor="middle" className={styles.poleText}>
        {north ? 'N' : 'S'}
      </text>
    </g>
  );
}

/** Bild des Elektromagneten: Spule auf dem oberen Joch des Kerns bzw. Luftspule, Feldlinien, Pole */
export function MagnetFigure({
  core,
  B,
  reverse,
  label,
}: {
  core: MagnetCore;
  B: number;
  reverse: boolean;
  label: string;
}) {
  const n = lineCount(Math.abs(B));
  const lines: ReactNode[] = [];
  // Strom vorwärts: Feld im Joch von links nach rechts → Nordpol rechts (Luftspule) bzw. am rechten Schenkel
  const right = !reverse;
  if (core === 'air') {
    for (let k = 0; k < n; k++) {
      const rx = 70 + k * 14;
      const ry = 22 + k * 11;
      lines.push(<ellipse key={k} cx={180} cy={100} rx={rx} ry={ry} className={styles.fieldLine} />);
      lines.push(<Arrow key={`a${k}`} x={180} y={100 - ry} dir={right ? 'l' : 'r'} />);
    }
  } else if (core === 'half') {
    for (let k = 0; k < n; k++) {
      const r = 20 + k * 9;
      lines.push(
        <path
          key={k}
          d={`M116 150 C 116 ${170 + r * 1.5}, 244 ${170 + r * 1.5}, 244 150`}
          className={styles.fieldLine}
        />,
      );
      lines.push(<Arrow key={`a${k}`} x={180} y={150 + r * 1.12} dir={right ? 'l' : 'r'} />);
    }
  } else {
    for (let k = 0; k < Math.min(n, 3); k++) {
      const o = k * 4 - 4;
      lines.push(
        <path
          key={k}
          d={`M${116 + o} ${150 - o} V${56 + o} H${244 - o} V${150 - o}`}
          className={styles.fieldLine}
        />,
      );
    }
    lines.push(<Arrow key="a" x={180} y={56} dir={right ? 'r' : 'l'} />);
  }

  const showIron = core !== 'air';
  const closed = core === 'closed' || core === 'paper1' || core === 'paper2';
  const sheets = core === 'paper1' ? 1 : core === 'paper2' ? 2 : 0;
  const coilX = 140;
  const coilY = showIron ? 40 : 82;
  return (
    <svg viewBox="0 0 360 250" className={styles.figure} role="img" aria-label={label}>
      {showIron && <path d="M104 44 H256 V150 H232 V68 H128 V150 H104 Z" className={styles.iron} />}
      {closed && sheets > 0 && (
        <>
          <rect x={104} y={150} width={24} height={sheets * 4} className={styles.paper} />
          <rect x={232} y={150} width={24} height={sheets * 4} className={styles.paper} />
        </>
      )}
      {closed && <rect x={104} y={150 + sheets * 4} width={152} height={22} className={styles.iron} />}
      <rect x={coilX} y={coilY} width={80} height={36} rx={4} className={styles.coilBody} />
      {Array.from({ length: 9 }, (_, i) => (
        <line
          key={i}
          x1={coilX + 6 + i * 8.5}
          y1={coilY - 3}
          x2={coilX + 9 + i * 8.5}
          y2={coilY + 39}
          className={styles.winding}
        />
      ))}
      {lines}
      {core === 'air' && (
        <>
          <Pole x={right ? 236 : 124} y={100} north />
          <Pole x={right ? 124 : 236} y={100} north={false} />
        </>
      )}
      {core === 'half' && (
        <>
          <Pole x={right ? 244 : 116} y={136} north />
          <Pole x={right ? 116 : 244} y={136} north={false} />
        </>
      )}
      {closed && (
        <text x={180} y={232} textAnchor="middle" className={styles.label}>
          Feldlinien laufen im Eisen im Kreis
        </text>
      )}
      <text x={180} y={coilY - 10} textAnchor="middle" className={styles.label}>
        Spule
      </text>
    </svg>
  );
}

export function Elektromagnet({ selector }: { selector: ReactNode }) {
  const [N, setN] = usePreset<HpsCoil>('n', 900, N_CODEC);
  const [I, setI] = usePreset('i', 0.1, I_CODEC);
  const [core, setCore] = usePreset<MagnetCore>('kern', 'half', CORE_CODEC);
  const [reverse, setReverse] = usePreset('umpolen', false, flagCodec);

  const live = useMemo(() => ({ N, I, core }), [N, I, core]);
  const p = useDeferredValue(live);
  const r = useMemo(() => electromagnet(p.N, p.I, p.core), [p]);
  const onCurve = p.core !== 'air' && p.core !== 'half' && r.H <= H_MAX;
  const markers = useMemo<ChartMarker[]>(
    () => [
      {
        label: 'Arbeitspunkt',
        color: 'current',
        marker: 'diamond',
        markerSize: 14,
        x: onCurve ? r.H : null,
        y: onCurve ? r.B : null,
      },
    ],
    [onCurve, r.H, r.B],
  );

  const figureLabel = `Elektromagnet: Spule mit ${p.N} Windungen, ${CORE_LABEL[p.core]}, Flussdichte ${spoken(r.B, 'T')}.${
    p.core === 'air' || p.core === 'half' ? ` Nordpol ${reverse ? 'links' : 'rechts'}.` : ''
  }`;

  return (
    <ModuleLayout
      simulation={
        <Card as="section" aria-labelledby="mf-em-title" className={styles.card}>
          <h2 id="mf-em-title" className={styles.cardTitle}>
            Elektromagnet
          </h2>
          <MagnetFigure core={p.core} B={r.B} reverse={reverse} label={figureLabel} />
          <ul className={styles.results} aria-label="Magnetische Größen">
            <li>
              <QuantityBadge
                quantity="current"
                name="Durchflutung"
                symbol="Θ"
                value={fmt(r.theta, 'A')}
                unit=""
                size="large"
              />
            </li>
            {p.core !== 'half' && (
              <li>
                <QuantityBadge
                  quantity="count"
                  name={p.core === 'air' ? 'Feldstärke' : 'Feldstärke im Eisen'}
                  symbol={
                    p.core === 'air' ? (
                      'H'
                    ) : (
                      <>
                        H<sub>Fe</sub>
                      </>
                    )
                  }
                  value={fmt(r.H, 'A/m')}
                  unit=""
                  size="large"
                />
              </li>
            )}
            <li>
              <QuantityBadge
                quantity="count"
                name="Flussdichte"
                symbol="B"
                value={fmt(r.B, 'T')}
                unit=""
                size="large"
              />
            </li>
            <li>
              <QuantityBadge quantity="count" name="Fluss" symbol="Φ" value={fmt(r.flux, 'Wb')} unit="" />
            </li>
            {p.core !== 'air' && p.core !== 'half' && (
              <li>
                <QuantityBadge
                  quantity="count"
                  name="Permeabilitätszahl"
                  symbol={
                    <>
                      μ<sub>r</sub>
                    </>
                  }
                  value={formatWithUnit(Math.round(r.muR), '', 0).trim()}
                  unit=""
                />
              </li>
            )}
            {r.force !== null && (
              <li>
                <QuantityBadge
                  quantity="count"
                  name="Haltekraft"
                  symbol="F"
                  value={fmt(r.force, 'N', 2)}
                  unit=""
                />
              </li>
            )}
          </ul>
          <p className={styles.note}>
            {p.core === 'air'
              ? `Luftspule (${fmt(HPS_CORE.coilLength, 'm')} lang): H = Θ / l, B = μ₀ · H.`
              : p.core === 'half'
                ? 'Nur das U-Teil: Das Feld muss sich durch die Luft schließen. Halte Büroklammern an die Pole.'
                : `Von Θ = ${fmt(r.theta, 'A')} braucht das Eisen ${fmt(r.H * HPS_CORE.lFe, 'A')}, der Rest ${fmt(Math.max(0, r.theta - r.H * HPS_CORE.lFe), 'A')} fällt am Luftspalt ab. Haltekraft F = B² · A / (2 μ₀) mit beiden Polflächen.`}
          </p>
          <p className={styles.note}>
            Modellwerte (typische Kennlinie, angenommene Kernmaße). Am Koffer zählt die Tendenz.
          </p>
        </Card>
      }
      secondary={
        <Card as="section" aria-labelledby="mf-kl-title" className={styles.card}>
          <h2 id="mf-kl-title" className={styles.cardTitle}>
            Magnetisierungskennlinie
          </h2>
          <Chart
            caption="Elektroblech, Neukurve (typische Werte)"
            label="Magnetisierungskennlinie: Flussdichte B über der Feldstärke H"
            x={AXIS_H}
            y={AXIS_B}
            xValues={X_VALUES}
            series={SERIES}
            markers={markers}
            markersInTable={false}
            height={240}
          />
          <p className={styles.note}>
            {p.core === 'air'
              ? 'Ohne Eisen gilt die Kennlinie nicht: B = μ₀ · H ist so klein, dass es hier auf der H-Achse läge.'
              : p.core === 'half'
                ? 'Beim offenen U-Teil bestimmt der lange Weg durch die Luft das Feld: Das Eisen arbeitet ganz unten auf der Kennlinie.'
                : onCurve
                  ? `Arbeitspunkt im Eisen: H = ${fmt(r.H, 'A/m')}, B = ${fmt(r.B, 'T')}.`
                  : 'Der Arbeitspunkt liegt rechts außerhalb des Bildes.'}
          </p>
        </Card>
      }
      inspector={
        <Card as="section" aria-labelledby="mf-em-controls" className={styles.controls}>
          <h2 id="mf-em-controls" className={styles.cardTitle}>
            Versuch
          </h2>
          {selector}
          <div className={styles.group}>
            <span className={styles.groupLabel} aria-hidden="true">
              Windungen N
            </span>
            <SegmentedControl
              label="Windungen N"
              options={COIL_OPTIONS}
              value={String(N) as `${HpsCoil}`}
              onChange={(v) => setN(Number(v) as HpsCoil)}
            />
          </div>
          <Slider
            label="Strom I"
            quantity="current"
            value={I}
            min={0}
            max={HPS_CORE.iMax}
            step={0.01}
            largeStep={0.05}
            onChange={setI}
            format={(v) => fmt(v, 'A')}
            formatSpoken={(v) => spoken(v, 'A')}
          />
          <div className={styles.group}>
            <span className={styles.groupLabel} aria-hidden="true">
              Kern
            </span>
            <SegmentedControl
              label="Kern"
              options={BASE_OPTIONS}
              value={baseOf(core)}
              onChange={(b) => setCore(coreOf(b, papersOf(core)))}
            />
          </div>
          {baseOf(core) === 'closed' && (
            <div className={styles.group}>
              <span className={styles.groupLabel} aria-hidden="true">
                Papier zwischen U- und I-Teil
              </span>
              <SegmentedControl
                label="Papier zwischen U- und I-Teil"
                options={PAPER_OPTIONS}
                value={String(papersOf(core))}
                onChange={(n) => setCore(coreOf('closed', Number(n)))}
              />
            </div>
          )}
          <Toggle label="Strom umpolen" checked={reverse} onChange={setReverse} />
          <Callout variant="info" title="Am hps-Koffer">
            Höchstens {fmt(HPS_CORE.iMax, 'A')} und höchstens 1 Minute einschalten. Den Strom stellst du mit
            der Spannung am Netzgerät ein und kontrollierst ihn mit dem Multimeter.
          </Callout>
        </Card>
      }
    />
  );
}
