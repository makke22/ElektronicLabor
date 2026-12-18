import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  mixedScene,
  ohmScene,
  parallelScene,
  seriesScene,
  SchematicView,
  type Scene,
} from '../../circuit-view';
import {
  checkAnswer,
  displayFactor,
  type BaseUnit,
  type CheckResult,
  type Exercise,
  type ExerciseCircuit,
  type ExerciseTemplate,
  type Level,
} from '../../content';
import { formatQuantity, mixedNetwork } from '../../engine';
import { Button } from '../../ui/components/Button';
import { Callout } from '../../ui/components/Callout';
import { Card } from '../../ui/components/Card';
import { Formula } from '../../ui/components/Formula';
import { GapInput, type GapStatus } from '../../ui/components/GapInput';
import { QuantityBadge } from '../../ui/components/QuantityBadge';
import { cx } from '../../ui/cx';
import { RefreshIcon, ShareIcon } from '../../ui/icons';
import type { Quantity } from '../../ui/quantities';
import { useModuleParams } from './moduleParams';
import { SOLUTION_LOCKED, TASK_PARAM } from './shareLink';
import { decodeTaskToken, encodeTaskToken } from './taskToken';
import { ExerciseShareSheet } from './ShareSheet';
import { useTeacherMode } from '../../store/teacher';
import { RichText } from './RichText';
import { texToSpeech } from './speech';
import styles from './ExerciseView.module.css';

export interface ExerciseViewProps {
  templates: readonly ExerciseTemplate[];
  moduleId: string;
}

const LEVEL_LABEL: Record<Level, string> = {
  1: 'Stufe 1 · Einstieg',
  2: 'Stufe 2 · Anwenden',
  3: 'Stufe 3 · Vertiefen',
};

const QUANTITY_OF: Record<BaseUnit, Quantity> = {
  V: 'voltage',
  A: 'current',
  Ω: 'resistance',
  W: 'power',
  F: 'capacitance',
  H: 'inductance',
  s: 'time',
  // Energie gelb wie die Leistung, Ladung wie die Kapazität (Q = C · U)
  J: 'power',
  C: 'capacitance',
  Hz: 'frequency',
  // Scheinleistung gelb wie die Leistung
  VA: 'power',
  // Magnetische Größen, Kraft, Länge und Geschwindigkeit haben keine eigene Physikfarbe
  N: 'count',
  T: 'count',
  Wb: 'count',
  'A/m': 'count',
  m: 'count',
  'm/s': 'count',
};

/** abweichender Name einer Angabe für Screenreader (sonst der Name der Größe) */
function givenName(symbol: string, unit: string): string | undefined {
  if (unit === 'VA') return 'Scheinleistung';
  if (unit === '' && symbol.startsWith('N')) return 'Windungszahl';
  if (unit === '' && symbol === 'z') return 'Anzahl der Leiter';
  const named: Partial<Record<string, string>> = {
    N: 'Kraft',
    T: 'Flussdichte',
    Wb: 'Fluss',
    'A/m': 'Feldstärke',
    m: 'Länge',
    'm/s': 'Geschwindigkeit',
  };
  if (named[unit] !== undefined) return named[unit];
  return undefined;
}

/** größter Seed in der URL (kurz genug zum Vorlesen: „Aufgabe 4711“) */
const MAX_SEED = 99_999;

function randomSeed(): number {
  return 1 + Math.floor(Math.random() * 9_999);
}

function parseSeed(text: string | undefined): number | undefined {
  if (text === undefined || !/^\d{1,5}$/.test(text)) return undefined;
  const n = Number(text);
  return n <= MAX_SEED ? n : undefined;
}

/** Einheit für Screenreader: 'mA' → „Milliampere“ */
function spokenUnit(unit: BaseUnit, displayUnit: string): string {
  try {
    return formatQuantity(displayFactor(unit, displayUnit), unit, { spoken: true }).replace(/^1 /, '');
  } catch {
    return displayUnit;
  }
}

function sceneFor(c: ExerciseCircuit): Scene {
  // kleine Abbildung neben dem Text: ab 3 Widerständen umbrechen, sonst wird sie zu breit
  if (c.kind === 'series') return seriesScene({ U: c.U, R: c.R, maxPerRow: 2 });
  if (c.kind === 'parallel') return parallelScene({ U: c.U, R: c.R });
  if (c.kind === 'mixed') return mixedScene({ U: c.U, network: mixedNetwork(c.topology ?? 'r1-r23', c.R) });
  return ohmScene({ U: c.U, R: c.R[0] ?? 0 });
}

