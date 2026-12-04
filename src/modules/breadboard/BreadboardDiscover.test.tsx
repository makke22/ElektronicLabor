import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BreadboardDiscover } from './BreadboardDiscover';

const group = (name: string) => screen.getByRole('radiogroup', { name });
const choose = (groupName: string, option: string | RegExp) =>
  fireEvent.click(within(group(groupName)).getByRole('radio', { name: option }));
/** Ansage-Region des Moduls (die Stepper haben eigene Status-Regionen) */
const status = () => screen.getAllByRole('status').find((el) => el.classList.contains('visually-hidden'))!;
const board = () => screen.getByRole('group', { name: /^Steckbrett/ });
const badges = () => screen.getByRole('list', { name: 'Strom im Vergleich' });

describe('Breadboard – Entdecken', () => {
  it('startet mit richtigem Aufbau: Ist gleich Soll, R₁ gewählt', () => {
    render(<BreadboardDiscover />);
    expect(within(badges()).getAllByText(/2,812\smA/)).toHaveLength(2);
    expect(screen.getByText('Der Strom im Aufbau stimmt mit dem Schaltplan überein.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /^Farbcode von R₁: 1\skΩ$/ })).toBeInTheDocument();
    expect(screen.getByText('1. Ring: braun')).toBeInTheDocument();
  });

  it('Bauteil wählen: Ansage nennt die Kontaktreihen, Farbcode folgt', () => {
    render(<BreadboardDiscover />);
    const r2 = within(board()).getByRole('button', { name: /^R₂ 2,2 Kiloohm, Widerstand$/ });
    fireEvent.click(r2);
    expect(r2).toHaveAttribute('aria-pressed', 'true');
    expect(status()).toHaveTextContent('R₂ gewählt. Steckt in Kontaktreihe 8 oben und Kontaktreihe 13 oben.');
    expect(screen.getByRole('heading', { name: /^Farbcode von R₂: 2,2\skΩ$/ })).toBeInTheDocument();
    expect(screen.getByText('3. Ring: rot')).toBeInTheDocument();
  });

  it('Tastatur: Enter wählt ein Bauteil auf dem Steckbrett', () => {
    render(<BreadboardDiscover />);
    const j2 = within(board()).getByRole('button', { name: /^J₂, Drahtbrücke schwarz$/ });
    fireEvent.keyDown(j2, { key: 'Enter' });
    expect(j2).toHaveAttribute('aria-pressed', 'true');
  });

  it('Aufbau 2: kein Strom; Diagnose „Kreis offen“ ist richtig', () => {
    render(<BreadboardDiscover />);
    choose('Aufbau wählen', 'Aufbau 2');
    expect(status()).toHaveTextContent('Aufbau 2. Strom im Aufbau 0 Ampere.');
    expect(screen.getByText('Im Aufbau fließt kein Strom.')).toBeInTheDocument();
    choose('Deine Diagnose', 'Überbrückt: Ein Bauteil ist überbrückt');
    fireEvent.click(screen.getByRole('button', { name: 'Prüfen' }));
    expect(screen.getByText('Schau noch einmal hin')).toBeInTheDocument();
    choose('Deine Diagnose', 'Kreis offen: Der Stromkreis ist offen');
    fireEvent.click(screen.getByRole('button', { name: 'Prüfen' }));
    expect(screen.getByText('Richtig erkannt')).toBeInTheDocument();
    expect(screen.getByRole('note')).toHaveTextContent(/anderen Seite des Mittelstegs/);
  });

  it('Aufbau 3 in Reihe: mehr Strom, R₂ überbrückt', () => {
    render(<BreadboardDiscover />);
    choose('Aufbau wählen', 'Aufbau 3');
    expect(screen.getByText('Im Aufbau fließt mehr Strom als im Schaltplan.')).toBeInTheDocument();
    expect(within(badges()).getByText(/^9(,000)?\smA$/)).toBeInTheDocument();
    choose('Deine Diagnose', 'Überbrückt: Ein Bauteil ist überbrückt');
    fireEvent.click(screen.getByRole('button', { name: 'Prüfen' }));
    expect(screen.getByText('Richtig erkannt')).toBeInTheDocument();
  });

  it('Parallel 330 Ω ∥ 10 kΩ, R₂ überbrückt: kleine Abweichung wird trotzdem erkannt', () => {
    render(<BreadboardDiscover />);
    choose('Schaltung', 'Parallelschaltung');
    const r1Down = screen.getByRole('button', { name: 'R₁ verringern' });
    for (let k = 0; k < 20; k++) fireEvent.click(r1Down);
    const r2Up = screen.getByRole('button', { name: 'R₂ erhöhen' });
    for (let k = 0; k < 20; k++) fireEvent.click(r2Up);
    expect(screen.getByRole('heading', { name: /^Farbcode von R₂: 10\skΩ$/ })).toBeInTheDocument();
    choose('Aufbau wählen', 'Aufbau 3');
    expect(screen.getByText('Im Aufbau fließt weniger Strom als im Schaltplan.')).toBeInTheDocument();
  });

  it('Prüfen ohne Diagnose fordert zur Wahl auf', () => {
    render(<BreadboardDiscover />);
    fireEvent.click(screen.getByRole('button', { name: 'Prüfen' }));
    expect(status()).toHaveTextContent('Wähl zuerst deine Diagnose.');
  });

  it('Parallelschaltung: Soll 13,1 mA, Aufbau 3 weniger Strom', () => {
    render(<BreadboardDiscover />);
    choose('Schaltung', 'Parallelschaltung');
    expect(within(badges()).getAllByText(/13,09\smA/)).toHaveLength(2);
    choose('Aufbau wählen', 'Aufbau 3');
    expect(screen.getByText('Im Aufbau fließt weniger Strom als im Schaltplan.')).toBeInTheDocument();
  });
});
