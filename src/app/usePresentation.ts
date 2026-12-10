import { useState } from 'react';
import { useSettings } from '../store/settings';
import { enterFullscreen, exitFullscreen, isFullscreenSupported } from './fullscreen';

/**
 * Präsentationsmodus ein/aus: große Schrift, Seitenleiste eingeklappt und Vollbild.
 * `toggle` muss direkt aus einem Klick kommen (Safari verlangt für Vollbild eine Benutzeraktion).
 */
export function usePresentation() {
  const presentation = useSettings((s) => s.presentation);
  const setPresentation = useSettings((s) => s.setPresentation);
  const [fullscreenFailed, setFullscreenFailed] = useState(false);

  const toggle = (on: boolean) => {
    setPresentation(on);
    setFullscreenFailed(false);
    if (on) {
      if (isFullscreenSupported()) void enterFullscreen().then((ok) => setFullscreenFailed(!ok));
      else setFullscreenFailed(true);
    } else {
      void exitFullscreen();
    }
  };

  return { presentation, toggle, fullscreenFailed };
}
