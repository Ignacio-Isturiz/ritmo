import { describe, expect, it } from 'vitest';
import { simularCliente, type EntradaSimuladorCliente } from './simuladorCliente';

// El ejemplo del PDF (H11): 148 kWh, $734/kWh, plan de 39 kWh, nota 43 → 58, punta 38,5 → 29,5 kWh
const e: EntradaSimuladorCliente = {
  consumoMes: 148,
  tarifa: 734,
  ahorroPlanKwh: 39,
  iceActual: 43,
  iceConPlan: 58,
  puntaMes: 38.5,
  puntaAhorroKwh: 9,
};

describe('simularCliente', () => {
  it('con 0 % todo queda igual', () => {
    const r = simularCliente(e, 0);
    expect(r.conPlan).toEqual(r.sigoIgual);
    expect(r.ahorroPesos).toBe(0);
  });

  it('reproduce el ejemplo del diseño con 60 %', () => {
    const r = simularCliente(e, 0.6);
    expect(Math.round(r.ahorroKwh)).toBe(23);
    expect(Math.round(r.conPlan.consumo)).toBe(125);
    expect(r.conPlan.nota).toBe(52);
    expect(r.conPlan.punta).toBeCloseTo(33.1, 1);
    expect(r.ahorroPesos).toBeCloseTo(0.6 * 39 * 734);
  });

  it('con 100 % llega al plan completo y a la nota con plan', () => {
    const r = simularCliente(e, 1);
    expect(r.conPlan.consumo).toBe(109);
    expect(r.conPlan.nota).toBe(58);
    expect(r.conPlan.pago).toBe(109 * 734);
    expect(r.conPlan.punta).toBeCloseTo(29.5);
  });

  it('el ahorro acumulado crece mes a mes y el mes 6 es 6 veces el ahorro', () => {
    const r = simularCliente(e, 0.5);
    expect(r.acumulado).toHaveLength(6);
    expect(r.acumulado[5]).toBeCloseTo(r.ahorroPesos * 6);
    expect([...r.acumulado].sort((a, b) => a - b)).toEqual(r.acumulado);
  });

  it('acota el cumplimiento entre 0 y 1 y nunca da consumo negativo', () => {
    expect(simularCliente(e, 2).cumplimiento).toBe(1);
    expect(simularCliente(e, -1).cumplimiento).toBe(0);
    expect(simularCliente({ ...e, ahorroPlanKwh: 500 }, 1).conPlan.consumo).toBe(0);
  });

  it('la nota con plan nunca baja de la actual', () => {
    expect(simularCliente({ ...e, iceConPlan: 30 }, 1).conPlan.nota).toBe(43);
  });
});
