import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { GRID, mixedScene, PART_SPAN, SchematicView, subscriptDigits, type Scene } from '../../circuit-view';
import { mixed, tex } from '../../content';
import {
  formatQuantity,
  MIXED_COUNT,
  mixedNetwork,
  networkLeaves,
  networkResistance,
  reduceNetwork,
  solveDC,
  type MixedTopology,
  type Network,
  type Solution,
} from '../../engine';
import { Button } from '../../ui/components/Button';
import { Callout } from '../../ui/components/Callout';
import { Card } from '../../ui/components/Card';
import { Formula } from '../../ui/components/Formula';
import { QuantityBadge } from '../../ui/components/QuantityBadge';
import { SegmentedControl } from '../../ui/components/SegmentedControl';
import { Slider } from '../../ui/components/Slider';
import { Stepper } from '../../ui/components/Stepper';
import { formatWithUnit } from '../../ui/format';
import { useReducedMotionSafe } from '../../ui/motion';
import { DiscoverTasks } from '../shared/DiscoverTasks';
import { ModuleLayout } from '../shared/ModuleLayout';
import { R_VALUES } from '../shared/rValues';
import { choiceCodec, listArrayCodec, numberCodec, usePreset } from '../shared/presets';
import { useAnnounce } from '../shared/useAnnounce';
import styles from './MixedDiscover.module.css';

const U_MAX = 24;
/** Widerstände 100 Ω … 10 kΩ (E12) */
const VALUES = R_VALUES.filter((r) => r >= 100);
const idx = (r: number) => Math.max(0, VALUES.indexOf(r));
/** Startwerte wie im Beispiel des Erklärtexts: 100, 220, 330 Ω (und 470 Ω für R₄) */
const START = [100, 220, 330, 470].map(idx);

/**
 * Rand der Rahmen um die Widerstandskörper: senkrecht zwischen Körper und Beschriftung (Name oben,
 * Spannungspfeil unten), waagrecht nur über den Anschlussdrähten – so schneidet keine Kante einen Text.
 */
const PAD_X = GRID / 2;
const PAD_Y = 9;

const fmt = (v: number, unit: string) => formatQuantity(v, unit);
const spoken = (v: number, unit: string) => formatQuantity(v, unit, { spoken: true });

const TOPOLOGIES: { value: MixedTopology; label: string; ariaLabel: string }[] = [
  {
    value: 'r1-r23',
    label: 'R₁ + (R₂ ∥ R₃)',
    ariaLabel: 'R₁ + (R₂ ∥ R₃): R 1 in Reihe mit der Parallelschaltung aus R 2 und R 3',
  },
  {
    value: 'r12-r3',
    label: '(R₁ + R₂) ∥ R₃',
    ariaLabel: '(R₁ + R₂) ∥ R₃: Reihenschaltung aus R 1 und R 2, parallel zu R 3',
  },
  {
    value: 'r12-r34',
    label: '(R₁ ∥ R₂) + (R₃ ∥ R₄)',
    ariaLabel:
      '(R₁ ∥ R₂) + (R₃ ∥ R₄): Parallelschaltung aus R 1 und R 2 in Reihe mit der Parallelschaltung aus R 3 und R 4',
  },
];

/** teilbare Reglerwerte (Lehrermodus) */
const TOPOLOGY_CODEC = choiceCodec(TOPOLOGIES.map((t) => t.value));
const U_CODEC = numberCodec(0, U_MAX, 0.5);
const R_CODEC = listArrayCodec(VALUES, START.length);

/** Name eines Widerstands: sichtbar (R₂₃, R_ges), in TeX und gesprochen */
const nameOf = (id: string) => (id === 'Rges' ? 'Rges' : `R${subscriptDigits(id.slice(1))}`);
const texOf = (id: string) => (id === 'Rges' ? 'R_\\text{ges}' : `R_{${id.slice(1)}}`);
const spokenOf = (id: string) => (id === 'Rges' ? 'R gesamt' : `R ${id.slice(1).split('').join(' ')}`);
const listNames = (ids: string[]) =>
  ids.length === 2 ? `${ids[0]} und ${ids[1]}` : `${ids.slice(0, -1).join(', ')} und ${ids.at(-1)}`;

type Leaf = Extract<Network, { kind: 'R' }>;

interface Row {
  id: string;
  R: number;
  U: number;
  I: number;
}

