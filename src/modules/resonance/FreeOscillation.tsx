/**
 * Versuch „Freie Schwingung“: Kondensator am Netzgerät laden, dann über R und L entladen.
 * Die Energie pendelt zwischen C und L; der Widerstand macht daraus nach und nach Wärme.
 */
import { useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Chart, type ChartAxis, type ChartMarker, type ChartSeries } from '../../charts';
import { SchematicView, type SwingMode } from '../../circuit-view';
import { resonance } from '../../content';
import { formatQuantity } from '../../engine';
import { Button } from '../../ui/components/Button';
import { Card } from '../../ui/components/Card';
import { QuantityBadge } from '../../ui/components/QuantityBadge';
import { SegmentedControl } from '../../ui/components/SegmentedControl';
import { Slider } from '../../ui/components/Slider';
import { formatWithUnit } from '../../ui/format';
import { PauseIcon, PlayIcon } from '../../ui/icons';
import { useReducedMotionSafe } from '../../ui/motion';
import { DiscoverTasks } from '../shared/DiscoverTasks';
import { ModuleLayout } from '../shared/ModuleLayout';
import { EnergyBars } from './EnergyBars';
import {
  C_CHOICES,
  DAMPING_TEXT,
  freeRun,
  freeScene,
  freeSnapshot,
  L_CHOICES,
  PER_PERIOD,
  PERIODS,
  R_CHOICES,
  STEPS,
} from './experiment';
import { listCodec, numberCodec, usePreset } from '../shared/presets';
import styles from './ResonanceDiscover.module.css';

/** Wiedergabe: eine Periode dauert 2 s; Anzeige höchstens 20-mal pro Sekunde */
const PLAY_MS_PER_PERIOD = 2000;
const TICK_MS = 50;

const fmt = (v: number, unit: string) => formatQuantity(v, unit);
const spoken = (v: number, unit: string) => formatQuantity(v, unit, { spoken: true });

const MODES: { value: SwingMode; label: string }[] = [
  { value: 'charge', label: 'Laden' },
  { value: 'swing', label: 'Schwingen' },
];
/** teilbare Reglerwerte (Lehrermodus) */
const U_CODEC = numberCodec(1, 12, 1);
const R_CODEC = listCodec(R_CHOICES);
const L_CODEC = listCodec(L_CHOICES);
const C_CODEC = listCodec(C_CHOICES);

const AXIS_T: ChartAxis = { symbol: 't', unit: 's', color: 'label' };
const AXIS_U: ChartAxis = { symbol: 'u', unit: 'V', color: 'voltage' };
const AXIS_I: ChartAxis = { symbol: 'i', unit: 'A', color: 'current' };

