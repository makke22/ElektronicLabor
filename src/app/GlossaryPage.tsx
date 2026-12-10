import { useDeferredValue, useEffect, useId, useMemo, useState } from 'react';
import { glossary } from '../content';
import { filterGlossary, type GlossaryLang as Lang } from './glossaryFilter';
import { RichText } from '../modules/shared/RichText';
import { texToSpeech } from '../modules/shared/speech';
import { Formula } from '../ui/components/Formula';
import { SegmentedControl } from '../ui/components/SegmentedControl';
import { Toolbar } from './Toolbar';
import { useDocumentTitle } from './useDocumentTitle';
import styles from './GlossaryPage.module.css';

const LANGS: { value: Lang; label: string }[] = [
  { value: 'de', label: 'Deutsch' },
  { value: 'it', label: 'Italiano' },
];

/** Glossar Deutsch ↔ Italienisch mit Formelzeichen, Einheit und kurzer Erklärung. */
export function GlossaryPage() {
  useDocumentTitle('Glossar');
  const id = useId();
  const [query, setQuery] = useState('');
  const [lang, setLang] = useState<Lang>('de');
  const q = useDeferredValue(query);
  const { count, groups } = useMemo(() => filterGlossary(glossary, q, lang), [q, lang]);
  const other: Lang = lang === 'de' ? 'it' : 'de';

  // Anzahl erst ansagen, wenn das Tippen kurz ruht (nicht bei jedem Buchstaben)
  const countText =
    count === 0
      ? 'Kein Begriff gefunden. Probier ein kürzeres Wort.'
      : `${count} ${count === 1 ? 'Begriff' : 'Begriffe'}`;
  const [announced, setAnnounced] = useState(countText);
  useEffect(() => {
    const t = window.setTimeout(() => setAnnounced(countText), 700);
    return () => window.clearTimeout(t);
  }, [countText]);

  return (
    <>
      <Toolbar title="Glossar" />
      <div className={styles.page}>
        <p className={styles.intro}>
          Alle Fachbegriffe auf Deutsch und Italienisch, mit Formelzeichen und Einheit. Du kannst in beiden
          Sprachen suchen.
        </p>
        <div className={styles.controls} role="search">
          <div className={styles.searchField}>
            <label htmlFor={`${id}-q`} className={styles.label}>
              Begriff suchen
            </label>
            <input
              id={`${id}-q`}
              type="search"
              className={styles.search}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="z. B. Spannung oder tensione"
              autoComplete="off"
              spellCheck={false}
            />
          </div>
          <SegmentedControl label="Sortieren nach" options={LANGS} value={lang} onChange={setLang} />
        </div>
        {/* nur die Anzahl ansagen, nicht die ganze Liste */}
        <p className={styles.count} aria-hidden="true">
          {countText}
        </p>
        <p role="status" className="visually-hidden">
          {announced}
        </p>
        {groups.map((g) => (
          <section key={g.letter} aria-labelledby={`${id}-${g.letter}`} className={styles.group}>
            <h2 id={`${id}-${g.letter}`} className={styles.letter}>
              {g.letter}
            </h2>
            <ul className={styles.list}>
              {g.entries.map((e) => (
                <li key={e.id} className={styles.entry}>
                  <h3 className={styles.term} lang={lang}>
                    {e[lang]}
                  </h3>
                  <p className={styles.translation} lang={other}>
                    {e[other]}
                  </p>
                  {(e.symbol !== undefined || e.unit !== undefined) && (
                    <p className={styles.meta}>
                      {e.symbol !== undefined && (
                        <span>
                          Formelzeichen <Formula tex={e.symbol} label={texToSpeech(e.symbol)} />
                        </span>
                      )}
                      {e.unit !== undefined && <span>Einheit {e.unit}</span>}
                    </p>
                  )}
                  <p className={styles.note}>
                    <RichText text={e.note} />
                  </p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
