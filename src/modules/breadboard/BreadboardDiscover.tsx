import { useCallback, useDeferredValue, useMemo, useRef, useState } from 'react';
import {
  BAND_CSS,
  BreadboardView,
  SchematicView,
  boardCircuit,
  boardLayout,
  colorBands,
  parallelScene,
  seriesScene,
  stripName,
  stripOf,
  subscriptDigits,
  type BoardCircuitKind,
  type BoardFault,
  type ColorBand,
} from '../../circuit-view';
import { breadboard, faultTexts } from '../../content';
import { formatQuantity, solveDC } from '../../engine';
import { Button } from '../../ui/components/Button';
import { Callout } from '../../ui/components/Callout';
import { Card } from '../../ui/components/Card';
import { QuantityBadge } from '../../ui/components/QuantityBadge';
import { SegmentedControl } from '../../ui/components/SegmentedControl';
import { Stepper } from '../../ui/components/Stepper';
import { DiscoverTasks } from '../shared/DiscoverTasks';
import { ModuleLayout } from '../shared/ModuleLayout';
import { RichText } from '../shared/RichText';
import { R_VALUES } from '../shared/rValues';
import { useAnnounce } from '../shared/useAnnounce';
import { choiceCodec, listArrayCodec, type PresetCodec, usePreset } from '../shared/presets';
import styles from './BreadboardDiscover.module.css';

/** Batterie 9 V wie im Werkstattkoffer */
const U = 9;
const idx = (r: number) => Math.max(0, R_VALUES.indexOf(r));
/** kleinster Widerstand: Auch überbrückt bleibt jeder Widerstand bei 9 V unter 0,25 W (81 V² / 330 Ω ≈ 0,245 W) */
const R_MIN = idx(330);

const fmt = (v: number, unit: string, digits?: number) => formatQuantity(v, unit, digits ? { digits } : {});
const spoken = (v: number, unit: string, digits?: number) =>
  formatQuantity(v, unit, digits ? { spoken: true, digits } : { spoken: true });
const partName = (id: string) => `${id[0]}${subscriptDigits(id.slice(1))}`;
const isResistor = (id: string) => /^R\d+$/.test(id);

/** Die drei Aufbauten verraten im Namen nicht, ob sie richtig sind */
type Setup = '1' | '2' | '3';
const SETUP_FAULT: Record<Setup, BoardFault> = { '1': 'none', '2': 'across-gap', '3': 'same-strip' };
const SETUP_OPTIONS = (['1', '2', '3'] as const).map((s) => ({ value: s, label: `Aufbau ${s}` }));

type Diagnosis = BoardFault | 'open';
const DIAGNOSES: { value: Diagnosis; label: string; ariaLabel?: string }[] = [
  { value: 'open', label: 'Noch offen' },
  { value: 'none', label: 'Alles richtig' },
  { value: 'same-strip', label: 'Überbrückt', ariaLabel: 'Überbrückt: Ein Bauteil ist überbrückt' },
  { value: 'across-gap', label: 'Kreis offen', ariaLabel: 'Kreis offen: Der Stromkreis ist offen' },
];

const KIND_OPTIONS = [
  { value: 'series' as const, label: 'Reihe', ariaLabel: 'Reihenschaltung' },
  { value: 'parallel' as const, label: 'Parallel', ariaLabel: 'Parallelschaltung' },
];
/** teilbare Reglerwerte (Lehrermodus) */
const KIND_CODEC = choiceCodec(KIND_OPTIONS.map((k) => k.value));
const SETUP_CODEC = choiceCodec(SETUP_OPTIONS.map((o) => o.value));
const R_LIST = listArrayCodec(R_VALUES, 2);
/** zwei Widerstände, beide mindestens 330 Ω (wie am Regler) */
const R_PAIR_CODEC: PresetCodec<[number, number]> = {
  parse: (text) => {
    const v = R_LIST.parse(text);
    return v && v.every((i) => i >= R_MIN) ? [v[0] ?? R_MIN, v[1] ?? R_MIN] : undefined;
  },
  format: R_LIST.format,
};

