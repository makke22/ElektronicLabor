import { useCallback, useDeferredValue, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { SchematicView, type ProbePointId } from '../../circuit-view';
import { eventMessage, measurementTips, meter } from '../../content';
import { formatQuantity, solveDC, type MeterReading } from '../../engine';
import { CheckIcon } from '../../ui/icons';
import { Button } from '../../ui/components/Button';
import { Callout, type CalloutVariant } from '../../ui/components/Callout';
import { Card } from '../../ui/components/Card';
import { SegmentedControl } from '../../ui/components/SegmentedControl';
import { Slider } from '../../ui/components/Slider';
import { Stepper } from '../../ui/components/Stepper';
import { Toggle } from '../../ui/components/Toggle';
import { formatWithUnit } from '../../ui/format';
import { DiscoverTasks } from '../shared/DiscoverTasks';
import { MeterDisplay } from '../shared/MeterDisplay';
import { meterSpoken } from '../shared/meterSpoken';
import { ModuleLayout } from '../shared/ModuleLayout';
import { R_VALUES } from '../shared/rValues';
import { RichText } from '../shared/RichText';
import { useAnnounce } from '../shared/useAnnounce';
import {
  adviceFor,
  benchScene,
  GOALS,
  INITIAL,
  isCurrent,
  rangeOf,
  rangesOf,
  readBench,
  step,
  type Advice,
  type BenchAction,
  type BenchState,
  type FuseReason,
  type MeterFunction,
} from './bench';
import { ProbeOverlay } from './ProbeOverlay';
import { OVERLAY_EXTEND, type Probe } from './probes';
import { listCodec, numberCodec, readPreset, useSharedValue } from '../shared/presets';
import { useModuleParams } from '../shared/moduleParams';
import styles from './MeterDiscover.module.css';

const U_MAX = 24;
/** teilbare Reglerwerte (Lehrermodus): Spannung und die beiden Widerstände */
const U_CODEC = numberCodec(0, U_MAX, 0.1);
const R_CODEC = listCodec(R_VALUES);
const fmt = (v: number, unit: string) => formatQuantity(v, unit);
const spoken = (v: number, unit: string) => formatQuantity(v, unit, { spoken: true });

// Reihenfolge wie auf vielen Geräten: Strombereiche am Ende, damit man nicht über sie hinweg dreht
const FUNCTIONS: ReadonlyArray<{ value: MeterFunction; label: string; ariaLabel: string }> = [
  { value: 'off', label: 'Aus', ariaLabel: 'Aus' },
  { value: 'V', label: 'V⎓', ariaLabel: 'V, Gleichspannung' },
  { value: 'OHM', label: 'Ω', ariaLabel: 'Ω, Widerstand in Ohm' },
  { value: 'mA', label: 'mA⎓', ariaLabel: 'mA, Gleichstrom bis 200 Milliampere' },
  { value: 'A10', label: '10 A⎓', ariaLabel: '10 A, Gleichstrom bis 10 Ampere' },
];

const FUNCTION_SPOKEN: Record<MeterFunction, string> = {
  off: 'Aus',
  V: 'Gleichspannung',
  mA: 'Gleichstrom bis 200 Milliampere',
  A10: 'Gleichstrom bis 10 Ampere',
  OHM: 'Widerstand',
};

const UNIT: Record<MeterFunction, string> = { off: '', V: 'V', mA: 'A', A10: 'A', OHM: 'Ω' };

const SOCKET: Record<MeterFunction, string> = {
  off: 'Schwarze Leitung in COM. Das Gerät ist ausgeschaltet.',
  V: 'Schwarze Leitung in COM, rote Leitung in VΩ.',
  OHM: 'Schwarze Leitung in COM, rote Leitung in VΩ.',
  mA: 'Schwarze Leitung in COM, rote Leitung in mA (Gerätesicherung 200 mA).',
  A10: 'Schwarze Leitung in COM, rote Leitung in 10 A (Gerätesicherung 10 A).',
};

type PointOption = 'none' | ProbePointId;
const POINT_OPTIONS: ReadonlyArray<{ value: PointOption; label: string }> = [
  { value: 'none', label: 'frei' },
  { value: 'A', label: 'A' },
  { value: 'B', label: 'B' },
  { value: 'C', label: 'C' },
  { value: 'D', label: 'D' },
];

const PROBE_NAME: Record<Probe, string> = { red: 'Rote Messspitze', black: 'Schwarze Messspitze' };

const FUSE_TEXT: Record<FuseReason, string> = {
  parallel: meter.errors['ammeter-parallel'],
  overcurrent:
    'Der Strom war größer als die Gerätesicherung erlaubt. Das Amperemeter lag richtig in Reihe – aber der Strom war zu groß für die mA-Buchse. ' +
    'Nimm die 10-A-Buchse, eine kleinere Spannung oder größere Widerstände. Dann ersetz die Sicherung.',
};

interface AdviceView {
  variant: CalloutVariant;
  title: string;
  text: string;
}

function describe(a: Advice, s: BenchState, r: MeterReading): AdviceView {
  switch (a.kind) {
    case 'meter-off':
      return { variant: 'hint', title: 'Gerät aus', text: measurementTips['meter-off'] ?? '' };
    case 'fuse': {
      const reason = isCurrent(s.func) ? s.blown[s.func] : null;
      return {
        variant: 'error',
        title: 'Sicherung durchgebrannt',
        text: FUSE_TEXT[reason ?? 'parallel'],
      };
    }
    case 'probe-missing':
      return {
        variant: 'hint',
        title: 'Messspitzen anlegen',
        text: 'Leg beide Messspitzen an Messpunkte der Schaltung. Zieh sie im Schaltplan auf A, B, C oder D – oder wähl die Punkte unter „Messspitzen“.',
      };
    case 'same-point':
      return {
        variant: 'hint',
        title: 'Beide Spitzen am selben Punkt',
        text: 'Beide Messspitzen liegen am selben Punkt. Dazwischen gibt es keinen Unterschied – also nichts zu messen. Leg sie an zwei verschiedene Punkte.',
      };
    case 'ohm-under-voltage': {
      const e = r.events.find((x) => x.type === 'ohm-under-voltage');
      return {
        variant: 'error',
        title: 'Err: unter Spannung',
        text: e ? eventMessage(e, meter.errors) : (meter.errors['ohm-under-voltage'] ?? ''),
      };
    }
    case 'overload':
      return {
        variant: 'warning',
        title: 'OL: Bereich zu klein',
        text: meter.errors['meter-overload'] ?? '',
      };
    case 'ammeter-parallel':
      return {
        variant: 'warning',
        title: 'Amperemeter parallel',
        text:
          'Das Amperemeter liegt parallel und überbrückt, was zwischen den Spitzen liegt. Der angezeigte Wert ist nicht der Strom der Schaltung. ' +
          'Setz es in Reihe: Drahtbrücke ziehen, Messspitzen an B und C.',
      };
    case 'voltmeter-in-series':
      return {
        variant: 'warning',
        title: 'Voltmeter in Reihe',
        text: measurementTips['voltmeter-in-series'] ?? '',
      };
    case 'leads-swapped':
      return { variant: 'hint', title: 'Minus vor dem Wert', text: measurementTips['leads-swapped'] ?? '' };
    case 'range-too-large':
      return {
        variant: 'hint',
        title: 'Bereich zu groß',
        text: `Du misst ${a.what ?? ''}. ${measurementTips['range-too-large'] ?? ''}`,
      };
    case 'bridge-in':
      return {
        variant: 'hint',
        title: 'Die Drahtbrücke steckt noch',
        text: isCurrent(s.func)
          ? 'B und C sind durch die Drahtbrücke verbunden. Der Strom fließt durch die Brücke, nicht durch das Amperemeter – darum zeigt es 0. Zieh zuerst die Drahtbrücke.'
          : 'B und C sind durch die Drahtbrücke verbunden – elektrisch derselbe Punkt. Dazwischen gibt es nichts zu messen.',
      };
    case 'ohm-in-circuit':
      return {
        variant: 'warning',
        title: 'Quelle noch angeschlossen',
        text:
          'Der Schalter S₁ ist zu: Die Quelle hängt noch an der Schaltung. Auch bei 0 V misst das Ohmmeter dann andere Bauteile mit, und schon kleine Spannungen verfälschen die Anzeige. ' +
          'Öffne S₁ oder zieh die Drahtbrücke, bevor du Widerstände misst.',
      };
    case 'ammeter-bypass':
      return {
        variant: 'warning',
        title: 'Amperemeter überbrückt ein Bauteil',
        text: 'Das Amperemeter liegt zwar im Stromkreis, aber es überbrückt dabei einen Widerstand. Der Strom ist deshalb größer als in der Schaltung. Steck es genau in die Lücke: Messspitzen an B und C.',
      };
    case 'zero': {
      const dead = !s.sourceOn || s.U < 0.05;
      return {
        variant: 'hint',
        title: 'Anzeige 0',
        text: dead
          ? s.func === 'OHM'
            ? `Du misst ${a.what ?? ''}. Die Anzeige bleibt bei 0: Der Wert ist für diesen Bereich zu klein. Wähl einen kleineren Bereich.`
            : `Du misst ${a.what ?? ''}. Es liegt keine Spannung an: Der Schalter S₁ ist offen oder U ist 0 V. Darum fließt auch kein Strom.`
          : `Du misst ${a.what ?? ''}. Die Anzeige bleibt bei 0: Der Wert ist für diesen Bereich zu klein. Wähl einen kleineren Bereich${s.func === 'A10' ? ' oder die mA-Buchse' : ''}.`,
      };
    }
    case 'ok':
      return {
        variant: 'info',
        title: 'Gute Messung',
        text: `Du misst ${a.what ?? ''}. Der Bereich passt.`,
      };
  }
}

function rangeText(f: MeterFunction, range: number): string {
  return f === 'off' ? '' : fmt(range, UNIT[f]);
}

/**
 * Entdecken: Messplatz mit Reihenschaltung (Quelle, Schalter, R₁, Drahtbrücke, R₂) und Multimeter.
 * Die Schüler legen die Messspitzen an, wählen Stellung und Bereich und erfüllen die Messaufträge.
 */
export function MeterDiscover() {
  const { params } = useModuleParams();
  const [state, setState] = useState<BenchState>(() => ({
    ...INITIAL,
    U: readPreset(params, 'u', U_CODEC) ?? INITIAL.U,
    r1: readPreset(params, 'r1', R_CODEC) ?? INITIAL.r1,
    r2: readPreset(params, 'r2', R_CODEC) ?? INITIAL.r2,
  }));
  useSharedValue('u', state.U, U_CODEC);
  useSharedValue('r1', state.r1, R_CODEC);
  useSharedValue('r2', state.r2, R_CODEC);
  const [announce, setAnnounce] = useAnnounce();

  const latest = useRef(state);
  const adviceRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    latest.current = state;
  });

  const update = useCallback(
    (action: BenchAction, say?: (s: BenchState, r: MeterReading) => string) => {
      const prev = latest.current;
      const t = step(prev, action);
      latest.current = t.state;
      setState(t.state);
      // Regler ohne Ansage: nichts weiter rechnen (Frame-Budget)
      if (!say && !t.blew && t.achieved.length === 0) return;
      const reading = readBench(t.state);
      const parts: string[] = [];
      if (say) {
        parts.push(say(t.state, reading));
        // geänderter Hinweis wird mit angesagt (der Hinweistext selbst ist keine Live-Region)
        const before = adviceFor(prev, readBench(prev));
        const after = adviceFor(t.state, reading);
        if (after.kind !== before.kind || after.what !== before.what) {
          parts.push(`Hinweis: ${describe(after, t.state, reading).title}.`);
        }
      }
      if (t.blew) {
        parts.push(
          t.blew === 'parallel'
            ? 'Achtung: Die Sicherung im Multimeter ist durchgebrannt. Das Amperemeter lag parallel zur Spannung.'
            : 'Achtung: Die Sicherung im Multimeter ist durchgebrannt. Der Strom war zu groß für die mA-Buchse.',
        );
      }
      for (const id of t.achieved) {
        const g = GOALS.find((x) => x.id === id);
        if (g) parts.push(`Auftrag erfüllt: ${g.done}`);
      }
      if (parts.length) setAnnounce(parts.join(' '));
    },
    [setAnnounce],
  );

  const display = (s: BenchState, r: MeterReading) =>
    s.func === 'off' ? 'Das Multimeter ist aus.' : `Anzeige: ${meterSpoken(r)}.`;

  const dropProbe = useCallback(
    (probe: Probe, at: ProbePointId | null) =>
      update({ type: 'set', patch: { [probe]: at } }, (s, r) =>
        at === null
          ? `${PROBE_NAME[probe]} abgenommen. ${display(s, r)}`
          : `${PROBE_NAME[probe]} an ${at}. ${display(s, r)}`,
      ),
    [update],
  );

  // Frame-Budget: Der Schaltplan folgt dem Spannungsregler mit niedriger Priorität
  const dU = useDeferredValue(state.U);
  const reading = useMemo(() => readBench(state), [state]);
  const advice = useMemo(() => describe(adviceFor(state, reading), state, reading), [state, reading]);

  const scene = useMemo(
    () => benchScene({ ...state, U: dU }),
    // nur die Teile, die den Schaltplan verändern
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      dU,
      state.r1,
      state.r2,
      state.sourceOn,
      state.bridge,
      state.red,
      state.black,
      state.func,
      state.rangeIdx,
      state.blown,
    ],
  );
  const solution = useMemo(() => solveDC(scene.circuit), [scene]);

  const overlay = useMemo(
    () => <ProbeOverlay red={state.red} black={state.black} onDrop={dropProbe} />,
    [state.red, state.black, dropProbe],
  );
  const R1 = R_VALUES[state.r1] ?? 0;
  const R2 = R_VALUES[state.r2] ?? 0;
  // Der Schaltplan zeichnet das Messgerät nicht. Stromfluss und Strompfeile deshalb nur, wenn das Bild
  // stimmt: Brücke gesteckt und kein Amperemeter angelegt (das Voltmeter zieht praktisch keinen Strom).
  const showFlow = state.bridge && !(isCurrent(state.func) && state.red !== null && state.black !== null);
  const annotate = useMemo(() => ({ voltages: false, currents: showFlow, currentValues: false }), [showFlow]);
  const schematic = useMemo(
    () => (
      <SchematicView
        scene={scene}
        solution={solution}
        annotate={annotate}
        flow={showFlow}
        selectable={() => false}
        extend={OVERLAY_EXTEND}
        overlay={overlay}
        label={`Messplatz: Quelle ${spoken(dU, 'V')}, Schalter ${state.sourceOn ? 'geschlossen' : 'offen'}, R 1 mit ${spoken(R1, 'Ω')}, Drahtbrücke ${state.bridge ? 'gesteckt' : 'gezogen'}, R 2 mit ${spoken(R2, 'Ω')}. Messpunkte: A zwischen Schalter und R 1, B nach R 1, C vor R 2, D am Minuspol.`}
        className={styles.schematic}
      />
    ),
    [scene, solution, annotate, showFlow, overlay, dU, state.sourceOn, state.bridge, R1, R2],
  );

  const ranges = rangesOf(state.func);
  const rangeOptions = useMemo(
    () => ranges.map((r, i) => ({ value: String(i), label: rangeText(state.func, r) })),
    [ranges, state.func],
  );
  const blown = isCurrent(state.func) ? state.blown[state.func] : null;
  const tasks = useMemo(() => <DiscoverTasks tasks={meter.discover} />, []);

  return (
    <ModuleLayout
      simulation={
        <Card as="section" aria-labelledby="meter-bench-title" className={styles.card}>
          <h2 id="meter-bench-title" className={styles.cardTitle}>
            Messplatz
          </h2>
          <p className={styles.cardText}>
            Zieh die rote und die schwarze Messspitze auf die Messpunkte A bis D. Mit der Tastatur wählst du
            die Punkte unter „Messspitzen“.
          </p>
          {schematic}
          <MeterDisplay
            title="Multimeter"
            reading={state.func === 'off' ? null : reading}
            range={state.func === 'off' ? undefined : rangeText(state.func, rangeOf(state))}
            idle=""
            idleSpoken="ausgeschaltet"
            status={blown ? 'die Sicherung ist durchgebrannt' : undefined}
          />
          {/* nimmt den Fokus auf, wenn „Sicherung ersetzen“ verschwindet */}
          <div ref={adviceRef} tabIndex={-1} className={styles.advice}>
            <Callout variant={advice.variant} title={advice.title}>
              <RichText text={advice.text} />
            </Callout>
          </div>
          {blown && (
            <div className={styles.actions}>
              <Button
                onClick={() => {
                  update({ type: 'replace-fuse' }, (s, r) => `Sicherung ersetzt. ${display(s, r)}`);
                  adviceRef.current?.focus();
                }}
              >
                Sicherung ersetzen
              </Button>
            </div>
          )}
          <p role="status" className="visually-hidden">
            {announce}
          </p>
        </Card>
      }
      secondary={
        <Card as="section" aria-labelledby="meter-goals-title" className={styles.card}>
          <div className={styles.header}>
            <h2 id="meter-goals-title" className={styles.cardTitle}>
              Messaufträge
            </h2>
            <p className={styles.cardText}>
              Erfüll alle vier Aufträge. Achte auf Schalter, Drahtbrücke und die Stellung des Drehschalters.
            </p>
          </div>
          <ul className={styles.goals}>
            {GOALS.map((g) => {
              const done = state.done.includes(g.id);
              return (
                <li key={g.id} className={done ? styles.goalDone : styles.goal}>
                  <span className={styles.check} aria-hidden="true">
                    {done && <CheckIcon />}
                  </span>
                  <div>
                    <RichText text={g.text} />
                    <span className="visually-hidden">{done ? ' (erledigt)' : ' (offen)'}</span>
                    {done && <p className={styles.footnote}>{g.done}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
          <p className={styles.footnote}>
            {state.done.length} von {GOALS.length} Aufträgen erledigt.
          </p>
        </Card>
      }
      inspector={
        <>
          <Card as="section" aria-labelledby="meter-device-title" className={styles.controls}>
            <h2 id="meter-device-title" className={styles.cardTitle}>
              Multimeter
            </h2>
            <SegmentedControl
              label="Drehschalter"
              options={FUNCTIONS}
              activation="manual"
              value={state.func}
              onChange={(f) =>
                update(
                  { type: 'set', patch: { func: f } },
                  (s, r) => `Drehschalter auf ${FUNCTION_SPOKEN[f]}. ${display(s, r)}`,
                )
              }
              size="small"
              wrap
            />
            {ranges.length > 1 && (
              <SegmentedControl
                label="Messbereich"
                options={rangeOptions}
                value={String(state.rangeIdx[state.func])}
                onChange={(v) =>
                  update(
                    { type: 'range', index: Number(v) },
                    (s, r) => `Bereich ${spoken(rangeOf(s), UNIT[s.func])}. ${display(s, r)}`,
                  )
                }
                size="small"
                wrap
                className={styles.rangeSeg}
              />
            )}
            <p className={styles.footnote}>{SOCKET[state.func]}</p>
            <fieldset className={styles.probes}>
              <legend className={styles.legend}>Messspitzen</legend>
              <span className={styles.probeName} aria-hidden="true">
                Rote Messspitze (+)
              </span>
              <SegmentedControl
                label="Rote Messspitze (+) an"
                options={POINT_OPTIONS}
                activation="manual"
                value={state.red ?? 'none'}
                onChange={(v) => dropProbe('red', v === 'none' ? null : v)}
                size="small"
                wrap
              />
              <span className={styles.probeName} aria-hidden="true">
                Schwarze Messspitze (COM)
              </span>
              <SegmentedControl
                label="Schwarze Messspitze (COM) an"
                options={POINT_OPTIONS}
                activation="manual"
                value={state.black ?? 'none'}
                onChange={(v) => dropProbe('black', v === 'none' ? null : v)}
                size="small"
                wrap
              />
            </fieldset>
          </Card>
          <Card as="section" aria-labelledby="meter-circuit-title" className={styles.controls}>
            <h2 id="meter-circuit-title" className={styles.cardTitle}>
              Schaltung
            </h2>
            <Toggle
              label="Schalter S₁ geschlossen"
              description="Offen ist die Schaltung spannungsfrei – so misst du Widerstände."
              checked={state.sourceOn}
              onChange={(v) =>
                update(
                  { type: 'set', patch: { sourceOn: v } },
                  (s, r) => `Schalter ${v ? 'geschlossen' : 'offen'}. ${display(s, r)}`,
                )
              }
            />
            <Toggle
              label="Drahtbrücke gesteckt"
              description="Gezogen entsteht zwischen B und C eine Lücke für das Amperemeter."
              checked={state.bridge}
              onChange={(v) =>
                update(
                  { type: 'set', patch: { bridge: v } },
                  (s, r) => `Drahtbrücke ${v ? 'gesteckt' : 'gezogen'}. ${display(s, r)}`,
                )
              }
            />
            <Slider
              label="Spannung U"
              quantity="voltage"
              value={state.U}
              min={0}
              max={U_MAX}
              step={0.1}
              largeStep={1}
              onChange={(v) => update({ type: 'set', patch: { U: v } })}
              format={(v) => formatWithUnit(v, 'V', 1)}
              formatSpoken={(v) => spoken(v, 'V')}
            />
            <Stepper
              label="R₁"
              value={state.r1}
              min={0}
              max={R_VALUES.length - 1}
              onChange={(v) => update({ type: 'set', patch: { r1: v } })}
              format={(v) => fmt(R_VALUES[v] ?? 0, 'Ω')}
            />
            <Stepper
              label="R₂"
              value={state.r2}
              min={0}
              max={R_VALUES.length - 1}
              onChange={(v) => update({ type: 'set', patch: { r2: v } })}
              format={(v) => fmt(R_VALUES[v] ?? 0, 'Ω')}
            />
            <p className={styles.footnote}>Normwerte der E12-Reihe (CEI EN 60063).</p>
            <Button
              variant="tinted"
              onClick={() =>
                update({ type: 'reset' }, () => 'Messplatz zurückgesetzt. Die erledigten Aufträge bleiben.')
              }
            >
              Messplatz zurücksetzen
            </Button>
          </Card>
        </>
      }
    >
      {tasks}
    </ModuleLayout>
  );
}
