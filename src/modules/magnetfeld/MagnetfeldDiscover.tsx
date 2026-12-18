/**
 * Entdecken, Magnetfeld & Induktion: drei Versuche passend zum Lernpfad Magnetismus und zum hps-Koffer.
 * Alle Versuche bleiben eingehängt (Einstellungen bleiben beim Wechsel erhalten), wie beim Schwingkreis.
 */
import { useEffect, useRef } from 'react';
import { magnetfeld } from '../../content';
import { SegmentedControl } from '../../ui/components/SegmentedControl';
import { DiscoverTasks } from '../shared/DiscoverTasks';
import { choiceCodec, usePreset } from '../shared/presets';
import { Elektromagnet } from './Elektromagnet';
import { Induktion } from './Induktion';
import { LeiterImFeld } from './LeiterImFeld';

type Experiment = 'elektromagnet' | 'leiter' | 'induktion';
const EXPERIMENTS: { value: Experiment; label: string; ariaLabel?: string }[] = [
  { value: 'elektromagnet', label: 'Magnet', ariaLabel: 'Elektromagnet' },
  { value: 'leiter', label: 'Leiter', ariaLabel: 'Leiter im Magnetfeld' },
  { value: 'induktion', label: 'Induktion' },
];
const EXPERIMENT_CODEC = choiceCodec(EXPERIMENTS.map((e) => e.value));

export function MagnetfeldDiscover() {
  const [experiment, setExperiment] = usePreset<Experiment>('versuch', 'elektromagnet', EXPERIMENT_CODEC);
  const rootRef = useRef<HTMLDivElement>(null);

  // Lag der Fokus in einem nun ausgeblendeten Versuch, wandert er auf die Auswahl im sichtbaren
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const shown = root.querySelector<HTMLElement>(`[data-experiment="${experiment}"]`);
    const active = document.activeElement;
    if (!active || !root.contains(active) || shown?.contains(active)) return;
    if (!active.closest('[data-experiment]')) return;
    shown?.querySelector<HTMLElement>('[data-experiment-select] [aria-checked="true"]')?.focus();
  }, [experiment]);

  const selector = (
    <div data-experiment-select>
      <SegmentedControl
        size="small"
        label="Versuch wählen"
        options={EXPERIMENTS}
        value={experiment}
        wrap
        onChange={setExperiment}
      />
    </div>
  );
  return (
    <div ref={rootRef}>
      <div data-experiment="elektromagnet" hidden={experiment !== 'elektromagnet'}>
        <Elektromagnet selector={selector} />
      </div>
      <div data-experiment="leiter" hidden={experiment !== 'leiter'}>
        <LeiterImFeld selector={selector} />
      </div>
      <div data-experiment="induktion" hidden={experiment !== 'induktion'}>
        <Induktion selector={selector} />
      </div>
      <DiscoverTasks tasks={magnetfeld.discover} />
    </div>
  );
}
