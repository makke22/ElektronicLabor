import { useMemo, useState } from 'react';
import { UIChart, type UIChartLine, type UIPoint } from '../../charts';
import { ohmScene, SchematicView } from '../../circuit-view';
import { ohm } from '../../content';
import { formatQuantity, GROUND, solveDC } from '../../engine';
import { Button } from '../../ui/components/Button';
import { Callout } from '../../ui/components/Callout';
import { Card } from '../../ui/components/Card';
import { QuantityBadge } from '../../ui/components/QuantityBadge';
import { Slider } from '../../ui/components/Slider';
import { Toggle } from '../../ui/components/Toggle';
import { formatWithUnit } from '../../ui/format';
import { PlusIcon, TrashIcon } from '../../ui/icons';
import { DiscoverTasks } from '../shared/DiscoverTasks';
import { ModuleLayout } from '../shared/ModuleLayout';
import { listCodec, numberCodec, usePreset } from '../shared/presets';
import { FormulaTriangle } from './FormulaTriangle';
import { R_DEFAULT_INDEX, R_VALUES } from '../shared/rValues';
import styles from './OhmDiscover.module.css';

const U_MAX = 24;
/** Belastbarkeit der Schüler-Widerstände */
const P_RATED = 0.25;
const MAX_POINTS = 12;
/** teilbare Reglerwerte (Lehrermodus) */
const U_CODEC = numberCodec(0, U_MAX, 0.1);
const R_CODEC = listCodec(R_VALUES);

const fmt = (v: number, unit: string) => formatQuantity(v, unit);
const spoken = (v: number, unit: string) => formatQuantity(v, unit, { spoken: true });