const ROLE: Record<ColorBand['role'], string> = {
  digit: 'Ziffer',
  multiplier: 'Multiplikator',
  tolerance: 'Toleranz',
};
const DIGIT_OF: Record<string, number> = {
  schwarz: 0,
  braun: 1,
  rot: 2,
  orange: 3,
  gelb: 4,
  grün: 5,
  blau: 6,
  violett: 7,
  grau: 8,
  weiß: 9,
};

function bandMeaning(b: ColorBand): string {
  if (b.role === 'digit') return String(DIGIT_OF[b.name]);
  if (b.role === 'multiplier') {
    const e = b.name === 'gold' ? -1 : b.name === 'silber' ? -2 : DIGIT_OF[b.name]!;
    return `· 10${e < 0 ? '⁻' : ''}${'⁰¹²³⁴⁵⁶⁷⁸⁹'[Math.abs(e)]}`;
  }
  return b.name === 'gold' ? '±5 %' : b.name === 'silber' ? '±10 %' : '±1 %';
}

/** Stromstärke unter 1 nA zählt als „kein Strom“ (numerischer Rest des Lösers) */
const clean = (i: number) => (Math.abs(i) < 1e-9 ? 0 : Math.abs(i));

/**
 * Entdecken: Steckbrett und Schaltplan nebeneinander. Ein Bauteil antippen zeigt seine
 * Kontaktreihen; der Farbcode des gewählten Widerstands wird erklärt. In der Fehlersuche
 * vergleichen die Schüler den Strom im Aufbau mit dem Schaltplan und benennen den Steckfehler.
 */
