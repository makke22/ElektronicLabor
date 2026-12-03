import { Fragment, useMemo } from 'react';
import { parseInline } from '../../content';
import { Formula } from '../../ui/components/Formula';
import { texToSpeech } from './speech';
import styles from './RichText.module.css';

/** Inhaltstext mit `$…$` (KaTeX) und `**…**` (fett), siehe src/content/types.ts */
export function RichText({ text }: { text: string }) {
  const tokens = useMemo(() => parseInline(text), [text]);
  return (
    <>
      {tokens.map((t, i) => {
        if (t.type === 'text') return <Fragment key={i}>{t.text}</Fragment>;
        if (t.type === 'bold') return <strong key={i}>{t.text}</strong>;
        return <Formula key={i} tex={t.tex} label={texToSpeech(t.tex)} className={styles.math} />;
      })}
    </>
  );
}