/** Entdecken: U und R einstellen, alles Weitere rechnet die Engine. */
export function OhmDiscover() {
  const [source, setSource] = usePreset('u', 9, U_CODEC);
  const [rIndex, setRIndex] = usePreset('r', R_DEFAULT_INDEX, R_CODEC);
  const [points, setPoints] = useState<UIPoint[]>([]);
  const [compareR, setCompareR] = useState<number | null>(null);
  const [status, setStatus] = useState('');
  const resistance = R_VALUES[rIndex] ?? 470;

  const scene = useMemo(() => ohmScene({ U: source, R: resistance }), [source, resistance]);
  const solution = useMemo(() => solveDC(scene.circuit), [scene]);
  const { U, I, P } = useMemo(() => {
    const r = scene.circuit.components.find((c) => c.id === 'R1');
    const v = (n: string) => (n === GROUND ? 0 : (solution.nodeVoltages.get(n) ?? 0));
    return {
      U: r?.kind === 'resistor' ? v(r.a) - v(r.b) : 0,
      I: solution.branchCurrents.get('R1') ?? 0,
      P: solution.power.get('R1') ?? 0,
    };
  }, [scene, solution]);

  const lines = useMemo<UIChartLine[]>(() => {
    const out: UIChartLine[] = [{ R: resistance, label: `R = ${fmt(resistance, 'Ω')}` }];
    if (compareR !== null && compareR !== resistance) {
      out.push({ R: compareR, label: `R = ${fmt(compareR, 'Ω')} (Vergleich)` });
    }
    return out;
  }, [resistance, compareR]);
  const operatingPoint = useMemo<UIPoint>(() => ({ U, I }), [U, I]);

  const addPoint = () => {
    if (points.length >= MAX_POINTS) return;
    setPoints((p) => [...p, { U, I }]);
    setStatus(`Messpunkt ${points.length + 1} gesetzt: U = ${fmt(U, 'V')}, I = ${fmt(I, 'A')}.`);
  };

  const clearPoints = () => {
    setPoints([]);
    setStatus('Alle Messpunkte gelöscht.');
  };

  const full = points.length >= MAX_POINTS;
  const overloaded = P > P_RATED;

  return (
    <ModuleLayout
      simulation={
        <>
          <Card as="section" aria-labelledby="ohm-circuit-title" className={styles.circuitCard}>
            <h2 id="ohm-circuit-title" className={styles.cardTitle}>
              Stromkreis
            </h2>
            <SchematicView
              scene={scene}
              solution={solution}
              annotate={{ voltages: true, currents: true }}
              flow
              label={`Stromkreis: Quelle mit ${spoken(source, 'V')} und Widerstand mit ${spoken(resistance, 'Ω')}`}
              className={styles.schematic}
            />
            <ul className={styles.results} aria-label="Messwerte">
              <li>
                <QuantityBadge quantity="voltage" value={fmt(U, 'V')} unit="" size="large" />
              </li>
              <li>
                <QuantityBadge quantity="current" value={fmt(I, 'A')} unit="" size="large" />
              </li>
              <li>
                <QuantityBadge quantity="resistance" value={fmt(resistance, 'Ω')} unit="" size="large" />
              </li>
              <li>
                <QuantityBadge quantity="power" value={fmt(P, 'W')} unit="" size="large" />
              </li>
            </ul>
            {/* Live-Region mit festem Text: meldet nur das Überschreiten der Grenze, nicht jeden Reglerschritt */}
            <p role="status" className="visually-hidden">
              {overloaded
                ? 'Achtung: zu viel Leistung. Der Widerstand würde heiß und brennt durch. Nimm weniger Spannung oder einen größeren Widerstand.'
                : ''}
            </p>
            {overloaded && (
              <Callout variant="warning" title="Zu viel Leistung">
                Der Widerstand setzt {fmt(P, 'W')} in Wärme um. Ein Schüler-Widerstand hält nur{' '}
                {formatWithUnit(P_RATED, 'W', 2)} aus – er würde heiß und brennt durch. Nimm weniger Spannung
                oder einen größeren Widerstand.
              </Callout>
            )}
          </Card>
        </>
      }
      secondary={
        <Card as="section" aria-labelledby="ohm-chart-title" className={styles.chartCard}>
          <div className={styles.chartHeader}>
            <h2 id="ohm-chart-title" className={styles.cardTitle}>
              U-I-Kennlinie
            </h2>
            <p className={styles.cardText}>
              Setz bei verschiedenen Spannungen Messpunkte. Die Raute zeigt, wo du gerade misst.
            </p>
          </div>
          <UIChart lines={lines} Umax={U_MAX} operatingPoint={operatingPoint} measurements={points} />
          <div className={styles.chartActions}>
            <Button icon={<PlusIcon size="var(--icon-size-small)" />} onClick={addPoint} disabled={full}>
              Messpunkt setzen
            </Button>
            <Button
              variant="tinted"
              icon={<TrashIcon size="var(--icon-size-small)" />}
              onClick={clearPoints}
              disabled={points.length === 0}
            >
              Messpunkte löschen
            </Button>
            <span className={styles.count}>
              {points.length} von {MAX_POINTS} Messpunkten
              {full ? ' – lösch welche, um neue zu setzen.' : ''}
            </span>
          </div>
          <p role="status" className="visually-hidden">
            {status}
          </p>
          <Toggle
            label="Vergleichsgerade festhalten"
            description={
              compareR === null
                ? 'Hält die Gerade für den aktuellen Widerstand fest. Dann änderst du R und vergleichst.'
                : `Die gestrichelte Gerade gehört zu R = ${fmt(compareR, 'Ω')}.`
            }
            checked={compareR !== null}
            onChange={(on) => setCompareR(on ? resistance : null)}
          />
        </Card>
      }
      inspector={
        <>
          <Card as="section" aria-labelledby="ohm-controls-title" className={styles.controls}>
            <h2 id="ohm-controls-title" className={styles.cardTitle}>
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
              label="Widerstand R"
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
          </Card>
          <Card as="section" aria-labelledby="ohm-triangle-title">
            <h2 id="ohm-triangle-title" className={styles.cardTitle}>
              Formeldreieck
            </h2>
            <FormulaTriangle U={U} I={I} R={resistance} />
          </Card>
        </>
      }
    >
      <DiscoverTasks tasks={ohm.discover} />
    </ModuleLayout>
  );
}