export function BreadboardDiscover() {
  const [kind, setKind] = usePreset<BoardCircuitKind>('schaltung', 'series', KIND_CODEC);
  const [rIdx, setRIdx] = usePreset<[number, number]>('r', () => [idx(1000), idx(2200)], R_PAIR_CODEC);
  const [setup, setSetup] = usePreset<Setup>('aufbau', '1', SETUP_CODEC);
  const [selected, setSelected] = useState<string | null>('R1');
  const [diagnosis, setDiagnosis] = useState<Diagnosis>('open');
  const [checked, setChecked] = useState<BoardFault | null>(null);
  const [announce, setAnnounce] = useAnnounce();
  const resultRef = useRef<HTMLDivElement>(null);

  const R = useMemo(() => [R_VALUES[rIdx[0]] ?? 1000, R_VALUES[rIdx[1]] ?? 2200] as const, [rIdx]);
  const fault = SETUP_FAULT[setup];

  // Frame-Budget: Stepper und Auswahlknöpfe reagieren sofort, Steckbrett und Schaltplan folgen mit
  // niedriger Priorität (bei schnellen Klicks überspringt React Zwischenstände)
  const input = useMemo(() => ({ kind, R, fault, setup }), [kind, R, fault, setup]);
  const shown = useDeferredValue(input);
  const board = useMemo(() => boardLayout(shown.kind, shown.R, U, shown.fault), [shown]);
  const boardSolution = useMemo(() => solveDC(boardCircuit(board)), [board]);
  const scene = useMemo(
    () =>
      shown.kind === 'series' ? seriesScene({ U, R: [...shown.R] }) : parallelScene({ U, R: [...shown.R] }),
    [shown],
  );
  const solution = useMemo(() => solveDC(scene.circuit), [scene]);

  const Iist = clean(boardSolution.branchCurrents.get('J1') ?? 0);
  const Isoll = clean(solution.branchCurrents.get('U1') ?? 0);

  const resetCheck = useCallback(() => {
    setDiagnosis('open');
    setChecked(null);
  }, []);

  const select = useCallback(
    (id: string) => {
      setSelected(id);
      const p = board.parts.find((x) => x.id === id);
      if (p) {
        setAnnounce(
          `${partName(id)} gewählt. Steckt in ${p.pins.map((h) => stripName(stripOf(h))).join(' und ')}.`,
        );
      }
    },
    [board, setAnnounce],
  );

  const changeSetup = (s: Setup) => {
    setSetup(s);
    resetCheck();
    const b = boardLayout(kind, R, U, SETUP_FAULT[s]);
    const I = clean(solveDC(boardCircuit(b)).branchCurrents.get('J1') ?? 0);
    setAnnounce(`Aufbau ${s}. Strom im Aufbau ${spoken(I, 'A', 4)}.`);
  };

  const check = () => {
    if (diagnosis === 'open') {
      setChecked(null);
      setAnnounce('Wähl zuerst deine Diagnose.');
      return;
    }
    // Fokus auf das Ergebnis: Der Screenreader liest es dabei vor – keine zusätzliche Ansage
    setChecked(diagnosis);
    requestAnimationFrame(() => resultRef.current?.focus());
  };

  const colorR = isResistor(selected ?? '') ? selected! : 'R1';
  const colorValue = R[colorR === 'R2' ? 1 : 0];
  const bands = useMemo(() => colorBands(colorValue), [colorValue]);

  const boardView = useMemo(
    () => (
      <BreadboardView
        board={board}
        selectedId={selected}
        onSelect={select}
        label={`Steckbrett, Aufbau ${shown.setup}: Batterie ${spoken(U, 'V')}, R 1 ${spoken(shown.R[0], 'Ω')}, R 2 ${spoken(shown.R[1], 'Ω')}`}
        className={styles.board}
      />
    ),
    [board, selected, select, shown],
  );

  const annotate = useMemo(() => ({ currents: true }), []);
  const schematic = useMemo(
    () => (
      <SchematicView
        scene={scene}
        solution={solution}
        annotate={annotate}
        selectedId={selected && isResistor(selected) ? selected : null}
        onSelect={select}
        selectable={isResistor}
        label={`Schaltplan (Soll): ${shown.kind === 'series' ? 'Reihenschaltung' : 'Parallelschaltung'} mit ${spoken(U, 'V')}, R 1 ${spoken(shown.R[0], 'Ω')} und R 2 ${spoken(shown.R[1], 'Ω')}`}
        className={styles.schematic}
      />
    ),
    [scene, solution, annotate, selected, select, shown],
  );

  const tasks = useMemo(() => <DiscoverTasks tasks={breadboard.discover} />, []);
  // feine Schwelle: auch ein überbrückter großer Parallelwiderstand (R₂ ≫ R₁) fällt auf
  const diff = Isoll > 0 ? Math.abs(Iist - Isoll) / Isoll > 1e-6 : Iist > 0;

  return (
    <ModuleLayout
      simulation={
        <Card as="section" aria-labelledby="bb-board-title" className={styles.card}>
          <h2 id="bb-board-title" className={styles.cardTitle}>
            Aufbau auf dem Steckbrett
          </h2>
          <p className={styles.cardText}>
            Tippe auf ein Bauteil: Seine Kontaktreihen leuchten auf – auf dem Steckbrett und im Schaltplan.
          </p>
          {boardView}
          <h3 className={styles.subTitle}>Schaltplan (Soll)</h3>
          {schematic}
          <ul className={styles.results} aria-label="Strom im Vergleich">
            <li>
              <QuantityBadge
                quantity="current"
                symbol={
                  <>
                    I<sub>Soll</sub>
                  </>
                }
                value={fmt(Isoll, 'A', 4)}
                unit=""
              />
            </li>
            <li>
              <QuantityBadge
                quantity="current"
                symbol={
                  <>
                    I<sub>Ist</sub>
                  </>
                }
                value={fmt(diff ? Iist : Isoll, 'A', 4)}
                unit=""
              />
            </li>
          </ul>
        </Card>
      }
      secondary={
        <>
          <Card as="section" aria-labelledby="bb-fault-title" className={styles.card}>
            <div className={styles.header}>
              <h2 id="bb-fault-title" className={styles.cardTitle}>
                Fehlersuche
              </h2>
              <p className={styles.cardText}>
                Drei Mitschüler haben die Schaltung gesteckt. Vergleiche den Strom im Aufbau mit dem
                Schaltplan. Was ist los?
              </p>
            </div>
            <SegmentedControl
              label="Aufbau wählen"
              options={SETUP_OPTIONS}
              value={setup}
              onChange={changeSetup}
              size="small"
              activation="manual"
            />
            <p className={styles.cardText}>
              {diff
                ? Iist === 0
                  ? 'Im Aufbau fließt kein Strom.'
                  : `Im Aufbau fließt ${Iist > Isoll ? 'mehr' : 'weniger'} Strom als im Schaltplan.`
                : 'Der Strom im Aufbau stimmt mit dem Schaltplan überein.'}
            </p>
            <SegmentedControl
              label="Deine Diagnose"
              options={DIAGNOSES}
              value={diagnosis}
              onChange={(d) => {
                setDiagnosis(d);
                setChecked(null);
              }}
              size="small"
              wrap
              activation="manual"
              className={styles.diagnosis}
            />
            <div className={styles.actions}>
              <Button onClick={check}>Prüfen</Button>
            </div>
            <div ref={resultRef} tabIndex={-1} className={styles.result}>
              {checked && (
                <Callout
                  variant={checked === fault ? 'info' : 'hint'}
                  title={checked === fault ? 'Richtig erkannt' : 'Schau noch einmal hin'}
                >
                  {checked === fault ? (
                    <RichText text={faultTexts[fault]} />
                  ) : (
                    <>
                      Tippe auf die Bauteile und vergleiche ihre Kontaktreihen mit dem Schaltplan. Steckt ein
                      Widerstand mit beiden Beinen in derselben Reihe? Steckt ein Draht auf der anderen Seite
                      des Mittelstegs?
                    </>
                  )}
                </Callout>
              )}
            </div>
            <p role="status" className="visually-hidden">
              {announce}
            </p>
          </Card>

          <Card as="section" aria-labelledby="bb-code-title" className={styles.card}>
            <div className={styles.header}>
              <h2 id="bb-code-title" className={styles.cardTitle}>
                Farbcode von {partName(colorR)}: {fmt(colorValue, 'Ω')}
              </h2>
              <p className={styles.cardText}>
                4 Ringe nach CEI EN 60062. Wähle einen Widerstand zum Ablesen.
              </p>
            </div>
            <ol className={styles.bands}>
              {bands.map((b, k) => (
                <li key={k} className={styles.band}>
                  <span
                    className={styles.swatch}
                    style={{ background: BAND_CSS[b.name] }}
                    aria-hidden="true"
                  />
                  <span className={styles.bandName}>
                    {k + 1}. Ring: {b.name}
                  </span>
                  <span className={styles.bandRole}>
                    {ROLE[b.role]} {bandMeaning(b)}
                  </span>
                </li>
              ))}
            </ol>
          </Card>
        </>
      }
      inspector={
        <Card as="section" aria-labelledby="bb-controls-title" className={styles.controls}>
          <h2 id="bb-controls-title" className={styles.cardTitle}>
            Regler
          </h2>
          <SegmentedControl
            label="Schaltung"
            options={KIND_OPTIONS}
            value={kind}
            onChange={(k) => {
              setKind(k);
              resetCheck();
              const b = boardLayout(k, R, U, fault);
              const I = clean(solveDC(boardCircuit(b)).branchCurrents.get('J1') ?? 0);
              setAnnounce(
                `${k === 'series' ? 'Reihenschaltung' : 'Parallelschaltung'}, Aufbau ${setup}. Strom im Aufbau ${spoken(I, 'A', 4)}.`,
              );
            }}
          />
          {([0, 1] as const).map((i) => (
            <Stepper
              key={i}
              label={`R${subscriptDigits(String(i + 1))}`}
              value={rIdx[i]}
              min={R_MIN}
              max={R_VALUES.length - 1}
              onChange={(v) => {
                setRIdx((prev) => (i === 0 ? [v, prev[1]] : [prev[0], v]));
                setSelected(`R${i + 1}`);
              }}
              format={(v) => fmt(R_VALUES[v] ?? 0, 'Ω')}
            />
          ))}
          <p className={styles.footnote}>Normwerte der E12-Reihe (CEI EN 60063). Batterie {fmt(U, 'V')}.</p>
        </Card>
      }
    >
      {tasks}
    </ModuleLayout>
  );
}
