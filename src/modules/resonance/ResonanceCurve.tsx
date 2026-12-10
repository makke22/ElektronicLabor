/**
 * Versuch „Resonanz“: Reihen- oder Parallelschwingkreis am Funktionsgenerator (1 V, 50 Ω).
 * Resonanzkurven aus solveAC; ein Frequenzregler fährt über die Kurve.
 */
import { useDeferredValue, useMemo, type ReactNode } from 'react';
import { Chart, type ChartAxis, type ChartMarker, type ChartSeries } from '../../charts';
import { SchematicView, type ResonanceKind } from '../../circuit-view';
import { resonance } from '../../content';
import { formatQuantity } from '../../engine';
import { Card } from '../../ui/components/Card';
import { QuantityBadge } from '../../ui/components/QuantityBadge';
import { SegmentedControl } from '../../ui/components/SegmentedControl';
import { Slider } from '../../ui/components/Slider';
import { formatWithUnit } from '../../ui/format';
import { DiscoverTasks } from '../shared/DiscoverTasks';
import { ModuleLayout } from '../shared/ModuleLayout';
import {
  C_CHOICES,
  F0_INDEX,
  F_POINTS,
  fAt,
  GEN,
  L_CHOICES,
  R_CHOICES,
  RP_CHOICES,
  resonanceRun,
  resonanceSceneOf,
} from './experiment';
import { choiceCodec, indexCodec, listCodec, usePreset } from '../shared/presets';
import styles from './ResonanceDiscover.module.css';

const fmt = (v: number, unit: string) => formatQuantity(v, unit);
const spoken = (v: number, unit: string) => formatQuantity(v, unit, { spoken: true });
const ratio = (k: number) => formatWithUnit(0.2 + k / 100, '', 2).trim();

const KINDS: { value: ResonanceKind; label: string }[] = [
  { value: 'series', label: 'Reihe' },
  { value: 'parallel', label: 'Parallel' },
];
/** teilbare Reglerwerte (Lehrermodus) */
const KIND_CODEC = choiceCodec(KINDS.map((k) => k.value));
const RS_CODEC = listCodec(R_CHOICES);
const RP_CODEC = listCodec(RP_CHOICES);
const L_CODEC = listCodec(L_CHOICES);
const C_CODEC = listCodec(C_CHOICES);
const F_CODEC = indexCodec(F_POINTS + 1);

const AXIS_F: ChartAxis = { symbol: 'f', unit: 'Hz', color: 'label' };
const AXIS_I: ChartAxis = { symbol: 'I', unit: 'A', color: 'current' };
const AXIS_U: ChartAxis = { symbol: 'U', unit: 'V', color: 'voltage' };

