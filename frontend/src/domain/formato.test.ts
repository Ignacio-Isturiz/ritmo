import { describe, expect, it } from 'vitest';
import { fechaCorta, fechaLarga, hora, num, pct, pctSigno, pesos } from './formato';

describe('formatos es-CO', () => {
  it('pesos con punto de miles y signo menos tipográfico', () => {
    expect(pesos(50655.12)).toBe('$50.655');
    expect(pesos(5122)).toBe('$5.122');
    expect(pesos(-7188.16)).toBe('−$7.188');
  });
  it('números con coma decimal', () => {
    expect(num(0.105, 2)).toBe('0,11');
    expect(num(249450)).toBe('249.450');
    expect(num(-0.05, 2)).toBe('−0,05');
  });
  it('porcentajes con espacio', () => {
    expect(pct(0.26)).toBe('26 %');
    expect(pctSigno(0.09)).toBe('+9 %');
    expect(pctSigno(-0.03)).toBe('−3 %');
  });
  it('horas en 12 h', () => {
    expect(hora(0)).toBe('12 a. m.');
    expect(hora(12)).toBe('12 p. m.');
    expect(hora(20)).toBe('8 p. m.');
  });
  it('fechas', () => {
    expect(fechaCorta('2026-09-15')).toBe('15 sep 2026');
    expect(fechaLarga('2026-09-15')).toBe('15 de septiembre de 2026');
  });
});
