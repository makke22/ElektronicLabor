/**
 * Entdecken, Wechselstrom-Teil des Arbeitsblatts „Der Superkondensator“:
 * Stufe 3a (Abb. 4 Reihe mit Messwiderstand, Abb. 5 parallel) mit Effektivwerten aus der
 * Zeigerrechnung und Bonus (Abb. 8) mit Funktionsgenerator und Oszilloskop.
 */
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  acScene as acSceneRaw,
  microFarad,
  SchematicView,
  type AcFigure,
  type AcScene,
} from '../../circuit-view';
import { KOFFER_R, supercapDiscoverAc } from '../../content';
import { capacitanceFromReactance, formatQuantity, rcWave, type Waveform } from '../../engine';
import { Button } from '../../ui/components/Button';
import { Callout } from '../../ui/components/Callout';
import { Card } from '../../ui/components/Card';
import { QuantityBadge } from '../../ui/components/QuantityBadge';
import { SegmentedControl } from '../../ui/components/SegmentedControl';
import { Slider } from '../../ui/components/Slider';
import { Toggle } from '../../ui/components/Toggle';
import { cx } from '../../ui/cx';
import { formatWithUnit } from '../../ui/format';
import { DiscoverTasks } from '../shared/DiscoverTasks';
import { ModuleLayout } from '../shared/ModuleLayout';
import {
  acRead,
  acSceneOf,
  FREQUENCIES,
  GEN_RI,
  KOFFER_C,
  R_M,
  SERIES_PAIRS,
  type AcParams,
  type SeriesPair,
} from './acExperiment';
import { toTsv } from './experiment';
import { FIGURE_OPTIONS, FIGURES, type Figure } from './figures';
import { DIV_X, Oscilloscope, TRIGGER_DIV, type ScopeChannel } from './Oscilloscope';
import styles from './SupercapDiscover.module.css';

export interface SupercapAcDiscoverProps {
  fig: AcFigure;
  realistic: boolean;
  onRealisticChange: (realistic: boolean) => void;
  onSelect: (fig: Figure) => void;
  /** nach einem Wechsel des Aufbaus die Auswahl fokussieren (die Ansicht wurde neu aufgebaut) */
  focusSetup?: boolean;
  /** tatsächliche Kapazitäten der Koffer-Kondensatoren im Realmodus (fest je Sitzung) */
  cReal: readonly number[];
}

const MODEL_OPTIONS = [
  { value: 'ideal' as const, label: 'Ideal' },
  { value: 'real' as const, label: 'Realistisch' },
];
const PAIR_OPTIONS = SERIES_PAIRS.map((value) => ({
  value,
  label: value,
  ariaLabel: `${value}: Messspitzen an ${value[0]} und ${value[2]}`,
}));
const WAVE_OPTIONS = [
  { value: 'square' as const, label: 'Rechteck' },
  { value: 'sine' as const, label: 'Sinus' },
];
const C_OPTIONS = KOFFER_C.map((c, k) => ({
  value: String(k) as '0' | '1' | '2',
  label: microFarad(c),
}));
/** Zeitbasis in s je Teil (1-2-5) und Volt je Teil */
const TIMEBASE: readonly number[] = [
  10e-6, 20e-6, 50e-6, 100e-6, 200e-6, 500e-6, 1e-3, 2e-3, 5e-3, 10e-3, 20e-3, 50e-3,
];
/** mehr Perioden auf dem Schirm löst die Darstellung (600 Stützstellen) nicht auf */
const SCOPE_MAX_PERIODS = 150;
const VOLTS: readonly number[] = [0.2, 0.5, 1, 2, 5];
const R_SCOPE: readonly number[] = KOFFER_R;

const fmtU = (u: number) => formatWithUnit(u, 'V', 3);
const fmtmA = (i: number) => formatWithUnit(i * 1000, 'mA', 2);
const tsvNum = (v: number, d: number) => formatWithUnit(v, '', d);
/** Frequenz: „1 kHz“, „50 Hz“, „2 MHz“ */
const fmtF = (f: number) =>
  f >= 1e6
    ? formatWithUnit(f / 1e6, 'MHz', 0)
    : f >= 1e3
      ? formatWithUnit(f / 1e3, 'kHz', 0)
      : formatWithUnit(f, 'Hz', 0);
