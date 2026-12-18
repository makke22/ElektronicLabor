/**
 * Entdecken, Transformator: Versuchstrafo mit Wechselspulen (250/500/1000 Windungen) am Stelltrafo
 * (Wechsel- oder Gleichspannung), Messgeräte A₁/V₁/A₂/V₂, Last R_L oder Leerlauf, Leistungen und
 * Wirkungsgrad, dazu u₁ und u₂ auf dem Oszilloskop.
 */
import { useDeferredValue, useMemo, useState } from 'react';
import { SchematicView } from '../../circuit-view';
import { DIV_X, Oscilloscope, type ScopeChannel } from '../../charts';
import { transformer } from '../../content';
import {
  HPS_CORE,
  HPS_TRAFO,
  LAB_TRANSFORMER,
  type HpsCoil,
  type LabCoil,
  type TrafoCore,
} from '../../engine';
import { Callout } from '../../ui/components/Callout';
import { Card } from '../../ui/components/Card';
import { QuantityBadge } from '../../ui/components/QuantityBadge';
import { SegmentedControl } from '../../ui/components/SegmentedControl';
import { Slider } from '../../ui/components/Slider';
import { formatWithUnit } from '../../ui/format';
import { DiscoverTasks } from '../shared/DiscoverTasks';
import { ModuleLayout } from '../shared/ModuleLayout';
import { autoVoltsPerDiv, LOADS, phaseText, readTrafo, sceneOf } from './experiment';
import { choiceCodec, flagCodec, numberCodec, type PresetCodec, usePreset } from '../shared/presets';
import styles from './TransformerDiscover.module.css';

const COIL_OPTIONS = LAB_TRANSFORMER.coils.map((n) => ({
  value: String(n) as `${LabCoil}`,
  label: String(n),
}));
const SUPPLY_OPTIONS = [
  { value: 'ac' as const, label: 'Wechsel ~', ariaLabel: 'Wechsel' },
  { value: 'dc' as const, label: 'Gleich' },
];
const MODEL_OPTIONS = [
  { value: 'ideal' as const, label: 'Ideal' },
  { value: 'real' as const, label: 'Realistisch' },
];
const loadKey = (r: number | null) => (r === null ? 'open' : String(r));
const LOAD_OPTIONS = LOADS.map((r) => ({
  value: loadKey(r),
  label: r === null ? 'offen' : String(r),
  ariaLabel: r === null ? 'offen (Leerlauf)' : `${r} Ohm`,
}));
/** teilbare Reglerwerte (Lehrermodus) */
const U_CODEC = numberCodec(0, LAB_TRANSFORMER.uMax, 0.5);
const COIL_CODEC = choiceCodec<LabCoil>(LAB_TRANSFORMER.coils);
/** Last: „offen“ (Leerlauf) oder ein Wert aus LOADS */
const LOAD_CODEC: PresetCodec<number | null> = {
  parse: (text) => (text === 'offen' ? null : LOADS.find((r) => r !== null && String(r) === text)),
  format: (r) => (r === null ? 'offen' : String(r)),
};

/** Zeitbasis: 5 ms je Teil zeigt bei 50 Hz zweieinhalb Perioden, 0,2 ms bei 1 kHz zwei Perioden */
const T_PER_DIV = 5e-3;
const T_PER_DIV_HPS = 0.2e-3;

type Place = 'labor' | 'hps';
const PLACE_OPTIONS = [
  { value: 'labor' as const, label: 'Schullabor' },
  { value: 'hps' as const, label: 'hps-Koffer' },
];
const PLACE_CODEC = choiceCodec<Place>(['labor', 'hps']);
const HPS_COIL_OPTIONS = HPS_CORE.coils.map((n) => ({ value: String(n) as `${HpsCoil}`, label: String(n) }));
const HPS_COIL_CODEC = choiceCodec<HpsCoil>(HPS_CORE.coils);
const HPS_CORES: readonly TrafoCore[] = ['closed', 'gap', 'none'];
const HPS_CORE_LABEL: Readonly<Record<TrafoCore, string>> = {
  closed: 'geschlossen',
  gap: 'Luftspalt (Papier)',
  none: 'ohne Kern',
};
const HPS_CORE_OPTIONS = HPS_CORES.map((c) => ({
  value: c,
  label: c === 'closed' ? 'Kern' : c === 'gap' ? 'Spalt' : 'ohne',
  ariaLabel: HPS_CORE_LABEL[c],
}));
const HPS_CORE_CODEC = choiceCodec<TrafoCore>(HPS_CORES);
const HPS_U_CODEC = numberCodec(0, HPS_TRAFO.uMax, 0.5);
const SQRT2 = Math.SQRT2;

