import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Chart, type ChartAxis, type ChartMarker, type ChartSeries } from '../../charts';
import { rcScene, SchematicView, type CapArrangement } from '../../circuit-view';
import { capacitor, C_VALUES, eSeriesValues } from '../../content';
import { formatQuantity, solveTransient, type Solution } from '../../engine';
import { Button } from '../../ui/components/Button';
import { Card } from '../../ui/components/Card';
import { QuantityBadge } from '../../ui/components/QuantityBadge';
import { SegmentedControl } from '../../ui/components/SegmentedControl';
import { Slider } from '../../ui/components/Slider';
import { formatWithUnit } from '../../ui/format';
import { PauseIcon, PlayIcon, RefreshIcon } from '../../ui/icons';
import { useReducedMotionSafe } from '../../ui/motion';
import { DiscoverTasks } from '../shared/DiscoverTasks';
import { ModuleLayout } from '../shared/ModuleLayout';
import { choiceCodec, listCodec, numberCodec, usePreset } from '../shared/presets';
import styles from './CapacitorDiscover.module.css';

/** Stützstellen je Kurve: 0 … 5τ, also 80 Schritte je τ */
const STEPS = 400;
const PER_TAU = STEPS / 5;
/** Wiedergabe: 1 τ dauert 1 s */
const PLAY_MS_PER_TAU = 1000;
/** Bildschirm höchstens 20-mal pro Sekunde aktualisieren (Frame-Budget) */
const TICK_MS = 50;

/** darunter gilt ein Wert als 0 */
const U_ZERO = 1e-6;
const I_ZERO = 1e-9;
const clean = (v: number, eps: number) => (Math.abs(v) < eps ? 0 : v);

const R_VALUES = eSeriesValues('E12', 1000, 100e3);
const R_DEFAULT = R_VALUES.indexOf(10e3);
const C_DEFAULT = C_VALUES.indexOf(100e-6);

const ARRANGEMENTS: { value: CapArrangement; label: string; ariaLabel: string }[] = [
  // zugänglicher Name beginnt mit der sichtbaren Beschriftung (WCAG 2.5.3)
  { value: 'single', label: 'Einer', ariaLabel: 'Einer: ein Kondensator' },
  { value: 'parallel', label: 'Parallel', ariaLabel: 'Parallel: zwei Kondensatoren' },
  { value: 'series', label: 'Reihe', ariaLabel: 'Reihe: zwei Kondensatoren in Reihe' },
];
/** teilbare Reglerwerte (Lehrermodus) */
const U_CODEC = numberCodec(1, 12, 0.5);
const R_CODEC = listCodec(R_VALUES);
const C_CODEC = listCodec(C_VALUES);
const ARRANGEMENT_CODEC = choiceCodec(ARRANGEMENTS.map((a) => a.value));
const MODES: { value: 'charge' | 'discharge'; label: string }[] = [
  { value: 'charge', label: 'Laden' },
  { value: 'discharge', label: 'Entladen' },
];

const fmt = (v: number, unit: string) => formatQuantity(v, unit);
const spoken = (v: number, unit: string) => formatQuantity(v, unit, { spoken: true });
const ARRANGEMENT_TEXT: Readonly<Record<CapArrangement, string>> = {
  single: 'Ein Kondensator',
  parallel: 'Zwei Kondensatoren parallel',
  series: 'Zwei Kondensatoren in Reihe',
};

/** Gesamtkapazität je Anordnung */
function totalCapacitance(C: readonly number[], arrangement: CapArrangement): number {
  if (arrangement === 'parallel') return C[0]! + C[1]!;
  if (arrangement === 'series') return (C[0]! * C[1]!) / (C[0]! + C[1]!);
  return C[0]!;
}

const fmtTau = (n: number) => `${formatWithUnit(n, '', 1).trim()} τ`;

const AXIS_T: ChartAxis = { symbol: 't', unit: 's', color: 'label' };
/** feste Achse: Ziehen am Regler ändert die Beschriftung nicht (Frame-Budget) */
const AXIS_U: ChartAxis = { symbol: 'u', unit: 'V', color: 'voltage', range: [0, 12] };
const AXIS_I: ChartAxis = { symbol: 'i', unit: 'A', color: 'current' };