/** Zeit je Teil: „500 µs“, „1 ms“ */
const fmtT = (t: number) =>
  t >= 1e-3 ? formatWithUnit(t * 1e3, 'ms', t * 1e3 < 1 ? 1 : 0) : formatWithUnit(t * 1e6, 'µs', 0);
const fmtTime = (t: number, base: number) =>
  base >= 1e-3 || Math.abs(t) >= 1e-3 ? formatWithUnit(t * 1e3, 'ms', 2) : formatWithUnit(t * 1e6, 'µs', 1);

/** Tabellenkopf mit echtem Index: „C_1“ → C₁ */
function Sym({ s }: { s: string }) {
  const m = /^([A-Za-z])_(\w+)$/.exec(s);
  if (!m) return <i>{s}</i>;
  return (
    <>
      <i>{m[1]}</i>
      <sub className={styles.upright}>{m[2]}</sub>
    </>
  );
}

/** leere Zelle: sichtbar „–“, gesprochen mit Grund */
function Blank({ spoken }: { spoken: string }) {
  return (
    <>
      <span aria-hidden="true">–</span>
      <span className="visually-hidden">{spoken}</span>
    </>
  );
}

/** Messpunkte A–E bzw. Tastköpfe K1/K2; gewählte Messpunkte hervorgehoben */
function PointLabels({ scene, active }: { scene: AcScene; active: readonly string[] }) {
  return (
    <g aria-hidden="true" className={styles.pointLabels}>
      {scene.points.map((p) => (
        <g key={p.label} className={active.includes(p.label) ? styles.pointActive : undefined}>
          <circle cx={p.at.x} cy={p.at.y} r={4} />
          <text
            x={p.at.x + p.dx}
            y={p.at.y + p.dy}
            textAnchor={p.dx < 0 ? 'end' : p.dx > 0 ? 'start' : 'middle'}
            dominantBaseline="middle"
          >
            {p.label}
          </text>
        </g>
      ))}
    </g>
  );
}

type SeriesRec = Partial<Record<SeriesPair, number>>;
interface ParallelRec {
  i: readonly number[];
  iTotal: number;
  uC: number;
}