function rowsOf(network: Network, solution: Solution, scene: Scene): Row[] {
  return networkLeaves(network).map((l) => {
    const c = scene.circuit.components.find((x) => x.id === l.id);
    const v = (n: string) => (n === '0' ? 0 : (solution.nodeVoltages.get(n) ?? 0));
    const U = c && c.kind === 'resistor' ? v(c.a) - v(c.b) : 0;
    return { id: l.id, R: l.R, U, I: solution.branchCurrents.get(l.id) ?? 0 };
  });
}

/** Formel eines Schritts mit Zahlen, z. B. R₂₃ = R₂·R₃/(R₂ + R₃) = … */
function stepFormula(
  kind: 'series' | 'parallel',
  parts: Leaf[],
  merged: Leaf,
): { tex: string; label: string } {
  const n = parts.map((p) => texOf(p.id));
  const v = parts.map((p) => tex(p.R, 'Ω'));
  const end = ` = ${tex(merged.R, 'Ω')}`;
  const sayEnd = ` gleich ${spoken(merged.R, 'Ω')}`;
  const sayN = parts.map((p) => spokenOf(p.id));
  if (kind === 'series') {
    return {
      tex: `\\begin{aligned}${texOf(merged.id)} &= ${n.join(' + ')} \\\\ &= ${v.join(' + ')}${end}\\end{aligned}`,
      label: `${spokenOf(merged.id)} gleich ${sayN.join(' plus ')}${sayEnd}`,
    };
  }
  if (parts.length === 2) {
    return {
      tex: `\\begin{aligned}${texOf(merged.id)} &= \\frac{${n[0]} \\cdot ${n[1]}}{${n[0]} + ${n[1]}} \\\\ &= \\frac{${v[0]} \\cdot ${v[1]}}{${v[0]} + ${v[1]}}${end}\\end{aligned}`,
      label: `${spokenOf(merged.id)} gleich ${sayN[0]} mal ${sayN[1]} durch ${sayN[0]} plus ${sayN[1]}${sayEnd}`,
    };
  }
  return {
    tex: `\\frac{1}{${texOf(merged.id)}} = ${n.map((x) => `\\frac{1}{${x}}`).join(' + ')} \\Rightarrow ${texOf(merged.id)}${end}`,
    label: `1 durch ${spokenOf(merged.id)} gleich ${sayN.map((x) => `1 durch ${x}`).join(' plus ')}${sayEnd}`,
  };
}

/**
 * Entdecken: gemischte Schaltung Schritt für Schritt vereinfachen. Die Gruppe, die als Nächstes
 * zusammengefasst wird, ist im Schaltplan umrandet; der neue Ersatzwiderstand erscheint hervorgehoben.
 * Der Strom aus der Quelle bleibt bei jedem Schritt gleich.
 */
