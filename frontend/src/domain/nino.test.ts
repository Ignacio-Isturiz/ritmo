import { describe, expect, it } from 'vitest';
import hogaresJson from '../data/hogares.json';
import sistemaJson from '../data/sistema.json';
import { casasEnApuros, usosDelSistema } from './nino';
import type { HogarDatos, Sistema } from './types';

const hogares = hogaresJson as unknown as HogarDatos[];
const sistema = sistemaJson as unknown as Sistema;
const central = sistema.nino.escenarios.find((e) => e.central)!;

describe('El Niño con NILM', () => {
  it('las casas en apuros coinciden con el resumen del notebook', () => {
    const casos = casasEnApuros(hogares);
    expect(casos).toHaveLength(central.riesgoSin);
    expect(casos.filter((c) => !c.sale)).toHaveLength(central.riesgoCon);
    expect(casos[0].sale).toBe(false);
    for (const c of casos) expect(c.reciboCon).toBeLessThan(c.reciboSin);
  });

  it('el ahorro por hogar suma el ahorro del sistema', () => {
    const total = hogares.reduce((a, h) => a + h.ahorro.kwhMes, 0);
    expect(Math.abs(total - central.ahorroKwhMes)).toBeLessThan(2);
  });

  it('el reparto por usos suma el 100 % del día y de la punta', () => {
    const u = usosDelSistema(hogares);
    expect(u.reduce((a, x) => a + x.parte, 0)).toBeCloseTo(1);
    expect(u.reduce((a, x) => a + x.partePunta, 0)).toBeCloseTo(1);
  });
});
