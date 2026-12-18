import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Chart, type ChartAxis, type ChartMarker, type ChartSeries } from '../../charts';
import { rlScene, SchematicView } from '../../circuit-view';
import { eSeriesValues, inductor, L_VALUES, RE_VALUES } from '../../content';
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
import styles from './InductorDiscover.module.css';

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

/** Vorwiderstand 100 Ω … 1 kΩ: Strom höchstens 120 mA, Spitze höchstens etwa 1,21 kV (12 V / 100 Ω · 10,1 kΩ) */
const R_VALUES = eSeriesValues('E12', 100, 1000);
const R_DEFAULT = R_VALUES.indexOf(100);
const L_DEFAULT = L_VALUES.indexOf(1);

type Mode = 'on' | 'off';
const MODES: { value: Mode; label: string }[] = [
  { value: 'on', label: 'Ein' },
  { value: 'off', label: 'Aus' },
];

const fmt = (v: number, unit: string) => formatQuantity(v, unit);
const spoken = (v: number, unit: string) => formatQuantity(v, unit, { spoken: true });
const fmtTau = (n: number) => `${formatWithUnit(n, '', 1).trim()} τ`;
const RE_OPTIONS = RE_VALUES.map((r) => ({
  value: String(r),
  label: fmt(r, 'Ω'),
  ariaLabel: `${fmt(r, 'Ω')}: ${spoken(r, 'Ω')}`,
}));
/** teilbare Reglerwerte (Lehrermodus) */
const U_CODEC = numberCodec(1, 12, 0.5);
const R_CODEC = listCodec(R_VALUES);
const L_CODEC = listCodec(L_VALUES);
const RE_CODEC = choiceCodec(RE_VALUES);

const AXIS_T: ChartAxis = { symbol: 't', unit: 's', color: 'label' };
const AXIS_I: ChartAxis = { symbol: 'i', unit: 'A', color: 'current' };
const AXIS_U: ChartAxis = { symbol: 'u', unit: 'V', color: 'voltage' };

