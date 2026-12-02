import { describe, expect, it } from 'vitest';
import { cargarFuente } from '../services/datos';
import { banda, ice, iceEnergia } from './ice';

describe('ICE con la fórmula del notebook', () => {
  it('con los 5 subíndices reproduce el ICE de outputs/tabla_ice.csv', async () => {
    const { hogares } = await cargarFuente();
    for (const h of hogares) expect(ice(h.sub), h.id).toBeCloseTo(h.ice, 0);
  });

  it('renormaliza los pesos si falta un subíndice (H15 no tiene permanente)', () => {
    const sub = { permanente: null, pago: 0, punta: 0, intensidad: 90, reactiva: 100 };
    expect(ice(sub)).toBeCloseTo((0.15 * 90 + 0.1 * 100) / 0.7, 1);
  });

  it('la nota del cliente no usa el subíndice de pago', () => {
    const base = { permanente: 50, pago: 0, punta: 50, intensidad: 50, reactiva: 50 };
    expect(iceEnergia(base)).toBe(50);
    expect(iceEnergia({ ...base, pago: 100 })).toBe(50);
  });

  it('bandas del notebook', () => {
    expect(banda(60)).toBe('bueno');
    expect(banda(59.9)).toBe('medio');
    expect(banda(39.9)).toBe('atencion');
  });
});
