import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeUPlot, installBrowserStubs, resetInstances } from '../../charts/test/uplotMock';
import { forceDown } from './direction';
import { MagnetfeldDiscover } from './MagnetfeldDiscover';

vi.mock('uplot', () => ({ default: FakeUPlot }));

beforeEach(() => {
  resetInstances();
  installBrowserStubs();
});

const visible = () => document.querySelector<HTMLElement>('[data-experiment]:not([hidden])')!;
const inVisible = (role: string, name: RegExp | string) =>
  screen.getAllByRole(role, { name }).find((e) => visible().contains(e))!;
const sizes = () => screen.getByRole('list', { name: 'Magnetische Größen' });
const setSlider = (name: string, v: number) =>
  fireEvent.change(inVisible('slider', name), { target: { value: String(v) } });

describe('Magnetfeld & Induktion – Entdecken', () => {
  it('Kraftrichtung: Strom in das Blatt, Feld nach rechts → nach unten; jede Umpolung dreht sie um', () => {
    expect(forceDown(5, false)).toBe(true);
    expect(forceDown(-5, false)).toBe(false);
    expect(forceDown(5, true)).toBe(false);
    expect(forceDown(-5, true)).toBe(true);
  });

  it('Elektromagnet: gleiche Durchflutung ergibt gleiches B (Labor A, Messung 2 und 3)', () => {
    render(<MagnetfeldDiscover />);
    fireEvent.click(inVisible('radio', '300'));
    setSlider('Strom I', 0.15);
    expect(sizes()).toHaveTextContent(/Θ = 45\sA/);
    const b1 = /B = ([\d,]+\s\S+)/.exec(sizes().textContent!)![1];
    fireEvent.click(inVisible('radio', '900'));
    setSlider('Strom I', 0.05);
    expect(sizes()).toHaveTextContent(/Θ = 45\sA/);
    expect(/B = ([\d,]+\s\S+)/.exec(sizes().textContent!)![1]).toBe(b1);
  });

  it('Elektromagnet: Papier im Luftspalt senkt die Haltekraft (Labor B1)', () => {
    render(<MagnetfeldDiscover />);
    fireEvent.click(inVisible('radio', 'geschlossen, U- und I-Teil'));
    expect(sizes()).toHaveTextContent(/F = 31\d\sN/);
    fireEvent.click(inVisible('radio', '1 Blatt Papier'));
    expect(sizes()).toHaveTextContent(/F = 3\d(,\d)?\sN/);
  });

  it('Leiter im Magnetfeld: F = B · I · l = 0,2 T · 5 A · 10 cm = 0,1 N nach unten', () => {
    render(<MagnetfeldDiscover />);
    fireEvent.click(inVisible('radio', 'Leiter im Magnetfeld'));
    const list = screen.getByRole('list', { name: 'Kraft auf den Leiter' });
    expect(list).toHaveTextContent(/F = 100\smN/);
    expect(list).toHaveTextContent(/nach unten/);
    fireEvent.click(inVisible('switch', /Feld umpolen/));
    expect(list).toHaveTextContent(/nach oben/);
  });

  it('Induktion: Magnet ruht → keine Spannung; Faraday: Spitze ≈ 5,9 V mit Kern, 0,3 V ohne', () => {
    render(<MagnetfeldDiscover />);
    fireEvent.click(inVisible('radio', 'Induktion'));
    fireEvent.click(inVisible('radio', 'ruht'));
    expect(screen.getByRole('list', { name: 'Induzierte Spannung' })).toHaveTextContent(/û = 0\sV/);
    fireEvent.click(inVisible('radio', 'Faraday (Schalten)'));
    const sec = () => screen.getByRole('list', { name: 'Sekundärspannung' });
    expect(sec()).toHaveTextContent(/û₂ = 5,9\d?\sV/);
    fireEvent.click(inVisible('radio', 'ohne Kern'));
    expect(sec()).toHaveTextContent(/û₂ = 300\smV/);
  });
});
