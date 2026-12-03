/** Zerlegt Inhaltstexte mit `$…$` (KaTeX) und `**…**` (fett) in Teile, siehe `types.ts`. */

export type InlineToken =
  { type: 'text'; text: string } | { type: 'bold'; text: string } | { type: 'math'; tex: string };

/**
 * parseInline('Es gilt $U = R \\cdot I$, **immer**.') →
 * [text 'Es gilt ', math 'U = R \\cdot I', text ', ', bold 'immer', text '.']
 * Fett darf keine Formel enthalten. Ein nicht geschlossenes `$` oder `**` bleibt normaler Text.
 */
export function parseInline(input: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  const re = /\$([^$]+)\$|\*\*([^*]+)\*\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(input)) !== null) {
    if (m.index > last) tokens.push({ type: 'text', text: input.slice(last, m.index) });
    if (m[1] !== undefined) tokens.push({ type: 'math', tex: m[1] });
    else tokens.push({ type: 'bold', text: m[2] ?? '' });
    last = m.index + m[0].length;
  }
  if (last < input.length) tokens.push({ type: 'text', text: input.slice(last) });
  return tokens;
}

/** Text ohne Auszeichnung (Formeln bleiben als TeX stehen), z. B. für Wortzählung */
export function stripInline(input: string): string {
  return parseInline(input)
    .map((t) => (t.type === 'math' ? t.tex : t.text))
    .join('');
}