export function SupercapAcDiscover({
  fig,
  realistic,
  onRealisticChange,
  onSelect,
  focusSetup = false,
  cReal,
}: SupercapAcDiscoverProps) {
  const info = FIGURES[fig];
  const caps = realistic ? cReal : KOFFER_C;
  const [status, setStatus] = useState('');

  // Generator für Abb. 4/5
  const [U, setU] = useState(3);
  const [fIdx, setFIdx] = useState(FREQUENCIES.indexOf(1000));
  const f = FREQUENCIES[fIdx]!;
  const [pair, setPair] = useState<SeriesPair>('A–B');
  const [seriesRec, setSeriesRec] = useState<SeriesRec>({});
  const [parallelRec, setParallelRec] = useState<ParallelRec | null>(null);
  const [showCalc, setShowCalc] = useState(false);

  // Generator und Oszilloskop für Abb. 8
  const [wave, setWave] = useState<Waveform>('square');
  const [uss, setUss] = useState(6);
  const [fsIdx, setFsIdx] = useState(FREQUENCIES.indexOf(100));
  const fs = FREQUENCIES[fsIdx]!;
  const [rIdx, setRIdx] = useState(R_SCOPE.indexOf(4700));
  const [cIdx, setCIdx] = useState<'0' | '1' | '2'>('0');
  const [tbIdx, setTbIdx] = useState(TIMEBASE.indexOf(1e-3));
  const [v1Idx, setV1Idx] = useState(VOLTS.indexOf(1));
  const [v2Idx, setV2Idx] = useState(VOLTS.indexOf(1));
  /** Cursor in Teilen ab dem Trigger */
  const [cursorDiv, setCursorDiv] = useState(2);

  useEffect(() => {
    if (!focusSetup) return;
    document
      .getElementById('sc-controls')
      ?.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]')
      ?.focus();
  }, [focusSetup]);

  // ── Abb. 4 / 5: Zeigerrechnung ──
  // Schaltplan und Rechnung folgen dem Regler verzögert (unterbrechbar), damit Ziehen flüssig bleibt
  const Ud = useDeferredValue(U);
  const fd = useDeferredValue(f);
  const acParams: AcParams | null = fig === 'scope' ? null : { fig, U: Ud, f: fd, C: caps, realistic };
  const acScene = useMemo(
    () => (fig === 'scope' ? null : acSceneOf({ fig, U: Ud, f: fd, C: caps, realistic })),
    [fig, Ud, fd, caps, realistic],
  );
  const reading = useMemo(
    () => (acParams && acScene ? acRead(acParams, acScene) : null),
    // acParams ergibt sich vollständig aus diesen Werten
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [acScene],
  );

  // ── Abb. 8: Generator, RC-Glied und Oszilloskop ──
  const Rs = R_SCOPE[rIdx]!;
  const ck = Number(cIdx);
  const Cs = caps[ck]!;
  const Ri = realistic ? GEN_RI : 0;
  const scopeScene = useMemo(
    () => (fig === 'scope' ? acScene_scope(uss, Ri, Cs, KOFFER_C[ck]!, Rs) : null),
    [fig, uss, Ri, Cs, ck, Rs],
  );
  const ussd = useDeferredValue(uss);
  const fsd = useDeferredValue(fs);
  const waveFn = useMemo(
    () => rcWave({ wave, Uss: ussd, f: fsd, R: Rs, C: Cs, Ri }),
    [wave, ussd, fsd, Rs, Cs, Ri],
  );
  const tb = TIMEBASE[tbIdx]!;
  const channels = useMemo<readonly [ScopeChannel, ScopeChannel]>(
    () => [
      { name: 'Kanal 1 (Generator)', vPerDiv: VOLTS[v1Idx]!, at: (t) => waveFn(t).terminal },
      { name: 'Kanal 2 (Kondensator)', vPerDiv: VOLTS[v2Idx]!, at: (t) => waveFn(t).uC },
    ],
    [waveFn, v1Idx, v2Idx],
  );
  const cursorT = cursorDiv * tb;
  const atCursor = waveFn(cursorT);
  const canvas = useRef<HTMLCanvasElement | null>(null);

  const scene = acScene ?? scopeScene!;

  /** Generator oder Rechenmodell geändert: alte Messwerte passen nicht mehr zu den neuen */
  const clearTable = (what: string) => {
    if (Object.keys(seriesRec).length === 0 && !parallelRec) return;
    setSeriesRec({});
    setParallelRec(null);
    setStatus(`${what}. Die Tabelle wurde geleert: Miss alle Werte mit derselben Einstellung.`);
  };
  const changeFrequency = (k: number) => {
    setFIdx(k);
    clearTable(`Frequenz ${fmtF(FREQUENCIES[k]!)}`);
  };

  // ── Tabellen ──
  const iSeries = seriesRec['A–B'] !== undefined ? seriesRec['A–B'] / R_M : null;
  const seriesCols: { head: string; pair: SeriesPair; cap: boolean }[] = [
    { head: 'R_M', pair: 'A–B', cap: false },
    { head: 'C_1', pair: 'B–C', cap: true },
    { head: 'C_2', pair: 'C–D', cap: true },
    { head: 'C_3', pair: 'D–E', cap: true },
    { head: 'gesamt', pair: 'B–E', cap: true },
  ];
  type Cell = { text: string } | { blank: string };
  const num = (v: number, d: number): Cell => ({ text: tsvNum(v, d) });
  const na: Cell = { blank: 'entfällt' };
  const empty: Cell = { blank: 'noch leer' };
  const own: Cell = { blank: 'selbst rechnen' };
  const calc = (u: number | undefined, i: number | null) =>
    u === undefined || i === null || !(i > 0) ? null : { X: u / i, C: capacitanceFromReactance(f, u / i) };

  const seriesRows: { head: string; cells: Cell[] }[] = [
    {
      head: 'U in V',
      cells: seriesCols.map((c) => (seriesRec[c.pair] === undefined ? empty : num(seriesRec[c.pair]!, 3))),
    },
    {
      head: 'I in mA',
      cells: seriesCols.map((c) => (!c.cap ? na : iSeries === null ? empty : num(iSeries * 1000, 2))),
    },
    {
      head: 'X_C in Ω',
      cells: seriesCols.map((c) => {
        if (!c.cap) return na;
        const r = calc(seriesRec[c.pair], iSeries);
        return r === null ? empty : showCalc ? num(r.X, 0) : own;
      }),
    },
    {
      head: 'C in µF',
      cells: seriesCols.map((c) => {
        if (!c.cap) return na;
        const r = calc(seriesRec[c.pair], iSeries);
        return r === null ? empty : showCalc ? num(r.C * 1e6, 3) : own;
      }),
    },
  ];
  const parallelI = parallelRec ? [...parallelRec.i, parallelRec.iTotal] : null;
  const parallelRows: { head: string; cells: Cell[] }[] = [
    { head: 'U in V', cells: [0, 1, 2, 3].map(() => (parallelRec ? num(parallelRec.uC, 3) : empty)) },
    { head: 'I in mA', cells: [0, 1, 2, 3].map((k) => (parallelI ? num(parallelI[k]! * 1000, 2) : empty)) },
    {
      head: 'X_C in Ω',
      cells: [0, 1, 2, 3].map((k) => {
        const r = parallelRec ? calc(parallelRec.uC, parallelI![k]!) : null;
        return r === null ? empty : showCalc ? num(r.X, 0) : own;
      }),
    },
    {
      head: 'C in µF',
      cells: [0, 1, 2, 3].map((k) => {
        const r = parallelRec ? calc(parallelRec.uC, parallelI![k]!) : null;
        return r === null ? empty : showCalc ? num(r.C * 1e6, 3) : own;
      }),
    },
  ];
  const colHeads = fig === 'ac-series' ? seriesCols.map((c) => c.head) : ['C_1', 'C_2', 'C_3', 'gesamt'];
  const colSub = fig === 'ac-series' ? seriesCols.map((c) => c.pair) : ['', '', '', ''];
  const rows = fig === 'ac-series' ? seriesRows : parallelRows;
  const cellText = (c: Cell) => ('text' in c ? c.text : c.blank === 'entfällt' ? '–' : '');

  const copyTable = async () => {
    const head = ['Größe', ...colHeads.map((h, k) => (colSub[k] ? `${h} (${colSub[k]})` : h))];
    const text = toTsv(
      head,
      rows.map((r) => [r.head, ...r.cells.map(cellText)]),
    );
    try {
      await navigator.clipboard.writeText(text);
      setStatus('Tabelle kopiert. Du kannst sie in OneNote einfügen.');
    } catch {
      setStatus('Kopieren nicht möglich. Markiere die Tabelle und kopiere sie von Hand.');
    }
  };

  const take = () => {
    if (!reading) return;
    if (fig === 'ac-series') {
      if (pair === 'A–E') return;
      setSeriesRec((r) => ({ ...r, [pair]: reading.pairs[pair] }));
      setStatus(`${pair}: ${fmtU(reading.pairs[pair])} in die Tabelle übernommen.`);
    } else {
      setParallelRec({ i: reading.i, iTotal: reading.iTotal, uC: reading.uC });
      setStatus('Ströme und Spannung in die Tabelle übernommen.');
    }
  };

  const exportPng = () => {
    const c = canvas.current;
    if (!c) return;
    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = 'superkondensator-oszilloskop.png';
    a.click();
    setStatus('Oszilloskop-Bild gespeichert.');
  };

  // ── Darstellung ──
  const activePoints = fig === 'ac-series' ? [pair[0]!, pair[2]!] : fig === 'scope' ? ['K1', 'K2'] : [];
  const schematicLabel =
    fig === 'ac-series'
      ? `${info.fig}: Generator, Messwiderstand R M, C 1, C 2 und C 3 in Reihe. Messpunkte A am Generator, B nach R M, C nach C 1, D nach C 2, E am Generator. Messspitzen an ${pair}.`
      : fig === 'ac-parallel'
        ? `${info.fig}: C 1, C 2 und C 3 parallel am Generator, Amperemeter I gesamt und je eines in jedem Zweig, Voltmeter U C.`
        : `${info.fig}: Generator, Widerstand R und Kondensator C in Reihe. Kanal 1 an der Quelle, Kanal 2 am Kondensator.`;
  const schematicEl = useMemo(
    () => (
      <SchematicView
        scene={scene}
        label={schematicLabel}
        className={styles.schematic}
        overlay={<PointLabels scene={scene} active={activePoints} />}
      />
    ),
    // activePoints ergibt sich aus fig und pair
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scene, schematicLabel],
  );
  const tasksEl = useMemo(() => <DiscoverTasks tasks={supercapDiscoverAc} />, []);

  const terminalOff = reading && realistic && Math.abs(reading.terminal - 3) > 0.005;

  const scopeTable = useMemo(() => {
    if (fig !== 'scope') return [];
    const out: { t: number; u1: number; u2: number }[] = [];
    for (let k = -TRIGGER_DIV * 2; k <= (DIV_X - TRIGGER_DIV) * 2; k++) {
      const t = (k / 2) * tb;
      const s = waveFn(t);
      out.push({ t, u1: s.terminal, u2: s.uC });
    }
    return out;
  }, [fig, tb, waveFn]);

  const scopeSummary = useMemo(() => {
    if (scopeTable.length === 0) return '';
    if (fs * tb * DIV_X > SCOPE_MAX_PERIODS) return 'Die Kurven sind zu dicht und nicht lesbar.';
    const u2 = scopeTable.map((r) => r.u2);
    return `Kanal 2 bewegt sich zwischen ${formatWithUnit(Math.min(...u2), 'V', 1)} und ${formatWithUnit(Math.max(...u2), 'V', 1)}.`;
  }, [scopeTable, fs, tb]);

  return (
    <ModuleLayout
      simulation={
        <Card as="section" aria-labelledby="sc-circuit-title" className={styles.circuitCard}>
          <div
            className={cx(styles.stage, styles[info.level === 'bonus' ? 'levelBonus' : `level${info.level}`])}
          >
            <span className={styles.stageBadge}>{info.stage}</span>
            <h2 id="sc-circuit-title" className={styles.cardTitle}>
              {info.fig}: {info.title}
            </h2>
          </div>
          {schematicEl}
          {fig === 'ac-series' && reading && (
            <ul className={styles.results} aria-label="Messgeräte">
              <li>
                <QuantityBadge
                  quantity="voltage"
                  symbol={
                    <>
                      U<sub className={styles.upright}>{pair}</sub>
                    </>
                  }
                  value={fmtU(reading.pairs[pair])}
                  unit=""
                  size="large"
                />
              </li>
            </ul>
          )}
          {fig === 'ac-parallel' && reading && (
            <ul className={styles.results} aria-label="Messgeräte">
              <li>
                <QuantityBadge
                  quantity="current"
                  symbol={
                    <>
                      I<sub className={styles.upright}>ges</sub>
                    </>
                  }
                  value={fmtmA(reading.iTotal)}
                  unit=""
                  size="large"
                />
              </li>
              {reading.i.map((i, k) => (
                <li key={k}>
                  <QuantityBadge
                    quantity="current"
                    symbol={
                      <>
                        I<sub className={styles.upright}>{k + 1}</sub>
                      </>
                    }
                    value={fmtmA(i)}
                    unit=""
                    size="large"
                  />
                </li>
              ))}
              <li>
                <QuantityBadge
                  quantity="voltage"
                  symbol={
                    <>
                      U<sub className={styles.upright}>C</sub>
                    </>
                  }
                  value={fmtU(reading.uC)}
                  unit=""
                  size="large"
                />
              </li>
            </ul>
          )}
          {fig !== 'scope' && (
            <p className={styles.note}>
              Effektivwerte (Multimeter auf V~ bzw. mA~), Generator {fmtF(f)}.
              {fig === 'ac-series' && (
                <>
                  {' '}
                  Den Strom berechnest du aus der Spannung am Messwiderstand: <i>I</i> = <i>U</i>
                  <sub className={styles.upright}>A–B</sub> / <i>R</i>
                  <sub className={styles.upright}>M</sub>.
                </>
              )}
            </p>
          )}
          {terminalOff && (
            <Callout variant="hint" title="Generator nachregeln">
              Am Generator liegen nur {fmtU(reading!.terminal)}, weil an seinem Innenwiderstand (50 Ω)
              Spannung abfällt. Dreh die Spannung höher, bis die Klemmen 3,00 V zeigen
              {fig === 'ac-series' ? ' (Messpunkte A–E)' : ''}.
            </Callout>
          )}
          {fig === 'scope' && (
            <>
              <Oscilloscope
                tPerDiv={tb}
                periods={fsd * tb * DIV_X}
                channels={channels}
                cursor={cursorT}
                onCanvas={(el) => {
                  canvas.current = el;
                }}
                label={`Oszilloskop: ${wave === 'square' ? 'Rechteck' : 'Sinus'} ${formatWithUnit(uss, 'V', 1)} Spitze-Spitze, ${fmtF(fs)}. Kanal 1 Generator durchgezogen, Kanal 2 Kondensator gestrichelt. Zeitbasis ${fmtT(tb)} je Teil, Kanal 1 ${formatWithUnit(VOLTS[v1Idx]!, 'V', 1)} je Teil, Kanal 2 ${formatWithUnit(VOLTS[v2Idx]!, 'V', 1)} je Teil. ${scopeSummary}`}
              />
              {fs * tb * DIV_X > SCOPE_MAX_PERIODS && (
                <Callout variant="hint" title="Zeitbasis zu langsam">
                  Auf dem Schirm lägen {formatWithUnit(fs * tb * DIV_X, '', 0)} Perioden. So viele kann das
                  Bild nicht auflösen, du siehst nur ein Muster. Stell eine kürzere Zeitbasis ein.
                </Callout>
              )}
              <p className={styles.note} aria-hidden="true">
                <span className={styles.scopeKey1}>— Kanal 1: Generator</span> ·{' '}
                <span className={styles.scopeKey2}>- - Kanal 2: Kondensator</span> · {fmtT(tb)}/Teil · K1{' '}
                {formatWithUnit(VOLTS[v1Idx]!, 'V', 1)}/Teil · K2 {formatWithUnit(VOLTS[v2Idx]!, 'V', 1)}/Teil
                · Trigger K1 ↑
              </p>
              <ul className={styles.results} aria-label="Cursor">
                <li>
                  <QuantityBadge
                    quantity="time"
                    symbol="t"
                    value={fmtTime(cursorT, tb)}
                    unit=""
                    size="large"
                  />
                </li>
                <li>
                  <QuantityBadge
                    quantity="voltage"
                    symbol={
                      <>
                        u<sub className={styles.upright}>1</sub>
                      </>
                    }
                    value={fmtU(atCursor.terminal)}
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
                    value={fmtU(atCursor.uC)}
                    unit=""
                    size="large"
                  />
                </li>
              </ul>
            </>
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
          {fig === 'scope' ? (
            <>
              <details className={styles.details}>
                <summary>Werte als Tabelle</summary>
                <table className={styles.table}>
                  <caption>Oszilloskop alle halben Teile ab dem Trigger</caption>
                  <thead>
                    <tr>
                      <th scope="col">t in {tb >= 1e-3 ? 'ms' : 'µs'}</th>
                      <th scope="col">
                        <Sym s="u_1" /> in V
                      </th>
                      <th scope="col">
                        <Sym s="u_C" /> in V
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {scopeTable.map((r) => (
                      <tr key={r.t}>
                        <th scope="row">{tb >= 1e-3 ? tsvNum(r.t * 1e3, 2) : tsvNum(r.t * 1e6, 1)}</th>
                        <td>{tsvNum(r.u1, 3)}</td>
                        <td>{tsvNum(r.u2, 3)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
              <div className={styles.row}>
                <Button variant="tinted" onClick={exportPng}>
                  Bildschirm als PNG
                </Button>
              </div>
            </>
          ) : (
            <>
              <div className={styles.tableScroll} role="region" aria-label="Messwerttabelle" tabIndex={0}>
                <table className={styles.table}>
                  <caption>
                    {fig === 'ac-series' ? 'Reihenschaltung' : 'Parallelschaltung'} bei {fmtF(f)}
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Größe</th>
                      {colHeads.map((h, k) => (
                        <th key={h} scope="col">
                          {h === 'gesamt' ? 'gesamt' : <Sym s={h} />}
                          {colSub[k] ? <span className={styles.pairHead}> ({colSub[k]})</span> : null}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.head}>
                        <th scope="row">
                          {r.head.startsWith('X_C') ? (
                            <>
                              <Sym s="X_C" />
                              {r.head.slice(3)}
                            </>
                          ) : (
                            <>
                              <i>{r.head[0]}</i>
                              {r.head.slice(1)}
                            </>
                          )}
                        </th>
                        {r.cells.map((c, k) => (
                          <td key={k}>{'text' in c ? c.text : <Blank spoken={c.blank} />}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className={styles.note}>
                Rechne selbst: <i>X</i>
                <sub className={styles.upright}>C</sub> = <i>U</i> / <i>I</i> und <i>C</i> = 1 / (2π ·{' '}
                <i>f</i> · <i>X</i>
                <sub className={styles.upright}>C</sub>).
              </p>
              <Toggle
                label="Rechnung zum Vergleich zeigen"
                description="Zeigt Blindwiderstand und Kapazität aus deinen Messwerten."
                checked={showCalc}
                onChange={setShowCalc}
              />
              <div className={styles.row}>
                <Button onClick={take} disabled={fig === 'ac-series' && pair === 'A–E'}>
                  {fig === 'ac-series' ? `Messwert ${pair} übernehmen` : 'Messwerte übernehmen'}
                </Button>
                <Button variant="tinted" onClick={() => void copyTable()}>
                  Tabelle kopieren
                </Button>
                <Button
                  variant="plain"
                  onClick={() => {
                    setSeriesRec({});
                    setParallelRec(null);
                    setStatus('Tabelle geleert.');
                  }}
                >
                  Tabelle leeren
                </Button>
              </div>
              {fig === 'ac-series' && pair === 'A–E' && (
                <p className={styles.note}>A–E ist die Generatorspannung. Sie gehört nicht in die Tabelle.</p>
              )}
            </>
          )}
        </Card>
      }
      inspector={
        <Card
          as="section"
          id="sc-controls"

          aria-labelledby="sc-controls-title"
          className={styles.controls}
        >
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
              value={fig as Figure}
              wrap
              className={styles.setupControl}
              onChange={(next) => {
                onSelect(next);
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
                onRealisticChange(m === 'real');
                clearTable(m === 'real' ? 'Rechenmodell realistisch' : 'Rechenmodell ideal');
              }}
            />
          </div>
          {realistic && (
            <p className={styles.note}>
              Generator mit 50 Ω Innenwiderstand, Kondensatoren mit ±10 % Toleranz (Aufdruck K, typisch für
              Folienkondensatoren)
              {fig === 'ac-parallel' ? ', Amperemeter mit 0,83 Ω' : ''}.
            </p>
          )}
          <h3 className={styles.subTitle}>Funktionsgenerator</h3>
          {fig === 'scope' ? (
            <>
              <div className={styles.group}>
                <span className={styles.groupLabel} aria-hidden="true">
                  Kurvenform
                </span>
                <SegmentedControl
                  label="Kurvenform"
                  options={WAVE_OPTIONS}
                  value={wave}
                  onChange={(w) => {
                    setWave(w);
                    if (w === 'square' && uss > 14) {
                      setUss(14);
                      setStatus('Spannung auf 14 V begrenzt (höchstens 7 V Effektivwert).');
                    }
                  }}
                />
              </div>
              <Slider
                label="Frequenz f"
                value={fsIdx}
                min={0}
                max={FREQUENCIES.length - 1}
                step={1}
                onChange={setFsIdx}
                format={(k) => fmtF(FREQUENCIES[k]!)}
              />
              <Slider
                label="Spannung (Spitze-Spitze)"
                quantity="voltage"
                value={uss}
                min={0}
                max={wave === 'square' ? 14 : 19.8}
                step={0.1}
                largeStep={1}
                onChange={setUss}
                format={(v) => formatWithUnit(v, 'V', 1)}
                hint="Offset so, dass die Kurve bei 0 V beginnt. Höchstens 7 V Effektivwert (Rechteck 14 V, Sinus 19,8 V Spitze-Spitze)."
              />
              <h3 className={styles.subTitle}>RC-Glied</h3>
              <Slider
                label="Widerstand R"
                quantity="resistance"
                value={rIdx}
                min={0}
                max={R_SCOPE.length - 1}
                step={1}
                onChange={setRIdx}
                format={(k) => formatQuantity(R_SCOPE[k]!, 'Ω')}
                hint="Widerstände aus dem Koffer."
              />
              <div className={styles.group}>
                <span className={styles.groupLabel} aria-hidden="true">
                  Kondensator C
                </span>
                <SegmentedControl label="Kondensator C" options={C_OPTIONS} value={cIdx} onChange={setCIdx} />
              </div>
              <h3 className={styles.subTitle}>Oszilloskop</h3>
              <Slider
                label="Zeitbasis"
                value={tbIdx}
                min={0}
                max={TIMEBASE.length - 1}
                step={1}
                onChange={setTbIdx}
                format={(k) => `${fmtT(TIMEBASE[k]!)}/Teil`}
                formatSpoken={(k) => `${fmtT(TIMEBASE[k]!)} je Teil`}
              />
              <Slider
                label="Kanal 1"
                quantity="voltage"
                value={v1Idx}
                min={0}
                max={VOLTS.length - 1}
                step={1}
                onChange={setV1Idx}
                format={(k) => `${formatWithUnit(VOLTS[k]!, 'V', 1)}/Teil`}
                formatSpoken={(k) => `${formatWithUnit(VOLTS[k]!, 'Volt', 1)} je Teil`}
              />
              <Slider
                label="Kanal 2"
                quantity="voltage"
                value={v2Idx}
                min={0}
                max={VOLTS.length - 1}
                step={1}
                onChange={setV2Idx}
                format={(k) => `${formatWithUnit(VOLTS[k]!, 'V', 1)}/Teil`}
                formatSpoken={(k) => `${formatWithUnit(VOLTS[k]!, 'Volt', 1)} je Teil`}
              />
              <Slider
                label="Cursor t"
                quantity="time"
                value={cursorDiv}
                min={-TRIGGER_DIV}
                max={DIV_X - TRIGGER_DIV}
                step={0.05}
                largeStep={0.5}
                onChange={setCursorDiv}
                format={(d) => fmtTime(d * tb, tb)}
                formatSpoken={(d) => {
                  const s = waveFn(d * tb);
                  return `${fmtTime(d * tb, tb)}: u 1 ${fmtU(s.terminal)}, u C ${fmtU(s.uC)}`;
                }}
                hint="Zeit ab dem Trigger (steigende Flanke von Kanal 1)."
              />
            </>
          ) : (
            <>
              <Slider
                label="Frequenz f"
                value={fIdx}
                min={0}
                max={FREQUENCIES.length - 1}
                step={1}
                onChange={changeFrequency}
                format={(k) => fmtF(FREQUENCIES[k]!)}
                hint="Sinus. Im Arbeitsblatt: 1 kHz."
              />
              <Slider
                label={realistic ? 'Spannung (Leerlauf)' : 'Spannung'}
                quantity="voltage"
                value={U}
                min={0}
                max={7}
                step={0.01}
                largeStep={0.1}
                onChange={(v) => {
                  setU(v);
                  clearTable(`Spannung ${formatWithUnit(v, 'V', 2)}`);
                }}
                format={(v) => formatWithUnit(v, 'V', 2)}
                hint={
                  realistic
                    ? 'Effektivwert. Regle nach, bis an den Klemmen 3,00 V liegen.'
                    : 'Effektivwert. Im Arbeitsblatt: 3 V.'
                }
              />
              {fig === 'ac-series' && (
                <div className={styles.group}>
                  <span className={styles.groupLabel} aria-hidden="true">
                    Messspitzen
                  </span>
                  <SegmentedControl
                    label="Messspitzen"
                    options={PAIR_OPTIONS}
                    value={pair}
                    wrap
                    className={styles.setupControl}
                    onChange={setPair}
                  />
                </div>
              )}
            </>
          )}
        </Card>
      }
    >
      {tasksEl}
    </ModuleLayout>
  );
}

/** Abb. 8 als Szene (nur zum Zeichnen; gerechnet wird mit rcWave) */
function acScene_scope(Uss: number, Ri: number, C: number, Cnom: number, R: number): AcScene {
  return acSceneRaw({ fig: 'scope', U: Uss, Ri, C: [C], Cnom: [Cnom], shunt: 0, R });
}
