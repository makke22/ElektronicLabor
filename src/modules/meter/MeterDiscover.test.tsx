import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MeterDiscover } from './MeterDiscover';
import { snapTo } from './probes';

const display = () => screen.getByRole('img', { name: /^Multimeter:/ });
const group = (name: string) => screen.getByRole('radiogroup', { name });
const choose = (groupName: string, option: string | RegExp) =>
  fireEvent.click(within(group(groupName)).getByRole('radio', { name: option }));
const red = (p: string) => choose('Rote Messspitze (+) an', p);
const black = (p: string) => choose('Schwarze Messspitze (COM) an', p);
const status = () => screen.getAllByRole('status')[0]!;

describe('Multimeter – Entdecken', () => {
  it('startet mit V⎓ im 20-V-Bereich und freien Messspitzen', () => {
    render(<MeterDiscover />);
    expect(within(group('Drehschalter')).getByRole('radio', { name: /^V,/ })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(screen.getByText('Messspitzen anlegen')).toBeInTheDocument();
    expect(screen.getByText('0 von 4 Aufträgen erledigt.')).toBeInTheDocument();
  });

  it('Spannung an R₁: Anzeige, Ansage und erfüllter Auftrag', () => {
    render(<MeterDiscover />);
    red('A');
    black('B');
    expect(display()).toHaveAccessibleName('Multimeter: 2,81 Volt');
    expect(status()).toHaveTextContent('Schwarze Messspitze an B. Anzeige: 2,81 Volt.');
    expect(status()).toHaveTextContent('Auftrag erfüllt: Spannung an R₁ gemessen');
    expect(screen.getByText('1 von 4 Aufträgen erledigt.')).toBeInTheDocument();
    expect(screen.getByText('Gute Messung')).toBeInTheDocument();
  });

  it('vertauschte Messspitzen zeigen ein Minus und den passenden Hinweis', () => {
    render(<MeterDiscover />);
    red('B');
    black('A');
    expect(display()).toHaveAccessibleName('Multimeter: -2,81 Volt');
    expect(screen.getByText('Minus vor dem Wert')).toBeInTheDocument();
  });

  it('zu kleiner Bereich zeigt OL', () => {
    render(<MeterDiscover />);
    red('A');
    black('D');
    choose('Messbereich', /^2\sV$/);
    expect(display()).toHaveAccessibleName('Multimeter: Überlauf, O L');
    expect(screen.getByText('OL: Bereich zu klein')).toBeInTheDocument();
  });

  it('Amperemeter parallel zur Quelle: Sicherung brennt durch und bleibt es, bis man sie ersetzt', () => {
    render(<MeterDiscover />);
    choose('Drehschalter', /^mA,/);
    red('A');
    black('D');
    expect(screen.getByText('Sicherung durchgebrannt')).toBeInTheDocument();
    expect(status()).toHaveTextContent('Achtung: Die Sicherung im Multimeter ist durchgebrannt');
    // Messspitzen weg: die Sicherung bleibt kaputt
    red('frei');
    expect(screen.getByText('Sicherung durchgebrannt')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Sicherung ersetzen' }));
    expect(screen.queryByText('Sicherung durchgebrannt')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Sicherung ersetzen' })).not.toBeInTheDocument();
  });

  it('Strom in Reihe: Brücke ziehen, Amperemeter in die Lücke', () => {
    render(<MeterDiscover />);
    choose('Drehschalter', /^mA,/);
    fireEvent.click(screen.getByRole('switch', { name: /Drahtbrücke gesteckt/ }));
    red('B');
    black('C');
    choose('Messbereich', /^20\smA$/);
    expect(display()).toHaveAccessibleName(/^Multimeter: 2,\d\d Milliampere$/);
    expect(screen.getByText(/Strom gemessen: Das Amperemeter liegt in Reihe/)).toBeInTheDocument();
  });

  it('Ohmmeter: Err unter Spannung, Wert bei offenem Schalter', () => {
    render(<MeterDiscover />);
    choose('Drehschalter', /^Ω,/);
    red('C');
    black('D');
    expect(display()).toHaveAccessibleName(/^Multimeter: E r r/);
    expect(screen.getByText('Err: unter Spannung')).toBeInTheDocument();
    choose('Messbereich', /^20\skΩ$/);
    fireEvent.click(screen.getByRole('switch', { name: /Schalter S₁/ }));
    expect(display()).toHaveAccessibleName('Multimeter: 2,20 Kiloohm');
    expect(screen.getAllByText(/R₂ gemessen – spannungsfrei/).length).toBeGreaterThan(0);
  });

  it('ausgeschaltet: leere Anzeige und Hinweis', () => {
    render(<MeterDiscover />);
    choose('Drehschalter', 'Aus');
    expect(display()).toHaveAccessibleName('Multimeter: ausgeschaltet');
    expect(screen.getByText('Gerät aus')).toBeInTheDocument();
    expect(screen.queryByRole('radiogroup', { name: 'Messbereich' })).not.toBeInTheDocument();
  });
});

describe('Messspitzen fangen', () => {
  it('rastet am nächsten Messpunkt ein, weit daneben nicht', () => {
    expect(snapTo({ x: 260, y: 70 })).toBe('A');
    expect(snapTo({ x: 470, y: 230 })).toBe('C');
    expect(snapTo({ x: 600, y: 160 })).toBeNull();
  });
});
