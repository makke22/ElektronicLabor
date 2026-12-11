import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type uPlot from 'uplot';
import { Chart, type ChartAxis, type ChartMarker, type ChartSeries } from '../../charts';
import { SchematicView, type AcFigure, type Scene, type SupercapSetup } from '../../circuit-view';
import { KOFFER_R, supercap } from '../../content';
import { SUPERCAP, type Solution } from '../../engine';
import { Button } from '../../ui/components/Button';
import { Callout } from '../../ui/components/Callout';
import { Card } from '../../ui/components/Card';
import { QuantityBadge } from '../../ui/components/QuantityBadge';
import { SegmentedControl } from '../../ui/components/SegmentedControl';
import { Toggle } from '../../ui/components/Toggle';
import { cx } from '../../ui/cx';
import { formatWithUnit } from '../../ui/format';
import { PauseIcon, PlayIcon, RefreshIcon } from '../../ui/icons';
import { DiscoverTasks } from '../shared/DiscoverTasks';
import { FIGURE_OPTIONS, isAc, type Figure } from './figures';
import { ModuleLayout } from '../shared/ModuleLayout';
import {
  capCount,
  clock,
  computeRun,
  faultOnSwitch,
  fromSupply,
  HORIZON,
  indexAt,
  measureMarks,
  randomSupercaps,
  sceneOf,
  STEP,
  surgeCrossing,
  toTsv,
  type ExperimentParams,
  type Fault,
  type Run,
  type Segment,
} from './experiment';
import { SettlingSlider } from './SettlingSlider';
import styles from './SupercapDiscover.module.css';

/** Anzeige höchstens 10-mal pro Sekunde aktualisieren */
const TICK_MS = 100;
/** Entladestation: interner Widerstand und „leer“-Grenze laut Anweisung */
const STATION_R = 10;
const EMPTY_U = 0.05;
/** LED: gut sichtbar über 3 mA, schwach über 1 mA, aus unter 0,5 mA */
const LED_BRIGHT = 3e-3;
const LED_WEAK = 1e-3;
const LED_OFF = 0.5e-3;

const R_CHOICES: readonly number[] = [0, ...KOFFER_R];
const rIndexOf = (r: number) => Math.max(0, R_CHOICES.indexOf(r));

type Level = '1' | '2' | '3';
interface SetupInfo {
  fig: string;
  level: Level;
  stage: string;
  title: string;
  /** Diagrammfenster in min */
  window: number;
  /** Startspannung je Superkondensator in V */
  u0: number;
  R: number;
}
const SETUPS: Readonly<Record<SupercapSetup, SetupInfo>> = {
  charge: {
    fig: 'Abb. 1',
    level: '1',
    stage: 'Stufe 1',
    title: 'Laden über Vorwiderstand',
    window: 10,
    u0: 0,
    R: 22,
  },
  discharge: {
    fig: 'Abb. 2',
    level: '2',
    stage: 'Stufe 2B',
    title: 'Entladen über Widerstand',
    window: 10,
    u0: 2.5,
    R: 22,
  },
  led: {
    fig: 'Abb. 3',
    level: '2',
    stage: 'Stufe 2A',
    title: 'LED am geladenen Supercap',
    window: 240,
    u0: 2.5,
    R: 33,
  },
  parallel: {
    fig: 'Abb. 6',
    level: '3',
    stage: 'Stufe 3b',
    title: 'Zwei Supercaps parallel laden',
    window: 10,
    u0: 0,
    R: 22,
  },
  series: {
    fig: 'Abb. 7',
    level: '3',
    stage: 'Stufe 3b',
    title: 'Zwei Supercaps in Reihe laden',
    window: 10,
    u0: 0,
    R: 22,
  },
};
const MODEL_OPTIONS = [
  { value: 'ideal' as const, label: 'Ideal' },
  { value: 'real' as const, label: 'Realistisch' },
];
const START_OPTIONS = [
  { value: 'empty' as const, label: 'Leer' },
  { value: 'full' as const, label: 'Voll (2,5 V)', ariaLabel: 'Voll (2,5 V): vorgeladen auf 2,5 Volt' },
];
const SPEEDS = [1, 10, 60, 600] as const;
type Speed = (typeof SPEEDS)[number];
const SPEED_OPTIONS = SPEEDS.map((s) => ({
  value: String(s) as `${Speed}`,
  label: `×${s}`,
  ariaLabel: `×${s}: ${s === 1 ? 'Echtzeit' : `${s}-fach`}`,
}));

/** Ein Abschnitt der Simulation: gilt ab seg.t0 bis zum nächsten Abschnitt */
interface Entry {
  p: ExperimentParams;
  seg: Segment;
  run: Run;
  /** Entladestation statt Versuchsschaltung */
  station: boolean;
}

interface Reading {
  uc: number[];
  uTotal: number;
  i: number;
  uR: number;
  limited: boolean;
}

/** Entladestation: jeder Supercap einzeln über 10 Ω */
function stationEntry(p: ExperimentParams, t0: number, u0: readonly number[]): Entry {
  const seg: Segment = { t0, u0, on: true };
  const runs = u0.map((u, j) =>
    computeRun(
      { ...p, setup: 'discharge', R: STATION_R, C: [p.C[j]!], reversed: false },
      { t0, u0: [Math.abs(u)], on: true },
    ),
  );
  const first = runs[0]!;
  const run: Run = { ...first, uc: runs.map((r) => r.uc[0]!) };
  return { p, seg, run, station: true };
}

function entryAt(hist: readonly Entry[], t: number): Entry {
  for (let j = hist.length - 1; j > 0; j--) if (hist[j]!.seg.t0 <= t + 1e-9) return hist[j]!;
  return hist[0]!;
}

