/**
 * Simulador del cliente: «Si sigo igual» frente a «Si cumplo el X % del plan».
 * Cumplir el X % del plan da el X % de cada efecto del plan El Niño del notebook. Es una estimación.
 */

export interface EntradaSimuladorCliente {
  /** Consumo del mes de referencia (kWh). */
  consumoMes: number;
  /** Tarifa de la energía activa del último recibo ($/kWh). */
  tarifa: number;
  /** Ahorro con el plan completo (kWh/mes, notebook). */
  ahorroPlanKwh: number;
  /** Consumo en hora punta del mes de referencia (kWh). */
  puntaMes: number;
  /** kWh que el plan completo saca de la hora punta (movidos + ahorrados en punta). */
  puntaAhorroKwh: number;
  /** Alza de la factura por El Niño, sin plan y con plan completo ($/mes, notebook). */
  alzaSinPlan: number;
  alzaConPlan: number;
}

export interface Escenario {
  consumo: number;
  pago: number;
  alza: number;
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

/** Atajos del simulador; 60 % es el valor con que abre. */
export const ATAJOS_CUMPLIMIENTO = [0, 0.25, 0.5, 0.6, 0.75, 1];

export function simularCliente(e: EntradaSimuladorCliente, cumplimiento: number): ResultadoSimuladorCliente {
  const c = Math.min(1, Math.max(0, cumplimiento));
  const ahorroKwh = e.ahorroPlanKwh * c;
  const consumo = Math.max(0, e.consumoMes - ahorroKwh);
  const ahorroPesos = ahorroKwh * e.tarifa;
  return {
    cumplimiento: c,
    sigoIgual: {
      consumo: e.consumoMes,
      pago: e.consumoMes * e.tarifa,
      alza: e.alzaSinPlan,
      punta: e.puntaMes,
    },
    conPlan: {
      consumo,
      pago: consumo * e.tarifa,
      alza: e.alzaSinPlan + c * (e.alzaConPlan - e.alzaSinPlan),
      punta: Math.max(0, e.puntaMes - Math.min(e.puntaAhorroKwh, e.puntaMes) * c),
    },
    ahorroKwh,
    ahorroPesos,
    acumulado: Array.from({ length: 6 }, (_, i) => ahorroPesos * (i + 1)),
  };
}

/** Entrada del simulador a partir de los datos del hogar (mes de referencia + plan El Niño del notebook). */
export function entradaDelHogar(h: {
  tarifa: number;
  pctPunta: number;
  mesReferencia: { kwh: number; kwhPunta: number };
  ahorro: { kwhMes: number; movidoKwhMes: number };
  nino: { alzaSinPlan: number; alzaConPlan: number };
}): EntradaSimuladorCliente {
  return {
    consumoMes: h.mesReferencia.kwh,
    tarifa: h.tarifa,
    ahorroPlanKwh: h.ahorro.kwhMes,
    puntaMes: h.mesReferencia.kwhPunta,
    puntaAhorroKwh: h.ahorro.movidoKwhMes + h.ahorro.kwhMes * h.pctPunta,
    alzaSinPlan: h.nino.alzaSinPlan,
    alzaConPlan: h.nino.alzaConPlan,
  };
}
