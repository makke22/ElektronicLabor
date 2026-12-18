/**
 * Versuch „Induktion“ (Labor C im Lernpfad):
 * - Magnet bewegen: Stabmagnet hinein, heraus oder ruhend in einer Spule mit 300/900 Wdg., u(t) = −N · dΦ/dt
 * - Faraday (Schalten): zwei Spulen auf dem Schnittbandkern, Primärseite (900 Wdg.) über 1 kΩ am Rechteck
 *   0 … 6 V / 50 Hz, Sekundärspannung u₂ auf dem Oszilloskop – wie am hps-Koffer.
 */
import { useDeferredValue, useMemo, type ReactNode } from 'react';
import { Chart, Oscilloscope, type ChartAxis, type ChartSeries, type ScopeChannel } from '../../charts';
import {
  faraday,
  formatQuantity,
  HPS_CORE,
  HPS_FARADAY,
  magnetRun,
  type HpsCoil,
  type MagnetMotion,
  type TrafoCore,
} from '../../engine';
import { Card } from '../../ui/components/Card';
import { QuantityBadge } from '../../ui/components/QuantityBadge';
import { SegmentedControl } from '../../ui/components/SegmentedControl';
import { Slider } from '../../ui/components/Slider';
import { formatWithUnit } from '../../ui/format';
import { ModuleLayout } from '../shared/ModuleLayout';
import { choiceCodec, numberCodec, usePreset } from '../shared/presets';
import styles from './Magnetfeld.module.css';

type Mode = 'magnet' | 'faraday';
const MODES: { value: Mode; label: string; ariaLabel: string }[] = [
  { value: 'magnet', label: 'Magnet', ariaLabel: 'Magnet bewegen' },
  { value: 'faraday', label: 'Faraday', ariaLabel: 'Faraday (Schalten)' },
];
const MOTIONS: { value: MagnetMotion; label: string }[] = [
  { value: 'in', label: 'hinein' },
  { value: 'out', label: 'heraus' },
  { value: 'rest', label: 'ruht' },
];
const TRAFO_CORE_LABEL: Readonly<Record<TrafoCore, string>> = {
  closed: 'geschlossen',
  gap: 'Luftspalt (Papier)',
  none: 'ohne Kern',
};
const CORES: readonly TrafoCore[] = ['closed', 'gap', 'none'];
const CORE_OPTIONS = CORES.map((c) => ({
  value: c,
  label: c === 'closed' ? 'Kern' : c === 'gap' ? 'Spalt' : 'ohne',
  ariaLabel: TRAFO_CORE_LABEL[c],
}));
const COIL_OPTIONS = HPS_CORE.coils.map((n) => ({ value: String(n) as `${HpsCoil}`, label: String(n) }));
/** Zeitbasis des Oszilloskops in s/Teil */
const TIMEBASES = [2e-3, 0.5e-3, 20e-6] as const;
const TB_OPTIONS = TIMEBASES.map((t) => ({
  value: String(t),
  label: formatQuantity(t, 's'),
  ariaLabel: `${formatQuantity(t, 's', { spoken: true })} je Teil`,
}));

const MODE_CODEC = choiceCodec<Mode>(MODES.map((m) => m.value));
const MOTION_CODEC = choiceCodec<MagnetMotion>(MOTIONS.map((m) => m.value));
const N_CODEC = choiceCodec<HpsCoil>(HPS_CORE.coils);
const V_CODEC = numberCodec(0.1, 2, 0.1);
const CORE_CODEC = choiceCodec<TrafoCore>(CORES);
const TB_CODEC = choiceCodec<number>(TIMEBASES);

const fmt = (v: number, unit: string, digits = 3) => formatQuantity(v, unit, { digits });
const spoken = (v: number, unit: string) => formatQuantity(v, unit, { spoken: true });

const AXIS_T: ChartAxis = { symbol: 't', unit: 's', color: 'label' };
const AXIS_U: ChartAxis = { symbol: 'u', unit: 'V', color: 'voltage' };

/** Volt je Teil (1-2-5), sodass die Spitze höchstens 3,5 Teile hoch ist */
const VPD = [0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5] as const;
const autoVpd = (peak: number) => VPD.find((v) => peak / v <= 3.5) ?? 5;