/** Strom: unter 1 A in mA */
const fmtI = (i: number) => (Math.abs(i) < 1 ? formatWithUnit(i * 1e3, 'mA', 1) : formatWithUnit(i, 'A', 2));
const fmtU = (u: number) => formatWithUnit(u, 'V', 2);
const fmtP = (p: number) => (Math.abs(p) < 1 ? formatWithUnit(p * 1e3, 'mW', 0) : formatWithUnit(p, 'W', 2));
/** Rundungsrest als 0 zeigen */
const clean = (x: number) => (Math.abs(x) < 1e-9 || !Number.isFinite(x) ? 0 : x);

export function TransformerDiscover() {
  const [U, setU] = usePreset('u', 6, U_CODEC);
  const [ac, setAc] = usePreset('wechsel', true, flagCodec);
  const [realistic, setRealistic] = usePreset('real', false, flagCodec);
  const [N1, setN1] = usePreset<LabCoil>('n1', 500, COIL_CODEC);
  const [N2, setN2] = usePreset<LabCoil>('n2', 250, COIL_CODEC);
  const [RL, setRL] = usePreset<number | null>('last', null, LOAD_CODEC);
  const [place, setPlace] = usePreset<Place>('platz', 'labor', PLACE_CODEC);
  const [hU, setHU] = usePreset('hu', 4, HPS_U_CODEC);
  const [hN1, setHN1] = usePreset<HpsCoil>('hn1', 900, HPS_COIL_CODEC);
  const [hN2, setHN2] = usePreset<HpsCoil>('hn2', 900, HPS_COIL_CODEC);
  const [hCore, setHCore] = usePreset<TrafoCore>('hkern', 'closed', HPS_CORE_CODEC);
  const [status, setStatus] = useState('');
  const hps = place === 'hps';

  // Schaltplan, Rechnung und Oszilloskop folgen allen Reglern unterbrechbar (flüssiges Ziehen und Umschalten)
  const live = useMemo(
    () =>
      hps
        ? { U: hU, ac: true, N1: hN1 as number, N2: hN2 as number, RL, realistic: true, hps: hCore }
        : { U, ac, N1: N1 as number, N2: N2 as number, RL, realistic, hps: undefined },
    [hps, hU, hN1, hN2, hCore, U, ac, N1, N2, RL, realistic],
  );
  const params = useDeferredValue(live);
  const scene = useMemo(() => sceneOf(params), [params]);
  const r = useMemo(() => readTrafo(params, scene), [params, scene]);
  const u = params.N1 / params.N2;
  const eta = params.ac && params.RL !== null && r.P1 > 1e-6 ? r.P2 / r.P1 : null;

  const U1 = clean(r.U1);
  const I1 = clean(r.I1);
  const U2 = clean(r.U2);
  const I2 = clean(r.I2);
  const P1 = clean(r.P1);
  const P2 = clean(r.P2);

  const freq = params.hps !== undefined ? HPS_TRAFO.f : LAB_TRANSFORMER.f;
  const tPerDiv = params.hps !== undefined ? T_PER_DIV_HPS : T_PER_DIV;
  const highVoltage = params.ac && U2 > U1 && U2 >= 23.95;

  const v1 = autoVoltsPerDiv(SQRT2 * U1);
  const v2 = autoVoltsPerDiv(SQRT2 * U2);
  const channels = useMemo<readonly [ScopeChannel, ScopeChannel]>(() => {
    const w = 2 * Math.PI * freq;
    return [
      { name: 'Kanal 1: u₁', vPerDiv: v1, at: (t) => SQRT2 * U1 * Math.sin(w * t) },
      { name: 'Kanal 2: u₂', vPerDiv: v2, at: (t) => SQRT2 * U2 * Math.sin(w * t + r.phase) },
    ];
  }, [v1, v2, U1, U2, r.phase, freq]);

  const schematicLabel = `Schaltplan: ${params.hps !== undefined ? `Funktionsgenerator 1 Kilohertz, Kern ${HPS_CORE_LABEL[params.hps]},` : params.ac ? 'Stelltransformator' : 'Netzgerät'} ${formatWithUnit(params.U, 'Volt', 1)}${params.ac ? ' Wechselspannung' : ' Gleichspannung'}, Amperemeter A 1, Voltmeter V 1, Transformator mit ${params.N1} und ${params.N2} Windungen, Amperemeter A 2, Voltmeter V 2, ${params.RL === null ? 'Last offen' : `Lastwiderstand ${formatWithUnit(params.RL, 'Ohm', 0)}`}.`;
  const schematicEl = useMemo(
    () => <SchematicView scene={scene} label={schematicLabel} className={styles.schematic} />,
    // schematicLabel ergibt sich aus denselben Werten wie die Szene
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scene],
  );
  const tasksEl = useMemo(() => <DiscoverTasks tasks={transformer.discover} />, []);

  // gleiche Höhe auf dem Schirm und gleiche Phase: Kanal 2 liegt genau auf Kanal 1
  const overlap = U2 > 0 && Math.abs(U1 / v1 - U2 / v2) < 0.02 && Math.abs(r.phase) < 0.02;
  const peakText = (x: number) => formatWithUnit(SQRT2 * x, 'Volt', 1);
  const scopeLabel = `Oszilloskop, ${params.hps !== undefined ? '1 Kilohertz' : '50 Hertz'}: Kanal 1 u 1 durchgezogen, Kanal 2 u 2 gestrichelt, ${params.hps !== undefined ? '0,2 Millisekunden' : '5 Millisekunden'} je Teil. u 1 Scheitelwert ${peakText(U1)} bei ${formatWithUnit(v1, 'Volt', 1)} je Teil, u 2 Scheitelwert ${peakText(U2)} bei ${formatWithUnit(v2, 'Volt', 1)} je Teil. ${U2 > 0 ? phaseText(r.phase) : 'u 2 ist eine Nulllinie.'}${overlap ? ' Die Kurven liegen übereinander.' : ''}`;

  return (
    <ModuleLayout
      simulation={
        <Card as="section" aria-labelledby="tr-circuit-title" className={styles.circuitCard}>
          <h2 id="tr-circuit-title" className={styles.cardTitle}>
            {params.hps !== undefined ? 'hps-Transformator mit Schnittbandkern' : 'Versuchstransformator'}
          </h2>
          {schematicEl}
          <ul className={styles.results} aria-label="Messwerte">
            <li>
              <QuantityBadge quantity="voltage" symbol={<>U₁</>} value={fmtU(U1)} unit="" />
            </li>
            <li>
              <QuantityBadge quantity="current" symbol={<>I₁</>} value={fmtI(I1)} unit="" />
            </li>
            <li>
              <QuantityBadge quantity="voltage" symbol={<>U₂</>} value={fmtU(U2)} unit="" />
            </li>
            <li>
              <QuantityBadge quantity="current" symbol={<>I₂</>} value={fmtI(I2)} unit="" />
            </li>
          </ul>
          <ul className={styles.results} aria-label="Leistung und Übersetzung">
            <li>
              <QuantityBadge
                quantity="count"
                name="Übersetzungsverhältnis"
                symbol={<>ü</>}
                value={formatWithUnit(u, '', 2).trim()}
                unit=""
              />
            </li>
            <li>
              <QuantityBadge quantity="power" symbol={<>P₁</>} value={fmtP(P1)} unit="" />
            </li>
            <li>
              <QuantityBadge quantity="power" symbol={<>P₂</>} value={fmtP(P2)} unit="" />
            </li>
            {eta !== null && (
              <li>
                <QuantityBadge
                  quantity="count"
                  name="Wirkungsgrad"
                  symbol={<>η</>}
                  value={formatWithUnit(eta * 100, '%', 1)}
                  unit=""
                />
              </li>
            )}
          </ul>
          {/* Live-Region mit festem Text: meldet nur Kurzschluss und Strombegrenzung, nicht jeden Reglerschritt */}
          <p role="status" className="visually-hidden">
            {!params.ac && r.short
              ? 'Achtung: Kurzschluss. Das Netzgerät ist in der Strombegrenzung.'
              : !params.ac && r.limited
                ? 'Achtung: Das Netzgerät ist in der Strombegrenzung.'
                : ''}
          </p>
          {!params.ac && (
            <Callout variant="warning" title={r.short ? 'Kurzschluss' : 'Gleichspannung am Trafo'}>
              {r.short
                ? `Eine ideale Wicklung hat keinen Widerstand. An Gleichspannung ist sie ein Kurzschluss. Das Netzgerät geht in die Strombegrenzung (${fmtI(LAB_TRANSFORMER.psuLimit)}), seine Spannung bricht auf fast 0 V ein. Auf der Sekundärseite entsteht keine Spannung.`
                : `Ohne Änderung des Magnetfelds wird nichts übertragen: U₂ = 0 V. Bei Wechselspannung bremst der Blindwiderstand der Wicklung den Strom. Bei Gleichspannung begrenzt ihn nur der kleine Kupferwiderstand (${fmtI(I1)}). Die Wicklung wird heiß.${r.limited ? ' Das Netzgerät geht in die Strombegrenzung.' : ''}`}
            </Callout>
          )}
        </Card>
      }
      secondary={
        <Card as="section" aria-labelledby="tr-scope-title" className={styles.circuitCard}>
          <h2 id="tr-scope-title" className={styles.cardTitle}>
            Oszilloskop
          </h2>
          {params.ac ? (
            <>
              <Oscilloscope
                tPerDiv={tPerDiv}
                periods={freq * tPerDiv * DIV_X}
                channels={channels}
                zeroDiv={4}
                label={scopeLabel}
              />
              <p className={styles.note}>
                <span className={styles.key1}>
                  <span aria-hidden="true">— </span>Kanal 1: u₁ ({formatWithUnit(v1, 'V', 1)}/Teil)
                </span>{' '}
                ·{' '}
                <span className={styles.key2}>
                  <span aria-hidden="true">- - </span>Kanal 2: u₂ ({formatWithUnit(v2, 'V', 1)}/Teil)
                </span>{' '}
                · {params.hps !== undefined ? '0,2 ms/Teil' : '5 ms/Teil'}
              </p>
            </>
          ) : (
            <p className={styles.note}>Bei Gleichspannung zeigt das Oszilloskop nur waagrechte Linien.</p>
          )}
        </Card>
      }
      inspector={
        <Card as="section" aria-labelledby="tr-controls-title" className={styles.controls}>
          <h2 id="tr-controls-title" className={styles.cardTitle}>
            Versuch
          </h2>
          <div className={styles.group}>
            <span className={styles.groupLabel} aria-hidden="true">
              Versuchsplatz
            </span>
            <SegmentedControl
              label="Versuchsplatz"
              options={PLACE_OPTIONS}
              value={place}
              onChange={setPlace}
            />
          </div>
          {hps ? (
            <>
              <p className={styles.note}>
                hps-Versuche 16.2 und 16.3: Funktionsgenerator Sinus 1 kHz, Spulen 300 und 900 Windungen auf
                dem Schnittbandkern. Modell: Kopplung mit Kern 98,5 %, mit Luftspalt 91,5 %, ohne Kern 5 %
                (abgestimmt auf das hps-Lösungsheft).
              </p>
              <Slider
                label="Spannung U₁ (Effektivwert)"
                quantity="voltage"
                value={hU}
                min={0}
                max={HPS_TRAFO.uMax}
                step={0.5}
                largeStep={2}
                onChange={setHU}
                format={(v) => formatWithUnit(v, 'V', 1)}
                formatSpoken={(v) => `${formatWithUnit(v, 'Volt', 1)}`}
              />
              <div className={styles.group}>
                <span className={styles.groupLabel} aria-hidden="true">
                  Primärspule N₁ (Windungen)
                </span>
                <SegmentedControl
                  label="Primärspule N 1, Windungen"
                  options={HPS_COIL_OPTIONS}
                  value={String(hN1) as `${HpsCoil}`}
                  onChange={(v) => setHN1(Number(v) as HpsCoil)}
                />
              </div>
              <div className={styles.group}>
                <span className={styles.groupLabel} aria-hidden="true">
                  Sekundärspule N₂ (Windungen)
                </span>
                <SegmentedControl
                  label="Sekundärspule N 2, Windungen"
                  options={HPS_COIL_OPTIONS}
                  value={String(hN2) as `${HpsCoil}`}
                  onChange={(v) => setHN2(Number(v) as HpsCoil)}
                />
              </div>
              <div className={styles.group}>
                <span className={styles.groupLabel} aria-hidden="true">
                  Kern
                </span>
                <SegmentedControl
                  label="Kern"
                  options={HPS_CORE_OPTIONS}
                  value={hCore}
                  wrap
                  onChange={setHCore}
                />
              </div>
            </>
          ) : (
            <>
              <div className={styles.group}>
                <span className={styles.groupLabel} aria-hidden="true">
                  Spannung
                </span>
                <SegmentedControl
                  label="Spannungsart"
                  options={SUPPLY_OPTIONS}
                  value={ac ? 'ac' : 'dc'}
                  onChange={(v) => {
                    setAc(v === 'ac');
                    setStatus(v === 'ac' ? '' : 'Gleichspannung: Sekundärspannung 0 Volt');
                  }}
                />
              </div>
              <div className={styles.group}>
                <span className={styles.groupLabel} aria-hidden="true">
                  Rechenmodell
                </span>
                <SegmentedControl
                  label="Rechenmodell"
                  options={MODEL_OPTIONS}
                  value={realistic ? 'real' : 'ideal'}
                  onChange={(m) => setRealistic(m === 'real')}
                />
              </div>
              {realistic && (
                <p className={styles.note}>
                  Wicklungswiderstände 0,6 Ω / 2,5 Ω / 9,5 Ω, Streuung (Kopplung 97 %), Eisenverluste,
                  Amperemeter mit 0,03 Ω, Netzgerät mit Strombegrenzung 5 A.
                </p>
              )}
              <Slider
                label={ac ? 'Spannung U (Effektivwert)' : 'Spannung U'}
                quantity="voltage"
                value={U}
                min={0}
                max={LAB_TRANSFORMER.uMax}
                step={0.5}
                largeStep={2}
                onChange={setU}
                format={(v) => formatWithUnit(v, 'V', 1)}
                formatSpoken={(v) => `${formatWithUnit(v, 'Volt', 1)}`}
              />
              <div className={styles.group}>
                <span className={styles.groupLabel} aria-hidden="true">
                  Primärspule N₁ (Windungen)
                </span>
                <SegmentedControl
                  label="Primärspule N 1, Windungen"
                  options={COIL_OPTIONS}
                  value={String(N1) as `${LabCoil}`}
                  onChange={(v) => setN1(Number(v) as LabCoil)}
                />
              </div>
              <div className={styles.group}>
                <span className={styles.groupLabel} aria-hidden="true">
                  Sekundärspule N₂ (Windungen)
                </span>
                <SegmentedControl
                  label="Sekundärspule N 2, Windungen"
                  options={COIL_OPTIONS}
                  value={String(N2) as `${LabCoil}`}
                  onChange={(v) => setN2(Number(v) as LabCoil)}
                />
              </div>
            </>
          )}
          <div className={styles.group}>
            <span className={styles.groupLabel} aria-hidden="true">
              Last R<sub>L</sub> in Ω
            </span>
            <SegmentedControl
              label="Last R L"
              options={LOAD_OPTIONS}
              value={loadKey(RL)}
              wrap
              className={styles.loadControl}
              onChange={(v) => setRL(v === 'open' ? null : Number(v))}
            />
          </div>
          {/* Live-Region mit festem Text: meldet nur das Überschreiten der Schwelle */}
          <p role="status" className="visually-hidden">
            {highVoltage ? 'Achtung: Auf der Sekundärseite liegen 24 Volt Wechselspannung oder mehr.' : ''}
          </p>
          {highVoltage && (
            <Callout variant="warning" title="Hohe Spannung">
              Auf der Sekundärseite liegen 24 V~ oder mehr. Über 25 V~ ist Berühren bei nasser Haut oder in
              feuchten Räumen nicht mehr sicher, über 50 V~ endet die Kleinspannung.
            </Callout>
          )}
          <p role="status" className="visually-hidden">
            {status}
          </p>
        </Card>
      }
    >
      {tasksEl}
    </ModuleLayout>
  );
}