export function MixedDiscover() {
  const [topology, setTopology] = usePreset<MixedTopology>('schaltung', 'r1-r23', TOPOLOGY_CODEC);
  const [source, setSource] = usePreset('u', 12, U_CODEC);
  const [rIdx, setRIdx] = usePreset<number[]>('r', START, R_CODEC);
  const [step, setStep] = useState(0);
  const [announce, say] = useAnnounce();
  const { reduced } = useReducedMotionSafe();

  const n = MIXED_COUNT[topology];
  const R = useMemo(() => rIdx.slice(0, n).map((i) => VALUES[i] ?? 100), [rIdx, n]);
  const full = useMemo(() => mixedNetwork(topology, R), [topology, R]);
  const steps = useMemo(() => reduceNetwork(full), [full]);
  const k = Math.min(step, steps.length);
  const network = k === 0 ? full : steps[k - 1]!.network;
  const next = steps[k] ?? null;
  const last = k > 0 ? steps[k - 1]! : null;
  const Rges = networkResistance(full);
  const I = source / Rges;

  // Layout hängt nur vom Netz ab; beim Regler U wird nur die Quelle getauscht
  const layout = useMemo(() => mixedScene({ U: 1, network }), [network]);
  const scene = useMemo<Scene>(
    () => ({
      ...layout,
      circuit: {
        ...layout.circuit,
        components: layout.circuit.components.map((c) => (c.kind === 'vsource' ? { ...c, U: source } : c)),
      },
    }),
    [layout, source],
  );
  const solution = useMemo(() => solveDC(scene.circuit), [scene]);
  const rows = useMemo(() => rowsOf(network, solution, scene), [network, solution, scene]);

  /** Rahmen um die nächste Gruppe bzw. den neuen Ersatzwiderstand (Schaltplan-Koordinaten) */
  const box = useCallback(
    (ids: string[]) => {
      const pts = ids.map((id) => scene.schematic.parts[id]?.at).filter((p) => p !== undefined);
      if (!pts.length) return null;
      const x0 = Math.min(...pts.map((p) => p.x)) - PART_SPAN / 2 - PAD_X;
      const x1 = Math.max(...pts.map((p) => p.x)) + PART_SPAN / 2 + PAD_X;
      const y0 = Math.min(...pts.map((p) => p.y)) - PAD_Y;
      const y1 = Math.max(...pts.map((p) => p.y)) + PAD_Y;
      return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
    },
    [scene],
  );
  const nextIds = useMemo(() => (next ? (next.group.parts as Leaf[]).map((p) => p.id) : []), [next]);
  const overlay = useMemo(() => {
    // je Widerstand ein eigener Rahmen: ein Rahmen um die ganze Gruppe liefe durch die Beschriftungen
    const g = nextIds.map((id) => box([id])).filter((b) => b !== null);
    // Ist der neue Ersatzwiderstand Teil der nächsten Gruppe, genügt der gestrichelte Rahmen
    const m = last && !nextIds.includes(last.merged.id) ? box([last.merged.id]) : null;
    return (
      <g aria-hidden="true">
        {g.map((b, i) => (
          <rect key={`g-${i}`} className={styles.groupBox} rx={GRID / 2} {...b} />
        ))}
        {m && (
          <rect
            key={`m-${k}-${topology}`}
            className={styles.mergedBox}
            rx={GRID / 2}
            {...m}
            style={{ transformOrigin: `${m.x + m.width / 2}px ${m.y + m.height / 2}px` }}
          />
        )}
      </g>
    );
  }, [box, nextIds, last, k, topology]);

  const schematic = useMemo(
    () => (
      <SchematicView
        scene={scene}
        solution={solution}
        flow={!reduced}
        overlay={overlay}
        label={`Gemischte Schaltung, Schritt ${k} von ${steps.length}`}
        className={styles.schematic}
      />
    ),
    [scene, solution, reduced, overlay, k, steps.length],
  );

  // Formeln (KaTeX) hinter den Reglern rechnen
  const formulaIn = useMemo(() => {
    const s = next ?? last;
    return s ? stepFormula(s.group.kind, s.group.parts as Leaf[], s.merged) : null;
  }, [next, last]);
  const formula = useDeferredValue(formulaIn);

  // Fokus nicht verlieren, wenn sich der gedrückte Knopf selbst deaktiviert
  const mergeRef = useRef<HTMLButtonElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const focusNext = useRef<'merge' | 'back' | null>(null);
  useEffect(() => {
    const target = focusNext.current;
    focusNext.current = null;
    if (target === 'merge') mergeRef.current?.focus();
    if (target === 'back') backRef.current?.focus();
  }, [k]);

  const go = (to: number) => {
    const t = Math.max(0, Math.min(steps.length, to));
    setStep(t);
    if (t === steps.length) focusNext.current = 'back';
    else if (t === 0) focusNext.current = 'merge';
    if (t > k) {
      const s = steps[t - 1]!;
      const ids = (s.group.parts as Leaf[]).map((p) => spokenOf(p.id));
      say(
        `Schritt ${t} von ${steps.length}: ${listNames(ids)} ${s.group.kind === 'parallel' ? 'parallel' : 'in Reihe'} zusammengefasst zu ${spokenOf(s.merged.id)} gleich ${spoken(s.merged.R, 'Ω')}. Der Strom I bleibt ${spoken(I, 'A')}.`,
      );
    } else if (t < k) {
      if (t === 0) say(`Schritt 0 von ${steps.length}: Ausgangsschaltung.`);
      else {
        const s = steps[t]!;
        const ids = (s.group.parts as Leaf[]).map((p) => spokenOf(p.id));
        say(
          `Schritt ${t} von ${steps.length}: ${spokenOf(s.merged.id)} wieder aufgeteilt in ${listNames(ids)}.`,
        );
      }
    }
  };

  const nextText = next
    ? `${listNames((next.group.parts as Leaf[]).map((p) => nameOf(p.id)))} ${
        next.group.kind === 'parallel' ? 'sind parallel geschaltet' : 'liegen in Reihe'
      }. ${next.merged.id === 'Rges' ? 'Fasse sie zum Gesamtwiderstand zusammen.' : `Fasse sie zu ${nameOf(next.merged.id)} zusammen.`}`
    : null;

  const tasks = useMemo(() => <DiscoverTasks tasks={mixed.discover} />, []);

  return (
    <ModuleLayout
      simulation={
        <Card as="section" aria-labelledby="mixed-circuit-title" className={styles.card}>
          <h2 id="mixed-circuit-title" className={styles.cardTitle}>
            Gemischte Schaltung
          </h2>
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
                value={fmt(Rges, 'Ω')}
                unit=""
              />
            </li>
            <li>
              <QuantityBadge quantity="current" value={fmt(I, 'A')} unit="" />
            </li>
          </ul>
          <table className={styles.table}>
            <caption className={styles.caption}>
              Werte im Schritt {k} von {steps.length}
            </caption>
            <thead>
              <tr>
                <th scope="col">Widerstand</th>
                <th scope="col">Wert</th>
                <th scope="col">
                  <span aria-hidden="true">U</span>
                  <span className="visually-hidden">Spannung</span>
                </th>
                <th scope="col">
                  <span aria-hidden="true">I</span>
                  <span className="visually-hidden">Strom</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <th scope="row">
                    {r.id === 'Rges' ? (
                      <>
                        R<sub>ges</sub>
                      </>
                    ) : (
                      nameOf(r.id)
                    )}
                  </th>
                  <td>{fmt(r.R, 'Ω')}</td>
                  <td>{fmt(Math.abs(r.U), 'V')}</td>
                  <td>{fmt(Math.abs(r.I), 'A')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      }
      secondary={
        <Card as="section" aria-labelledby="mixed-steps-title" className={styles.card}>
          <div className={styles.header}>
            <h2 id="mixed-steps-title" className={styles.cardTitle}>
              Schritt für Schritt
            </h2>
            <p className={styles.cardText}>
              Schritt {k} von {steps.length}. Von innen nach außen: Eine Gruppe nach der anderen wird durch
              ihren Ersatzwiderstand ersetzt.
            </p>
          </div>
          {next ? (
            <p className={styles.stepText}>
              <strong>Als Nächstes:</strong> {nextText} Ihre Widerstände sind im Schaltplan gestrichelt
              umrandet.
              {last &&
                !nextIds.includes(last.merged.id) &&
                ' Der neue Ersatzwiderstand ist durchgezogen umrandet.'}
            </p>
          ) : (
            <Callout variant="info" title="Fertig vereinfacht">
              Übrig ist der Gesamtwiderstand R<sub>ges</sub> = {fmt(Rges, 'Ω')}. Die Quelle liefert I = U / R
              <sub>ges</sub> = {fmt(I, 'A')} – genauso viel wie in der Ausgangsschaltung.
            </Callout>
          )}
          {formula && (
            <div className={styles.formula}>
              <Formula tex={formula.tex} label={formula.label} display />
            </div>
          )}
          <div className={styles.actions}>
            <Button ref={mergeRef} onClick={() => go(k + 1)} disabled={!next}>
              Zusammenfassen
            </Button>
            <Button ref={backRef} variant="tinted" onClick={() => go(k - 1)} disabled={k === 0}>
              Zurück
            </Button>
            <Button variant="plain" onClick={() => go(0)} disabled={k === 0}>
              Von vorn
            </Button>
          </div>
          <p role="status" className="visually-hidden">
            {announce}
          </p>
        </Card>
      }
      inspector={
        <Card as="section" aria-labelledby="mixed-controls-title" className={styles.controls}>
          <h2 id="mixed-controls-title" className={styles.cardTitle}>
            Regler
          </h2>
          <div className={styles.field}>
            <p className={styles.fieldLabel} aria-hidden="true">
              Schaltung
            </p>
            <SegmentedControl
              label="Schaltung"
              options={TOPOLOGIES}
              value={topology}
              onChange={(t) => {
                setTopology(t);
                if (k > 0) say(`Neue Schaltung: Schritt 0 von ${reduceNetwork(mixedNetwork(t, R)).length}.`);
                setStep(0);
              }}
              size="small"
              wrap
              className={styles.topologies}
            />
          </div>
          <Slider
            label="Spannung U"
            quantity="voltage"
            value={source}
            min={0}
            max={U_MAX}
            step={0.5}
            largeStep={2}
            onChange={setSource}
            format={(v) => formatWithUnit(v, 'V', 1)}
            formatSpoken={(v) => spoken(v, 'V')}
          />
          <div className={styles.rList}>
            {rIdx.slice(0, n).map((ri, i) => (
              <Stepper
                key={i}
                label={`R${subscriptDigits(String(i + 1))}`}
                value={ri}
                min={0}
                max={VALUES.length - 1}
                onChange={(v) => setRIdx((prev) => prev.map((x, j) => (j === i ? v : x)))}
                format={(v) => fmt(VALUES[v] ?? 0, 'Ω')}
              />
            ))}
          </div>
          <p className={styles.footnote}>Normwerte der E12-Reihe (CEI EN 60063).</p>
        </Card>
      }
    >
      {tasks}
    </ModuleLayout>
  );
}
