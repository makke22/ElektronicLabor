/** Entdecken, Schwingkreis: Versuch „Freie Schwingung“ oder „Resonanz“ (Reihe/Parallel). */
import { useState } from 'react';
import { SegmentedControl } from '../../ui/components/SegmentedControl';
import { FreeOscillation } from './FreeOscillation';
import { ResonanceCurve } from './ResonanceCurve';

type Experiment = 'free' | 'resonance';
const EXPERIMENTS: { value: Experiment; label: string }[] = [
  { value: 'free', label: 'Freie Schwingung' },
  { value: 'resonance', label: 'Resonanz' },
];

export function ResonanceDiscover() {
  const [experiment, setExperiment] = useState<Experiment>('free');
  const selector = (
    <SegmentedControl
      size="small"
      label="Versuch wählen"
      options={EXPERIMENTS}
      value={experiment}
      onChange={setExperiment}
    />
  );
  return experiment === 'free' ? (
    <FreeOscillation selector={selector} />
  ) : (
    <ResonanceCurve selector={selector} />
  );
}
