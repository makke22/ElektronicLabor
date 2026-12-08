import { useEffect, useRef, useState } from 'react';
import { Slider, type SliderProps } from '../../ui/components/Slider';

/** so lange nach der letzten Änderung warten, bevor der Wert an den Versuch geht */
export const SETTLE_MS = 200;

type Props = Omit<SliderProps, 'onChange'> & {
  /** neuer Wert, sobald der Regler kurz stillsteht, losgelassen wird oder den Fokus verliert */
  onCommit: (value: number) => void;
};

/**
 * Regler, der seinen Wert sofort zeigt, ihn aber erst beim Stillstand weitergibt. Grund: Jede Änderung
 * rechnet im Versuch 4 h Simulationszeit neu und zeichnet die ganze Seite; beim Ziehen nur der Regler.
 */
export function SettlingSlider({ value, onCommit, ...rest }: Props) {
  const [local, setLocal] = useState(value);
  const [outer, setOuter] = useState(value);
  // Wert von außen geändert (z. B. Aufbau gewechselt): übernehmen
  if (value !== outer) {
    setOuter(value);
    setLocal(value);
  }
  const timer = useRef<number | undefined>(undefined);
  const pendingValue = useRef<number | null>(null);
  const commitRef = useRef(onCommit);
  useEffect(() => {
    commitRef.current = onCommit;
  });
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const flush = () => {
    window.clearTimeout(timer.current);
    const v = pendingValue.current;
    pendingValue.current = null;
    if (v !== null) commitRef.current(v);
  };

  return (
    <div onPointerUpCapture={flush} onBlurCapture={flush}>
      <Slider
        {...rest}
        value={local}
        onChange={(v) => {
          setLocal(v);
          pendingValue.current = v;
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(flush, SETTLE_MS);
        }}
      />
    </div>
  );
}
