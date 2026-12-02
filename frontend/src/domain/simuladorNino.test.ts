import { describe, expect, it } from 'vitest';
import {
  curvaConPlan,
  fuentesDelAhorro,
  riesgoPorAlza,
  simularNino,
  type HogarNino,
  type SupuestosNino,
} from './simuladorNino';
import type { PasoPlan } from './types';

const s: SupuestosNino = {
  reduccionPunta: 0.15,
  elasticidadMora: 1.5,
  reduccionEfectoMax: 0.35,
  umbralRiesgo: 0.3,
};
const hogares: HogarNino[] = [
  { kwPunta: 0.3, ahorroKwhMes: 20, kwhMes: 150, prob: 0.29 },
  { kwPunta: 0.25, ahorroKwhMes: 10, kwhMes: 100, prob: 0.1 },
  { kwPunta: 0.27, ahorroKwhMes: 40, kwhMes: 120, prob: 0.27 },
];

describe('simularNino', () => {
  it('escala la reducción en punta: kW por hogar × participación × hogares', () => {
    const r = simularNino(hogares, { metaMW: 15, participacion: 0.4, alza: 0, escala: 1_000_000 }, s);
    const kw = ((0.3 + 0.25 + 0.27) / 3) * 0.15;
    expect(r.kwPorHogar).toBeCloseTo(kw);
    expect(r.mw).toBeCloseTo((kw * 0.4 * 1_000_000) / 1000);
    expect(r.gwhAnio).toBeCloseTo(((70 / 3) * 12 * 0.4 * 1_000_000) / 1e6);
    expect(r.muestraKw).toBeCloseTo(kw * 0.4 * 3);
  });

  it('calcula la participación necesaria y si cumple la meta', () => {
    const base = { alza: 0, escala: 1_000_000 };
    const r = simularNino(hogares, { ...base, metaMW: 10, participacion: 0.5 }, s);
    expect(r.participacionNecesaria).toBeCloseTo(10_000 / (r.kwPorHogar * 1_000_000));
    expect(r.cumple).toBe(Math.round(r.mw * 10) >= 100);
    const imposible = simularNino(hogares, { ...base, metaMW: 10_000, participacion: 1 }, s);
    expect(imposible.alcanzable).toBe(false);
    expect(imposible.cumple).toBe(false);
  });

  it('con plan el riesgo por alza nunca es mayor que sin plan', () => {
    for (const alza of [0, 0.05, 0.12, 0.3]) {
      for (const p of [0, 0.4, 1]) {
        const r = riesgoPorAlza(hogares, alza, p, s);
        expect(r.con).toBeLessThanOrEqual(r.sin + 1e-9);
      }
    }
  });

  it('el alza sube el riesgo y el ahorro del plan lo compensa', () => {
    expect(riesgoPorAlza(hogares, 0, 0, s).enRiesgoSin).toBe(0);
    const r = riesgoPorAlza(hogares, 0.12, 1, s);
    expect(r.enRiesgoSin).toBe(2); // 0,29 y 0,27 pasan de 0,3 con +12 %
    expect(r.con).toBeLessThan(r.sin); // el hogar con 33 % de ahorro compensa el alza
  });
});

describe('curvaConPlan', () => {
  it('baja la punta y conserva la energía del día (solo la mueve)', () => {
    const perfil = Array.from({ length: 24 }, (_, h) => (h >= 18 && h <= 21 ? 0.4 : 0.2));
    const con = curvaConPlan(perfil, 0.4, 0.15);
    expect(con[20]).toBeCloseTo(0.4 * (1 - 0.06));
    const suma = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
    expect(suma(con)).toBeCloseTo(suma(perfil));
  });
});

describe('fuentesDelAhorro', () => {
  const paso = (p: Partial<PasoPlan>): PasoPlan => ({
    orden: 1,
    tipo: 'accion',
    titulo: '',
    productoId: null,
    senal: null,
    confianza: null,
    kwhMes: null,
    pesosMes: null,
    kwPunta: null,
    parte: null,
    porque: '',
    ...p,
  });
  it('reparte el ahorro entre espera, eficiencia y potencia', () => {
    const f = fuentesDelAhorro([
      {
        plan: [
          paso({ senal: 'base', kwhMes: 10 }),
          paso({ tipo: 'producto', productoId: 'EFICIENCIA', senal: 'base', kwhMes: 10 }),
          paso({ senal: 'potencia', kwPunta: 0.05 }),
        ],
        kwhPuntaMes: 12.16,
        kwhMes: 20,
      },
    ]);
    expect(f.esperaAnual).toBeCloseTo(0.5);
    expect(f.eficienciaAnual).toBeCloseTo(0.5);
    expect(f.potenciaEnPunta).toBeCloseTo((0.05 * 4 * 30.4) / 12.16);
  });
});
