import { describe, expect, it } from 'vitest';
import { entradaDelHogar, simularCliente, type EntradaSimuladorCliente } from './simuladorCliente';

const e: EntradaSimuladorCliente = {
  consumoMes: 148,
  tarifa: 734,
  ahorroPlanKwh: 10,
  puntaMes: 26,
  puntaAhorroKwh: 4,
  alzaSinPlan: 15_000,
  alzaConPlan: 12_000,
};

describe('simularCliente', () => {
  it('con 0 % todo queda igual', () => {
    const r = simularCliente(e, 0);
    expect(r.conPlan).toEqual(r.sigoIgual);
    expect(r.ahorroPesos).toBe(0);
  });

  it('con 60 % aplica el 60 % de cada efecto del plan', () => {
    const r = simularCliente(e, 0.6);
    expect(r.ahorroKwh).toBeCloseTo(6);
    expect(r.conPlan.consumo).toBeCloseTo(142);
    expect(r.conPlan.pago).toBeCloseTo(142 * 734);
    expect(r.conPlan.punta).toBeCloseTo(26 - 0.6 * 4);
    expect(r.conPlan.alza).toBeCloseTo(15_000 - 0.6 * 3_000);
  });

  it('con 100 % llega a la alza con plan del notebook', () => {
    expect(simularCliente(e, 1).conPlan.alza).toBe(12_000);
  });

  it('el ahorro acumulado crece mes a mes y el mes 6 es 6 veces el ahorro', () => {
    const r = simularCliente(e, 0.5);
    expect(r.acumulado).toHaveLength(6);
    expect(r.acumulado[5]).toBeCloseTo(r.ahorroPesos * 6);
  });

  it('acota el cumplimiento entre 0 y 1 y nunca da consumo negativo', () => {
    expect(simularCliente(e, 2).cumplimiento).toBe(1);
    expect(simularCliente(e, -1).cumplimiento).toBe(0);
    expect(simularCliente({ ...e, ahorroPlanKwh: 500 }, 1).conPlan.consumo).toBe(0);
  });

  it('arma la entrada desde el hogar: punta = movidos + ahorro × % en punta', () => {
    const entrada = entradaDelHogar({
      tarifa: 734,
      pctPunta: 0.2,
      mesReferencia: { kwh: 148, kwhPunta: 26 },
      ahorro: { kwhMes: 10, movidoKwhMes: 2 },
      nino: { alzaSinPlan: 1, alzaConPlan: 0 },
    });
    expect(entrada.puntaAhorroKwh).toBeCloseTo(4);
    expect(entrada.consumoMes).toBe(148);
  });
});
