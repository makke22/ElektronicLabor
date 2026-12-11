import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useSettings } from '../../store/settings';
import { ohm } from '../../content';
import { ExerciseView } from './ExerciseView';
import { decodeTaskToken, encodeTaskToken } from './taskToken';
import { ModuleParamsContext, type ModuleParams } from './moduleParams';

const SEED = 123;
const template = ohm.exercises.find((t) => t.id === 'ohm-strom')!;
const exercise = template.generate(SEED);
const expected = exercise.gaps[0]!.expected; // in A

function renderView(params: ModuleParams = { t: 'ohm-strom', seed: String(SEED) }, setParams = vi.fn()) {
  render(
    <ModuleParamsContext.Provider value={{ params, setParams }}>
      <ExerciseView templates={ohm.exercises} moduleId="ohm" />
    </ModuleParamsContext.Provider>,
  );
  return setParams;
}

function answer(text: string) {
  const input = screen.getByRole('textbox');
  fireEvent.change(input, { target: { value: text } });
  fireEvent.click(screen.getByRole('button', { name: 'Prüfen' }));
  return input;
}

describe('ExerciseView', () => {
  it('zeigt die Aufgabe aus Vorlage und Seed der URL', () => {
    renderView();
    expect(screen.getByRole('heading', { level: 2, name: 'Strom berechnen' })).toBeInTheDocument();
    expect(screen.getByText(/Aufgabe 123/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Strom berechnen' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('group', { name: 'Schaltplan zur Aufgabe' })).toBeInTheDocument();
  });

  it('meldet eine richtige Antwort als „richtig“ und zeigt den Lösungsweg', () => {
    renderView();
    expect(screen.queryByRole('region', { name: 'Lösungsweg' })).toBeNull();
    const input = answer(`${expected} A`);
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(input).toHaveAccessibleDescription(/Richtig/);
    expect(screen.getByRole('status')).toHaveTextContent('Richtig!');
    expect(screen.getByRole('region', { name: 'Lösungsweg' })).toBeVisible();
  });

  it('akzeptiert ±2 % und meldet größere Abweichungen nicht als richtig', () => {
    renderView();
    expect(answer(`${expected * 1.019} A`)).toHaveAccessibleDescription(/Richtig/);
    const input = answer(`${expected * 1.05} A`);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).not.toHaveAccessibleDescription(/Richtig/);
  });

  it('gibt bei falschem Präfix einen Hinweis', () => {
    renderView();
    const input = answer(`${expected * 1000} A`);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription(/^Hinweis:.*Präfix/);
    expect(screen.getByRole('status')).toHaveTextContent('0 von 1 Wert richtig');
  });

  it('zeigt Tipps gestuft und die Lösung auf Wunsch', () => {
    renderView();
    fireEvent.click(screen.getByRole('button', { name: 'Tipp anzeigen' }));
    const tips = screen.getByRole('list', { name: 'Tipps' });
    expect(within(tips).getAllByRole('listitem')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Tipp 2 anzeigen' }));
    expect(within(tips).getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Alle Tipps angezeigt' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Lösung zeigen' }));
    expect(screen.getByRole('region', { name: 'Lösungsweg' })).toBeVisible();
  });

  it('schreibt fehlende Parameter und neue Werte in die URL', () => {
    const setParams = renderView({});
    expect(setParams).toHaveBeenCalledWith({ t: 'ohm-strom', seed: expect.stringMatching(/^\d+$/) });
    setParams.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Widerstand bestimmen' }));
    expect(setParams).toHaveBeenCalledWith({ t: 'ohm-widerstand', seed: expect.stringMatching(/^\d+$/) });
    expect(screen.getByRole('heading', { level: 2, name: 'Widerstand bestimmen' })).toBeInTheDocument();
  });
});