function gapStatus(r: CheckResult): GapStatus {
  if (r.status === 'correct') return 'correct';
  if (r.status === 'wrong') return 'wrong';
  return 'hint';
}

/**
 * Üben-Ansicht: Vorlage wählen, Aufgabe mit Seed erzeugen (Seed und Vorlage stehen in der URL,
 * damit Lehrer und Klasse dieselben Werte sehen), Lücken prüfen, gestufte Tipps, Lösungsweg.
 */
export function ExerciseView({ templates, moduleId }: ExerciseViewProps) {
  const { params, setParams } = useModuleParams();
  // verpackter Link (?a=…) hat Vorrang vor lesbaren Angaben (?t=…&seed=…)
  const tokenText = params[TASK_PARAM];
  const decoded = tokenText === undefined ? null : decodeTaskToken(tokenText);
  const token = decoded && templates.some((t) => t.id === decoded.t) ? decoded : null;
  const brokenLink = tokenText !== undefined && token === null;
  const urlTemplate = token?.t ?? templates.find((t) => t.id === params.t)?.id;
  const urlSeed = token?.seed ?? parseSeed(params.seed);
  // gesperrt bleibt gesperrt, auch bei „Neue Werte“ und anderer Vorlage. Ein veränderter Link sperrt
  // ebenfalls, sonst ließe sich die Sperre durch Ändern eines Zeichens umgehen.
  const locked = (token?.lock ?? false) || brokenLink || params.loesung === SOLUTION_LOCKED;
  const [local, setLocal] = useState(() => ({
    templateId: urlTemplate ?? templates[0]?.id ?? '',
    seed: urlSeed ?? randomSeed(),
  }));
  const templateId = urlTemplate ?? local.templateId;
  const seed = urlSeed ?? local.seed;
  const template = templates.find((t) => t.id === templateId) ?? templates[0];

  // Fehlt die Aufgabe in der URL, wird sie ergänzt (Link teilen = gleiche Aufgabe)
  useEffect(() => {
    if (urlTemplate === undefined || urlSeed === undefined) {
      setParams({ t: templateId, seed: String(seed) });
    }
  }, [urlTemplate, urlSeed, templateId, seed, setParams]);

  const select = (id: string, nextSeed: number) => {
    setLocal({ templateId: id, seed: nextSeed });
    setParams(
      locked
        ? {
            [TASK_PARAM]: encodeTaskToken({ t: id, seed: nextSeed, lock: true }),
            t: undefined,
            seed: undefined,
            loesung: undefined,
          }
        : { t: id, seed: String(nextSeed), [TASK_PARAM]: undefined },
    );
  };

  const exercise = useMemo(() => template?.generate(seed), [template, seed]);
  const levels = useMemo(() => {
    const out = new Map<Level, ExerciseTemplate[]>();
    for (const t of templates) out.set(t.level, [...(out.get(t.level) ?? []), t]);
    return [...out.entries()].sort(([a], [b]) => a - b);
  }, [templates]);

  if (!template || !exercise) return null;

  const newSeed = () => {
    let s = randomSeed();
    if (s === seed) s = (s % 9_999) + 1;
    return s;
  };

  return (
    <div className={styles.root}>
      {brokenLink && (
        <Callout variant="warning" title="Link unvollständig">
          Dieser Aufgaben-Link ist nicht vollständig oder wurde verändert. Du übst jetzt mit einer anderen
          Aufgabe. Frag deine Lehrkraft nach einem neuen Link oder QR-Code.
        </Callout>
      )}
      <div className={styles.practice}>
        <Card as="section" aria-labelledby={`${moduleId}-templates`} className={styles.picker}>
          <h2 id={`${moduleId}-templates`} className={styles.pickerTitle}>
            Aufgaben
          </h2>
          {levels.map(([level, list]) => (
            <div key={level} className={styles.group}>
              <h3 className={styles.groupTitle}>{LEVEL_LABEL[level]}</h3>
              <ul className={styles.options}>
                {list.map((t) => {
                  const active = t.id === template.id;
                  return (
                    <li key={t.id}>
                      <button
                        type="button"
                        className={cx(styles.option, active && styles.optionActive)}
                        aria-pressed={active}
                        onClick={() => {
                          if (!active) select(t.id, newSeed());
                        }}
                      >
                        {t.title}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </Card>
        <ExerciseCard
          key={exercise.id}
          exercise={exercise}
          title={template.title}
          level={template.level}
          templateId={template.id}
          locked={locked}
          onUnlock={() =>
            setParams({ t: template.id, seed: String(seed), loesung: undefined, [TASK_PARAM]: undefined })
          }
          onNewValues={() => select(template.id, newSeed())}
        />
      </div>
    </div>
  );
}

interface ExerciseCardProps {
  exercise: Exercise;
  title: string;
  level: Level;
  templateId: string;
  /** Link mit `loesung=aus`: Lösungsweg erst nach richtiger Antwort (Lehrkraft sieht ihn immer) */
  locked: boolean;
  /** Lehrkraft hebt die Sperre auf (entfernt `loesung=aus` aus der Adresse) */
  onUnlock: () => void;
  onNewValues: () => void;
}

function ExerciseCard({
  exercise,
  title,
  level,
  templateId,
  locked,
  onUnlock,
  onNewValues,
}: ExerciseCardProps) {
  const id = useId();
  const teacher = useTeacherMode();
  const [shareOpen, setShareOpen] = useState(false);
  const [solved, setSolved] = useState(false);
  // Die Sperre gilt auch im Lehrermodus: so sieht die Lehrkraft beim Testen des Links, was die Klasse sieht
  const canShowSolution = !locked || solved;
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [results, setResults] = useState<Record<string, CheckResult>>({});
  const [hints, setHints] = useState(0);
  const [solution, setSolution] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  // nach „Sperre aufheben“ verschwindet der Knopf: Fokus auf „Lösung zeigen“ setzen
  const solutionButtonRef = useRef<HTMLButtonElement>(null);
  const unlockRequested = useRef(false);
  useEffect(() => {
    if (locked || !unlockRequested.current) return;
    unlockRequested.current = false;
    solutionButtonRef.current?.focus();
  }, [locked]);
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const scene = useMemo(() => (exercise.circuit ? sceneFor(exercise.circuit) : null), [exercise]);

  const check = (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, CheckResult> = {};
    for (const gap of exercise.gaps) next[gap.id] = checkAnswer(gap, inputs[gap.id] ?? '');
    setResults(next);
    const total = exercise.gaps.length;
    const correct = exercise.gaps.filter((g) => next[g.id]?.status === 'correct').length;
    if (correct === total) {
      setSolved(true);
      setSolution(true);
      setAnnouncement(
        total === 1
          ? 'Richtig! Unten siehst du den Lösungsweg.'
          : 'Alles richtig! Unten siehst du den Lösungsweg.',
      );
    } else {
      setAnnouncement(
        `${correct} von ${total} ${total === 1 ? 'Wert' : 'Werten'} richtig. Lies die Rückmeldung beim Feld und versuch es noch einmal.`,
      );
      const first = exercise.gaps.find((g) => next[g.id]?.status !== 'correct');
      if (first) inputRefs.current[first.id]?.focus();
    }
  };

  const change = (gapId: string, value: string) => {
    setInputs((s) => ({ ...s, [gapId]: value }));
    // Rückmeldung gilt nur für den geprüften Wert
    setResults((r) => {
      if (!(gapId in r)) return r;
      const rest = { ...r };
      delete rest[gapId];
      return rest;
    });
  };

  const titleId = `${id}-title`;
  const solutionId = `${id}-solution`;
  const allHints = hints >= exercise.hints.length;

  return (
    <Card as="article" aria-labelledby={titleId} className={styles.exercise}>
      <header className={styles.header}>
        <div className={styles.heading}>
          <p className={styles.eyebrow}>
            {LEVEL_LABEL[level]} · Aufgabe {exercise.seed}
          </p>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
        </div>
        <div className={styles.headerActions}>
          {teacher && (
            <Button
              variant="tinted"
              icon={<ShareIcon size="var(--icon-size-small)" />}
              onClick={() => setShareOpen(true)}
              aria-haspopup="dialog"
            >
              Teilen
            </Button>
          )}
          <Button variant="tinted" icon={<RefreshIcon size="var(--icon-size-small)" />} onClick={onNewValues}>
            Neue Werte
          </Button>
        </div>
      </header>
      {teacher && (
        <ExerciseShareSheet
          open={shareOpen}
          onClose={() => setShareOpen(false)}
          templateId={templateId}
          title={title}
          seed={exercise.seed}
          initialLock={locked}
        />
      )}

      <div className={cx(styles.task, scene && styles.withCircuit)}>
        <div className={styles.taskText}>
          <p className={styles.prompt}>
            <RichText text={exercise.prompt} />
          </p>
          <div className={styles.given}>
            <h3 className={styles.label}>Gegeben</h3>
            <ul className={styles.badges}>
              {exercise.given.map((g) => (
                <li key={g.symbol}>
                  <QuantityBadge
                    quantity={g.unit === '' ? 'count' : QUANTITY_OF[g.unit]}
                    name={givenName(g.symbol, g.unit)}
                    symbol={
                      <Formula tex={g.symbol} label={texToSpeech(g.symbol)} className={styles.badgeSymbol} />
                    }
                    value={
                      g.unit === ''
                        ? // Zahl ohne Einheit ohne Präfix: 1150 Windungen, nicht „1,15 k“
                          String(Number(g.value.toPrecision(g.digits ?? 4))).replace('.', ',')
                        : formatQuantity(g.value, g.unit, { digits: g.digits ?? 3 })
                    }
                    unit=""
                  />
                </li>
              ))}
            </ul>
          </div>
        </div>
        {scene && (
          <SchematicView
            scene={scene}
            showValues={false}
            label="Schaltplan zur Aufgabe"
            className={styles.schematic}
          />
        )}
      </div>

      <form className={styles.form} onSubmit={check} noValidate>
        <h3 className={styles.label}>Gesucht</h3>
        <div className={styles.gaps}>
          {exercise.gaps.map((gap) => {
            const result = results[gap.id];
            const unit = gap.displayUnit ?? gap.unit;
            return (
              <GapInput
                key={gap.id}
                label={gap.label}
                labelSpoken={texToSpeech(gap.label)}
                displayUnit={unit}
                displayUnitSpoken={spokenUnit(gap.unit, unit)}
                value={inputs[gap.id] ?? ''}
                onChange={(v) => change(gap.id, v)}
                status={result ? gapStatus(result) : undefined}
                feedback={result?.message}
                inputRef={(el) => {
                  inputRefs.current[gap.id] = el;
                }}
              />
            );
          })}
        </div>
        <div className={styles.actions}>
          <Button type="submit">Prüfen</Button>
          <Button variant="tinted" disabled={allHints} onClick={() => setHints((h) => h + 1)}>
            {allHints ? 'Alle Tipps angezeigt' : hints === 0 ? 'Tipp anzeigen' : `Tipp ${hints + 1} anzeigen`}
          </Button>
          {canShowSolution && (
            <Button
              variant="plain"
              aria-expanded={solution}
              aria-controls={solutionId}
              ref={solutionButtonRef}
              onClick={() => setSolution((s) => !s)}
            >
              {solution ? 'Lösung ausblenden' : 'Lösung zeigen'}
            </Button>
          )}
        </div>
        {!canShowSolution && (
          <p className={styles.lockNote}>Den Lösungsweg siehst du, sobald alles richtig ist.</p>
        )}
        {!canShowSolution && teacher && (
          <div className={styles.unlock}>
            <p className={styles.lockNote}>
              Lehrermodus: Dieser Link sperrt den Lösungsweg. So sieht es die Klasse.
            </p>
            <Button
              variant="tinted"
              onClick={() => {
                unlockRequested.current = true;
                setAnnouncement('Sperre aufgehoben. Mit „Lösung zeigen“ siehst du den Lösungsweg.');
                onUnlock();
              }}
            >
              Sperre aufheben
            </Button>
          </div>
        )}
      </form>

      <p role="status" className={cx(styles.status, announcement === '' && styles.statusEmpty)}>
        {announcement}
      </p>

      {hints > 0 && (
        <ol className={styles.hints} aria-label="Tipps">
          {exercise.hints.slice(0, hints).map((h, i) => (
            <li key={i}>
              <Callout variant="hint" title={`Tipp ${i + 1}`}>
                <RichText text={h} />
              </Callout>
            </li>
          ))}
        </ol>
      )}

      <section
        id={solutionId}
        hidden={!solution}
        className={styles.solution}
        aria-labelledby={`${solutionId}-h`}
      >
        <h3 id={`${solutionId}-h`} className={styles.solutionTitle}>
          Lösungsweg
        </h3>
        <ol className={styles.steps}>
          {exercise.solution.map((step, i) => (
            <li key={i}>
              <RichText text={step} />
            </li>
          ))}
        </ol>
      </section>
    </Card>
  );
}