/** active = false: Versuch ist ausgeblendet (bleibt eingehängt, damit Einstellungen und Fokus erhalten bleiben) */
export function FreeOscillation({ selector, active = true }: { selector: ReactNode; active?: boolean }) {
  const [U0, setU0] = usePreset('u', 10, U_CODEC);
  const [rIndex, setRIndex] = usePreset('r', 0, R_CODEC);
  const [lIndex, setLIndex] = usePreset('l', L_CHOICES.length - 1, L_CODEC);
  const [cIndex, setCIndex] = usePreset('c', C_CHOICES.indexOf(10e-6), C_CODEC);
  const [mode, setMode] = useState<SwingMode>('charge');
  const [k, setK] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState('');
  const { reduced } = useReducedMotionSafe();

  const R = R_CHOICES[rIndex] ?? 0;
  const C = C_CHOICES[cIndex] ?? 10e-6;
  const L = L_CHOICES[lIndex] ?? 1;

  // Rechnung und Diagramme laufen unterbrechbar hinter den Reglern her (Frame-Budget)
  const live = useMemo(() => ({ U0, R, L, C }), [U0, R, L, C]);
  const p = useDeferredValue(live);
  const run = useMemo(() => freeRun(p), [p]);
  const scene = useMemo(() => freeScene(p, mode), [p, mode]);
  const kk = mode === 'charge' ? 0 : k;
  // Schaltplan (Stromfluss, Zählpfeile) ist teurer als Raute und Werte: beim Ziehen nachgeordnet aktualisieren
  const kSchem = useDeferredValue(kk);
  const snapshot = useMemo(() => freeSnapshot(p, mode, run, kSchem), [p, mode, run, kSchem]);

  const curves = useMemo(() => {
    const periodMarks = (v: readonly number[]) => v.map((x, j) => (j > 0 && j % PER_PERIOD === 0 ? x : null));
    const uSeries: ChartSeries[] = [
      {
        label: 'Spannung am Kondensator',
        spokenLabel: 'Spannung am Kondensator',
        color: 'voltage',
        values: run.uC,
      },
      {
        label: '1 T₀ bis 4 T₀',
        spokenLabel: 'Vielfache der Periodendauer',
        color: 'label',
        showLine: false,
        marker: 'cross',
        markerSize: 10,
        inTable: false,
        values: periodMarks(run.uC),
      },
    ];
    const iSeries: ChartSeries[] = [
      { label: 'Strom i', spokenLabel: 'Strom im Schwingkreis', color: 'current', values: run.i },
    ];
    return { uSeries, iSeries };
  }, [run]);

  const markers = useMemo<ChartMarker[]>(
    () => [
      { label: 'Jetzt', color: 'label', marker: 'diamond', markerSize: 14, x: run.t[kk]!, y: run.uC[kk]! },
    ],
    [run, kk],
  );
  const iMarkers = useMemo<ChartMarker[]>(
    () => [
      { label: 'Jetzt', color: 'label', marker: 'diamond', markerSize: 14, x: run.t[kk]!, y: run.i[kk]! },
    ],
    [run, kk],
  );

  const restText = () => {
    const rest = run.W0 > 0 ? ((run.WC[STEPS]! + run.WL[STEPS]!) / run.W0) * 100 : 0;
    return `Nach ${PERIODS} Perioden: Noch ${Math.round(rest)} Prozent der Energie sind im Schwingkreis.`;
  };

  // Wiedergabe: eine Periode in 2 s, Anzeige höchstens alle 50 ms
  const startRef = useRef<{ t0: number; k0: number } | null>(null);
  useEffect(() => {
    if (!playing) return;
    startRef.current = { t0: performance.now(), k0: k >= STEPS ? 0 : k };
    const id = window.setInterval(() => {
      const s = startRef.current!;
      const next = Math.min(
        STEPS,
        s.k0 + Math.round(((performance.now() - s.t0) / PLAY_MS_PER_PERIOD) * PER_PERIOD),
      );
      setK(next);
      if (next >= STEPS) {
        setPlaying(false);
        setStatus(restText());
      }
    }, TICK_MS);
    return () => window.clearInterval(id);
    // k nur beim Start lesen; restText gehört zu run (neue Rechnung → neuer Effekt)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, run]);

  // ausgeblendet: Wiedergabe anhalten (Anpassung während des Renderns, kein Effekt nötig)
  if (!active && playing) setPlaying(false);

  /** jede Änderung am Aufbau: Kondensator neu laden, Schalter auf Laden */
  const rebuild = () => {
    setPlaying(false);
    setK(0);
    if (mode === 'swing')
      setStatus('Aufbau geändert: Der Kondensator ist wieder geladen, Schalter auf Laden.');
    setMode('charge');
  };

  const switchMode = (m: SwingMode) => {
    if (m === mode) return;
    setMode(m);
    setK(0);
    if (m === 'swing') {
      setPlaying(!reduced);
      setStatus(
        reduced
          ? 'Schalter auf Schwingen. Starte die Wiedergabe mit Abspielen oder stell die Zeit mit dem Regler ein.'
          : 'Schalter auf Schwingen: Der Kondensator entlädt sich über die Spule.',
      );
    } else {
      setPlaying(false);
      setStatus(`Schalter auf Laden: Der Kondensator ist auf ${spoken(p.U0, 'V')} geladen.`);
    }
  };

  const togglePlay = () => {
    if (playing) {
      setPlaying(false);
      setStatus(`Angehalten bei ${spoken(run.t[k]!, 's')}.`);
      return;
    }
    if (mode === 'charge') setMode('swing');
    if (k >= STEPS) setK(0);
    setStatus('');
    setPlaying(true);
  };

  const t = run.t[kk]!;
  const uNow = mode === 'charge' ? p.U0 : run.uC[kk]!;
  const iNow = mode === 'charge' ? 0 : run.i[kk]!;
  const WC = mode === 'charge' ? run.W0 : run.WC[kk]!;
  const WL = mode === 'charge' ? 0 : run.WL[kk]!;
  const WR = mode === 'charge' ? 0 : run.WR[kk]!;
  const tAt = (j: number) => run.t[j] ?? 0;

  const schematicLabel = `Schwingkreis: Netzgerät ${spoken(p.U0, 'V')}, Kondensator ${spoken(p.C, 'F')}, ${p.R > 0 ? `Widerstand ${spoken(p.R, 'Ω')}, ` : 'kein Widerstand, '}Spule ${spoken(p.L, 'H')}, Schalter auf ${mode === 'charge' ? 'Laden' : 'Schwingen'}`;
  const tasksEl = useMemo(() => <DiscoverTasks tasks={resonance.discover} />, []);

  return (
    <ModuleLayout
      simulation={
        <Card as="section" aria-labelledby="rs-circuit-title" className={styles.circuitCard}>
          <h2 id="rs-circuit-title" className={styles.cardTitle}>
            Freie Schwingung
          </h2>
          <SchematicView
            scene={scene}
            solution={snapshot}
            annotate={{ voltages: true, currents: true }}
            flow={playing}
            label={schematicLabel}
            className={styles.schematic}
          />
          <ul className={styles.results} aria-label="Kennwerte">
            <li>
              <QuantityBadge
                quantity="frequency"
                symbol={
                  <>
                    f<sub className={styles.upright}>0</sub>
                  </>
                }
                name="Resonanzfrequenz"
                value={fmt(run.f0, 'Hz')}
                unit=""
              />
            </li>
            <li>
              <QuantityBadge
                quantity="time"
                symbol={
                  <>
                    T<sub className={styles.upright}>0</sub>
                  </>
                }
                name="Periodendauer"
                value={fmt(run.T0, 's')}
                unit=""
              />
            </li>
          </ul>
          <p className={styles.note}>
            {DAMPING_TEXT[run.damping]}. Grenzfall bei <i>R</i> = 2√(<i>L</i>/<i>C</i>) = {fmt(run.Rc, 'Ω')}.
          </p>
          <ul className={styles.results} aria-label="Werte zum Zeitpunkt t">
            <li>
              <QuantityBadge quantity="time" value={fmt(t, 's')} unit="" size="large" />
            </li>
            <li>
              <QuantityBadge
                quantity="voltage"
                symbol={
                  <>
                    u<sub className={styles.upright}>C</sub>
                  </>
                }
                value={fmt(uNow, 'V')}
                unit=""
                size="large"
              />
            </li>
            <li>
              <QuantityBadge quantity="current" symbol="i" value={fmt(iNow, 'A')} unit="" size="large" />
            </li>
          </ul>
          <p id="rs-status" role="status" className="visually-hidden">
            {status}
          </p>
        </Card>
      }
      secondary={
        <>
          <Card as="section" aria-labelledby="rs-energy-title" className={styles.energyCard}>
            <h2 id="rs-energy-title" className={styles.cardTitle}>
              Energie
            </h2>
            <EnergyBars WC={WC} WL={WL} WR={WR} W0={run.W0} />
            <p className={styles.note}>
              Anfangsenergie <i>W</i> = ½ · <i>C</i> · <i>U</i>
              <sub className={styles.upright}>0</sub>² = {fmt(run.W0, 'J')}
            </p>
          </Card>
          <Card as="section" aria-labelledby="rs-chart-title" className={styles.chartCard}>
            <div className={styles.chartHeader}>
              <h2 id="rs-chart-title" className={styles.cardTitle}>
                Zeitverlauf
              </h2>
              <p className={styles.cardText}>
                Die Kreuze markieren 1 T₀ bis 4 T₀ (ungedämpft). Mit Dämpfung schwingt der Kreis etwas
                langsamer. Die Raute zeigt den aktuellen Zeitpunkt.
              </p>
            </div>
            <Chart
              caption="Spannung am Kondensator über der Zeit"
              label={`Spannung u C über der Zeit, ${DAMPING_TEXT[run.damping]}`}
              x={AXIS_T}
              y={AXIS_U}
              xValues={run.t}
              series={curves.uSeries}
              markers={markers}
              markersInTable={false}
              tableEvery={PER_PERIOD / 4}
              height={180}
            />
            <Chart
              caption="Strom im Schwingkreis über der Zeit"
              label={`Strom i über der Zeit, ${DAMPING_TEXT[run.damping]}`}
              x={AXIS_T}
              y={AXIS_I}
              xValues={run.t}
              series={curves.iSeries}
              markers={iMarkers}
              markersInTable={false}
              tableEvery={PER_PERIOD / 4}
              height={160}
            />
          </Card>
        </>
      }
      inspector={
        <Card as="section" aria-labelledby="rs-controls-title" className={styles.controls}>
          <h2 id="rs-controls-title" className={styles.cardTitle}>
            Versuch
          </h2>
          {selector}
          <SegmentedControl label="Schalter" options={MODES} value={mode} onChange={switchMode} />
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
          </div>
          {/* Fokus auf dem Zeitregler hält die Wiedergabe an: sonst ändert sich sein Wert 20-mal pro Sekunde */}
          <div
            onFocusCapture={() => {
              if (!playing) return;
              setPlaying(false);
              setStatus(`Wiedergabe angehalten bei ${spoken(run.t[k]!, 's')}.`);
            }}
          >
            <Slider
              label="Zeit t"
              quantity="time"
              value={kk}
              min={0}
              max={STEPS}
              step={1}
              largeStep={PER_PERIOD / 4}
              disabled={mode === 'charge'}
              onChange={(v) => {
                setPlaying(false);
                setK(v);
              }}
              format={(j) => fmt(tAt(j), 's')}
              formatSpoken={(j) =>
                `${spoken(tAt(j), 's')}, u C ${spoken(run.uC[j] ?? 0, 'V')}, i ${spoken(run.i[j] ?? 0, 'A')}`
              }
              hint="Bild auf/ab springt um eine Viertelperiode."
            />
          </div>
          <Slider
            label="Ladespannung U₀"
            quantity="voltage"
            value={U0}
            min={1}
            max={12}
            step={1}
            onChange={(v) => {
              rebuild();
              setU0(v);
            }}
            format={(v) => formatWithUnit(v, 'V', 0)}
            formatSpoken={(v) => spoken(v, 'V')}
          />
          <Slider
            label="Widerstand R"
            quantity="resistance"
            value={rIndex}
            min={0}
            max={R_CHOICES.length - 1}
            step={1}
            onChange={(v) => {
              rebuild();
              setRIndex(v);
            }}
            format={(i) => ((R_CHOICES[i] ?? 0) === 0 ? 'kein R' : fmt(R_CHOICES[i]!, 'Ω'))}
            formatSpoken={(i) => ((R_CHOICES[i] ?? 0) === 0 ? 'kein Widerstand' : spoken(R_CHOICES[i]!, 'Ω'))}
          />
          <Slider
            label="Kapazität C"
            quantity="capacitance"
            value={cIndex}
            min={0}
            max={C_CHOICES.length - 1}
            step={1}
            onChange={(v) => {
              rebuild();
              setCIndex(v);
            }}
            format={(i) => fmt(C_CHOICES[i] ?? 0, 'F')}
            formatSpoken={(i) => spoken(C_CHOICES[i] ?? 0, 'F')}
          />
          <Slider
            label="Induktivität L"
            quantity="inductance"
            value={lIndex}
            min={0}
            max={L_CHOICES.length - 1}
            step={1}
            onChange={(i) => {
              rebuild();
              setLIndex(i);
            }}
            format={(i) => fmt(L_CHOICES[i] ?? 1, 'H')}
            formatSpoken={(i) => spoken(L_CHOICES[i] ?? 1, 'H')}
          />
        </Card>
      }
    >
      {tasksEl}
    </ModuleLayout>
  );
}