/** Entdecken: RL-Glied ein- und ausschalten, Zeitverlauf abspielen oder per Regler durchfahren. */
export function InductorDiscover() {
  const [source, setSource] = usePreset('u', 12, U_CODEC);
  const [rIndex, setRIndex] = usePreset('r', R_DEFAULT, R_CODEC);
  const [lIndex, setLIndex] = usePreset('l', L_DEFAULT, L_CODEC);
  const [RE, setRE] = usePreset<number>('re', 1000, RE_CODEC);
  const [mode, setMode] = useState<Mode>('on');
  /** Anfangsstrom der Spule für die aktuelle Kurve */
  const [i0, setI0] = useState(0);
  const [k, setK] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState('');
  const { reduced } = useReducedMotionSafe();

  const R = R_VALUES[rIndex] ?? 100;
  const L = L_VALUES[lIndex] ?? 1;
  const tauOf = (m: Mode, r: number, l: number, re: number) => (m === 'on' ? l / r : l / (r + re));
  const tau = tauOf(mode, R, L, RE);

  // Rechnung und Diagramme laufen unterbrechbar hinter den Reglern her (Frame-Budget)
  const params = useMemo(() => ({ U: source, R, L, RE, mode, i0 }), [source, R, L, RE, mode, i0]);
  const calc = useDeferredValue(params);
  const runTau = tauOf(calc.mode, calc.R, calc.L, calc.RE);
  const scene = useMemo(() => rlScene(calc), [calc]);
  const run = useMemo(
    () =>
      solveTransient(scene.circuit, { tEnd: 5 * tauOf(calc.mode, calc.R, calc.L, calc.RE), steps: STEPS }),
    [scene, calc],
  );

  /** Kurven als normale Arrays, einmal je Rechnung (Charts, Tabelle, Schaltplan) */
  const curves = useMemo(() => {
    const t = Array.from(run.t);
    // Spulenstrom und Spulenspannung; Rundungsreste der Rechnung als 0 zeigen
    const il = Array.from(run.branchCurrents.get('L1') ?? [], (v) => clean(v, I_ZERO));
    const ul = Array.from(run.nodeVoltages.get('a') ?? [], (v) => clean(v, U_ZERO));
    const nodes = [...run.nodeVoltages].map(([n, a]) => [n, Array.from(a, (v) => clean(v, U_ZERO))] as const);
    const branches = [...run.branchCurrents].map(
      ([id, a]) => [id, Array.from(a, (v) => clean(v, I_ZERO))] as const,
    );
    const iSeries: ChartSeries[] = [
      { label: 'Spulenstrom i', spokenLabel: 'Strom durch die Spule', color: 'current', values: il },
      {
        label: '1 τ bis 5 τ',
        spokenLabel: 'Vielfache von tau',
        color: 'label',
        showLine: false,
        marker: 'cross',
        markerSize: 10,
        inTable: false,
        values: il.map((v, j) => (j > 0 && j % PER_TAU === 0 ? v : null)),
      },
    ];
    const uSeries: ChartSeries[] = [
      { label: 'Spulenspannung', spokenLabel: 'Spannung an der Spule', color: 'voltage', values: ul },
    ];
    return { t, il, ul, nodes, branches, iSeries, uSeries };
  }, [run]);
  const { il, ul } = curves;

  /** Momentaufnahme für den Schaltplan */
  const snapshot = useMemo<Solution>(() => {
    const nodeVoltages = new Map<string, number>();
    for (const [n, arr] of curves.nodes) nodeVoltages.set(n, arr[k]!);
    const branchCurrents = new Map<string, number>();
    for (const [id, arr] of curves.branches) branchCurrents.set(id, arr[k]!);
    return { nodeVoltages, branchCurrents, power: new Map(), events: [], ok: true };
  }, [curves, k]);

  const finishedText = (m: Mode, i: number) =>
    m === 'on'
      ? `Nach 5 τ: Es fließt praktisch der volle Strom, i = ${spoken(i, 'A')}.`
      : `Nach 5 τ: Der Strom in der Spule ist praktisch abgebaut, i = ${spoken(i, 'A')}.`;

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
        setStatus(finishedText(calc.mode, il[STEPS] ?? 0));
      }
    }, TICK_MS);
    return () => window.clearInterval(id);
    // k nur beim Start lesen; mode und il gehören zu run (neue Rechnung → neuer Effekt)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, run]);

  /** neue Kurve ab dem aktuellen Zustand (der Strom der Spule springt nie) */
  const restartFromNow = () => {
    setI0(il[k] ?? 0);
    setK(0);
  };
  const deenergize = () => {
    setI0(0);
    setK(0);
    setPlaying(false);
    setMode('on');
    setStatus('Spule stromlos, Schalter auf Ein. Abspielen startet den Einschaltvorgang.');
  };
  /** Versuch 14.2 am hps-Koffer: Spule 100 mH, Widerstand 1 kΩ, Rechteck 6 V (Einschalten wie an der Flanke) */
  const hpsBench = () => {
    setSource(6);
    setRIndex(R_VALUES.indexOf(1000));
    setLIndex(L_VALUES.indexOf(0.1));
    setI0(0);
    setK(0);
    setPlaying(false);
    setMode('on');
    setStatus('Werte vom hps-Koffer: 6 Volt, 1 Kiloohm, 100 Millihenry. Zeitkonstante 100 Mikrosekunden.');
  };

  const switchMode = (m: Mode) => {
    if (m === mode) return;
    const iNow = il[k] ?? 0;
    restartFromNow();
    setMode(m);
    setPlaying(!reduced);
    setStatus(
      m === 'on'
        ? 'Schalter auf Ein gestellt.'
        : iNow === 0
          ? 'Schalter auf Aus gestellt. Es fließt kein Strom, deshalb gibt es keine Spannungsspitze.'
          : `Schalter auf Aus gestellt. Spannungsspitze an der Spule: ${spoken(-iNow * (R + RE), 'V')}.`,
    );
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
        y: curves.il[k]!,
      },
    ],
    [curves, k],
  );
  const uMarkers = useMemo<ChartMarker[]>(
    () => [
      {
        label: 'Jetzt',
        color: 'label',
        marker: 'diamond',
        markerSize: 14,
        x: curves.t[k]!,
        y: curves.ul[k]!,
      },
    ],
    [curves, k],
  );
  const tauRows = [1, 2, 3, 4, 5].map((n) => ({ n, t: n * runTau, i: il[n * PER_TAU]! }));
  const tAt = (j: number) => curves.t[j] ?? 0;

  const togglePlay = () => {
    if (playing) {
      setPlaying(false);
      setStatus(`Angehalten bei ${spoken(t, 's')}, i ${spoken(il[k]!, 'A')}.`);
      return;
    }
    if (k >= STEPS) setK(0);
    // Status leeren: dann ist die Ansage am Ende wieder eine Änderung (auch beim zweiten Mal)
    setStatus('');
    setPlaying(true);
  };

  const iNow = il[k]!;
  const uNow = ul[k]!;
  const peak = ul[0]!;
  const showPeak = calc.mode === 'off' && Math.abs(peak) > 0;

  return (
    <ModuleLayout
      simulation={
        <Card as="section" aria-labelledby="ind-circuit-title" className={styles.circuitCard}>
          <h2 id="ind-circuit-title" className={styles.cardTitle}>
            RL-Glied
          </h2>
          <SchematicView
            scene={scene}
            solution={snapshot}
            annotate={{ voltages: true, currents: true }}
            flow={playing}
            label={`RL-Glied: Quelle ${spoken(source, 'V')}, Widerstand ${spoken(R, 'Ω')}, Spule ${spoken(L, 'H')}, Entladewiderstand ${spoken(RE, 'Ω')}, Schalter auf ${mode === 'on' ? 'Ein' : 'Aus'}`}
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
              <QuantityBadge quantity="current" symbol="i" value={fmt(iNow, 'A')} unit="" size="large" />
            </li>
            <li>
              <QuantityBadge
                quantity="voltage"
                symbol={
                  <>
                    u<sub className={styles.upright}>L</sub>
                  </>
                }
                value={fmt(uNow, 'V')}
                unit=""
                size="large"
              />
            </li>
            <li>
              <QuantityBadge quantity="time" symbol="τ" value={fmt(tau, 's')} unit="" size="large" />
            </li>
          </ul>
          {showPeak && (
            <p className={styles.note}>
              Spannungsspitze beim Abschalten: <i>u</i>
              <sub className={styles.upright}>L</sub>(0) = {fmt(peak, 'V')}
              {Math.abs(peak) > calc.U &&
                ` – ${formatWithUnit(Math.abs(peak) / calc.U, '', 1).trim()}-mal so groß wie U.`}{' '}
              Im Schaltplan dreht sich der Spannungspfeil an der Spule um: Die Spule ist jetzt umgepolt.
            </p>
          )}
          <p className={styles.note}>
            {calc.mode === 'on'
              ? `Strom: ${Math.round((iNow / (calc.U / calc.R)) * 100)} % des Endstroms U/R`
              : `Strom: ${Math.round((iNow / Math.max(1e-12, il[0]!)) * 100)} % des Stroms beim Abschalten`}
          </p>
          <p id="ind-status" role="status" className="visually-hidden">
            {status}
          </p>
        </Card>
      }
      secondary={
        <Card as="section" aria-labelledby="ind-chart-title" className={styles.chartCard}>
          <div className={styles.chartHeader}>
            <h2 id="ind-chart-title" className={styles.cardTitle}>
              Zeitverlauf
            </h2>
            <p className={styles.cardText}>
              Die Kreuze markieren 1 τ bis 5 τ. Die Raute zeigt den aktuellen Zeitpunkt.
            </p>
          </div>
          <Chart
            caption="Strom durch die Spule über der Zeit"
            label={`Strom i über der Zeit, ${mode === 'on' ? 'Einschalten' : 'Ausschalten'}`}
            x={AXIS_T}
            y={AXIS_I}
            xValues={curves.t}
            series={curves.iSeries}
            markers={markers}
            markersInTable={false}
            tableEvery={PER_TAU / 4}
            height={200}
          />
          <Chart
            caption="Spannung an der Spule über der Zeit (negativ: Selbstinduktion beim Abschalten)"
            label={`Spannung u L über der Zeit, ${mode === 'on' ? 'Einschalten' : 'Ausschalten'}`}
            x={AXIS_T}
            y={AXIS_U}
            xValues={curves.t}
            series={curves.uSeries}
            markers={uMarkers}
            markersInTable={false}
            tableEvery={PER_TAU / 4}
            height={160}
          />
          <table className={styles.tauTable}>
            <caption>Strom nach Vielfachen der Zeitkonstante</caption>
            <thead>
              <tr>
                <th scope="col">Zeit</th>
                <th scope="col">
                  <i>i</i>
                </th>
              </tr>
            </thead>
            <tbody>
              {tauRows.map((r) => (
                <tr key={r.n}>
                  <th scope="row">
                    {r.n}&#8239;τ = {fmt(r.t, 's')}
                  </th>
                  <td>{fmt(r.i, 'A')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      }
      inspector={
        <Card as="section" aria-labelledby="ind-controls-title" className={styles.controls}>
          <h2 id="ind-controls-title" className={styles.cardTitle}>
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
              onClick={deenergize}
            >
              Spule stromlos
            </Button>
            <Button variant="tinted" onClick={hpsBench}>
              Werte vom hps-Koffer
            </Button>
          </div>
          <p className={styles.note}>
            hps-Versuch 14.2: Spule 100 mH, 1 kΩ, Funktionsgenerator Rechteck 6 V, 1 kHz. Jede steigende
            Flanke schaltet ein, jede fallende aus (über den Generator statt über R<sub>E</sub>).
          </p>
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
                `${spoken(tAt(j), 's')}, ${formatWithUnit(j / PER_TAU, '', 1).trim()} tau, i ${spoken(il[j] ?? 0, 'A')}`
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
            onChange={(v) => {
              restartFromNow();
              setPlaying(false);
              setRIndex(v);
            }}
            format={(i) => fmt(R_VALUES[i] ?? 0, 'Ω')}
            formatSpoken={(i) => spoken(R_VALUES[i] ?? 0, 'Ω')}
          />
          <Slider
            label="Induktivität L"
            quantity="inductance"
            value={lIndex}
            min={0}
            max={L_VALUES.length - 1}
            step={1}
            onChange={(v) => {
              // L kann nicht bei gleichem Strom springen: neue Spule, stromlos
              // (einmal ansagen, nur wenn vorher Strom floss)
              if ((il[k] ?? 0) !== 0 || i0 !== 0) setStatus('Neue Spule eingesetzt: Die Spule ist stromlos.');
              setI0(0);
              setK(0);
              setPlaying(false);
              setLIndex(v);
            }}
            format={(i) => fmt(L_VALUES[i] ?? 0, 'H')}
            formatSpoken={(i) => spoken(L_VALUES[i] ?? 0, 'H')}
          />
          <div className={styles.field}>
            {/* sichtbare Überschrift; der Gruppenname kommt aus label (keine doppelte Ansage) */}
            <p className={styles.fieldLabel} aria-hidden="true">
              Entladewiderstand R<sub className={styles.upright}>E</sub> (beim Abschalten)
            </p>
            <SegmentedControl
              label="Entladewiderstand R E (beim Abschalten)"
              options={RE_OPTIONS}
              value={String(RE)}
              onChange={(v) => {
                restartFromNow();
                setPlaying(false);
                setRE(Number(v));
              }}
            />
          </div>
        </Card>
      }
    >
      <DiscoverTasks tasks={inductor.discover} />
    </ModuleLayout>
  );
}
