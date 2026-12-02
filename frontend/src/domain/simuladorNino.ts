/**
 * Simulador EPM de El Niño. Usa los resultados del notebook (escenario medio de
 * outputs/impacto_escenarios.csv y riesgo_alza.csv) y solo cambia lo que mueve la persona:
 * participación, alza de tarifa y cantidad de hogares (extrapolación lineal, ilustrativa).
 */
import type { EscenarioImpacto, HogarDatos, NinoHogar } from './types';

export interface HogarNino extends NinoHogar {
  ahorroKwhMes: number;
  /** Probabilidad de mora sobre el umbral del modelo. */
  probAlta: boolean;
}

export const hogarNino = (h: HogarDatos, umbral: number): HogarNino => ({
  ...h.nino,
  ahorroKwhMes: h.ahorro.kwhMes,
  probAlta: h.mora.prob >= umbral,
});

/** Efecto por hogar que participa, despejado del escenario del notebook (que ya incluye la adopción). */
export interface ModeloNino {
  kwPorHogar: number;
  kwhAnioPorHogar: number;
  /** Parte del kW evitado que viene de ahorrar (el resto viene de mover consumo fuera de la punta). */
  parteAhorro: number;
  parteEficiencia: number;
}

export function modeloNino(e: EscenarioImpacto, hogares: number): ModeloNino {
  const kw = e.kwAhorro + e.kwMover;
  const kwh = e.kwhAnioEficiencia + e.kwhAnioConducta;
  const base = e.adopcion * hogares;
  return {
    kwPorHogar: base ? kw / base : 0,
    kwhAnioPorHogar: base ? kwh / base : 0,
    parteAhorro: kw ? e.kwAhorro / kw : 0,
    parteEficiencia: kwh ? e.kwhAnioEficiencia / kwh : 0,
  };
}

export interface EntradaNino {
  metaMW: number;
  participacion: number; // 0 a 1
  alza: number; // 0,15 = +15 %
  escala: number; // hogares
}

export interface ResultadoNino {
  mw: number;
  gwhAnio: number;
  participacionNecesaria: number;
  alcanzable: boolean;
  cumple: boolean;
  avance: number;
  riesgoSin: number;
  riesgoCon: number;
  enRiesgoSin: number;
  agravadosSin: number;
}

export const ESCALAS = [22, 100_000, 1_000_000];
/** Valores iniciales: participación = adopción del escenario medio del notebook, alza medio (+15 %). */
export const ENTRADA_NINO_INICIAL: EntradaNino = {
  metaMW: 5,
  participacion: 0.25,
  alza: 0.15,
  escala: 1_000_000,
};

/**
 * Riesgo por alza con la regla del notebook: un hogar está en riesgo si su factura con el alza supera la
 * mayor factura que ya pagó a tiempo. Con plan, su consumo baja en el ahorro del plan.
 */
export function enRiesgo(h: HogarNino, alza: number, conPlan: boolean): boolean {
  if (h.capacidad === null) return true;
  const aumento = conPlan
    ? (h.kwhMes - h.ahorroKwhMes) * h.tarifa * (1 + alza) - h.kwhMes * h.tarifa
    : h.kwhMes * h.tarifa * alza;
  return h.facturaRef + aumento > h.capacidad;
}

export function riesgoPorAlza(hogares: HogarNino[], alza: number, participacion: number) {
  if (!hogares.length) return { sin: 0, con: 0, enRiesgoSin: 0, agravadosSin: 0 };
  let sin = 0;
  let con = 0;
  let agravados = 0;
  for (const h of hogares) {
    const rSin = enRiesgo(h, alza, false) ? 1 : 0;
    const rCon = enRiesgo(h, alza, true) ? 1 : 0;
    sin += rSin;
    con += (1 - participacion) * rSin + participacion * rCon;
    if (rSin && h.probAlta) agravados++;
  }
  return { sin: sin / hogares.length, con: con / hogares.length, enRiesgoSin: sin, agravadosSin: agravados };
}

export function simularNino(hogares: HogarNino[], m: ModeloNino, e: EntradaNino): ResultadoNino {
  const mw = (m.kwPorHogar * e.participacion * e.escala) / 1000;
  const gwhAnio = (m.kwhAnioPorHogar * e.participacion * e.escala) / 1e6;
  const necesaria = m.kwPorHogar > 0 ? (e.metaMW * 1000) / (m.kwPorHogar * e.escala) : Infinity;
  const r = riesgoPorAlza(hogares, e.alza, e.participacion);
  return {
    mw,
    gwhAnio,
    participacionNecesaria: Math.min(1, necesaria),
    alcanzable: necesaria <= 1,
    // Se compara con una décima de MW, que es como se muestra la cifra
    cumple: Math.round(mw * 10) >= Math.round(e.metaMW * 10),
    avance: e.metaMW > 0 ? Math.min(1, mw / e.metaMW) : 1,
    riesgoSin: r.sin,
    riesgoCon: r.con,
    enRiesgoSin: r.enRiesgoSin,
    agravadosSin: r.agravadosSin,
  };
}

/**
 * Curva promedio de 24 h con el plan: la punta baja los kW evitados por hogar × participación; la parte
 * que se mueve (no se ahorra) se usa en las horas de destino del notebook.
 */
export function curvaConPlan(
  perfil: number[],
  m: ModeloNino,
  participacion: number,
  horasPunta: number[],
  destino: number[],
): number[] {
  const menos = (m.kwPorHogar * participacion) / horasPunta.length;
  const movido = m.kwPorHogar * participacion * (1 - m.parteAhorro);
  const mas = destino.length ? movido / destino.length : 0;
  const puntas = new Set(horasPunta);
  const destinos = new Set(destino);
  return perfil.map((v, h) => {
    if (puntas.has(h)) return Math.max(0, v - menos);
    if (destinos.has(h)) return v + mas;
    return v;
  });
}

/** Para leer las cifras: hogares apagados a las 8 p. m. y hogares de consumo anual. */
export function equivalencias(r: ResultadoNino, kw8pm: number, kwhMesHogar: number) {
  return {
    hogaresApagados: kw8pm > 0 ? (r.mw * 1000) / kw8pm : 0,
    hogaresAnio: kwhMesHogar > 0 ? (r.gwhAnio * 1e6) / (kwhMesHogar * 12) : 0,
  };
}