/** Entdecken: RC-Glied laden und entladen, Zeitverlauf abspielen oder per Regler durchfahren. */
export function CapacitorDiscover() {
  const [source, setSource] = usePreset('u', 9, U_CODEC);
  const [rIndex, setRIndex] = usePreset('r', R_DEFAULT, R_CODEC);
  const [cIndex, setCIndex] = usePreset('c', C_DEFAULT, C_CODEC);
  const [c2Index, setC2Index] = usePreset('c2', C_DEFAULT, C_CODEC);
  const [arrangement, setArrangement] = usePreset<CapArrangement>('anordnung', 'single', ARRANGEMENT_CODEC);
  const [mode, setMode] = useState<'charge' | 'discharge'>('charge');
  /** Anfangsspannungen der Kondensatoren für die aktuelle Kurve */
  const [u0, setU0] = useState<readonly number[]>([0]);
  const [k, setK] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState('');
  const { reduced } = useReducedMotionSafe();

  const R = R_VALUES[rIndex] ?? 10e3;
  const C = useMemo(
    () => (arrangement === 'single' ? [C_VALUES[cIndex]!] : [C_VALUES[cIndex]!, C_VALUES[c2Index]!]),
    [arrangement, cIndex, c2Index],
  );
  const Cges = totalCapacitance(C, arrangement);
  const tau = R * Cges;

  // Rechnung und Diagramme laufen unterbrechbar hinter den Reglern her (Frame-Budget):
  // Regler und Beschriftung folgen sofort, der Zeitverlauf kommt einen Moment später.
  const params = useMemo(
    () => ({ U: source, R, C, arrangement, mode, u0 }),
    [source, R, C, arrangement, mode, u0],
  );
  const calc = useDeferredValue(params);
  const scene = useMemo(() => rcScene(calc), [calc]);
  const run = useMemo(
    () =>
      solveTransient(scene.circuit, {
        tEnd: 5 * calc.R * totalCapacitance(calc.C, calc.arrangement),
        steps: STEPS,
      }),
    [scene, calc],
  );
  const runTau = calc.R * totalCapacitance(calc.C, calc.arrangement);

  /** Kurven als normale Arrays, einmal je Rechnung (Charts, Tabelle, Schaltplan) */
  const curves = useMemo(() => {
    const t = Array.from(run.t);
    // Spannung am Kondensator (bzw. an der ganzen Reihe), Mittelpunkt der Reihe, Ladestrom
    // Rundungsreste der Rechnung (z. B. 100 nV bei t = 0) als 0 zeigen
    const uc = Array.from(run.nodeVoltages.get('c') ?? [], (v) => clean(v, U_ZERO));
    const um = Array.from(run.nodeVoltages.get('m') ?? [], (v) => clean(v, U_ZERO));
    const ic = Array.from(run.branchCurrents.get('R1') ?? [], (v) => clean(v, I_ZERO));
    const nodes = [...run.nodeVoltages].map(([n, a]) => [n, Array.from(a, (v) => clean(v, U_ZERO))] as const);
    const branches = [...run.branchCurrents].map(
      ([id, a]) => [id, Array.from(a, (v) => clean(v, I_ZERO))] as const,
    );
    const uSeries: ChartSeries[] = [
      {
        label: 'Kondensatorspannung u',
        spokenLabel: 'Spannung am Kondensator',
        color: 'voltage',
        values: uc,
      },
      {
        label: '1 τ bis 5 τ',
        spokenLabel: 'Vielfache von tau',
        color: 'label',
        showLine: false,
        marker: 'cross',
        markerSize: 10,
        inTable: false,
        values: uc.map((v, j) => (j > 0 && j % PER_TAU === 0 ? v : null)),
      },
    ];
    const iSeries: ChartSeries[] = [{ label: 'Strom i', spokenLabel: 'Strom', color: 'current', values: ic }];
    return { t, uc, um, ic, nodes, branches, uSeries, iSeries };
  }, [run]);
  const { uc, um, ic } = curves;

  const capVoltages = (j: number): number[] =>
    calc.arrangement === 'series' ? [uc[j]! - um[j]!, um[j]!] : calc.C.map(() => uc[j]!);

  /** Momentaufnahme für den Schaltplan */
  const snapshot = useMemo<Solution>(() => {
    const nodeVoltages = new Map<string, number>();
    for (const [n, arr] of curves.nodes) nodeVoltages.set(n, arr[k]!);
    const branchCurrents = new Map<string, number>();
    for (const [id, arr] of curves.branches) branchCurrents.set(id, arr[k]!);
    return { nodeVoltages, branchCurrents, power: new Map(), events: [], ok: true };
  }, [curves, k]);

  const finishedText = (m: 'charge' | 'discharge', u: number) =>
    m === 'charge'
      ? `Nach 5 τ: Der Kondensator ist praktisch voll, u C = ${spoken(u, 'V')}.`
      : `Nach 5 τ: Der Kondensator ist praktisch leer, u C = ${spoken(u, 'V')}.`;

  // Wiedergabe: Zeit läuft mit 1 τ pro Sekunde, Anzeige höchstens alle 50 ms
  const startRef = useRef<{ t0: number; k0: number } | null>(null);
  useEffect(() => {
    if (!playing) return;
    startRef.current = { t0: performance.now(), k0: k >= STEPS ? 0 : k };
    const id = window.setInterval(() => {
      const s = startRef.current!;
      const next = Math.min(
        STEPS,
        s.k0 + Math.round(((performance.now() - s.t0) / PLAY_MS_PER_TAU) * PER_TAU),
      );
      setK(next);
      if (next >= STEPS) {
        setPlaying(false);
        setStatus(finishedText(mode, uc[STEPS] ?? 0));
      }
    }, TICK_MS);
    return () => window.clearInterval(id);
    // k nur beim Start lesen; mode und uc gehören zu run (neue Rechnung → neuer Effekt)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, run]);

  const percent = (u: number) => {
    const target = calc.mode === 'charge' ? calc.U : 0;
    const start = calc.arrangement === 'series' ? calc.u0.reduce((a, b) => a + b, 0) : (calc.u0[0] ?? 0);
    if (Math.abs(target - start) < 1e-9) return 100;
    return Math.round(((u - start) / (target - start)) * 100);
  };

  /** neue Kurve ab dem aktuellen Zustand */
  const restartFromNow = (next: Partial<{ mode: 'charge' | 'discharge' }> = {}) => {
    setU0(capVoltages(k));
    setK(0);
    if (next.mode) setMode(next.mode);
  };
  const emptyCaps = (count = C.length) => {
    setU0(Array.from({ length: count }, () => 0));
    setK(0);
    setPlaying(false);
  };

  const switchMode = (m: 'charge' | 'discharge') => {
    if (m === mode) return;
    restartFromNow({ mode: m });
    // bei reduzierter Bewegung kein Autostart: Wiedergabe erst mit „Abspielen“
    setPlaying(!reduced);
    setStatus(m === 'charge' ? 'Schalter auf Laden gestellt.' : 'Schalter auf Entladen gestellt.');
  };

  const t = curves.t[k] ?? 0;
  const markers = useMemo<ChartMarker[]>(
    () => [
      {
        label: 'Jetzt',
        color: 'label',
        marker: 'diamond',
        markerSize: 14,
        x: curves.t[k]!,
        y: curves.uc[k]!,
      },
    ],
    [curves, k],
  );
  const iMarkers = useMemo<ChartMarker[]>(
    () => [
      {
        label: 'Jetzt',
        color: 'label',
        marker: 'diamond',
        markerSize: 14,
        x: curves.t[k]!,
        y: curves.ic[k]!,
      },
    ],
    [curves, k],
  );
  const tauRows = [1, 2, 3, 4, 5].map((n) => ({ n, t: n * runTau, u: uc[n * PER_TAU]! }));
  const tAt = (j: number) => curves.t[j] ?? 0;

  const togglePlay = () => {
    if (playing) {
      setPlaying(false);
      setStatus(`Angehalten bei ${spoken(t, 's')}, u C ${spoken(uc[k]!, 'V')}.`);
      return;
    }
    if (k >= STEPS) setK(0);
    // Status leeren: dann ist die Ansage am Ende wieder eine Änderung (auch beim zweiten Mal)
    setStatus('');
    setPlaying(true);
  };

  const ucNow = uc[k]!;
  const iNow = ic[k]!;
  const caps = capVoltages(k);

  return (
    <ModuleLayout
      simulation={
        <Card as="section" aria-labelledby="cap-circuit-title" className={styles.circuitCard}>
          <h2 id="cap-circuit-title" className={styles.cardTitle}>
            RC-Glied
          </h2>
          <SchematicView
            scene={scene}
            solution={snapshot}
            annotate={{ voltages: true, currents: true }}
            flow={playing}
            label={`RC-Glied: Quelle ${spoken(source, 'V')}, Widerstand ${spoken(R, 'Ω')}, ${arrangement === 'single' ? `Kondensator ${spoken(C[0]!, 'F')}` : `zwei Kondensatoren ${arrangement === 'series' ? 'in Reihe' : 'parallel'}`}, Schalter auf ${mode === 'charge' ? 'Laden' : 'Entladen'}`}
            className={styles.schematic}
          />
          <ul className={styles.results} aria-label="Werte zum Zeitpunkt t">
            <li>
              <QuantityBadge
                quantity="time"
                value={`${fmt(t, 's')} (${fmtTau(k / PER_TAU)})`}
                unit=""
                size="large"
              />
            </li>
            <li>
              <QuantityBadge
                quantity="voltage"
                symbol={
                  <>
                    u<sub className={styles.upright}>C</sub>
                  </>
                }
                value={fmt(ucNow, 'V')}
                unit=""
                size="large"
              />
            </li>
            <li>
              <QuantityBadge quantity="current" symbol="i" value={fmt(iNow, 'A')} unit="" size="large" />
            </li>
            <li>
              <QuantityBadge quantity="time" symbol="τ" value={fmt(tau, 's')} unit="" size="large" />
            </li>
            {arrangement !== 'single' && (
              <li>
                <QuantityBadge
                  quantity="capacitance"
                  symbol={
                    <>
                      C<sub className={styles.upright}>ges</sub>
                    </>
                  }
                  value={fmt(Cges, 'F')}
                  unit=""
                  size="large"
                />
              </li>
            )}
          </ul>
          {arrangement === 'series' && (
            <p className={styles.note}>
              Spannungen in Reihe: <i>u</i>
              <sub className={styles.upright}>C1</sub> = {fmt(caps[0]!, 'V')}, <i>u</i>
              <sub className={styles.upright}>C2</sub> = {fmt(caps[1]!, 'V')}.
              {C[0] !== C[1] && ' Am kleineren Kondensator liegt die größere Spannung.'}
            </p>
          )}
          <p className={styles.note}>
            {mode === 'charge' ? 'Ladezustand' : 'Restspannung'}:{' '}
            {mode === 'charge'
              ? `${percent(ucNow)} % des Wegs zur Endspannung`
              : `${Math.round((ucNow / Math.max(1e-12, uc[0]!)) * 100)} % der Anfangsspannung`}
          </p>
          <p id="cap-status" role="status" className="visually-hidden">
            {status}
          </p>
        </Card>
      }
      secondary={
        <Card as="section" aria-labelledby="cap-chart-title" className={styles.chartCard}>
          <div className={styles.chartHeader}>
            <h2 id="cap-chart-title" className={styles.cardTitle}>
              Zeitverlauf
            </h2>
            <p className={styles.cardText}>
              Die Kreuze markieren 1 τ bis 5 τ. Die Raute zeigt den aktuellen Zeitpunkt.
            </p>
          </div>
          <Chart
            caption="Spannung am Kondensator über der Zeit"
            label={`Spannung u C über der Zeit, ${mode === 'charge' ? 'Laden' : 'Entladen'}`}
            x={AXIS_T}
            y={AXIS_U}
            xValues={curves.t}
            series={curves.uSeries}
            markers={markers}
            markersInTable={false}
            tableEvery={PER_TAU / 4}
            height={200}
          />
          <Chart
            caption="Strom über der Zeit (negativ: Entladestrom fließt zurück)"
            label={`Strom i über der Zeit, ${mode === 'charge' ? 'Laden' : 'Entladen'}`}
            x={AXIS_T}
            y={AXIS_I}
            xValues={curves.t}
            series={curves.iSeries}
            markers={iMarkers}
            markersInTable={false}
            tableEvery={PER_TAU / 4}
            height={160}
          />
          <table className={styles.tauTable}>
            <caption>Spannung nach Vielfachen der Zeitkonstante</caption>
            <thead>
              <tr>
                <th scope="col">Zeit</th>
                <th scope="col">
                  <i>u</i>
                  <sub className={styles.upright}>C</sub>
                </th>
              </tr>
            </thead>
            <tbody>
              {tauRows.map((r) => (
                <tr key={r.n}>
                  <th scope="row">
                    {r.n}&#8239;τ = {fmt(r.t, 's')}
                  </th>
                  <td>{fmt(r.u, 'V')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      }
      inspector={
        <Card as="section" aria-labelledby="cap-controls-title" className={styles.controls}>
          <h2 id="cap-controls-title" className={styles.cardTitle}>
            Regler
          </h2>
          <SegmentedControl label="Schalterstellung" options={MODES} value={mode} onChange={switchMode} />
          <div className={styles.playRow}>
            <Button
              icon={
                playing ? (
                  <PauseIcon size="var(--icon-size-small)" />
                ) : (
                  <PlayIcon size="var(--icon-size-small)" />
                )
              }
              onClick={togglePlay}
            >
              {playing ? 'Anhalten' : k >= STEPS ? 'Nochmal abspielen' : 'Abspielen'}
            </Button>
            <Button
              variant="tinted"
              icon={<RefreshIcon size="var(--icon-size-small)" />}
              onClick={() => {
                emptyCaps();
                setStatus('Kondensator geleert, u C 0 Volt.');
              }}
            >
              Kondensator leeren
            </Button>
          </div>
          {/* Fokus auf dem Zeitregler hält die Wiedergabe an: sonst ändert sich sein Wert 20-mal pro Sekunde */}
          <div onFocusCapture={() => setPlaying(false)}>
            <Slider
              label="Zeit t"
              quantity="time"
              value={k}
              min={0}
              max={STEPS}
              step={1}
              largeStep={PER_TAU}
              onChange={(v) => {
                setPlaying(false);
                setK(v);
              }}
              format={(j) => `${fmt(tAt(j), 's')} · ${fmtTau(j / PER_TAU)}`}
              formatSpoken={(j) =>
                `${spoken(tAt(j), 's')}, ${formatWithUnit(j / PER_TAU, '', 1).trim()} tau, u C ${spoken(uc[j] ?? 0, 'V')}`
              }
              hint="Bild auf/ab springt um 1 τ."
            />
          </div>
          <Slider
            label="Spannung U"
            quantity="voltage"
            value={source}
            min={1}
            max={12}
            step={0.5}
            largeStep={1}
            onChange={(v) => {
              restartFromNow();
              setPlaying(false);
              setSource(v);
            }}
            format={(v) => formatWithUnit(v, 'V', 1)}
            formatSpoken={(v) => spoken(v, 'V')}
          />
          <Slider
            label="Widerstand R"
            quantity="resistance"
            value={rIndex}
            min={0}
            max={R_VALUES.length - 1}
            step={1}
            largeStep={12}
            onChange={(v) => {
              restartFromNow();
              setPlaying(false);
              setRIndex(v);
            }}
            format={(i) => fmt(R_VALUES[i] ?? 0, 'Ω')}
            formatSpoken={(i) => spoken(R_VALUES[i] ?? 0, 'Ω')}
          />
          <SegmentedControl
            label="Kondensatoren"
            options={ARRANGEMENTS}
            value={arrangement}
            onChange={(a) => {
              setArrangement(a);
              emptyCaps(a === 'single' ? 1 : 2);
              const Cn = a === 'single' ? [C_VALUES[cIndex]!] : [C_VALUES[cIndex]!, C_VALUES[c2Index]!];
              const Cg = totalCapacitance(Cn, a);
              setStatus(
                `${ARRANGEMENT_TEXT[a]}, C ges ${spoken(Cg, 'F')}, tau ${spoken(R * Cg, 's')}. ${a === 'single' ? 'Der Kondensator ist' : 'Die Kondensatoren sind'} leer.`,
              );
            }}
          />
          <Slider
            label={arrangement === 'single' ? 'Kapazität C' : 'Kapazität C₁'}
            quantity="capacitance"
            value={cIndex}
            min={0}
            max={C_VALUES.length - 1}
            step={1}
            onChange={(v) => {
              emptyCaps();
              setCIndex(v);
            }}
            format={(i) => fmt(C_VALUES[i] ?? 0, 'F')}
            formatSpoken={(i) => spoken(C_VALUES[i] ?? 0, 'F')}
            hint="Ein neuer Kondensator ist leer."
          />
          {arrangement !== 'single' && (
            <Slider
              label="Kapazität C₂"
              quantity="capacitance"
              value={c2Index}
              min={0}
              max={C_VALUES.length - 1}
              step={1}
              onChange={(v) => {
                emptyCaps();
                setC2Index(v);
              }}
              format={(i) => fmt(C_VALUES[i] ?? 0, 'F')}
              formatSpoken={(i) => spoken(C_VALUES[i] ?? 0, 'F')}
            />
          )}
        </Card>
      }
    >
      <DiscoverTasks tasks={capacitor.discover} />
    </ModuleLayout>
  );
}
