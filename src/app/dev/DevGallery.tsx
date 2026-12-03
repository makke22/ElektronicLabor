import { useMemo, useState, type ComponentType } from 'react';
import { UIChart } from '../../charts';
import { Button } from '../../ui/components/Button';
import { Callout } from '../../ui/components/Callout';
import { Card } from '../../ui/components/Card';
import { Formula } from '../../ui/components/Formula';
import { IconButton } from '../../ui/components/IconButton';
import { Legend } from '../../ui/components/Legend';
import { QuantityBadge } from '../../ui/components/QuantityBadge';
import { SegmentedControl } from '../../ui/components/SegmentedControl';
import { Sheet } from '../../ui/components/Sheet';
import { Slider } from '../../ui/components/Slider';
import { Stepper } from '../../ui/components/Stepper';
import { Toggle } from '../../ui/components/Toggle';
import { formatWithUnit } from '../../ui/format';
import * as Icons from '../../ui/icons';
import { Toolbar } from '../Toolbar';
import { useDocumentTitle } from '../useDocumentTitle';
import styles from './DevGallery.module.css';
import { SchematicView, colorBands, parallelScene, seriesScene } from '../../circuit-view';
import { solveDC } from '../../engine';

const iconEntries = Object.entries(Icons).filter(([name]) => name !== 'Icon' && name.endsWith('Icon'));

