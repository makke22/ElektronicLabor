import { useCallback, useDeferredValue, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { SchematicView, seriesScene, subscriptDigits } from '../../circuit-view';
import { eventMessage, series, type CheckResult } from '../../content';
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
import { checkReading } from '../shared/checkReading';
import { DiscoverTasks } from '../shared/DiscoverTasks';
import { MeterDisplay } from '../shared/MeterDisplay';
import { meterSpoken } from '../shared/meterSpoken';
import { useAnnounce } from '../shared/useAnnounce';
import { RichText } from '../shared/RichText';
import { ModuleLayout } from '../shared/ModuleLayout';
import { R_VALUES } from '../shared/rValues';
import { listArrayCodec, numberCodec, usePreset } from '../shared/presets';
import { measureSeries, rangeLabel } from './measure';
import { SumBar } from '../shared/SumBar';
import styles from './SeriesDiscover.module.css';

const U_MAX = 24;
/** Beispiel aus dem Arbeitsblatt (Fritzing-Aufbau): 9 V, 100/220/330/470 Ω */
const WORKSHEET = { U: 9, R: [100, 220, 330, 470] } as const;

const idx = (r: number) => Math.max(0, R_VALUES.indexOf(r));
/** teilbare Reglerwerte (Lehrermodus) */
const U_CODEC = numberCodec(0, U_MAX, 0.1);
const R_CODEC = listArrayCodec(R_VALUES, 2, 6);
/** Werte, die beim Hinzufügen eines 5. oder 6. Widerstands vorgeschlagen werden */
const EXTRA = [680, 1000];

const fmt = (v: number, unit: string) => formatQuantity(v, unit);
const spoken = (v: number, unit: string) => formatQuantity(v, unit, { spoken: true });
const sub = (k: number) => subscriptDigits(String(k));
/** Name der Messstelle k: I, I₂, I₃ … */
const pointName = (k: number) => (k === 0 ? 'I' : `I${sub(k + 1)}`);
const pointTex = (k: number) => (k === 0 ? 'I' : `I_${k + 1}`);
const pointSpoken = (k: number) => (k === 0 ? 'I' : `I ${k + 1}`);

/** Nur Widerstände sind antippbar (Amperemeter davor); Quelle und Messgerät bleiben Grafik */
const isResistor = (id: string) => /^R\d+$/.test(id);

type Where = 'none' | `${number}`;

function gapStatus(r: CheckResult): GapStatus {
  if (r.status === 'correct') return 'correct';
  if (r.status === 'wrong') return 'wrong';
  return 'hint';
}

/**
 * Entdecken: Reihenschaltung mit 2–6 Widerständen. Die Schüler setzen das Amperemeter selbst an
 * die Messstellen I, I₂, I₃ … (Arbeitsblatt „Strom in der Reihenschaltung“) und tragen ab.
 */
export function SeriesDiscover() {
  const [source, setSource] = usePreset('u', WORKSHEET.U as number, U_CODEC);
  const [rIdx, setRIdx] = usePreset('r', () => WORKSHEET.R.map(idx), R_CODEC);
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
  const total = R.reduce((a, b) => a + b, 0);

  // Frame-Budget: Die Anzeige des Messgeräts folgt dem Regler sofort, Schaltplan und
  // Teilspannungen mit niedriger Priorität (beim schnellen Ziehen überspringt React Zwischenstände).
  const dSource = useDeferredValue(source);

  // Schaltung ohne Messgerät: Teilspannungen, Ersatzwiderstand, Strom (wie gerechnet)
  const plain = useMemo(() => seriesScene({ U: dSource, R, measureLabels: true }), [dSource, R]);
  const solution = useMemo(() => solveDC(plain.circuit), [plain]);

  // Schaltung mit Amperemeter an der gewählten Stelle (mit Bereichswahl wie Autorange)
  const measured = useMemo(() => (at === null ? null : measureSeries(source, R, at)), [source, R, at]);
  const shown = useMemo(
    () =>
      at === null
        ? plain
        : seriesScene({
            U: dSource,
            R,
            ammeter: { at, range: measureSeries(dSource, R, at).range },
            measureLabels: true,
          }),
    [at, plain, dSource, R],
  );
  const shownSolution = useMemo(
    () => (at === null ? solution : solveDC(shown.circuit)),
    [at, solution, shown],
  );

  // Strom und Teilspannungen aus derselben Lösung wie der Schaltplan: Mit Messgerät fällt an
  // dessen Shunt ein kleiner Teil der Spannung ab (eigener Abschnitt im Balken).
  const I = shownSolution.branchCurrents.get('R1') ?? 0;
  const parts = useMemo(
    () => R.map((r, i) => r * (shownSolution.branchCurrents.get(`R${i + 1}`) ?? 0)),
    [shownSolution, R],
  );
  const meterVoltage = at === null ? null : dSource - parts.reduce((a, b) => a + b, 0);

  const resetChecks = useCallback(() => {
    setResults((prev) => (prev.length ? [] : prev));
    setCheckNote(null);
  }, []);
  // aktueller Stand für Rückrufe, die stabil bleiben sollen (Schaltplan wird nicht bei jedem Reglerschritt neu gebaut)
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
      const m = measureSeries(latest.current.source, latest.current.R, k);
      const value = meterSpoken(m.reading);
      setAnnounce(
        `Amperemeter an Messstelle ${pointSpoken(k)} eingesetzt, vor R ${k + 1}. Es zeigt ${value}.`,
      );
    },
    [setAnnounce],
  );

  const selectPart = useCallback(
    (id: string) => {
      const k = Number(id.replace(/^R/, '')) - 1;
      if (Number.isInteger(k) && k >= 0 && k < latest.current.R.length) place(String(k) as Where);
    },
    [place],
  );

  const setCount = useCallback(
    (count: number) => {
      setRIdx((prev) => {
        if (count < prev.length) return prev.slice(0, count);
        const next = [...prev];
        while (next.length < count) next.push(idx(EXTRA[next.length - 4] ?? 1000));
        return next;
      });
      const w = latest.current.where;
      if (w !== 'none' && Number(w) >= count) {
        setWhere(String(count - 1) as Where);
        setAnnounce(`Amperemeter jetzt an Messstelle ${pointSpoken(count - 1)}, vor R ${count}.`);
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

  const loadWorksheet = () => {
    setSource(WORKSHEET.U);
    setRIdx(WORKSHEET.R.map(idx));
    setWhere('0');
    setInputs([]);
    resetChecks();
    setAnnounce('Beispiel aus dem Arbeitsblatt geladen: 9 Volt, 100, 220, 330 und 470 Ohm.');
  };

  const check = () => {
    const ms = R.map((_, k) => measureSeries(source, R, k));
    // Ohne Strom ist der Sollwert 0 – dann wäre jede kleine Eingabe „richtig“. Erst messen, wenn Strom fließt.
    const blocked = ms.find(
      (m) => m.reading.overload || m.reading.events.some((e) => e.type === 'fuse-blown'),
    );
    if (blocked || ms.some((m) => !(m.reading.value > 0))) {
      const note = blocked
        ? 'Gerade kann das Messgerät nicht messen. Dreh zuerst die Spannung herunter oder nimm größere Widerstände.'
        : 'Es fließt kein Strom: Die Spannung ist 0 V. Stell zuerst eine Spannung ein und miss dann.';
      setResults([]);
      setCheckNote(note);
      setAnnounce(note);
      return;
    }
    setCheckNote(null);
    const next = ms.map((m, k) => {
      return checkReading(`I${k}`, pointTex(k), m.reading, inputs[k] ?? '');
    });
    setResults(next);
    const correct = next.filter((r) => r.status === 'correct').length;
    if (correct === n) {
      setAnnounce('Alles richtig! Überall derselbe Strom. Die Erklärung steht unter dem Prüfen-Knopf.');
    } else {
      setAnnounce(
        `${correct} von ${n} Werten richtig. Lies die Rückmeldung beim Feld und versuch es noch einmal.`,
      );
      inputRefs.current[next.findIndex((r) => r.status !== 'correct')]?.focus();
    }
  };

  const meterEvent = measured?.reading.events.find(
    (e) => e.type === 'fuse-blown' || e.type === 'meter-overload',
  );

  const allCorrect = results.length === n && results.every((r) => r?.status === 'correct');
  // Was das Messgerät selbst ausmacht (Shunt im gewählten Bereich)
  const meterEffect = useMemo(() => {
    if (!measured || measured.reading.overload || !(measured.reading.value > 0)) return null;
    const shunt = source / measured.reading.value - total;
    return { shunt, ideal: source / total, measured: measured.reading.value };
  }, [measured, source, total]);

  const options = useMemo(
    () => [
      { value: 'none' as Where, label: 'Ohne' },
      ...R.map((_, k) => ({ value: String(k) as Where, label: pointName(k) })),
    ],
    [R],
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
        selectedId={at === null ? null : `R${at + 1}`}
        onSelect={selectPart}
        selectable={isResistor}
        label={`Reihenschaltung: Quelle mit ${spoken(dSource, 'V')} und ${n} Widerstände ${R.map((r) => spoken(r, 'Ω')).join(', ')}${at === null ? '' : `. Amperemeter vor R ${at + 1}`}`}
        className={styles.schematic}
      />
    ),
    [shown, shownSolution, annotate, at, selectPart, dSource, n, R],
  );

  const gapFields = useMemo(
    () => (
      <fieldset className={styles.gaps}>
        <legend className={styles.legend}>Deine Messwerte</legend>
        {Array.from({ length: n }, (_, k) => {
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
        <Stepper label="Anzahl Widerstände" value={rIdx.length} min={2} max={6} onChange={setCount} />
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

  const voltageBar = useMemo(
    () => (
      <SumBar
        quantity="voltage"
        parts={parts}
        total={dSource}
        extra={
          meterVoltage === null
            ? null
            : {
                index: 'A',
                value: meterVoltage,
                note: 'fällt am Amperemeter ab: Es hat selbst einen kleinen Widerstand. Ohne Messgerät teilen sich die Widerstände die ganze Spannung.',
              }
        }
      />
    ),
    [parts, dSource, meterVoltage],
  );
  const tasks = useMemo(() => <DiscoverTasks tasks={series.discover} />, []);

  return (
    <ModuleLayout
      simulation={
        <Card as="section" aria-labelledby="series-circuit-title" className={styles.card}>
          <h2 id="series-circuit-title" className={styles.cardTitle}>
            Stromkreis
          </h2>
          <p className={styles.cardText}>
            Tippe auf einen Widerstand: Das Amperemeter kommt direkt davor in die Leitung.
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
            description="Zeigt Ströme und Teilspannungen. Für die Messaufgabe lässt du das besser aus."
            checked={showValues}
            onChange={setShowValues}
          />
        </Card>
      }
      secondary={
        <>
          <Card as="section" aria-labelledby="series-measure-title" className={styles.card}>
            <div className={styles.header}>
              <h2 id="series-measure-title" className={styles.cardTitle}>
                Strom in der Reihenschaltung
              </h2>
              <p className={styles.cardText}>
                Setz das Amperemeter nacheinander an jede Messstelle. Trag ab, was es anzeigt.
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
                <RichText text={eventMessage(meterEvent, series.errors)} />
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
            {allCorrect && (
              <Callout variant="info" title="Überall derselbe Strom">
                Du hast an jeder Stelle denselben Strom gemessen. In der Reihenschaltung hat der Strom nur
                einen Weg: <strong>I = I₂ = I₃ …</strong>
                {meterEffect &&
                  Math.abs(meterEffect.measured - meterEffect.ideal) / meterEffect.ideal > 0.001 && (
                    <>
                      {' '}
                      Gerechnet ohne Messgerät sind es {fmt(meterEffect.ideal, 'A')}. Das Amperemeter hat
                      selbst einen kleinen Widerstand (hier etwa {fmt(meterEffect.shunt, 'Ω')}). Deshalb misst
                      du ein wenig weniger.
                    </>
                  )}
              </Callout>
            )}
          </Card>

          <Card as="section" aria-labelledby="series-voltage-title" className={styles.card}>
            <div className={styles.header}>
              <h2 id="series-voltage-title" className={styles.cardTitle}>
                Teilspannungen
              </h2>
              <p className={styles.cardText}>
                Zusammen ergeben sie die Quellenspannung (Maschenregel). Am größten Widerstand liegt die
                größte Spannung.
              </p>
            </div>
            {voltageBar}
          </Card>
        </>
      }
      inspector={
        <Card as="section" aria-labelledby="series-controls-title" className={styles.controls}>
          <h2 id="series-controls-title" className={styles.cardTitle}>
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
          <Button variant="tinted" onClick={loadWorksheet}>
            Beispiel vom Arbeitsblatt
          </Button>
        </Card>
      }
    >
      {tasks}
    </ModuleLayout>
  );
}