function readAt(hist: readonly Entry[], t: number): Reading {
  const e = entryAt(hist, t);
  const k = indexAt(e.seg, t);
  const uc = e.run.uc.map((a) => a[k]!);
  if (e.station) {
    // Messgeräte hängen an der Versuchsschaltung, nicht an der Entladestation
    const uTotal = e.p.setup === 'series' ? uc.reduce((a, b) => a + b, 0) : uc[0]!;
    return { uc, uTotal, i: 0, uR: 0, limited: false };
  }
  const limited = k < e.run.limitedUntil;
  return { uc, uTotal: e.run.uTotal[k]!, i: e.run.i[k]!, uR: e.run.uR[k]!, limited };
}

const fmtU = (u: number) => formatWithUnit(u, 'V', 3);
const fmtI = (i: number) => formatWithUnit(i * 1000, 'mA', 1);
const fmtMin = (t: number) => formatWithUnit(t / 60, 'min', 0);
const tsvNum = (v: number, d: number) => formatWithUnit(v, '', d);

const FAULT_TITLE: Readonly<Record<Fault['kind'], string>> = {
  polarity: 'Supercap falsch herum angeschlossen',
  short: 'Kurzschluss',
  burnt: 'LED durchgebrannt',
  damaged: 'Supercap beschädigt',
};

/** Tabellenkopf: „U_C1 in V“ mit echtem Index (die kopierte Tabelle behält „U_C1“) */
function HeadText({ text }: { text: string }) {
  const m = /^([UI])_(\w+)(.*)$/.exec(text);
  if (!m) return <>{text}</>;
  return (
    <>
      <i>{m[1]}</i>
      <sub className={styles.upright}>{m[2]}</sub>
      {m[3]}
    </>
  );
}

/** leere Zelle: sichtbar „–“, gesprochen „noch leer“ */
function EmptyCell() {
  return (
    <>
      <span aria-hidden="true">–</span>
      <span className="visually-hidden">noch leer</span>
    </>
  );
}

/** Messpunkte 1, 2, 3 in Abb. 7 (links neben den Knoten an den Supercaps) */
function PointLabels({ scene }: { scene: Scene }) {
  const n = scene.schematic.nodes;
  const pts: [string, string][] = [
    ['1', 'c'],
    ['2', 'm'],
    ['3', '0'],
  ];
  return (
    <g aria-hidden="true" className={styles.pointLabels}>
      {pts.map(([label, id]) => {
        const p = n[id];
        return p ? (
          <text key={label} x={p.x - 10} y={p.y + (id === 'c' ? 16 : id === '0' ? -6 : 4)} textAnchor="end">
            {label}
          </text>
        ) : null;
      })}
    </g>
  );
}

export interface SupercapDiscoverProps {
  /** Versuch beim Öffnen */
  initialSetup?: SupercapSetup;
  /** Rechenmodell beim Öffnen (bleibt beim Wechsel zwischen Gleich- und Wechselstrom erhalten) */
  initialRealistic?: boolean;
  onRealisticChange?: (realistic: boolean) => void;
  /** Wechsel zu einem Wechselstrom-Versuch (Abb. 4, 5, 8) */
  onSelectAc?: (fig: AcFigure) => void;
  /** anderer Gleichstrom-Versuch gewählt (für „Versuch teilen“) */
  onSetupChange?: (setup: SupercapSetup) => void;
  /** Messwerte U_C aus Stufe 1 für die Summenspalte in Stufe 2B (überdauern den Wechsel) */
  stage1?: readonly (number | null)[];
  onStage1Change?: (values: readonly (number | null)[]) => void;
  /** nach dem Wechsel von einem Wechselstrom-Versuch die Auswahl „Aufbau“ fokussieren */
  focusSetup?: boolean;
  /** Kapazitäten der Supercaps im Realmodus (fest je Bauteil, überdauern den Wechsel) */
  initialCReal?: readonly number[];
  onCRealChange?: (c: readonly number[]) => void;
}

