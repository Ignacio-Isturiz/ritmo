import { describe, expect, it } from 'vitest';
import { cargarFuente } from '../services/datos';
import {
  curvaConPlan,
  enRiesgo,
  hogarNino,
  modeloNino,
  riesgoPorAlza,
  simularNino,
  type HogarNino,
} from './simuladorNino';
import type { EscenarioImpacto } from './types';

const escenario: EscenarioImpacto = {
  escenario: 'medio',
  adopcion: 0.25,
  kwAhorro: 0.08,
  kwMover: 0.04,
  kwhAnioEficiencia: 200,
  kwhAnioConducta: 300,
  mw: 0.00012,
  gwhAnio: 0.0005,
};

describe('modeloNino', () => {
  it('despeja el efecto por hogar que participa (el notebook ya incluye la adopción)', () => {
    const m = modeloNino(escenario, 22);
    expect(m.kwPorHogar).toBeCloseTo(0.12 / 0.25 / 22);
    expect(m.kwhAnioPorHogar).toBeCloseTo(500 / 0.25 / 22);
    expect(m.parteAhorro).toBeCloseTo(2 / 3);
    expect(m.parteEficiencia).toBeCloseTo(0.4);
  });

  it('con la adopción y los 22 hogares del notebook reproduce su resultado', () => {
    const m = modeloNino(escenario, 22);
    const r = simularNino([], m, { metaMW: 1, participacion: 0.25, alza: 0, escala: 22 });
    expect(r.mw * 1000).toBeCloseTo(0.12);
    expect(r.gwhAnio * 1e6).toBeCloseTo(500);
  });

  it('calcula la participación necesaria y si cumple la meta', () => {
    const m = modeloNino(escenario, 22);
    const r = simularNino([], m, { metaMW: 5, participacion: 0.5, alza: 0, escala: 1_000_000 });
    expect(r.participacionNecesaria).toBeCloseTo(5000 / (m.kwPorHogar * 1_000_000));
    const imposible = simularNino([], m, { metaMW: 10_000, participacion: 1, alza: 0, escala: 1_000_000 });
    expect(imposible.alcanzable).toBe(false);
    expect(imposible.cumple).toBe(false);
  });
});

describe('riesgo por alza (regla del notebook)', () => {
  const h: HogarNino = {
    kwhMes: 100,
    tarifa: 800,
    alzaSinPlan: 0,
    alzaConPlan: 0,
    facturaRef: 90_000,
    capacidad: 100_000,
    ahorroKwhMes: 10,
    probAlta: true,
  };

  it('en riesgo si la factura con el alza supera la mayor que pagó a tiempo', () => {
    expect(enRiesgo(h, 0.1, false)).toBe(false); // 90.000 + 8.000
    expect(enRiesgo(h, 0.15, false)).toBe(true); // 90.000 + 12.000
    expect(enRiesgo(h, 0.15, true)).toBe(false); // el ahorro compensa
    expect(enRiesgo({ ...h, capacidad: null }, 0, false)).toBe(true);
  });

  it('con plan el riesgo nunca es mayor que sin plan', () => {
    for (const alza of [0, 0.05, 0.15, 0.3]) {
      for (const p of [0, 0.25, 1]) {
        const r = riesgoPorAlza([h, { ...h, facturaRef: 99_000 }], alza, p);
        expect(r.con).toBeLessThanOrEqual(r.sin + 1e-9);
      }
    }
  });

  it('reproduce outputs/riesgo_alza.csv del notebook (sin plan, +5 %, +15 % y +30 %)', async () => {
    const { hogares, sistema } = await cargarFuente();
    const enRiesgoCon = (alza: number) =>
      hogares.filter((x) => enRiesgo(hogarNino(x, sistema.mora.umbral), alza, false)).map((x) => x.id);
    expect(enRiesgoCon(0.05)).toEqual(['H02', 'H15', 'H16', 'H19']);
    expect(enRiesgoCon(0.15)).toEqual(['H01', 'H02', 'H06', 'H15', 'H16', 'H18', 'H19', 'H20', 'H22']);
    expect(enRiesgoCon(0.3)).toHaveLength(18);
  });
});

describe('curvaConPlan', () => {
  it('baja la punta y lleva lo movido a la madrugada', () => {
    const perfil = Array.from({ length: 24 }, (_, h) => (h >= 18 && h <= 20 ? 0.4 : 0.2));
    const m = modeloNino(escenario, 22);
    const con = curvaConPlan(perfil, m, 1, [18, 19, 20], [0, 1, 2, 3, 4, 5]);
    expect(con[19]).toBeLessThan(perfil[19]);
    expect(con[2]).toBeGreaterThan(perfil[2]);
    expect(con[12]).toBe(perfil[12]);
  });
});
