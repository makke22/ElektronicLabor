import { useState } from 'react';
import { randomKofferCaps } from './acExperiment';
import { randomSupercaps } from './experiment';
import { SupercapAcDiscover } from './SupercapAcDiscover';
import { SupercapDiscover } from './SupercapDiscover';
import { FIGURES, isAc, type Figure } from './figures';
import { choiceCodec, flagCodec, usePreset } from '../shared/presets';

/** teilbar (Lehrermodus): Aufbau und Rechenmodell */
const FIGURE_CODEC = choiceCodec(Object.keys(FIGURES) as Figure[]);

/**
 * Entdecken: alle Versuche des Arbeitsblatts. Gleich- und Wechselstrom sind getrennte Ansichten;
 * Rechenmodell und die Ladewerte aus Stufe 1 bleiben beim Wechsel erhalten.
 */
export function SupercapExperiments() {
  const [fig, setFig] = usePreset<Figure>('abb', 'charge', FIGURE_CODEC);
  const [realistic, setRealistic] = usePreset('real', false, flagCodec);
  const [stage1, setStage1] = useState<readonly (number | null)[]>([]);
  // Toleranzwerte im Realmodus: fest je Bauteil, auch beim Wechsel der Ansicht
  const [kofferCaps] = useState(randomKofferCaps);
  const [supercaps, setSupercaps] = useState(randomSupercaps);
  /** nach einem Wechsel zwischen den Ansichten die Auswahl „Aufbau“ wieder fokussieren */
  const [switched, setSwitched] = useState(false);

  const select = (next: Figure) => {
    setSwitched(isAc(next) !== isAc(fig));
    setFig(next);
  };

  if (isAc(fig)) {
    return (
      <SupercapAcDiscover
        key="ac"
        fig={fig}
        realistic={realistic}
        onRealisticChange={setRealistic}
        onSelect={select}
        focusSetup={switched}
        cReal={kofferCaps}
      />
    );
  }
  return (
    <SupercapDiscover
      key="dc"
      initialSetup={fig}
      initialRealistic={realistic}
      onRealisticChange={setRealistic}
      onSelectAc={select}
      onSetupChange={setFig}
      stage1={stage1}
      onStage1Change={setStage1}
      initialCReal={supercaps}
      onCRealChange={setSupercaps}
      focusSetup={switched}
    />
  );
}