/** Entdecken: Versuche aus dem Arbeitsblatt „Der Superkondensator“ (Gleichstrom-Teil) */
export function SupercapDiscover({
  initialSetup = 'charge',
  initialRealistic = false,
  onRealisticChange,
  onSelectAc,
  onSetupChange,
  stage1: stage1Init = [],
  onStage1Change,
  focusSetup = false,
  initialCReal,
  onCRealChange,
}: SupercapDiscoverProps = {}) {
  useEffect(() => {
    if (!focusSetup) return;
    document
      .getElementById('sc-controls')
      ?.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]')
      ?.focus();
  }, [focusSetup]);
  const [setup, setSetup] = useState<SupercapSetup>(initialSetup);
  const [U, setU] = useState(2.5);
  const [R, setR] = useState(SETUPS[initialSetup].R);
  const [uf, setUf] = useState(2.3);
  const [realistic, setRealisticState] = useState(initialRealistic);
  const setRealistic = (r: boolean) => {
    setRealisticState(r);
    onRealisticChange?.(r);
  };
  // realistisch: fester Zufallswert je Bauteil, −20 % … +50 % (einstellbar)
  const [cReal, setCRealState] = useState<readonly number[]>(initialCReal ?? randomSupercaps);
  const setCReal = (c: readonly number[]) => {
    setCRealState(c);
    onCRealChange?.(c);
  };
  const [reversed, setReversed] = useState(false);
  const [on, setOn] = useState(false);

  const C = realistic ? cReal : [SUPERCAP.C, SUPERCAP.C];
  const params = (over: Partial<ExperimentParams> = {}): ExperimentParams => ({
    setup,
    U,
    R,
    C,
    realistic,
    reversed,
    uf,
    ...over,
  });

  const makeEntry = (p: ExperimentParams, seg: Segment): Entry => ({
    p,
    seg,
    run: computeRun(p, seg),
    station: false,
  });

  const [hist, setHist] = useState<readonly Entry[]>(() => {
    const p: ExperimentParams = {
      setup: initialSetup,
      U: 2.5,
      R: SETUPS[initialSetup].R,
      C: initialRealistic ? cReal : [SUPERCAP.C, SUPERCAP.C],
      realistic: initialRealistic,
      reversed: false,
      uf: 2.3,
    };
    const seg: Segment = {
      t0: 0,
      u0: Array.from({ length: capCount(initialSetup) }, () => SETUPS[initialSetup].u0),
      on: false,
    };
    return [
      {
        p,
        seg,
        run: computeRun(p, seg),
        station: false,
      },
    ];
  });
  const [t, setT] = useState(0);
  /** Zeitpunkt des ersten Einschaltens (Start der Stoppuhr und der Messtabelle) */
  const [tOn, setTOn] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(10);
  const [fault, setFault] = useState<Fault | null>(null);
  const [damaged, setDamaged] = useState(false);
  const [ledBurnt, setLedBurnt] = useState(false);
  const [status, setStatus] = useState('');
  /** Messwerte U_C aus Stufe 1 für die Summenspalte in Stufe 2B */
  const [stage1, setStage1State] = useState<readonly (number | null)[]>(stage1Init);
  const setStage1 = (v: readonly (number | null)[]) => {
    setStage1State(v);
    onStage1Change?.(v);
  };
  /** gewählter Startzustand (vorgeladen oder leer) */
  const [startFull, setStartFull] = useState(SETUPS[initialSetup].u0 > EMPTY_U);

  const info = SETUPS[setup];
  const current = hist[hist.length - 1]!;
  const station = current.station;
  const reading = readAt(hist, t);
  const uMax = Math.max(...reading.uc.map(Math.abs));
  const locked = damaged;

  const playBtn = useRef<HTMLButtonElement>(null);
  const resetBtn = useRef<HTMLButtonElement>(null);

  /**
   * Neuer Abschnitt ab jetzt mit den aktuellen Spannungen. Ein Abschnitt zur selben Zeit wird ersetzt
   * (mehrere Änderungen ohne Zeitablauf häufen keine Rechnungen an). Liefert einen Fehler beim Einschalten.
   */
  const restart = (over: Partial<ExperimentParams>, nextOn = on): Fault | null => {
    const p = params(over);
    const seg: Segment = { t0: t, u0: reading.uc, on: nextOn };
    const f = faultOnSwitch(p, seg);
    const entry = makeEntry(p, seg);
    const keep = current.seg.t0 >= t - 1e-9 ? hist.slice(0, -1) : hist;
    setHist([...keep, entry]);
    if (f) {
      setFault(f);
      setOn(false);
      setPlaying(false);
      if (f.kind === 'burnt') setLedBurnt(true);
      // die Fehlermeldung (role="alert") sagt das selbst an
      setStatus('');
      return f;
    }
    if (entry.run.ledBurnt) setLedBurnt(true);
    setFault(null);
    setOn(nextOn);
    return null;
  };

  /** ganzer Versuch von vorn (neuer Aufbau) */
  const resetAll = (
    nextSetup: SupercapSetup = setup,
    u0 = SETUPS[nextSetup].u0,
    over: Partial<ExperimentParams> = {},
  ) => {
    if (setup === 'charge' && nextSetup !== 'charge' && tOn !== null) setStage1(tableRows.map((r) => r.uc));
    setStartFull(u0 > EMPTY_U);
    const p = params({ setup: nextSetup, ...over });
    const seg: Segment = { t0: 0, u0: Array.from({ length: capCount(nextSetup) }, () => u0), on: false };
    setHist([makeEntry(p, seg)]);
    setT(0);
    setTOn(null);
    setPlaying(false);
    setOn(false);
    setFault(null);
    setDamaged(false);
    setLedBurnt(false);
  };

  const switchOn = (next: boolean) => {
    if (restart({}, next)) return;
    if (next && tOn === null) setTOn(t);
    if (next && !playing) setPlaying(true);
    setStatus(
      next
        ? `${fromSupply(setup) ? 'Netzgerät eingeschaltet.' : 'Schalter S geschlossen.'}${playing ? '' : ' Die Stoppuhr läuft.'}`
        : 'Ausgeschaltet.',
    );
  };

  const startStation = () => {
    setOn(false);
    setFault(null);
    setHist([...hist, stationEntry(params(), t, reading.uc)]);
    setTOn(null);
    setPlaying(true);
    setStatus('Entladestation: Der Supercap wird über 10 Ω entladen. Die Stoppuhr läuft.');
    // der Knopf verschwindet: Fokus auf „Pause“
    playBtn.current?.focus();
  };

  /** Fokus aus gesperrten Bedienelementen auf „Zurücksetzen“ holen */
  const rescueFocus = () => {
    const a = document.activeElement;
    if (a instanceof HTMLElement && a.closest('#sc-controls')) resetBtn.current?.focus();
  };

  /** Zeit vorrücken: Stoßspannung, Ende der Entladestation und Rechenhorizont prüfen */
  const advance = (dt: number) => {
    const e = current;
    // mehrere Takte ohne Neuzeichnen dazwischen: von der zuletzt gesetzten Zeit weiterzählen
    const from = tRef.current;
    let next = from + dt;
    const limit = e.seg.t0 + HORIZON;
    if (next >= limit) {
      next = limit;
      setPlaying(false);
      setStatus('4 h Simulationszeit in diesem Abschnitt erreicht. Ändere etwas oder setze zurück.');
    }
    if (e.station) {
      const k0 = indexAt(e.seg, from);
      const k1 = indexAt(e.seg, next);
      for (let k = k0; k <= k1; k++) {
        if (e.run.uc.every((a) => Math.abs(a[k]!) <= EMPTY_U)) {
          const tEnd = e.seg.t0 + k * STEP;
          const u0 = e.run.uc.map((a) => a[k]!);
          const p = e.p;
          setHist([...hist, makeEntry(p, { t0: tEnd, u0, on: false })]);
          tRef.current = tEnd;
          setT(tEnd);
          setPlaying(false);
          setStatus(`Entladen. Anzeige ${fmtU(Math.max(...u0))}. Du kannst mit dem Versuch beginnen.`);
          return;
        }
      }
    } else if (!damaged) {
      const before = Math.max(...e.run.uc.map((a) => Math.abs(a[indexAt(e.seg, from)]!)));
      const after = Math.max(...e.run.uc.map((a) => Math.abs(a[indexAt(e.seg, next)]!)));
      if (before <= SUPERCAP.uRated + 1e-3 && after > SUPERCAP.uRated + 1e-3 && after <= SUPERCAP.uSurge) {
        setStatus('Achtung: Nennspannung 2,5 V überschritten. Schalte das Netzgerät aus.');
      }
      const hit = surgeCrossing(e.run, e.seg, from, next);
      if (hit) {
        const u0 = e.run.uc.map((a) => a[indexAt(e.seg, hit.t)]!);
        setHist([...hist, makeEntry(e.p, { t0: hit.t, u0, on: false })]);
        tRef.current = hit.t;
        setT(hit.t);
        setOn(false);
        setPlaying(false);
        setDamaged(true);
        setFault({ kind: 'damaged', voltage: hit.u });
        setStatus('');
        rescueFocus();
        return;
      }
    }
    tRef.current = next;
    setT(next);
  };

  // Wiedergabe: Simulationszeit = Echtzeit × Zeitraffer
  const tRef = useRef(t);
  useEffect(() => {
    tRef.current = t;
  }, [t]);
  const advanceRef = useRef(advance);
  useEffect(() => {
    advanceRef.current = advance;
  });
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      advanceRef.current(((now - last) / 1000) * speed);
      last = now;
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [playing, speed]);

  // Messtabelle: automatische Ablesung an den Messzeitpunkten
  const marks = measureMarks(setup);
  const tableRows = marks.map((m) => {
    const tm = tOn === null ? Infinity : tOn + m * 60;
    if (t + 1e-6 < tm) return { m, uc: null, i: null, parts: null };
    const r = readAt(hist, tm);
    return { m, uc: r.uTotal, i: r.i, parts: r.uc };
  });

  // LED: Zeitpunkte „gut sichtbar“ und „schwach“ ab dem Einschalten
  const led = useMemo(() => {
    if (setup !== 'led' || tOn === null) return null;
    const e = hist.find((x) => x.seg.on && !x.station && x.seg.t0 >= tOn - 1e-9) ?? null;
    if (!e) return null;
    const find = (limit: number) => {
      const k = e.run.i.findIndex((x) => x < limit);
      return k < 0 ? null : e.seg.t0 + k * STEP;
    };
    return { e, bright: find(LED_BRIGHT), weak: find(LED_WEAK) };
  }, [hist, setup, tOn]);

  // Diagramme ab dem Einschalten (sonst ab 0), Stützstellen in festem Raster
  const t0 = tOn ?? 0;
  const dt = Math.max(STEP, Math.round((info.window * 60) / 200 / STEP) * STEP);
  const nPts = Math.max(0, Math.floor((t - t0) / dt + 1e-9));
  const curves = useMemo(() => {
    const ts: number[] = [];
    for (let j = 0; j <= nPts; j++) ts.push(t0 + j * dt);
    const x = ts.map((s) => (s - t0) / 60);
    const rs = ts.map((s) => readAt(hist, s));
    return {
      x,
      u: rs.map((r) => r.uTotal),
      u2: rs.map((r) => r.uc[1] ?? 0),
      // Rundungsreste (Leckstrom im Nanoampere-Bereich) als 0 zeigen
      i: rs.map((r) => (r.i < 1e-6 ? 0 : r.i)),
    };
  }, [hist, nPts, t0, dt]);

  const elapsedMin = (t - t0) / 60;
  const xWindow = Math.max(info.window, Math.ceil(elapsedMin / info.window) * info.window);
  // Achsen und Kurven nur neu, wenn sich die Daten ändern (Regler ziehen zeichnet sie nicht neu)
  const { AXIS_X, AXIS_U, AXIS_I, uSeries, iSeries } = useMemo(() => {
    const xStepDefault = info.window === 10 ? 1 : 30;
    const AXIS_X: ChartAxis = {
      symbol: 't',
      unit: 'min',
      color: 'label',
      range: [0, xWindow],
      ...(xWindow === info.window ? { step: xStepDefault } : {}),
    };
    const uFix: [number, number, number] =
      setup === 'discharge' || setup === 'led' ? [0, 2.5, 0.5] : [0, 0.8, 0.1];
    const uData = Math.max(0, ...curves.u);
    const AXIS_U: ChartAxis =
      uData <= uFix[1] + 1e-9
        ? { symbol: 'U', unit: 'V', color: 'voltage', range: [uFix[0], uFix[1]], step: uFix[2] }
        : { symbol: 'U', unit: 'V', color: 'voltage', range: [0, Math.ceil(uData * 2) / 2] };
    const iFix: [number, number, number] = setup === 'led' ? [0, 0.01, 0.002] : [0, 0.12, 0.02];
    const iData = Math.max(0, ...curves.i);
    const AXIS_I: ChartAxis =
      iData <= iFix[1] + 1e-9
        ? { symbol: 'I', unit: 'A', color: 'current', range: [iFix[0], iFix[1]], step: iFix[2] }
        : { symbol: 'I', unit: 'A', color: 'current' };

    const markIdx = new Set(measureMarks(setup).map((m) => Math.round((m * 60) / dt)));
    const uSeries: ChartSeries[] = [
      {
        label: setup === 'series' ? 'Gesamtspannung 1–3 (V1)' : 'Spannung am Supercap',
        spokenLabel: setup === 'series' ? 'Spannung über beide Supercaps' : 'Spannung am Supercap',
        color: 'voltage',
        values: curves.u,
      },
      ...(setup === 'series'
        ? [
            {
              label: 'Spannung an C₂, 2–3 (V2)',
              spokenLabel: 'Spannung am Supercap C2',
              color: 'voltage' as const,
              pattern: 'dashed' as const,
              values: curves.u2,
            },
          ]
        : []),
      {
        label: 'Messpunkte',
        color: 'label',
        showLine: false,
        marker: 'cross',
        markerSize: 10,
        inTable: false,
        values: curves.u.map((v, j) => (markIdx.has(j) ? v : null)),
      },
    ];
    const iSeries: ChartSeries[] = [
      { label: 'I', spokenLabel: 'Strom', color: 'current', values: curves.i },
      {
        label: 'Messpunkte',
        color: 'label',
        showLine: false,
        marker: 'cross',
        markerSize: 10,
        inTable: false,
        values: curves.i.map((v, j) => (markIdx.has(j) ? v : null)),
      },
    ];
    return { AXIS_X, AXIS_U, AXIS_I, uSeries, iSeries };
  }, [curves, setup, info.window, xWindow, dt]);
  const uMarkers = useMemo<ChartMarker[]>(
    () => [
      { label: 'Jetzt', color: 'label', marker: 'diamond', markerSize: 14, x: elapsedMin, y: reading.uTotal },
    ],
    [elapsedMin, reading.uTotal],
  );
  const iMarkers = useMemo<ChartMarker[]>(
    () => [
      { label: 'Jetzt', color: 'label', marker: 'diamond', markerSize: 14, x: elapsedMin, y: reading.i },
    ],
    [elapsedMin, reading.i],
  );

  // PNG-Export: Diagramm mit Hintergrund (sonst im dunklen Modus durchsichtig)
  const plots = useRef<{ u: uPlot | null; i: uPlot | null }>({ u: null, i: null });
  const exportPng = (which: 'u' | 'i') => {
    const plot = plots.current[which];
    if (!plot) return;
    const src = plot.ctx.canvas;
    const out = document.createElement('canvas');
    out.width = src.width;
    out.height = src.height;
    const ctx = out.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = getComputedStyle(document.body).backgroundColor || 'white';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(src, 0, 0);
    const a = document.createElement('a');
    a.href = out.toDataURL('image/png');
    a.download = `superkondensator-${setup}-${which === 'u' ? 'spannung' : 'strom'}.png`;
    a.click();
    setStatus('Diagramm als Bild gespeichert.');
  };

  // Tabelle für OneNote: Tabulatoren, Dezimalkomma
  const tableHead =
    setup === 'discharge'
      ? ['t in min', 'U_C in V', 'I in mA', 'U_C Laden (Stufe 1) in V', 'Summe in V']
      : setup === 'series'
        ? ['t in min', 'U in V', 'U_C1 in V', 'U_C2 in V', 'I in mA']
        : ['t in min', 'U_C in V', 'I in mA'];
  const tableCells = tableRows.map((r, j) => {
    const cells = [String(r.m)];
    if (r.uc === null || r.i === null) return [...cells, ...tableHead.slice(1).map(() => '')];
    if (setup === 'series')
      return [
        ...cells,
        tsvNum(r.uc, 3),
        tsvNum(r.parts![0]!, 3),
        tsvNum(r.parts![1]!, 3),
        tsvNum(r.i * 1000, 1),
      ];
    const base = [...cells, tsvNum(r.uc, 3), tsvNum(r.i * 1000, 1)];
    if (setup !== 'discharge') return base;
    const s1 = stage1[j] ?? null;
    return [...base, s1 === null ? '' : tsvNum(s1, 3), s1 === null ? '' : tsvNum(s1 + r.uc, 2)];
  });
  const ledHead = ['Start', 'U_C Start in V', 'Ende (I < 1 mA)', 'Dauer in min', 'U_C Ende in V'];
  const ledCells = (() => {
    if (!led) return null;
    const startU = led.e.seg.u0[0]!;
    const end = led.weak !== null && t >= led.weak ? led.weak : null;
    return [
      clock(0),
      tsvNum(startU, 3),
      end === null ? '' : clock(end - t0),
      end === null ? '' : formatWithUnit((end - t0) / 60, '', 0),
      end === null ? '' : tsvNum(led.e.run.uc[0]![indexAt(led.e.seg, end)]!, 3),
    ];
  })();

  const copyTable = async () => {
    const text = setup === 'led' ? toTsv(ledHead, ledCells ? [ledCells] : []) : toTsv(tableHead, tableCells);
    try {
      await navigator.clipboard.writeText(text);
      setStatus('Tabelle kopiert. Du kannst sie in OneNote einfügen.');
    } catch {
      setStatus('Kopieren nicht möglich. Markiere die Tabelle und kopiere sie von Hand.');
    }
  };

  // LED-Helligkeit stufenlos nach Strom
  const ledOn = setup === 'led' && !ledBurnt && reading.i >= LED_OFF;
  const ledText = ledBurnt
    ? 'LED durchgebrannt'
    : !ledOn
      ? 'LED aus'
      : reading.i > LED_BRIGHT
        ? 'LED leuchtet gut sichtbar'
        : reading.i > LED_WEAK
          ? 'LED leuchtet schwach'
          : 'LED kaum noch sichtbar';
  // auch „schwach“ soll man sehen: Grundhelligkeit 35 %, voll ab 8 mA
  const brightness = ledOn ? 0.35 + 0.65 * Math.min(1, reading.i / 8e-3) : 0;
  // LED im Schaltplan leuchten lassen: Strom auf 0,5 mA gerundet, damit die Wiedergabe den
  // Schaltplan nur selten neu zeichnet (Frame-Budget); eingeschaltet nie unter LED_OFF
  const ledCurrent = ledOn ? Math.max(LED_OFF, Math.round(reading.i * 2e3) / 2e3) : 0;
  const ledSolution = useMemo<Solution | undefined>(
    () =>
      ledCurrent > 0
        ? {
            nodeVoltages: new Map(),
            branchCurrents: new Map([['D1', ledCurrent]]),
            power: new Map(),
            events: [],
            ok: true,
          }
        : undefined,
    [ledCurrent],
  );

  const scene = useMemo(
    () => sceneOf(current.p, { ...current.seg, on: current.station ? false : current.seg.on }, ledBurnt),
    [current, ledBurnt],
  );
  const needsEmpty = (setup === 'charge' || setup === 'parallel' || setup === 'series') && tOn === null;
  const rLabel = setup === 'discharge' ? 'Entladewiderstand' : 'Vorwiderstand';

  // teure Teilbäume (Diagramme, Schaltplan, KaTeX der Aufträge) nur bei Änderung neu aufbauen
  const chartsEl = useMemo(
    () => (
      <>
        <Chart
          caption={setup === 'series' ? 'Spannungen über der Zeit' : 'Spannung am Supercap über der Zeit'}
          label={`Spannung über der Zeit, ${info.fig}`}
          x={AXIS_X}
          y={AXIS_U}
          xValues={curves.x}
          series={uSeries}
          markers={uMarkers}
          markersInTable={false}
          tableEvery={Math.max(1, Math.round(60 / dt) * (info.window === 10 ? 1 : 10))}
          height={200}
          onInstance={(u) => {
            plots.current.u = u;
          }}
        />
        <Chart
          caption="Strom über der Zeit"
          label={`Strom über der Zeit, ${info.fig}`}
          x={AXIS_X}
          y={AXIS_I}
          xValues={curves.x}
          series={iSeries}
          markers={iMarkers}
          markersInTable={false}
          tableEvery={Math.max(1, Math.round(60 / dt) * (info.window === 10 ? 1 : 10))}
          height={160}
          onInstance={(u) => {
            plots.current.i = u;
          }}
        />
      </>
    ),
    [
      AXIS_X,
      AXIS_U,
      AXIS_I,
      uSeries,
      iSeries,
      uMarkers,
      iMarkers,
      curves.x,
      setup,
      info.fig,
      info.window,
      dt,
    ],
  );
  const schematicEl = useMemo(
    () => (
      <SchematicView
        scene={scene}
        label={`${info.fig}: ${info.title}${setup === 'series' ? ', Messpunkte 1 oben an C1, 2 zwischen C1 und C2, 3 unten an C2' : ''}`}
        className={cx(styles.schematic, damaged && styles.damaged)}
        overlay={setup === 'series' ? <PointLabels scene={scene} /> : undefined}
        {...(ledSolution ? { solution: ledSolution, annotate: { voltages: false, currents: false } } : {})}
      />
    ),
    [scene, setup, info.fig, info.title, damaged, ledSolution],
  );
  const tasksEl = useMemo(() => <DiscoverTasks tasks={supercap.discover} />, []);

  return (
    <ModuleLayout
      simulation={
        <Card as="section" aria-labelledby="sc-circuit-title" className={styles.circuitCard}>
          <div className={cx(styles.stage, styles[`level${info.level}`])}>
            <span className={styles.stageBadge}>{info.stage}</span>
            <h2 id="sc-circuit-title" className={styles.cardTitle}>
              {info.fig}: {info.title}
            </h2>
          </div>
          {schematicEl}
          <ul className={styles.results} aria-label="Messgeräte">
            <li>
              <QuantityBadge
                quantity="time"
                symbol="Stoppuhr"
                value={clock(tOn === null ? 0 : t - tOn)}
                unit=""
                size="large"
              />
            </li>
            <li>
              <QuantityBadge
                quantity="voltage"
                symbol={
                  setup === 'series' ? (
                    'U'
                  ) : (
                    <>
                      U<sub className={styles.upright}>C</sub>
                    </>
                  )
                }
                value={fmtU(reading.uTotal)}
                unit=""
                size="large"
              />
            </li>
            {setup === 'series' && (
              <li>
                <QuantityBadge
                  quantity="voltage"
                  symbol={
                    <>
                      U<sub className={styles.upright}>C2</sub>
                    </>
                  }
                  value={fmtU(reading.uc[1] ?? 0)}
                  unit=""
                  size="large"
                />
              </li>
            )}
            <li>
              <QuantityBadge quantity="current" symbol="I" value={fmtI(reading.i)} unit="" size="large" />
            </li>
            {setup !== 'led' && (
              <li>
                <QuantityBadge
                  quantity="voltage"
                  symbol={
                    <>
                      U<sub className={styles.upright}>R</sub>
                    </>
                  }
                  value={fmtU(reading.uR)}
                  unit=""
                  size="large"
                />
              </li>
            )}
          </ul>
          {setup === 'led' && (
            <p className={styles.ledRow}>
              <span
                className={cx(styles.ledLamp, ledBurnt && styles.ledBurnt)}
                style={{ '--led-glow': String(brightness) } as CSSProperties}
                aria-hidden="true"
              />
              {ledText}
            </p>
          )}
          {reading.limited && (
            <Callout variant="info" title="Strombegrenzung aktiv">
              Es würden mehr als 0,3 A fließen. Das Netzgerät liefert deshalb konstant 0,3 A, seine Spannung
              bricht zusammen.
            </Callout>
          )}
          {!damaged && uMax > SUPERCAP.uRated + 1e-3 && (
            <Callout variant="warning" title="Nennspannung überschritten">
              Am Supercap liegen {fmtU(uMax)}. Erlaubt sind 2,5 V. Ab 2,7 V wird er beschädigt. Schalte das
              Netzgerät aus.
            </Callout>
          )}
          {fault && (
            <Callout variant="error" title={FAULT_TITLE[fault.kind]} live="assertive">
              {fault.kind === 'polarity' && (
                <>
                  Der Pluspol des Supercaps muss an den Pluspol des Netzgeräts. Schon wenige Volt in
                  Sperrrichtung schädigen ihn. Dreh ihn um, bevor du einschaltest.
                </>
              )}
              {fault.kind === 'short' && (
                <>
                  Ohne Widerstand fließt <i>I</i> = <i>U</i> / (<i>R</i>
                  <sub className={styles.upright}>ESR</sub> + <i>R</i>) ≈{' '}
                  {formatWithUnit(fault.current, 'A', 0)}. Das ist über der Dauerstrom-Grenze von 5,2 A
                  (Datenblatt). Darum immer einen Vorwiderstand ≥ 22 Ω verwenden.
                </>
              )}
              {fault.kind === 'burnt' && (
                <>
                  Im ersten Augenblick fließen etwa {formatWithUnit(fault.current * 1000, 'mA', 0)} durch die
                  LED. Sie verträgt nur 30 mA. Schon wenige Zehntel Volt über <i>U</i>
                  <sub className={styles.upright}>F</sub> treiben einen großen Strom, denn die Kennlinie ist
                  sehr steil. Darum immer einen Vorwiderstand verwenden (hier 33 Ω).
                </>
              )}
              {fault.kind === 'damaged' && (
                <>
                  Die Spannung stieg auf {fmtU(fault.voltage)}, über die Stoßspannung von 2,7 V. Der Supercap
                  ist kaputt. Stelle das Netzgerät höchstens auf 2,5 V ein und setze den Versuch zurück.
                </>
              )}
            </Callout>
          )}
          <p id="sc-status" role="status" className="visually-hidden">
            {status}
          </p>
        </Card>
      }
      secondary={
        <Card as="section" aria-labelledby="sc-chart-title" className={styles.chartCard}>
          <h2 id="sc-chart-title" className={styles.cardTitle}>
            Messwerte
          </h2>
          {setup === 'led' ? (
            <table className={styles.table}>
              <caption>Leuchtdauer der LED</caption>
              <thead>
                <tr>
                  {ledHead.map((h) => (
                    <th key={h} scope="col">
                      <HeadText text={h} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  {(ledCells ?? ledHead.map(() => '')).map((c, j) => (
                    <td key={j}>{c || <EmptyCell />}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          ) : (
            <table className={styles.table}>
              <caption>
                Ablesung {setup === 'parallel' || setup === 'series' ? 'nach 5 min' : 'alle 2 min'}
              </caption>
              <thead>
                <tr>
                  {tableHead.map((h) => (
                    <th key={h} scope="col">
                      <HeadText text={h} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tableCells.map((row, j) => (
                  <tr key={j}>
                    <th scope="row">{row[0]}</th>
                    {row.slice(1).map((c, k) => (
                      <td key={k}>{c || <EmptyCell />}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {setup === 'led' && led && (
            <p className={styles.note}>
              Gut sichtbar (über 3 mA):{' '}
              {led.bright !== null && t >= led.bright ? `bis ${fmtMin(led.bright - t0)}` : 'noch'}. Schwach
              (über 1 mA): {led.weak !== null && t >= led.weak ? `bis ${fmtMin(led.weak - t0)}` : 'noch'}.
            </p>
          )}
          {setup === 'discharge' && stage1.every((v) => v === null) && (
            <p className={styles.note}>
              Miss zuerst Stufe 1 (Abb. 1). Dann erscheinen hier die Ladewerte und die Summe.
            </p>
          )}
          <div className={styles.row}>
            <Button variant="tinted" onClick={() => void copyTable()}>
              Tabelle kopieren
            </Button>
          </div>
          {chartsEl}
          <div className={styles.row}>
            <Button variant="plain" onClick={() => exportPng('u')}>
              Spannungsdiagramm als PNG
            </Button>
            <Button variant="plain" onClick={() => exportPng('i')}>
              Stromdiagramm als PNG
            </Button>
          </div>
        </Card>
      }
      inspector={
        <Card as="section" id="sc-controls" aria-labelledby="sc-controls-title" className={styles.controls}>
          <h2 id="sc-controls-title" className={styles.cardTitle}>
            Versuch
          </h2>
          <div className={styles.group}>
            <span className={styles.groupLabel} aria-hidden="true">
              Aufbau
            </span>
            <SegmentedControl
              label="Aufbau"
              options={FIGURE_OPTIONS}
              value={setup as Figure}
              wrap
              className={styles.setupControl}
              onChange={(f) => {
                if (isAc(f)) {
                  if (setup === 'charge' && tOn !== null) setStage1(tableRows.map((r) => r.uc));
                  onSelectAc?.(f);
                  return;
                }
                const s = f;
                setSetup(s);
                onSetupChange?.(s);
                setR(SETUPS[s].R);
                setReversed(false);
                resetAll(s, SETUPS[s].u0, { R: SETUPS[s].R, reversed: false });
                setStatus(`${SETUPS[s].fig}: ${SETUPS[s].title}.`);
              }}
            />
          </div>
          <div className={styles.group}>
            <span className={styles.groupLabel} aria-hidden="true">
              Rechenmodell
            </span>
            <SegmentedControl
              label="Rechenmodell"
              options={MODEL_OPTIONS}
              value={realistic ? 'real' : 'ideal'}
              onChange={(m) => {
                const r = m === 'real';
                setRealistic(r);
                restart({ realistic: r, C: r ? cReal : [SUPERCAP.C, SUPERCAP.C] });
              }}
            />
          </div>
          {realistic &&
            Array.from({ length: capCount(setup) }, (_, j) => (
              <SettlingSlider
                key={j}
                label={capCount(setup) === 2 ? `Kapazität C${j === 0 ? '₁' : '₂'}` : 'Kapazität C'}
                quantity="capacitance"
                value={cReal[j]!}
                min={80}
                max={150}
                step={1}
                largeStep={10}
                disabled={locked}
                onCommit={(v) => {
                  const next = cReal.map((c, k) => (k === j ? v : c));
                  setCReal(next);
                  restart({ C: next });
                }}
                format={(v) => formatWithUnit(v, 'F', 0)}
                hint="Toleranz −20 % … +50 %: Jeder Supercap ist etwas anders."
              />
            ))}
          {fromSupply(setup) && (
            <SettlingSlider
              label="Netzgerät U"
              quantity="voltage"
              value={U}
              min={0}
              max={30}
              step={0.01}
              largeStep={0.5}
              disabled={locked}
              onCommit={(v) => {
                setU(v);
                restart({ U: v });
              }}
              format={(v) => formatWithUnit(v, 'V', 2)}
              hint="Erst einstellen, dann ausschalten, dann verdrahten."
            />
          )}
          <SettlingSlider
            label={rLabel}
            quantity="resistance"
            value={rIndexOf(R)}
            min={0}
            max={R_CHOICES.length - 1}
            step={1}
            disabled={locked}
            onCommit={(k) => {
              const r = R_CHOICES[k] ?? 22;
              setR(r);
              restart({ R: r });
            }}
            format={(k) => (k === 0 ? 'ohne (Drahtbrücke)' : formatWithUnit(R_CHOICES[k]!, 'Ω', 0))}
            hint="Widerstände aus dem Koffer (2 W)."
          />
          {setup === 'led' && (
            <SettlingSlider
              label="Flussspannung der LED"
              quantity="voltage"
              value={uf}
              min={2}
              max={2.5}
              step={0.05}
              disabled={locked || ledBurnt}
              onCommit={(v) => {
                setUf(v);
                restart({ uf: v });
              }}
              format={(v) => formatWithUnit(v, 'V', 2)}
              hint="Bei 20 mA. Jede blaue LED ist etwas anders."
            />
          )}
          <div className={styles.group}>
            <span className={styles.groupLabel} aria-hidden="true">
              Startzustand
            </span>
            <SegmentedControl
              label="Startzustand"
              options={START_OPTIONS}
              value={startFull ? 'full' : 'empty'}
              onChange={(s) => {
                resetAll(setup, s === 'full' ? SUPERCAP.uRated : 0);
                setStatus(s === 'full' ? 'Supercap auf 2,5 V vorgeladen.' : 'Supercap entladen.');
              }}
            />
          </div>
          {fromSupply(setup) && (
            <Toggle
              label="Supercap C₁ falsch herum"
              description="Minus am Pluspol – nur zum Ausprobieren."
              checked={reversed}
              disabled={locked}
              onChange={(r) => {
                setReversed(r);
                restart({ reversed: r }, false);
              }}
            />
          )}
          {needsEmpty && uMax > EMPTY_U && !station && (
            <Callout variant="hint" title="Supercap entladen?">
              Vor dem Versuch soll die Anzeige höchstens 0,05 V zeigen. Jetzt: {fmtU(uMax)}.
              <div className={styles.row}>
                <Button variant="tinted" disabled={locked} onClick={startStation}>
                  Entladestation
                </Button>
              </div>
            </Callout>
          )}
          <Toggle
            label={fromSupply(setup) ? 'Netzgerät ein' : 'Schalter S geschlossen'}
            checked={on}
            disabled={locked || station}
            onChange={switchOn}
          />
          <h3 className={styles.subTitle}>Stoppuhr und Zeitraffer</h3>
          <p className={styles.clock} aria-hidden="true">
            {clock(tOn === null ? 0 : t - tOn)}
          </p>
          <div className={styles.group}>
            <span className={styles.groupLabel} aria-hidden="true">
              Zeitraffer
            </span>
            <SegmentedControl
              label="Zeitraffer"
              options={SPEED_OPTIONS}
              value={String(speed) as `${Speed}`}
              onChange={(s) => setSpeed(Number(s) as Speed)}
            />
          </div>
          <div className={styles.row}>
            <Button
              disabled={locked}
              icon={
                playing ? (
                  <PauseIcon size="var(--icon-size-small)" />
                ) : (
                  <PlayIcon size="var(--icon-size-small)" />
                )
              }
              ref={playBtn}
              onClick={() => {
                setPlaying(!playing);
                setStatus(playing ? `Angehalten bei ${clock(tOn === null ? 0 : t - tOn)}.` : '');
              }}
            >
              {playing ? 'Pause' : 'Start'}
            </Button>
            <Button
              variant="tinted"
              disabled={locked}
              onClick={() => {
                advance(600);
                setStatus(
                  `10 Minuten übersprungen, Stoppuhr ${clock(tOn === null ? 0 : Math.min(t + 600, current.seg.t0 + HORIZON) - tOn)}.`,
                );
              }}
            >
              10 min überspringen
            </Button>
            <Button
              ref={resetBtn}
              variant="tinted"
              icon={<RefreshIcon size="var(--icon-size-small)" />}
              onClick={() => {
                resetAll(setup, info.u0);
                setStatus('Versuch zurückgesetzt.');
              }}
            >
              Zurücksetzen
            </Button>
          </div>
        </Card>
      }
    >
      {tasksEl}
    </ModuleLayout>
  );
}
