import { useMemo, useRef, useState } from 'react';
import { Chart, type ChartAxis, type ChartMarker, type ChartSeries } from '../../charts';
import { ledScene, SchematicView } from '../../circuit-view';
import { LED_COLOR_ADJ, led } from '../../content';
import {
  formatQuantity,
  GROUND,
  LED_I_MAX,
  LED_I_RATED,
  ledCurrent,
  ledVoltage,
  solveDC,
  type LedColor,
} from '../../engine';
import { Button } from '../../ui/components/Button';
import { Callout } from '../../ui/components/Callout';
import { Card } from '../../ui/components/Card';
import { QuantityBadge } from '../../ui/components/QuantityBadge';
import { SegmentedControl } from '../../ui/components/SegmentedControl';
import { Slider } from '../../ui/components/Slider';
import { Toggle } from '../../ui/components/Toggle';
import { formatWithUnit } from '../../ui/format';
import { DiscoverTasks } from '../shared/DiscoverTasks';
import { ModuleLayout } from '../shared/ModuleLayout';
import { R_VALUES } from '../shared/rValues';
import { choiceCodec, flagCodec, listCodec, numberCodec, usePreset } from '../shared/presets';
import styles from './LedDiscover.module.css';

const U_MAX = 12;
/** typische höchste Sperrspannung einer LED */
const U_REVERSE_MAX = 5;
/** Belastbarkeit des Vorwiderstands */
const P_RATED = 0.25;
/** kleinere Ströme zeigt die Ansicht als 0 (Sperrstrom im Pikoampere-Bereich) */
const I_ZERO = 1e-9;
const R_DEFAULT = Math.max(0, R_VALUES.indexOf(390));

const COLOR_OPTIONS: { value: LedColor; label: string }[] = [
  { value: 'red', label: 'Rot' },
  { value: 'green', label: 'Grün' },
  { value: 'blue', label: 'Blau' },
];
/** teilbare Reglerwerte (Lehrermodus) */
const U_CODEC = numberCodec(0, U_MAX, 0.1);
const R_CODEC = listCodec(R_VALUES);
const COLOR_CODEC = choiceCodec(COLOR_OPTIONS.map((c) => c.value));
const PATTERN = { red: 'solid', green: 'dashed', blue: 'dotted' } as const;
const COLOR_NAME = { red: 'rot', green: 'grün', blue: 'blau' } as const;

const fmt = (v: number, unit: string) => formatQuantity(v, unit);
const spoken = (v: number, unit: string) => formatQuantity(v, unit, { spoken: true });

/**
 * Stützstellen der Kennlinie: 0 V, dann im Knick alle 0,05 V, dazu für jede Farbe die Spannungen
 * bei 5 … 35 mA – so endet jede Kurve sauber am oberen Rand statt mitten im steilen Anstieg.
 */
const CURVE_U: readonly number[] = [
  ...new Set(
    [
      0,
      0.5,
      1,
      ...Array.from({ length: 39 }, (_, k) => 1.5 + k * 0.05),
      ...COLOR_OPTIONS.flatMap(({ value: c }) =>
        [0.005, 0.01, 0.02, 0.03, 0.035].map((i) => ledVoltage(c, i)),
      ),
    ].map((u) => Math.round(u * 1000) / 1000),
  ),
].sort((a, b) => a - b);
const CURVE_SERIES: readonly ChartSeries[] = COLOR_OPTIONS.map(({ value: c }) => ({
  label: `LED ${COLOR_NAME[c]}`,
  color: 'current',
  pattern: PATTERN[c],
  endLabel: COLOR_NAME[c],
  // über 35 mA nicht mehr zeichnen: Die Kurve schießt sonst senkrecht aus dem Bild
  values: CURVE_U.map((u) => {
    const i = ledCurrent(c, u);
    // Sperr- und Leckströme unter 1 µA als 0: in der Tabelle sonst „0,0000000007 mA“
    return i > 0.0351 ? null : i < 1e-6 ? 0 : i;
  }),
}));

// Achsen als Konstanten: neue Objekte bei jedem Rendern würden das Diagramm neu zeichnen lassen
const AXIS_U: ChartAxis = { symbol: 'U', unit: 'V', color: 'voltage', range: [0, 3.5] };
const AXIS_I: ChartAxis = { symbol: 'I', unit: 'A', color: 'current', range: [0, 0.035] };

type Glow = 'burnt' | 'reverse' | 'off' | 'weak' | 'normal' | 'bright' | 'over';

function glowOf(I: number, reversed: boolean, burnt: boolean): Glow {
  if (burnt) return 'burnt';
  if (reversed) return 'reverse';
  if (I < 1e-4) return 'off';
  if (I < 0.005) return 'weak';
  if (I < 0.015) return 'normal';
  if (I <= LED_I_RATED * 1.001) return 'bright';
  return 'over';
}

