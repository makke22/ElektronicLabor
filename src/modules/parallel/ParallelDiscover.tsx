import { useCallback, useDeferredValue, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { parallelScene, SchematicView, subscriptDigits } from '../../circuit-view';
import { eventMessage, parallel, type CheckResult } from '../../content';
import { formatQuantity, solveDC } from '../../engine';
import { Button } from '../../ui/components/Button';
import { Callout } from '../../ui/components/Callout';
import { Card } from '../../ui/components/Card';
import { GapInput, type GapStatus } from '../../ui/components/GapInput';
import { QuantityBadge } from '../../ui/components/QuantityBadge';
import { SegmentedControl } from '../../ui/components/SegmentedControl';
import { Slider } from '../../ui/components/Slider';
import { Stepper } from '../../ui/components/Stepper';
import { Toggle } from '../../ui/components/Toggle';
import { formatWithUnit } from '../../ui/format';
import { rangeLabel } from '../shared/autorange';
import { checkReading } from '../shared/checkReading';
import { DiscoverTasks } from '../shared/DiscoverTasks';
import { MeterDisplay } from '../shared/MeterDisplay';
import { meterSpoken } from '../shared/meterSpoken';
import { useAnnounce } from '../shared/useAnnounce';
import { ModuleLayout } from '../shared/ModuleLayout';
import { RichText } from '../shared/RichText';
import { R_VALUES } from '../shared/rValues';
import { listArrayCodec, numberCodec, usePreset } from '../shared/presets';
import { SumBar } from '../shared/SumBar';
import { measureParallel } from './measure';
import styles from './ParallelDiscover.module.css';

const U_MAX = 24;
/** Startbeispiel: 12 V an 1 kΩ, 2,2 kΩ und 4,7 kΩ (Teilströme 12 mA, 5,45 mA, 2,55 mA) */
const EXAMPLE = { U: 12, R: [1000, 2200, 4700] } as const;
/** Werte, die beim Hinzufügen eines 4., 5. oder 6. Zweigs vorgeschlagen werden */
const EXTRA = [10_000, 3300, 6800];

const idx = (r: number) => Math.max(0, R_VALUES.indexOf(r));
/** teilbare Reglerwerte (Lehrermodus) */
const U_CODEC = numberCodec(0, U_MAX, 0.1);
const R_CODEC = listArrayCodec(R_VALUES, 2, 6);
const fmt = (v: number, unit: string) => formatQuantity(v, unit);
const spoken = (v: number, unit: string) => formatQuantity(v, unit, { spoken: true });
const sub = (k: number) => subscriptDigits(String(k));
/** Messstelle k: 0 = Hauptleitung (I), k ≥ 1 = Zweig von R(k) (Iₖ) */
const pointName = (k: number) => (k === 0 ? 'I' : `I${sub(k)}`);
const pointTex = (k: number) => (k === 0 ? 'I' : `I_${k}`);
const pointSpoken = (k: number) => (k === 0 ? 'I' : `I ${k}`);
const pointPlace = (k: number) => (k === 0 ? 'in der Hauptleitung' : `im Zweig von R ${k}`);

/**
 * Was die gemessenen Werte zur Knotenregel sagen. Das Amperemeter verändert den Strom dort, wo es
 * steckt – in kleinen Bereichen (Innenwiderstand bis 1 kΩ) stark. Darum abgestuft erklären.
 */
function nodeDeviation({ sum, total }: { sum: number; total: number }) {
  const dev = Math.abs(sum - total) / total;
  if (dev <= 0.001) return null;
  const values = (
    <>
      {' '}
      Deine Teilströme ergeben zusammen {fmt(sum, 'A')}, für I hast du {fmt(total, 'A')} gemessen.
    </>
  );
  if (dev <= 0.05) {
    return (
      <>
        {values} Der kleine Unterschied kommt vom Amperemeter: Es hat selbst einen kleinen Widerstand und
        verändert den Strom dort, wo es gerade steckt.
      </>
    );
  }
  return (
    <>
      {values} Der Unterschied ist groß, weil das Amperemeter bei so kleinen Strömen einen großen
      Innenwiderstand hat (im kleinsten Bereich 1 kΩ). Es bremst den Strom dort, wo es gerade steckt. Dreh die
      Spannung höher oder nimm kleinere Widerstände – dann stört das Messgerät weniger.
    </>
  );
}

/** Nur Widerstände sind antippbar (Amperemeter in ihren Zweig); Quelle und Messgerät bleiben Grafik */
const isResistor = (id: string) => /^R\d+$/.test(id);

type Where = 'none' | `${number}`;

function gapStatus(r: CheckResult): GapStatus {
  if (r.status === 'correct') return 'correct';
  if (r.status === 'wrong') return 'wrong';
  return 'hint';
}

/**
 * Entdecken: Parallelschaltung mit 2–6 Zweigen. Die Schüler setzen das Amperemeter in die
 * Hauptleitung (I) und in jeden Zweig (I₁, I₂ …), tragen ab und entdecken die Knotenregel.
 */
export function ParallelDiscover() {
  const [source, setSource] = usePreset('u', EXAMPLE.U as number, U_CODEC);
  const [rIdx, setRIdx] = usePreset('r', () => EXAMPLE.R.map(idx), R_CODEC);
  const [where, setWhere] = useState<Where>('0');
  const [showValues, setShowValues] = useState(false);
  const [inputs, setInputs] = useState<string[]>([]);
  const [results, setResults] = useState<(CheckResult | null)[]>([]);
  const [announce, setAnnounce] = useAnnounce();
  /** Hinweis, warum „Prüfen“ gerade nichts prüft (kein Strom) */
  const [checkNote, setCheckNote] = useState<string | null>(null);

  const R = useMemo(() => rIdx.map((i) => R_VALUES[i] ?? 100), [rIdx]);
  const n = R.length;
  const at = where === 'none' ? null : Number(where);
  const total = 1 / R.reduce((a, r) => a + 1 / r, 0);

  // Frame-Budget: Die Anzeige des Messgeräts folgt dem Regler sofort, Schaltplan und
  // Teilströme mit niedriger Priorität.
  const dSource = useDeferredValue(source);

  const measured = useMemo(() => (at === null ? null : measureParallel(source, R, at)), [source, R, at]);
  const shown = useMemo(
    () =>
      parallelScene({
        U: dSource,
        R,
        ammeter: at === null ? null : { at, range: measureParallel(dSource, R, at).range },
        spacious: true,
      }),
    [at, dSource, R],
  );
  const shownSolution = useMemo(() => solveDC(shown.circuit), [shown]);

  // Teilströme aus derselben Lösung wie der Schaltplan (mit Messgerät, falls eingesetzt)
  const parts = useMemo(
    () => R.map((_, i) => shownSolution.branchCurrents.get(`R${i + 1}`) ?? 0),
    [shownSolution, R],
  );
  const I = parts.reduce((a, b) => a + b, 0);

  const resetChecks = useCallback(() => {
    setResults((prev) => (prev.length ? [] : prev));
    setCheckNote(null);
  }, []);
  // aktueller Stand für Rückrufe, die stabil bleiben sollen
  const latest = useRef({ source, R, where });
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  useLayoutEffect(() => {
    latest.current = { source, R, where };
  });

  const place = useCallback(
    (next: Where) => {
      setWhere(next);
      if (next === 'none') {
        setAnnounce('Amperemeter entfernt.');
        return;
      }
      const k = Number(next);
      const m = measureParallel(latest.current.source, latest.current.R, k);
      setAnnounce(
        `Amperemeter ${pointPlace(k)} eingesetzt, Messstelle ${pointSpoken(k)}. Es zeigt ${meterSpoken(m.reading)}.`,
      );
    },
    [setAnnounce],
  );

  const selectPart = useCallback(
    (id: string) => {
      const k = Number(id.replace(/^R/, ''));
      if (Number.isInteger(k) && k >= 1 && k <= latest.current.R.length) place(String(k) as Where);
    },
    [place],
  );

  const setCount = useCallback(
    (count: number) => {
      setRIdx((prev) => {
        if (count < prev.length) return prev.slice(0, count);
        const next = [...prev];
        while (next.length < count) next.push(idx(EXTRA[next.length - 3] ?? 10_000));
        return next;
      });
      const w = latest.current.where;
      if (w !== 'none' && Number(w) > count) {
        setWhere(String(count) as Where);
        setAnnounce(
          `Der Zweig ist weg. Amperemeter jetzt ${pointPlace(count)}, Messstelle ${pointSpoken(count)}.`,
        );
      }
      resetChecks();
    },
    [resetChecks, setAnnounce, setRIdx],
  );

  const setR = useCallback(
    (i: number, value: number) => {
      setRIdx((prev) => prev.map((v, k) => (k === i ? value : v)));
      resetChecks();
    },
    [resetChecks, setRIdx],
  );

  const setInput = useCallback((k: number, v: string) => {
    setInputs((prev) => {
      const next = [...prev];
      next[k] = v;
      return next;
    });
    setResults((prev) => (prev[k] ? prev.map((x, j) => (j === k ? null : x)) : prev));
  }, []);

  const loadExample = () => {
    setSource(EXAMPLE.U);
    setRIdx(EXAMPLE.R.map(idx));
    setWhere('0');
    setInputs([]);
    resetChecks();
    setAnnounce('Beispiel geladen: 12 Volt, 1, 2,2 und 4,7 Kiloohm.');
  };

  const check = () => {
    const ms = Array.from({ length: n + 1 }, (_, k) => measureParallel(source, R, k));
    // Ohne Strom ist der Sollwert 0 – dann wäre jede kleine Eingabe „richtig“.
    const blocked = ms.find(
      (m) => m.reading.overload || m.reading.events.some((e) => e.type === 'fuse-blown'),
    );
    if (blocked || ms.some((m) => !(m.reading.value > 0))) {
      const note = blocked
        ? 'Gerade kann das Messgerät nicht überall messen. Dreh zuerst die Spannung herunter oder nimm größere Widerstände.'
        : 'Es fließt kein Strom: Die Spannung ist 0 V. Stell zuerst eine Spannung ein und miss dann.';
      setResults([]);
      setCheckNote(note);
      setAnnounce(note);
      return;
    }
    setCheckNote(null);
    const next = ms.map((m, k) => checkReading(`I${k}`, pointTex(k), m.reading, inputs[k] ?? ''));
    setResults(next);
    const correct = next.filter((r) => r.status === 'correct').length;
    if (correct === next.length) {
      setAnnounce(
        'Alles richtig! Die Teilströme ergeben zusammen den Gesamtstrom. Die Erklärung steht unter dem Prüfen-Knopf.',
      );
    } else {
      setAnnounce(
        `${correct} von ${next.length} Werten richtig. Lies die Rückmeldung beim Feld und versuch es noch einmal.`,
      );
      inputRefs.current[next.findIndex((r) => r.status !== 'correct')]?.focus();
    }
  };

  const meterEvent = measured?.reading.events.find(
    (e) => e.type === 'fuse-blown' || e.type === 'meter-overload',
  );

  const allCorrect = results.length === n + 1 && results.every((r) => r?.status === 'correct');
  // Knotenregel mit den Messwerten: Summe der gemessenen Teilströme gegen den gemessenen Gesamtstrom
  const nodeSums = useMemo(() => {
    if (!allCorrect) return null;
    const ms = Array.from({ length: n + 1 }, (_, k) => measureParallel(source, R, k).reading.value);
    const [total0, ...branches] = ms;
    return { total: total0!, sum: branches.reduce((a, b) => a + b, 0) };
  }, [allCorrect, n, source, R]);

  const options = useMemo(
    () => [
      { value: 'none' as Where, label: 'Ohne' },
      ...Array.from({ length: n + 1 }, (_, k) => ({ value: String(k) as Where, label: pointName(k) })),
    ],
    [n],
  );

  const annotate = useMemo(
    () => ({ voltages: showValues, currents: true, currentValues: showValues }),
    [showValues],
  );
  const schematic = useMemo(
    () => (
      <SchematicView
        scene={shown}
        solution={shownSolution}
        annotate={annotate}
        flow
        selectedId={at === null || at === 0 ? null : `R${at}`}
        onSelect={selectPart}
        selectable={isResistor}
        label={`Parallelschaltung: Quelle mit ${spoken(dSource, 'V')} und ${n} Widerstände ${R.map((r) => spoken(r, 'Ω')).join(', ')}${at === null ? '' : `. Amperemeter ${pointPlace(at)}`}`}
        className={styles.schematic}
      />
    ),
    [shown, shownSolution, annotate, at, selectPart, dSource, n, R],
  );

  const gapFields = useMemo(
    () => (
      <fieldset className={styles.gaps}>
        <legend className={styles.legend}>Deine Messwerte</legend>
        {Array.from({ length: n + 1 }, (_, k) => {
          const r = results[k] ?? null;
          return (
            <GapInput
              key={k}
              label={pointTex(k)}
              labelSpoken={pointSpoken(k)}
              displayUnit="mA"
              displayUnitSpoken="Milliampere"
              inputRef={(el) => {
                inputRefs.current[k] = el;
              }}
              value={inputs[k] ?? ''}
              onChange={(v) => setInput(k, v)}
              status={r ? gapStatus(r) : undefined}
              feedback={r?.message}
            />
          );
        })}
      </fieldset>
    ),
    [n, inputs, results, setInput],
  );

  const resistorControls = useMemo(
    () => (
      <>
        <Stepper label="Anzahl Zweige" value={rIdx.length} min={2} max={6} onChange={setCount} />
        <div className={styles.rList}>
          {rIdx.map((ri, i) => (
            <Stepper
              key={i}
              label={`R${sub(i + 1)}`}
              value={ri}
              min={0}
              max={R_VALUES.length - 1}
              onChange={(v) => setR(i, v)}
              format={(v) => fmt(R_VALUES[v] ?? 0, 'Ω')}
            />
          ))}
        </div>
      </>
    ),
    [rIdx, setCount, setR],
  );

  const currentBar = useMemo(() => <SumBar quantity="current" parts={parts} total={I} />, [parts, I]);
  const tasks = useMemo(() => <DiscoverTasks tasks={parallel.discover} />, []);

  return (
    <ModuleLayout
      simulation={
        <Card as="section" aria-labelledby="parallel-circuit-title" className={styles.card}>
          <h2 id="parallel-circuit-title" className={styles.cardTitle}>
            Stromkreis
          </h2>
          <p className={styles.cardText}>
            Tippe auf einen Widerstand: Das Amperemeter kommt in seinen Zweig.
          </p>
          {schematic}
          <ul className={styles.results} aria-label="Werte der Schaltung">
            <li>
              <QuantityBadge quantity="voltage" value={fmt(source, 'V')} unit="" />
            </li>
            <li>
              <QuantityBadge
                quantity="resistance"
                symbol={
                  <>
                    R<sub>ges</sub>
                  </>
                }
                value={fmt(total, 'Ω')}
                unit=""
              />
            </li>
            {showValues && (
              <li>
                <QuantityBadge quantity="current" value={fmt(I, 'A')} unit="" />
              </li>
            )}
          </ul>
          <Toggle
            label="Werte im Schaltplan zeigen"
            description="Zeigt Ströme und Spannungen. Für die Messaufgabe lässt du das besser aus."
            checked={showValues}
            onChange={setShowValues}
          />
        </Card>
      }
      secondary={
        <>
          <Card as="section" aria-labelledby="parallel-measure-title" className={styles.card}>
            <div className={styles.header}>
              <h2 id="parallel-measure-title" className={styles.cardTitle}>
                Ströme in der Parallelschaltung
              </h2>
              <p className={styles.cardText}>
                Miss zuerst den Gesamtstrom I, dann den Strom in jedem Zweig. Trag ab, was das Amperemeter
                anzeigt.
              </p>
            </div>
            <SegmentedControl
              label="Messstelle des Amperemeters"
              options={options}
              value={where}
              onChange={place}
              size="small"
              wrap
            />
            <MeterDisplay
              title="Amperemeter"
              reading={measured?.reading ?? null}
              range={measured ? rangeLabel(measured.range) : undefined}
              idle="– – –"
            />
            {meterEvent && (
              <Callout
                variant="warning"
                title={
                  meterEvent.type === 'fuse-blown' ? 'Sicherung durchgebrannt' : 'Messbereich überschritten'
                }
              >
                <RichText text={eventMessage(meterEvent, parallel.errors)} />
              </Callout>
            )}
            <p className={styles.footnote}>
              Das Messgerät zeigt einen Dezimalpunkt statt eines Kommas – so wie echte Geräte. Den Bereich
              wählt es selbst. Zeigt es µA, rechne in mA um (1000 µA = 1 mA).
            </p>
            <p role="status" className="visually-hidden">
              {announce}
            </p>
            {/* feste Region: Warnungen des Messgeräts werden zuverlässig angesagt */}
            <p role="status" className="visually-hidden">
              {meterEvent
                ? meterEvent.type === 'fuse-blown'
                  ? 'Achtung: Die Sicherung im Messgerät ist durchgebrannt.'
                  : 'Achtung: Messbereich überschritten, das Display zeigt O L.'
                : ''}
            </p>

            {gapFields}
            <div className={styles.actions}>
              <Button onClick={check}>Prüfen</Button>
            </div>
            {checkNote && (
              <Callout variant="info" title="Noch nichts zu prüfen">
                {checkNote}
              </Callout>
            )}
            {allCorrect && nodeSums && (
              <Callout variant="info" title="Knotenregel">
                Die Teilströme ergeben zusammen den Gesamtstrom: <strong>I = I₁ + I₂ …</strong> Am Knoten geht
                kein Strom verloren.
                {nodeDeviation(nodeSums)}
              </Callout>
            )}
          </Card>

          <Card as="section" aria-labelledby="parallel-current-title" className={styles.card}>
            <div className={styles.header}>
              <h2 id="parallel-current-title" className={styles.cardTitle}>
                Teilströme
              </h2>
              <p className={styles.cardText}>
                Zusammen ergeben sie den Gesamtstrom (Knotenregel). Durch den kleinsten Widerstand fließt der
                größte Strom.
              </p>
            </div>
            {currentBar}
          </Card>
        </>
      }
      inspector={
        <Card as="section" aria-labelledby="parallel-controls-title" className={styles.controls}>
          <h2 id="parallel-controls-title" className={styles.cardTitle}>
            Regler
          </h2>
          <Slider
            label="Spannung U"
            quantity="voltage"
            value={source}
            min={0}
            max={U_MAX}
            step={0.1}
            largeStep={1}
            onChange={(v) => {
              setSource(v);
              resetChecks();
            }}
            format={(v) => formatWithUnit(v, 'V', 1)}
            formatSpoken={(v) => spoken(v, 'V')}
          />
          {resistorControls}
          <p className={styles.footnote}>Normwerte der E12-Reihe (CEI EN 60063).</p>
          <Button variant="tinted" onClick={loadExample}>
            Beispiel laden
          </Button>
        </Card>
      }
    >
      {tasks}
    </ModuleLayout>
  );
}
