import { describe, expect, it } from 'vitest';
import { parseNumero, round2 } from './shared/format';

describe('parseNumero', () => {
  it('accetta la virgola come separatore decimale', () => {
    expect(parseNumero('12,5')).toBe(12.5);
    expect(parseNumero('1.234,56')).toBe(1234.56);
  });

  it('accetta il punto decimale se non c’è la virgola', () => {
    expect(parseNumero('8.90')).toBe(8.9);
    expect(parseNumero(' 1500 ')).toBe(1500);
  });

  it('restituisce null per valori non validi', () => {
    expect(parseNumero('')).toBeNull();
    expect(parseNumero('abc')).toBeNull();
    expect(parseNumero(null)).toBeNull();
  });
});

describe('round2', () => {
  it('arrotonda ai centesimi', () => {
    expect(round2(0.1 + 0.2)).toBe(0.3);
    expect(round2(12.5 * 8.9)).toBe(111.25);
  });
});
