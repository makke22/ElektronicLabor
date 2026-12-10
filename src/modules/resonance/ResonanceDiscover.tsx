/**
 * Entdecken, Schwingkreis: Versuch „Freie Schwingung“ oder „Resonanz“ (Reihe/Parallel).
 * Beide Versuche bleiben eingehängt, der andere ist nur ausgeblendet: So bleibt der Fokus auf der
 * Auswahl und die Einstellungen gehen beim Wechsel nicht verloren. Die Auswahl steht in beiden Versuchen;
 * lag der Fokus in der nun ausgeblendeten Kopie, wandert er auf die gewählte Option der sichtbaren.
 */
import { useEffect, useRef } from 'react';
import { SegmentedControl } from '../../ui/components/SegmentedControl';
import { FreeOscillation } from './FreeOscillation';
import { ResonanceCurve } from './ResonanceCurve';
import { choiceCodec, usePreset } from '../shared/presets';

type Experiment = 'free' | 'resonance';
const EXPERIMENTS: { value: Experiment; label: string }[] = [
  { value: 'free', label: 'Freie Schwingung' },
  { value: 'resonance', label: 'Resonanz' },
];
/** teilbar (Lehrermodus); beide Versuche bleiben eingehängt, ihre Schlüssel unterscheiden sich */
const EXPERIMENT_CODEC = choiceCodec(EXPERIMENTS.map((e) => e.value));

export function ResonanceDiscover() {
  const [experiment, setExperiment] = usePreset<Experiment>('versuch', 'free', EXPERIMENT_CODEC);
  const freeRef = useRef<HTMLDivElement>(null);
  const resRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const [shown, hidden] = experiment === 'free' ? [freeRef, resRef] : [resRef, freeRef];
    if (!hidden.current?.contains(document.activeElement)) return;
    shown.current?.querySelector<HTMLElement>('[data-experiment-select] [aria-checked="true"]')?.focus();
  }, [experiment]);
  const selector = (
    <div data-experiment-select>
      <SegmentedControl
        size="small"
        label="Versuch wählen"
        options={EXPERIMENTS}
        value={experiment}
        onChange={setExperiment}
      />
    </div>
  );
  return (
    <>
      <div ref={freeRef} hidden={experiment !== 'free'}>
        <FreeOscillation selector={selector} active={experiment === 'free'} />
      </div>
      <div ref={resRef} hidden={experiment !== 'resonance'}>
        <ResonanceCurve selector={selector} />
      </div>
    </>
  );
}