const GLOW_TEXT: Record<Glow, string> = {
  burnt: 'Die LED ist durchgebrannt.',
  reverse: 'Die LED sperrt: Sie ist verkehrt herum eingebaut und bleibt dunkel.',
  off: 'Die LED leuchtet nicht. Die Spannung reicht nicht für die Durchlassspannung.',
  weak: 'Die LED leuchtet schwach.',
  normal: 'Die LED leuchtet.',
  bright: 'Die LED leuchtet hell.',
  over: 'Die LED leuchtet sehr hell – aber der Strom liegt über dem Nennstrom von 20 mA.',
};

/** Entdecken: LED mit Vorwiderstand. Spannung, Widerstand, Farbe und Einbaurichtung einstellen. */
export function LedDiscover() {
  const [source, setSource] = usePreset('u', 9, U_CODEC);
  const [rIndex, setRIndex] = usePreset('r', R_DEFAULT, R_CODEC);
  const [color, setColor] = usePreset<LedColor>('farbe', 'red', COLOR_CODEC);
  const [reversed, setReversed] = usePreset('umgedreht', false, flagCodec);
  const [burnt, setBurnt] = useState(false);
  const resistance = R_VALUES[rIndex] ?? 390;
  const titleRef = useRef<HTMLHeadingElement>(null);

  const scene = useMemo(
    () => ledScene({ U: source, R: resistance, color, reversed, burnt }),
    [source, resistance, color, reversed, burnt],
  );
  const solution = useMemo(() => solveDC(scene.circuit), [scene]);
  // Brennt die LED in dieser Rechnung durch, merkt sich die Ansicht das, bis du sie ersetzt.
  const burnsNow = !burnt && solution.events.some((e) => e.type === 'led-burnt');
  if (burnsNow) setBurnt(true);

  // Würde eine neue LED mit den aktuellen Werten gleich wieder durchbrennen?
  const wouldBurn = useMemo(() => {
    if (!burnt) return false;
    const fresh = solveDC(ledScene({ U: source, R: resistance, color, reversed }).circuit);
    return fresh.events.some((e) => e.type === 'led-burnt');
  }, [burnt, source, resistance, color, reversed]);

  const { I, ULed, UR, PLed, PR } = useMemo(() => {
    const v = (n: string) => (n === GROUND ? 0 : (solution.nodeVoltages.get(n) ?? 0));
    const d = scene.circuit.components.find((c) => c.id === 'D1');
    const uLed = d?.kind === 'led' ? v(d.a) - v(d.b) : 0;
    const i = solution.branchCurrents.get('R1') ?? 0;
    const zero = Math.abs(i) < I_ZERO;
    return {
      I: zero ? 0 : i,
      ULed: Math.abs(uLed),
      UR: Math.abs(v('1') - v('2')),
      PLed: zero ? 0 : Math.max(0, solution.power.get('D1') ?? 0),
      PR: zero ? 0 : (solution.power.get('R1') ?? 0),
    };
  }, [scene, solution]);

  const glow = glowOf(I, reversed, burnt || burnsNow);
  const reverseStress = reversed && !burnt && source > U_REVERSE_MAX;
  const overloaded = PR > P_RATED;
  // durchgebrannt oder gesperrt: Die Spannung an der LED ist keine Durchlassspannung
  const ledSymbol = reversed || burnt ? 'LED' : 'F';

  const markers = useMemo<ChartMarker[]>(
    () => [
      {
        label: 'Arbeitspunkt',
        color: 'label',
        marker: 'diamond',
        markerSize: 16,
        x: reversed || burnt ? null : ULed,
        y: reversed || burnt ? null : I,
      },
    ],
    [reversed, burnt, ULed, I],
  );

  const ledName = `${LED_COLOR_ADJ[color]} LED`;

  return (
    <ModuleLayout
      simulation={
        <Card as="section" aria-labelledby="led-circuit-title" className={styles.circuitCard}>
          <h2 id="led-circuit-title" ref={titleRef} tabIndex={-1} className={styles.cardTitle}>
            Stromkreis
          </h2>
          <SchematicView
            scene={scene}
            solution={solution}
            annotate={{ voltages: true, currents: true }}
            flow
            label={`Stromkreis: Quelle mit ${spoken(source, 'V')}, Vorwiderstand mit ${spoken(resistance, 'Ω')} und ${ledName}${reversed ? ', verkehrt herum eingebaut' : ''}${burnt ? ', durchgebrannt' : ''}`}
            className={styles.schematic}
          />
          <p className={styles.glow} data-glow={glow}>
            {GLOW_TEXT[glow]}
          </p>
          <ul className={styles.results} aria-label="Messwerte">
            <li>
              <QuantityBadge quantity="current" value={fmt(I, 'A')} unit="" size="large" />
            </li>
            <li>
              <QuantityBadge
                quantity="voltage"
                symbol={
                  <>
                    U<sub className={styles.upright}>{ledSymbol}</sub>
                  </>
                }
                value={fmt(ULed, 'V')}
                unit=""
                size="large"
              />
            </li>
            <li>
              <QuantityBadge
                quantity="voltage"
                symbol={
                  <>
                    U<sub className={styles.upright}>R</sub>
                  </>
                }
                value={fmt(UR, 'V')}
                unit=""
                size="large"
              />
            </li>
            <li>
              <QuantityBadge
                quantity="power"
                symbol={
                  <>
                    P<sub className={styles.upright}>LED</sub>
                  </>
                }
                value={fmt(PLed, 'W')}
                unit=""
                size="large"
              />
            </li>
          </ul>
          {/* Live-Region: meldet nur, wenn sich der Zustand der LED ändert, nicht jeden Reglerschritt */}
          {/* Zustand und Warnungen in einer Live-Region: Sie ändert sich nur, wenn sich der Zustand ändert */}
          <p role="status" className="visually-hidden">
            {[
              GLOW_TEXT[glow],
              overloaded ? 'Achtung: Der Vorwiderstand wird zu heiß.' : '',
              reverseStress ? 'Achtung: Die Sperrspannung von etwa 5 Volt ist überschritten.' : '',
              burnt
                ? wouldBurn
                  ? 'Mit diesen Werten brennt auch eine neue LED durch.'
                  : 'Du kannst die LED jetzt ersetzen.'
                : '',
            ]
              .filter(Boolean)
              .join(' ')}
          </p>
          {overloaded && (
            <Callout variant="warning" title="Vorwiderstand zu heiß">
              Der Vorwiderstand setzt {fmt(PR, 'W')} in Wärme um. Ein Schüler-Widerstand hält nur{' '}
              {formatWithUnit(P_RATED, 'W', 2)} aus. Nimm weniger Spannung oder einen größeren Widerstand.
            </Callout>
          )}
          {burnt && (
            <Callout variant="warning" title="LED durchgebrannt">
              <p>
                Der Strom war größer als {formatWithUnit(LED_I_MAX * 1000, 'mA', 0)}. Die LED ist kaputt, der
                Stromkreis ist jetzt offen.
              </p>
              {wouldBurn && (
                <p>
                  Mit diesen Werten brennt auch eine neue LED durch. Stell zuerst einen größeren Vorwiderstand
                  oder weniger Spannung ein.
                </p>
              )}
              <Button
                className={styles.replace}
                onClick={() => {
                  setBurnt(false);
                  // Das Callout verschwindet: Fokus auf die Überschrift, damit er nicht auf <body> fällt
                  titleRef.current?.focus();
                }}
                disabled={wouldBurn}
              >
                LED ersetzen
              </Button>
            </Callout>
          )}
          {reverseStress && (
            <Callout variant="warning" title="Sperrspannung überschritten">
              An der LED liegen {fmt(ULed, 'V')} in Sperrrichtung. Echte LEDs halten meist nur etwa{' '}
              {formatWithUnit(U_REVERSE_MAX, 'V', 0)} aus und können dabei kaputtgehen. Die Simulation rechnet
              trotzdem weiter.
            </Callout>
          )}
        </Card>
      }
      secondary={
        <Card as="section" aria-labelledby="led-chart-title" className={styles.chartCard}>
          <div className={styles.chartHeader}>
            <h2 id="led-chart-title" className={styles.cardTitle}>
              Kennlinie der LEDs
            </h2>
            <p className={styles.cardText}>
              Unter der Durchlassspannung fließt fast kein Strom, darüber steigt er steil an. Die Raute zeigt
              deine LED.
            </p>
          </div>
          <Chart
            caption="Strom I über der Spannung an der LED, für rot, grün und blau"
            label="Kennlinien einer roten, grünen und blauen LED"
            x={AXIS_U}
            y={AXIS_I}
            xValues={CURVE_U}
            series={CURVE_SERIES}
            markers={markers}
          />
        </Card>
      }
      inspector={
        <Card as="section" aria-labelledby="led-controls-title" className={styles.controls}>
          <h2 id="led-controls-title" className={styles.cardTitle}>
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
            onChange={setSource}
            format={(v) => formatWithUnit(v, 'V', 1)}
            formatSpoken={(v) => spoken(v, 'V')}
          />
          <Slider
            label="Vorwiderstand R"
            quantity="resistance"
            value={rIndex}
            min={0}
            max={R_VALUES.length - 1}
            step={1}
            largeStep={12}
            onChange={setRIndex}
            format={(i) => fmt(R_VALUES[i] ?? 0, 'Ω')}
            formatSpoken={(i) => spoken(R_VALUES[i] ?? 0, 'Ω')}
            hint="Normwerte der E12-Reihe. Shift + Pfeil springt eine Dekade."
          />
          <SegmentedControl label="Farbe der LED" options={COLOR_OPTIONS} value={color} onChange={setColor} />
          <Toggle
            label="LED umdrehen"
            description={
              reversed
                ? 'Die Katode zeigt jetzt zum Pluspol: Sperrrichtung.'
                : 'Tauscht Anode und Katode. Im Moment zeigt die Anode zum Pluspol: Durchlassrichtung.'
            }
            checked={reversed}
            onChange={setReversed}
          />
        </Card>
      }
    >
      <DiscoverTasks tasks={led.discover} />
    </ModuleLayout>
  );
}