function MagnetCoilFigure({ motion, N, label }: { motion: MagnetMotion; N: number; label: string }) {
  // Magnet vor der Spule (hinein), in der Spule (ruht) oder dahinter (heraus)
  const mx = motion === 'in' ? 40 : motion === 'rest' ? 140 : 240;
  const turns = N >= 900 ? 14 : 6;
  return (
    <svg viewBox="0 0 360 150" className={styles.figure} role="img" aria-label={label}>
      <rect x={120} y={52} width={120} height={46} rx={4} className={styles.coilBody} />
      {Array.from({ length: turns }, (_, i) => (
        <line
          key={i}
          x1={124 + (i * 112) / (turns - 1)}
          y1={48}
          x2={128 + (i * 112) / (turns - 1)}
          y2={102}
          className={styles.winding}
        />
      ))}
      <rect x={mx} y={64} width={40} height={22} className={`${styles.poleN} ${styles.magnetBody}`} />
      <rect x={mx + 40} y={64} width={40} height={22} className={`${styles.poleS} ${styles.magnetBody}`} />
      <text x={mx + 20} y={81} textAnchor="middle" className={styles.poleText}>
        N
      </text>
      <text x={mx + 60} y={81} textAnchor="middle" className={styles.poleText}>
        S
      </text>
      {motion !== 'rest' && (
        <>
          <line x1={mx + 20} y1={120} x2={mx + 72} y2={120} className={styles.force} />
          <path d={`M${mx + 70} 112 L${mx + 84} 120 L${mx + 70} 128Z`} className={styles.forceHead} />
          <text x={mx + 50} y={144} textAnchor="middle" className={styles.label}>
            v
          </text>
        </>
      )}
      <text x={180} y={30} textAnchor="middle" className={styles.label}>
        Spule N = {N}
      </text>
    </svg>
  );
}

