import { useEffect } from 'react';
import { useSettings } from '../store/settings';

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
}
