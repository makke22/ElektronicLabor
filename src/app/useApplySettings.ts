import { useEffect } from 'react';
import { useSettings } from '../store/settings';
import { isFullscreen } from './fullscreen';

/** Überträgt die Einstellungen als data-Attribute auf <html> (siehe tokens.css). */
export function useApplySettings() {
  const appearance = useSettings((s) => s.appearance);
  const saver = useSettings((s) => s.saver);
  const presentation = useSettings((s) => s.presentation);
  const reduceMotion = useSettings((s) => s.reduceMotion);

  useEffect(() => {
    const root = document.documentElement;
    if (appearance === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', appearance);
    root.toggleAttribute('data-saver', saver);
    root.toggleAttribute('data-presentation', presentation);
    root.toggleAttribute('data-reduce-motion', reduceMotion);
  }, [appearance, saver, presentation, reduceMotion]);

  // Vollbild mit Esc (oder über den Browser) verlassen: Präsentationsmodus mit beenden,
  // sonst bliebe der Knopf „gedrückt“, obwohl kein Vollbild mehr da ist.
  useEffect(() => {
    let wasFullscreen = isFullscreen();
    const onChange = () => {
      const now = isFullscreen();
      if (wasFullscreen && !now) useSettings.getState().setPresentation(false);
      wasFullscreen = now;
    };
    document.addEventListener('fullscreenchange', onChange);
    document.addEventListener('webkitfullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      document.removeEventListener('webkitfullscreenchange', onChange);
    };
  }, []);
}