describe('ExerciseView – Lehrermodus und gesperrter Lösungsweg', () => {
  afterEach(() => useSettings.setState({ teacher: false }));

  it('Link mit loesung=aus: kein Lösungs-Knopf, Lösungsweg erst nach richtiger Antwort', () => {
    renderView({ t: 'ohm-strom', seed: String(SEED), loesung: 'aus' });
    expect(screen.queryByRole('button', { name: 'Lösung zeigen' })).toBeNull();
    expect(screen.getByText(/sobald alles richtig ist/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Tipp/ })).toBeEnabled();
    answer(`${expected} A`);
    expect(screen.getByRole('region', { name: 'Lösungsweg' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Lösung ausblenden' })).toBeInTheDocument();
  });

  it('gesperrter Link gilt auch im Lehrermodus; die Lehrkraft kann die Sperre aufheben und teilen', () => {
    useSettings.setState({ teacher: true });
    const setParams = renderView({ t: 'ohm-strom', seed: String(SEED), loesung: 'aus' });
    expect(screen.queryByRole('button', { name: 'Lösung zeigen' })).toBeNull();
    expect(screen.getByText(/So sieht es die Klasse/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Sperre aufheben' }));
    expect(setParams).toHaveBeenCalledWith({ t: 'ohm-strom', seed: '123', loesung: undefined, a: undefined });
    fireEvent.click(screen.getByRole('button', { name: 'Teilen' }));
    const link = screen.getByRole<HTMLInputElement>('textbox', { name: 'Link' });
    expect(link.value).toMatch(/\?a=[A-Za-z0-9_-]+$/);
    expect(
      screen.getByRole('img', { name: /QR-Code zur Aufgabe Strom berechnen, Aufgabe 123/ }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('switch', { name: /Lösungsweg sperren/ }));
    expect(link.value).toMatch(/\?t=ohm-strom&seed=123$/);
  });

  it('verpackter Link (?a=…): gleiche Aufgabe, gesperrt; „Neue Werte“ bleibt gesperrt', () => {
    const a = encodeTaskToken({ t: 'ohm-widerstand', seed: 77, lock: true });
    const setParams = renderView({ a });
    expect(screen.getByRole('heading', { level: 2, name: 'Widerstand bestimmen' })).toBeInTheDocument();
    expect(screen.getByText(/Aufgabe 77/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Lösung zeigen' })).toBeNull();
    // URL bleibt verpackt (keine lesbaren t/seed nachgetragen)
    expect(setParams).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Neue Werte' }));
    const next = setParams.mock.calls[0]![0] as Record<string, string | undefined>;
    expect(next.t).toBeUndefined();
    expect(decodeTaskToken(next.a!)).toMatchObject({ t: 'ohm-widerstand', lock: true });
  });

  it('veränderter Link: Hinweis und gesperrter Lösungsweg (Sperre nicht durch Ändern umgehbar)', () => {
    const a = encodeTaskToken({ t: 'ohm-strom', seed: 77, lock: true });
    const setParams = renderView({ a: `${a.slice(0, -2)}xy` });
    expect(screen.getByText('Link unvollständig')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Lösung zeigen' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Neue Werte' }));
    const calls = setParams.mock.calls.map((c) => c[0] as Record<string, string | undefined>);
    const next = calls.find((c) => c.a !== undefined);
    expect(decodeTaskToken(next!.a!)).toMatchObject({ lock: true });
  });

  it('nach „Sperre aufheben“: Fokus auf „Lösung zeigen“, Ansage', () => {
    useSettings.setState({ teacher: true });
    const view = (params: ModuleParams) => (
      <ModuleParamsContext.Provider value={{ params, setParams: () => {} }}>
        <ExerciseView templates={ohm.exercises} moduleId="ohm" />
      </ModuleParamsContext.Provider>
    );
    const { rerender } = render(view({ t: 'ohm-strom', seed: String(SEED), loesung: 'aus' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sperre aufheben' }));
    rerender(view({ t: 'ohm-strom', seed: String(SEED) }));
    expect(screen.getByRole('button', { name: 'Lösung zeigen' })).toHaveFocus();
    expect(screen.getByRole('status')).toHaveTextContent('Sperre aufgehoben.');
  });

  it('ohne Lehrermodus kein Teilen-Knopf', () => {
    renderView();
    expect(screen.queryByRole('button', { name: 'Teilen' })).toBeNull();
  });
});