export function Induktion({ selector }: { selector: ReactNode }) {
  const [mode, setMode] = usePreset<Mode>('modus', 'magnet', MODE_CODEC);
  const [N, setN] = usePreset<HpsCoil>('spule', 900, N_CODEC);
  const [motion, setMotion] = usePreset<MagnetMotion>('bewegung', 'in', MOTION_CODEC);
  const [v, setV] = usePreset('v', 0.5, V_CODEC);
  const [N2, setN2] = usePreset<HpsCoil>('n2', 900, N_CODEC);
  const [core, setCore] = usePreset<TrafoCore>('kern2', 'closed', CORE_CODEC);
  const [tb, setTb] = usePreset<number>('zeit', 2e-3, TB_CODEC);

  const live = useMemo(() => ({ N, motion, v }), [N, motion, v]);
  const mp = useDeferredValue(live);
  const run = useMemo(() => magnetRun(mp.N, mp.v, mp.motion, 300), [mp]);
  const series = useMemo<ChartSeries[]>(
    () => [{ label: 'u', spokenLabel: 'induzierte Spannung u', color: 'voltage', values: run.u }],
    [run],
  );
  const signedPeak = run.u.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a), 0);

  const fr = useMemo(() => faraday(N2, core), [N2, core]);
  const v2 = autoVpd(fr.peak);
  const channels = useMemo<readonly [ScopeChannel, ScopeChannel]>(() => {
    const half = 1 / (2 * HPS_FARADAY.f);
    return [
      {
        name: 'Kanal 1: Generator',
        vPerDiv: 2,
        at: (t) => (((t % (2 * half)) + 2 * half) % (2 * half) < half ? HPS_FARADAY.U : 0),
      },
      { name: 'Kanal 2: u₂', vPerDiv: v2, at: (t) => fr.u2(t) },
    ];
  }, [fr, v2]);

  const magnetLabel = `Stabmagnet ${motion === 'in' ? 'wird in die Spule geschoben' : motion === 'out' ? 'wird aus der Spule gezogen' : 'ruht in der Spule'}, ${N} Windungen.`;

  const simulation =
    mode === 'magnet' ? (
      <Card as="section" aria-labelledby="mf-in-title" className={styles.card}>
        <h2 id="mf-in-title" className={styles.cardTitle}>
          Magnet und Spule
        </h2>
        <MagnetCoilFigure motion={motion} N={N} label={magnetLabel} />
        <ul className={styles.results} aria-label="Induzierte Spannung">
          <li>
            <QuantityBadge
              quantity="voltage"
              name="Spitzenspannung"
              symbol="û"
              value={fmt(signedPeak, 'V')}
              unit=""
              size="large"
            />
          </li>
          <li>
            <QuantityBadge quantity="time" symbol="Δt" value={fmt(run.t.at(-1)!, 's')} unit="" />
          </li>
        </ul>
        <p className={styles.note}>
          {motion === 'rest'
            ? 'Der Magnet ruht: Der Fluss ändert sich nicht, also wird keine Spannung induziert.'
            : `u = −N · ΔΦ/Δt: ${motion === 'in' ? 'Der Fluss steigt, u ist negativ' : 'Der Fluss sinkt, u ist positiv'}. Das Vorzeichen zeigt die Richtung nach der Lenzschen Regel.`}
        </p>
      </Card>
    ) : (
      <Card as="section" aria-labelledby="mf-fa-title" className={styles.card}>
        <h2 id="mf-fa-title" className={styles.cardTitle}>
          Faradays Versuch am hps-Koffer
        </h2>
        <p className={styles.note}>
          Primärspule {HPS_FARADAY.N1} Wdg. über {fmt(HPS_FARADAY.R, 'Ω')} am Funktionsgenerator: Rechteck 0 …{' '}
          {HPS_FARADAY.U} V, {HPS_FARADAY.f} Hz. Sekundärspule {N2} Wdg., Kern: {TRAFO_CORE_LABEL[core]}.
        </p>
        <ul className={styles.results} aria-label="Sekundärspannung">
          <li>
            <QuantityBadge
              quantity="voltage"
              name="Spitze der Sekundärspannung"
              symbol="û₂"
              value={fmt(fr.peak, 'V')}
              unit=""
              size="large"
            />
          </li>
          <li>
            <QuantityBadge quantity="time" symbol="τ" value={fmt(fr.tau, 's')} unit="" />
          </li>
        </ul>
        <p className={styles.note}>
          Eine Spannung entsteht nur an den Flanken, solange sich der Strom in der Primärspule ändert. Danach
          klingt sie mit der Zeitkonstante τ = L₁ / R ab.
        </p>
      </Card>
    );

  const secondary =
    mode === 'magnet' ? (
      <Card as="section" aria-labelledby="mf-in-chart" className={styles.card}>
        <h2 id="mf-in-chart" className={styles.cardTitle}>
          Induzierte Spannung über der Zeit
        </h2>
        <Chart
          caption="u(t) an der Spule (Voltmeter mit Spitzenwertanzeige oder Oszilloskop)"
          label="Induzierte Spannung u über der Zeit"
          x={AXIS_T}
          y={AXIS_U}
          xValues={run.t}
          series={series}
          height={220}
          tableEvery={30}
        />
      </Card>
    ) : (
      <Card as="section" aria-labelledby="mf-fa-scope" className={styles.card}>
        <h2 id="mf-fa-scope" className={styles.cardTitle}>
          Oszilloskop
        </h2>
        <Oscilloscope
          tPerDiv={tb}
          periods={HPS_FARADAY.f * tb * 10}
          channels={channels}
          zeroDiv={4}
          label={`Oszilloskop, ${spoken(tb, 's')} je Teil. Kanal 1 Generator 0 bis 6 Volt, 2 Volt je Teil. Kanal 2 Sekundärspannung, Spitze ${spoken(fr.peak, 'V')}, ${spoken(v2, 'V')} je Teil.`}
        />
        <p className={styles.note}>
          Kanal 1 (durchgezogen): Generator, 2 V/Teil · Kanal 2 (gestrichelt): u₂, {fmt(v2, 'V')}/Teil ·{' '}
          {fmt(tb, 's')}/Teil
        </p>
      </Card>
    );

  return (
    <ModuleLayout
      simulation={simulation}
      secondary={secondary}
      inspector={
        <Card as="section" aria-labelledby="mf-in-controls" className={styles.controls}>
          <h2 id="mf-in-controls" className={styles.cardTitle}>
            Versuch
          </h2>
          {selector}
          <div className={styles.group}>
            <span className={styles.groupLabel} aria-hidden="true">
              Art der Induktion
            </span>
            <SegmentedControl label="Art der Induktion" options={MODES} value={mode} onChange={setMode} />
          </div>
          {mode === 'magnet' ? (
            <>
              <div className={styles.group}>
                <span className={styles.groupLabel} aria-hidden="true">
                  Windungen N
                </span>
                <SegmentedControl
                  label="Windungen N"
                  options={COIL_OPTIONS}
                  value={String(N) as `${HpsCoil}`}
                  onChange={(x) => setN(Number(x) as HpsCoil)}
                />
              </div>
              <div className={styles.group}>
                <span className={styles.groupLabel} aria-hidden="true">
                  Bewegung
                </span>
                <SegmentedControl
                  label="Bewegung des Magneten"
                  options={MOTIONS}
                  value={motion}
                  onChange={setMotion}
                />
              </div>
              <Slider
                label="Geschwindigkeit v"
                value={v}
                min={0.1}
                max={2}
                step={0.1}
                onChange={setV}
                disabled={motion === 'rest'}
                format={(x) => formatWithUnit(x, 'm/s', 1)}
                formatSpoken={(x) => formatWithUnit(x, 'Meter pro Sekunde', 1)}
              />
            </>
          ) : (
            <>
              <div className={styles.group}>
                <span className={styles.groupLabel} aria-hidden="true">
                  Sekundärspule N₂
                </span>
                <SegmentedControl
                  label="Sekundärspule N 2, Windungen"
                  options={COIL_OPTIONS}
                  value={String(N2) as `${HpsCoil}`}
                  onChange={(x) => setN2(Number(x) as HpsCoil)}
                />
              </div>
              <div className={styles.group}>
                <span className={styles.groupLabel} aria-hidden="true">
                  Kern
                </span>
                <SegmentedControl label="Kern" options={CORE_OPTIONS} value={core} wrap onChange={setCore} />
              </div>
              <div className={styles.group}>
                <span className={styles.groupLabel} aria-hidden="true">
                  Zeitbasis
                </span>
                <SegmentedControl
                  label="Zeitbasis je Teil"
                  options={TB_OPTIONS}
                  value={String(tb)}
                  onChange={(x) => setTb(Number(x))}
                />
              </div>
            </>
          )}
          <p className={styles.note}>Modellwerte. Am Koffer weichen die Werte ab – vergleiche die Tendenz.</p>
        </Card>
      }
    />
  );
}