function Gallery({ theme }: { theme: 'light' | 'dark' }) {
  const [u, setU] = useState(9);
  const [i, setI] = useState(25);
  const [r, setR] = useState(470);
  const [p, setP] = useState(2.5);
  const [n, setN] = useState(3);
  const [seg, setSeg] = useState<'a' | 'b' | 'c'>('a');
  const [on, setOn] = useState(true);
  const [sheet, setSheet] = useState(false);
  const t = (s: string) => `${s} (${theme === 'light' ? 'hell' : 'dunkel'})`;

  return (
    <div data-theme={theme} className={styles.column}>
      <h2 className={styles.columnTitle}>{theme === 'light' ? 'Hell' : 'Dunkel'}</h2>

      <Card title="Buttons" titleAs="h3">
        <div className={styles.row}>
          <Button>Gefüllt</Button>
          <Button variant="tinted">Getönt</Button>
          <Button variant="plain">Schlicht</Button>
          <Button disabled>Deaktiviert</Button>
          <IconButton label={t('Einstellungen')} icon={<Icons.GearIcon />} />
          <IconButton label={t('Hinzufügen')} variant="tinted" icon={<Icons.PlusIcon />} />
        </div>
      </Card>

      <Card title="Regler" titleAs="h3">
        <Slider
          label={t('Spannung U')}
          quantity="voltage"
          value={u}
          min={0}
          max={24}
          step={0.5}
          format={(v) => formatWithUnit(v, 'V', 1)}
          onChange={setU}
        />
        <Slider
          label={t('Strom I')}
          quantity="current"
          value={i}
          min={0}
          max={100}
          format={(v) => formatWithUnit(v, 'mA', 0)}
          onChange={setI}
        />
        <Slider
          label={t('Widerstand R')}
          quantity="resistance"
          value={r}
          min={10}
          max={1000}
          step={10}
          format={(v) => formatWithUnit(v, 'Ω', 0)}
          onChange={setR}
          hint="Shift + Pfeil oder Bild auf/ab: große Schritte"
        />
        <Slider
          label={t('Leistung P')}
          quantity="power"
          value={p}
          min={0}
          max={5}
          step={0.1}
          format={(v) => formatWithUnit(v, 'W', 1)}
          onChange={setP}
        />
        <Slider label={t('Ohne Größe')} value={n * 10} min={0} max={100} onChange={() => {}} disabled />
      </Card>

      <Card title="Auswahl" titleAs="h3">
        <Stepper label={t('Anzahl Widerstände')} value={n} min={2} max={6} onChange={setN} />
        <SegmentedControl
          label={t('Ansicht')}
          options={[
            { value: 'a', label: 'Entdecken' },
            { value: 'b', label: 'Erklären' },
            { value: 'c', label: 'Üben' },
          ]}
          value={seg}
          onChange={setSeg}
        />
        <Toggle label={t('Schalter')} description="Mit Beschreibung" checked={on} onChange={setOn} />
        <Toggle label={t('Deaktiviert')} checked={false} onChange={() => {}} disabled />
      </Card>

      <Card title="Anzeige" titleAs="h3">
        <div className={styles.row}>
          <QuantityBadge quantity="voltage" value={u} />
          <QuantityBadge quantity="current" value={i / 1000} fractionDigits={3} />
          <QuantityBadge quantity="resistance" value={r} fractionDigits={0} />
          <QuantityBadge quantity="power" value={p} fractionDigits={1} symbol="P₁" />
        </div>
        <QuantityBadge quantity="voltage" value={9} size="large" />
        <Legend />
        <Formula tex="U = R \cdot I" label="U gleich R mal I" display />
        <p>
          Im Text: <Formula tex="P = U \cdot I" label="P gleich U mal I" /> gilt immer.
        </p>
      </Card>

      <Callout variant="info">Info: So sieht ein Hinweis aus.</Callout>
      <Callout variant="hint">Miss zuerst die Spannung, dann den Strom.</Callout>
      <Callout variant="warning">Das Amperemeter gehört in Reihe, nicht parallel.</Callout>
      <Callout variant="error" title="Sicherung durchgebrannt">
        Das Amperemeter hat fast keinen Widerstand. Parallel geschaltet entsteht ein Kurzschluss.
      </Callout>

      <Card title="Icons" titleAs="h3">
        <ul className={styles.icons}>
          {iconEntries.map(([name, Comp]) => {
            const C = Comp as ComponentType<Icons.IconProps>;
            return (
              <li key={name} className={styles.iconCell}>
                <C size="var(--icon-size)" />
                <span>{name.replace(/Icon$/, '')}</span>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card title="Sheet" titleAs="h3">
        <Button variant="tinted" onClick={() => setSheet(true)}>
          Sheet öffnen
        </Button>
        <Sheet open={sheet} onClose={() => setSheet(false)} title={t('Beispiel')}>
          <p>Escape oder „Fertig“ schließt das Sheet. Der Fokus bleibt darin gefangen.</p>
          <Button onClick={() => setSheet(false)}>Schließen</Button>
        </Sheet>
      </Card>

      <ChartSection label={t} />
      <SchematicSection theme={theme} />
    </div>
  );
}

export default function DevGallery() {
  useDocumentTitle('Komponenten');
  return (
    <>
      <Toolbar title="Komponenten (nur Entwicklung)" />
      <div className={styles.grid}>
        <Gallery theme="light" />
        <Gallery theme="dark" />
      </div>
    </>
  );
}

/** Diagramme (src/charts): U-I-Kennlinie mit Arbeitspunkt, Messpunkten und Stresstest. */
function ChartSection({ label }: { label: (s: string) => string }) {
  const [r, setR] = useState(470);
  const [stress, setStress] = useState(false);
  const umax = 12;
  const lines = useMemo(
    () => [
      { R: r, label: `R = ${formatWithUnit(r, 'Ω', 0)}` },
      { R: 1000, label: `R = ${formatWithUnit(1, 'kΩ', 0)}` },
      { R: 2200, label: `R = ${formatWithUnit(2.2, 'kΩ', 1)}` },
    ],
    [r],
  );
  const op = useMemo(() => ({ U: 9, I: 9 / r }), [r]);
  const measurements = useMemo(
    () => [
      { U: 3, I: 0.0066 },
      { U: 6, I: 0.0125 },
      { U: 10.5, I: 0.0229 },
    ],
    [],
  );
  return (
    <Card title="Diagramme" titleAs="h3">
      <Slider
        label={label('Widerstand R (Diagramm)')}
        quantity="resistance"
        value={r}
        min={100}
        max={2200}
        step={10}
        format={(v) => formatWithUnit(v, 'Ω', 0)}
        onChange={setR}
      />
      <Toggle label={label('Stresstest: 2 000 Punkte je Gerade')} checked={stress} onChange={setStress} />
      <UIChart
        lines={lines}
        Umax={umax}
        operatingPoint={op}
        measurements={measurements}
        samples={stress ? 2000 : 11}
      />
      <UIChart lines={[{ R: 100000, label: `R = ${formatWithUnit(100, 'kΩ', 0)}` }]} Umax={5} height={200} />
    </Card>
  );
}

const seriesDemo = seriesScene({ U: 9, R: [100, 220, 330, 470] });
const parallelDemo = parallelScene({ U: 9, R: [330, 470, 1000] });
const seriesSolution = solveDC(seriesDemo.circuit);
const parallelSolution = solveDC(parallelDemo.circuit);
const bands470 = colorBands(470);

/** Schaltplan-Darstellung (circuit-view): Reihe 4 R, Parallel 3 R, Farbcode */
function SchematicSection({ theme }: { theme: 'light' | 'dark' }) {
  const [selected, setSelected] = useState<string | null>('R2');
  const [flow, setFlow] = useState(true);
  const t = (s: string) => `${s} (${theme === 'light' ? 'hell' : 'dunkel'})`;
  return (
    <Card title="Schaltplan" titleAs="h3">
      <Toggle label={t('Stromfluss')} checked={flow} onChange={setFlow} />
      <SchematicView
        scene={seriesDemo}
        solution={seriesSolution}
        flow={flow}
        selectedId={selected}
        onSelect={setSelected}
        label={t('Reihenschaltung mit 4 Widerständen')}
      />
      <SchematicView
        scene={parallelDemo}
        solution={parallelSolution}
        flow={flow}
        selectedId={selected}
        onSelect={setSelected}
        label={t('Parallelschaltung mit 3 Widerständen')}
      />
      <p className={styles.row}>
        <svg width="96" height="24" viewBox="0 0 96 24" role="img" aria-label={t('Farbringe 470 Ohm')}>
          <rect x="0" y="4" width="96" height="16" rx="8" fill="var(--color-fill)" />
          {bands470.map((b, i) => (
            <rect key={i} x={16 + i * 16 + (i === 3 ? 8 : 0)} y="4" width="8" height="16" fill={b.css} />
          ))}
        </svg>
        <span>470 Ω: {bands470.map((b) => b.name).join('-')}</span>
      </p>
    </Card>
  );
}