export function ResonanceCurve({ selector }: { selector: ReactNode }) {
  const [kind, setKind] = usePreset<ResonanceKind>('kreis', 'series', KIND_CODEC);
  const [rsIndex, setRsIndex] = usePreset('rs', 0, RS_CODEC);
  const [rpIndex, setRpIndex] = usePreset('rp', 0, RP_CODEC);
  const [lIndex, setLIndex] = usePreset('lr', L_CHOICES.length - 1, L_CODEC);
  const [cIndex, setCIndex] = usePreset('cr', C_CHOICES.indexOf(10e-6), C_CODEC);
  const [fk, setFk] = usePreset('f', F0_INDEX, F_CODEC);

  const rChoices = kind === 'series' ? R_CHOICES : RP_CHOICES;
  const rIndex = kind === 'series' ? rsIndex : rpIndex;
  const setRIndex = kind === 'series' ? setRsIndex : setRpIndex;
  const R = rChoices[rIndex] ?? 0;
  const C = C_CHOICES[cIndex] ?? 10e-6;
  const L = L_CHOICES[lIndex] ?? 1;
  const live = useMemo(() => ({ kind, R, L, C }), [kind, R, L, C]);
  const p = useDeferredValue(live);
  const run = useMemo(() => resonanceRun(p), [p]);
  const series = p.kind === 'series';

  const f = fAt(run.f0, fk);
  const pt = run.points[fk]!;
  const scene = useMemo(() => resonanceSceneOf(p, f), [p, f]);

  const curves = useMemo(() => {
    const fs = run.points.map((q) => q.f);
    const f0Mark = (v: readonly number[]) => v.map((x, j) => (j === F0_INDEX ? x : null));
    const I = run.points.map((q) => q.I);
    const iSeries: ChartSeries[] = [
      { label: 'Generatorstrom I', spokenLabel: 'Strom aus dem Generator', color: 'current', values: I },
      {
        label: 'f₀',
        spokenLabel: 'Resonanzfrequenz',
        color: 'label',
        showLine: false,
        marker: 'cross',
        markerSize: 12,
        inTable: false,
        values: f0Mark(I),
      },
    ];
    const uSeries: ChartSeries[] = series
      ? [
          {
            label: 'am Kondensator',
            spokenLabel: 'Spannung am Kondensator',
            color: 'voltage',
            values: run.points.map((q) => q.UC),
          },
          {
            label: 'an der Spule (gestrichelt)',
            spokenLabel: 'Spannung an der Spule',
            color: 'voltage',
            pattern: 'dashed',
            values: run.points.map((q) => q.UL),
          },
        ]
      : [
          {
            label: 'am Schwingkreis',
            spokenLabel: 'Spannung am Schwingkreis',
            color: 'voltage',
            values: run.points.map((q) => q.UC),
          },
        ];
    return { fs, iSeries, uSeries };
  }, [run, series]);

  const iMarkers = useMemo<ChartMarker[]>(
    () => [{ label: 'Jetzt', color: 'label', marker: 'diamond', markerSize: 14, x: f, y: pt.I }],
    [f, pt.I],
  );
  const uMarkers = useMemo<ChartMarker[]>(
    () => [{ label: 'Jetzt', color: 'label', marker: 'diamond', markerSize: 14, x: f, y: pt.UC }],
    [f, pt.UC],
  );

  const schematicLabel = series
    ? `Reihenschwingkreis am Funktionsgenerator 1 Volt, ${R > 0 ? `Widerstand ${spoken(R, 'Ω')}, ` : ''}Spule ${spoken(L, 'H')}, Kondensator ${spoken(C, 'F')}`
    : `Parallelschwingkreis hinter Vorwiderstand 1 Kiloohm am Funktionsgenerator 1 Volt, Kondensator ${spoken(C, 'F')} parallel zu Spule ${spoken(L, 'H')}${R > 0 ? ` und Parallelwiderstand ${spoken(R, 'Ω')}` : ''}`;
  const tasksEl = useMemo(() => <DiscoverTasks tasks={resonance.discover} />, []);
  const sub = (s: string) => <sub className={styles.upright}>{s}</sub>;

  return (
    <ModuleLayout
      simulation={
        <Card as="section" aria-labelledby="rc-circuit-title" className={styles.circuitCard}>
          <h2 id="rc-circuit-title" className={styles.cardTitle}>
            {series ? 'Reihenschwingkreis' : 'Parallelschwingkreis'}
          </h2>
          <SchematicView scene={scene} label={schematicLabel} className={styles.schematic} />
          <ul className={styles.results} aria-label="Werte bei der eingestellten Frequenz">
            <li>
              <QuantityBadge quantity="frequency" value={fmt(f, 'Hz')} unit="" size="large" />
            </li>
            <li>
              <QuantityBadge quantity="current" value={fmt(pt.I, 'A')} unit="" size="large" />
            </li>
            {series ? (
              <>
                <li>
                  <QuantityBadge
                    quantity="voltage"
                    symbol={<>U{sub('L')}</>}
                    value={fmt(pt.UL, 'V')}
                    unit=""
                  />
                </li>
                <li>
                  <QuantityBadge
                    quantity="voltage"
                    symbol={<>U{sub('C')}</>}
                    value={fmt(pt.UC, 'V')}
                    unit=""
                  />
                </li>
              </>
            ) : (
              <li>
                <QuantityBadge quantity="voltage" symbol={<>U{sub('p')}</>} value={fmt(pt.UC, 'V')} unit="" />
              </li>
            )}
          </ul>
          <ul className={styles.results} aria-label="Kennwerte">
            <li>
              <QuantityBadge
                quantity="frequency"
                symbol={<>f{sub('0')}</>}
                name="Resonanzfrequenz"
                value={fmt(run.f0, 'Hz')}
                unit=""
              />
            </li>
            <li>
              <QuantityBadge
                quantity="count"
                symbol="Q"
                name="Güte"
                value={formatWithUnit(run.Q, '', 2).trim()}
                unit=""
              />
            </li>
          </ul>
          <p className={styles.note}>
            Funktionsgenerator: {fmt(GEN.U, 'V')}~, Innenwiderstand {fmt(GEN.Ri, 'Ω')}
            {series ? (
              '.'
            ) : (
              <>
                , Vorwiderstand R{sub('V')} = {fmt(GEN.RV, 'Ω')}.
              </>
            )}
          </p>
        </Card>
      }
      secondary={
        <Card as="section" aria-labelledby="rc-chart-title" className={styles.chartCard}>
          <div className={styles.chartHeader}>
            <h2 id="rc-chart-title" className={styles.cardTitle}>
              Resonanzkurve
            </h2>
            <p className={styles.cardText}>
              Das Kreuz markiert f₀, die Raute die eingestellte Frequenz.
              {series ? <> Gestrichelt: U{sub('L')} an der Spule.</> : ''}
            </p>
          </div>
          <Chart
            caption={
              series
                ? 'Strom über der Frequenz (Maximum bei f₀)'
                : 'Generatorstrom über der Frequenz (Minimum bei f₀)'
            }
            label={`Resonanzkurve ${series ? 'Reihenschwingkreis' : 'Parallelschwingkreis'}: Strom I über der Frequenz f`}
            x={AXIS_F}
            y={AXIS_I}
            xValues={curves.fs}
            series={curves.iSeries}
            markers={iMarkers}
            markersInTable={false}
            tableEvery={10}
            height={200}
          />
          <Chart
            caption={
              series
                ? 'Spannungen an C und L über der Frequenz'
                : 'Spannung am Schwingkreis über der Frequenz'
            }
            label={`${series ? 'Spannungen U C und U L' : 'Spannung U p'} über der Frequenz f`}
            x={AXIS_F}
            y={AXIS_U}
            xValues={curves.fs}
            series={curves.uSeries}
            markers={uMarkers}
            markersInTable={false}
            tableEvery={10}
            height={180}
          />
        </Card>
      }
      inspector={
        <Card as="section" aria-labelledby="rc-controls-title" className={styles.controls}>
          <h2 id="rc-controls-title" className={styles.cardTitle}>
            Versuch
          </h2>
          {selector}
          <SegmentedControl label="Schaltung" options={KINDS} value={kind} onChange={setKind} />
          <Slider
            label="Frequenz f"
            quantity="frequency"
            value={fk}
            min={0}
            max={F_POINTS}
            step={1}
            largeStep={10}
            onChange={setFk}
            format={(j) => `${fmt(fAt(run.f0, j), 'Hz')} · ${ratio(j)} f₀`}
            formatSpoken={(j) =>
              `${spoken(fAt(run.f0, j), 'Hz')}, ${ratio(j)} mal f 0, Strom ${spoken(run.points[j]?.I ?? 0, 'A')}`
            }
            hint="Bild auf/ab springt um 0,1 f₀."
          />
          <Slider
            label={series ? 'Widerstand R' : 'Parallelwiderstand Rₚ'}
            quantity="resistance"
            value={rIndex}
            min={0}
            max={rChoices.length - 1}
            step={1}
            onChange={setRIndex}
            format={(i) => ((rChoices[i] ?? 0) === 0 ? 'kein R' : fmt(rChoices[i]!, 'Ω'))}
            formatSpoken={(i) => ((rChoices[i] ?? 0) === 0 ? 'kein Widerstand' : spoken(rChoices[i]!, 'Ω'))}
            {...(series ? {} : { hint: 'Kleiner Rₚ dämpft stärker.' })}
          />
          <Slider
            label="Kapazität C"
            quantity="capacitance"
            value={cIndex}
            min={0}
            max={C_CHOICES.length - 1}
            step={1}
            onChange={setCIndex}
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
            onChange={setLIndex}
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
