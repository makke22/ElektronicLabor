import type { GlossaryEntry } from '../content';

export type GlossaryLang = 'de' | 'it';

/** Suchschlüssel ohne Groß-/Kleinschreibung und Akzente: „Außenleiter“ findet man mit „aussen“ und „außen“ */
const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/ß/g, 'ss');

/** Anfangsbuchstabe für die Gruppen (Ä unter A, È unter E) */
const initial = (s: string) => (fold(s).match(/[a-z]/)?.[0] ?? '#').toUpperCase();

export function filterGlossary(entries: readonly GlossaryEntry[], query: string, lang: GlossaryLang) {
  const q = fold(query.trim());
  const hits =
    q === '' ? [...entries] : entries.filter((e) => fold(e.de).includes(q) || fold(e.it).includes(q));
  const collator = new Intl.Collator(lang === 'de' ? 'de' : 'it', { sensitivity: 'base' });
  hits.sort((a, b) => collator.compare(a[lang], b[lang]));
  const groups: { letter: string; entries: GlossaryEntry[] }[] = [];
  for (const e of hits) {
    const letter = initial(e[lang]);
    const last = groups[groups.length - 1];
    if (last?.letter === letter) last.entries.push(e);
    else groups.push({ letter, entries: [e] });
  }
  return { count: hits.length, groups };
}
