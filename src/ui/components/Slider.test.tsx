import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Slider } from './Slider';
import { formatWithUnit } from '../format';

// Ohne globals: Testing Library räumt nicht automatisch auf

function Harness({ onChange = () => {} }: { onChange?: (v: number) => void }) {
  const [v, setV] = useState(9);
  return (
    <Slider
      label="Spannung"
      value={v}
      min={0}
      max={24}
      step={0.5}
      largeStep={2}
      quantity="voltage"
      format={(x) => formatWithUnit(x, 'V', 1)}
      onChange={(x) => {
        setV(x);
        onChange(x);
      }}
    />
  );
}

describe('Slider', () => {
  it('ist ein beschrifteter Schieberegler mit formatiertem aria-valuetext', () => {
    render(<Harness />);
    const slider = screen.getByRole('slider', { name: 'Spannung' });
    expect(slider).toHaveAttribute('aria-valuetext', '9,0 V');
    expect(slider).toHaveAttribute('min', '0');
    expect(slider).toHaveAttribute('max', '24');
    expect(slider).toHaveAttribute('step', '0.5');
  });

  it('macht mit Shift+Pfeil und Bild auf/ab große Schritte', () => {
    const spy = vi.fn();
    render(<Harness onChange={spy} />);
    const slider = screen.getByRole('slider');
    fireEvent.keyDown(slider, { key: 'ArrowRight', shiftKey: true });
    expect(spy).toHaveBeenLastCalledWith(11);
    fireEvent.keyDown(slider, { key: 'PageDown' });
    expect(spy).toHaveBeenLastCalledWith(9);
    fireEvent.keyDown(slider, { key: 'ArrowLeft', shiftKey: true });
    expect(spy).toHaveBeenLastCalledWith(7);
    expect(slider).toHaveAttribute('aria-valuetext', '7,0 V');
  });

  it('bleibt beim großen Schritt in den Grenzen', () => {
    const spy = vi.fn();
    render(<Slider label="R" value={23} min={0} max={24} largeStep={5} onChange={spy} />);
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'PageUp' });
    expect(spy).toHaveBeenCalledWith(24);
  });

  it('meldet Änderungen des nativen Inputs als Zahl', () => {
    const spy = vi.fn();
    render(<Harness onChange={spy} />);
    fireEvent.change(screen.getByRole('slider'), { target: { value: '12.5' } });
    expect(spy).toHaveBeenCalledWith(12.5);
  });
});
