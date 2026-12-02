/**
 * Simulador del cliente: «Si sigo igual» frente a «Si cumplo el X % del plan».
 * Modelo lineal: cumplir el X % del plan da el X % de cada ahorro. Es una estimación, no una promesa.
 */

export interface EntradaSimuladorCliente {
  /** Consumo del mes de referencia (kWh). */
  consumoMes: number;
  /** Tarifa de la energía activa del último recibo ($/kWh). */
  tarifa: number;
  /** Ahorro con el plan completo (kWh/mes). */
  ahorroPlanKwh: number;
  iceActual: number;
  /** Nota estimada con el plan completo. */
  iceConPlan: number;
  /** Consumo en hora punta del mes de referencia (kWh). */
  puntaMes: number;
  /** kWh en punta que el plan completo deja de usar o mueve fuera de la punta. */
  puntaAhorroKwh: number;
}

export interface Escenario {
  consumo: number;
  pago: number;
  nota: number;
  punta: number;
}

export interface ResultadoSimuladorCliente {
  cumplimiento: number;
  sigoIgual: Escenario;
  conPlan: Escenario;
  ahorroKwh: number;
  ahorroPesos: number;
  /** Ahorro acumulado al final de cada uno de los próximos 6 meses ($). */
  acumulado: number[];
}

export const ATAJOS_CUMPLIMIENTO = [0, 0.25, 0.5, 0.75, 1];

export function simularCliente(e: EntradaSimuladorCliente, cumplimiento: number): ResultadoSimuladorCliente {
  const c = Math.min(1, Math.max(0, cumplimiento));
  const ahorroKwh = e.ahorroPlanKwh * c;
  const puntaAhorro = Math.min(e.puntaAhorroKwh, e.puntaMes) * c;
  const sigoIgual: Escenario = {
    consumo: e.consumoMes,
    pago: e.consumoMes * e.tarifa,
    nota: e.iceActual,
    punta: e.puntaMes,
  };
  const consumo = Math.max(0, e.consumoMes - ahorroKwh);
  const conPlan: Escenario = {
    consumo,
    pago: consumo * e.tarifa,
    nota: Math.round(e.iceActual + c * (Math.max(e.iceConPlan, e.iceActual) - e.iceActual)),
    punta: Math.max(0, e.puntaMes - puntaAhorro),
  };
  const ahorroPesos = ahorroKwh * e.tarifa;
  return {
    cumplimiento: c,
    sigoIgual,
    conPlan,
    ahorroKwh,
    ahorroPesos,
    acumulado: Array.from({ length: 6 }, (_, i) => ahorroPesos * (i + 1)),
  };
}
