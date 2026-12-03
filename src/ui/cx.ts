/** Verbindet Klassennamen und überspringt leere Werte. */
export function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}
