import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ohm } from '../../content';
import { ExerciseView } from './ExerciseView';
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
