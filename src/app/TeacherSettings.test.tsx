import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useSettings } from '../store/settings';
import { hashTeacherCode, isTeacherUnlocked } from '../store/teacher';
import { TeacherSettings } from './TeacherSettings';

// Prüfwert von »geheim42«, mit node:crypto pbkdf2Sync berechnet (so wie vite.config.ts beim Build)
const HASH = 'dee3d1b2831ebd920ccfd829d1230161fbedc1a15b8cacc2d665b546554d3ee8';

afterEach(() => useSettings.setState({ teacher: false, teacherKey: '' }));

describe('Lehrercode', () => {
  it('App und Build rechnen denselben Prüfwert; Groß-/Kleinschreibung und Rand egal', async () => {
    expect(await hashTeacherCode('  Geheim42 ')).toBe(HASH);
    expect(await hashTeacherCode('geheim43')).not.toBe(HASH);
  });

  it('ohne eingerichteten Code immer freigeschaltet, sonst nur mit passendem Prüfwert', () => {
    expect(isTeacherUnlocked('', '')).toBe(true);
    expect(isTeacherUnlocked('', HASH)).toBe(false);
    expect(isTeacherUnlocked(HASH, HASH)).toBe(true);
    expect(isTeacherUnlocked('abc', HASH)).toBe(false);
  });
});

describe('TeacherSettings', () => {
  const sw = () => screen.getByRole('switch', { name: /Lehrermodus/ });

  it('ohne Code: Schalter wie bisher, kein Abmelden', () => {
    render(<TeacherSettings hash="" />);
    fireEvent.click(sw());
    expect(useSettings.getState().teacher).toBe(true);
    expect(screen.queryByRole('button', { name: /abmelden/ })).toBeNull();
  });

  it('mit Code: falscher Code bleibt gesperrt, richtiger schaltet frei, Abmelden sperrt wieder', async () => {
    render(<TeacherSettings hash={HASH} />);
    fireEvent.click(sw());
    expect(useSettings.getState().teacher).toBe(false);
    const input = screen.getByLabelText('Lehrercode');
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute('type', 'password');

    fireEvent.change(input, { target: { value: 'falsch' } });
    fireEvent.click(screen.getByRole('button', { name: 'Freischalten' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Der Code stimmt nicht.'));
    expect(useSettings.getState().teacher).toBe(false);

    fireEvent.change(screen.getByLabelText('Lehrercode'), { target: { value: 'Geheim42' } });
    fireEvent.click(screen.getByRole('button', { name: 'Freischalten' }));
    await waitFor(() => expect(useSettings.getState().teacher).toBe(true));
    expect(useSettings.getState().teacherKey).toBe(HASH);
    expect(screen.getByRole('status')).toHaveTextContent('freigeschaltet');
    expect(sw()).toHaveAttribute('aria-checked', 'true');

    // aus und wieder an: kein Code mehr nötig
    fireEvent.click(sw());
    fireEvent.click(sw());
    expect(useSettings.getState().teacher).toBe(true);
    expect(screen.queryByLabelText('Lehrercode')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Lehrermodus auf diesem Gerät abmelden' }));
    expect(useSettings.getState()).toMatchObject({ teacher: false, teacherKey: '' });
    fireEvent.click(sw());
    expect(screen.getByLabelText('Lehrercode')).toBeInTheDocument();
  });

  it('fremder Prüfwert (z. B. von einem früheren Code) zählt nicht', () => {
    useSettings.setState({ teacher: true, teacherKey: 'alt' });
    render(<TeacherSettings hash={HASH} />);
    expect(sw()).toHaveAttribute('aria-checked', 'false');
  });

  it('nach fünf falschen Versuchen Pause', async () => {
    render(<TeacherSettings hash={HASH} />);
    fireEvent.click(sw());
    for (let i = 0; i < 5; i++) {
      fireEvent.change(screen.getByLabelText('Lehrercode'), { target: { value: `x${i}` } });
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Freischalten' }));
      });
      await waitFor(() => expect(screen.getByRole('button', { name: 'Freischalten' })).toBeInTheDocument());
    }
    expect(screen.getByRole('status')).toHaveTextContent('Zu viele Versuche');
    fireEvent.change(screen.getByLabelText('Lehrercode'), { target: { value: 'Geheim42' } });
    fireEvent.click(screen.getByRole('button', { name: 'Freischalten' }));
    expect(useSettings.getState().teacher).toBe(false);
  });

  it('Abbrechen schließt die Eingabe', () => {
    render(<TeacherSettings hash={HASH} />);
    fireEvent.click(sw());
    fireEvent.click(screen.getByRole('button', { name: 'Abbrechen' }));
    expect(screen.queryByLabelText('Lehrercode')).toBeNull();
  });
});
