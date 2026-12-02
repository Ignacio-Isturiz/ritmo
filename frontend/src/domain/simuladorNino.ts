/**
 * Aporte ante El Niño y simulador EPM. Funciones puras: los datos de los 22 hogares entran por parámetro
 * y se escalan a la cantidad de hogares elegida.
 */
import { HORAS_PUNTA } from './catalogo';
import type { PasoPlan } from './types';

export interface HogarNino {
  /** Demanda media en hora punta (kW). */
  kwPunta: number;
  /** Ahorro con su plan completo (kWh/mes). */
  ahorroKwhMes: number;
  /** Consumo mensual (kWh). */
  kwhMes: number;
  /** Probabilidad de mora (0 a 1). */
  prob: number;
}

export interface SupuestosNino {
  /** Cada hogar que participa baja esta fracción de su demanda en punta. */
  reduccionPunta: number;
  /** El alza sube la probabilidad de mora esta cantidad de veces su porcentaje. */
  elasticidadMora: number;
  /** Cumplir el plan reduce ese efecto hasta esta fracción. */
  reduccionEfectoMax: number;
  /** Desde esta probabilidad un hogar está «en riesgo». */
  umbralRiesgo: number;
}

export interface EntradaNino {
  metaMW: number;
  participacion: number; // 0 a 1
  alza: number; // 0,12 = +12 %
  escala: number; // hogares
}

export interface ResultadoNino {
  kwPorHogar: number;
  kwhMesPorHogar: number;
  mw: number;
  gwhAnio: number;
  participacionNecesaria: number;
  /** false si ni con el 100 % se llega a la meta. */
  alcanzable: boolean;
  cumple: boolean;
  avance: number; // mw / meta, máx. 1
  riesgoSin: number;
  riesgoCon: number;
  enRiesgoSin: number;
  muestraKw: number;
  muestraMwhAnio: number;
}

const media = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

export const ESCALAS = [22, 100_000, 1_000_000];
export const ENTRADA_NINO_INICIAL: EntradaNino = {
  metaMW: 15,
  participacion: 0.4,
  alza: 0.12,
  escala: 1_000_000,
};

/**
 * Riesgo por alza. Sin plan, el alza sube la probabilidad de mora `elasticidadMora` veces su porcentaje.
 * Con plan, el ahorro del hogar compensa el alza en su factura (hasta `reduccionEfectoMax`): el alza
 * efectiva es (1 + alza) × (1 − ahorro) − 1, y si es negativa no suma riesgo.
 */
export function riesgoPorAlza(
  hogares: HogarNino[],
  alza: number,
  participacion: number,
  s: SupuestosNino,
): { sin: number; con: number; enRiesgoSin: number } {
  if (!hogares.length) return { sin: 0, con: 0, enRiesgoSin: 0 };
  let sin = 0;
  let con = 0;
  for (const h of hogares) {
    const pSin = h.prob * (1 + s.elasticidadMora * alza);
    const ahorro = Math.min(s.reduccionEfectoMax, h.kwhMes ? h.ahorroKwhMes / h.kwhMes : 0);
    const alzaEfectiva = Math.max(0, (1 + alza) * (1 - ahorro) - 1);
    const pCon = h.prob * (1 + s.elasticidadMora * alzaEfectiva);
    const rSin = pSin >= s.umbralRiesgo ? 1 : 0;
    const rCon = pCon >= s.umbralRiesgo ? 1 : 0;
    sin += rSin;
    con += (1 - participacion) * rSin + participacion * rCon;
  }
  return { sin: sin / hogares.length, con: con / hogares.length, enRiesgoSin: sin };
}

export function simularNino(hogares: HogarNino[], e: EntradaNino, s: SupuestosNino): ResultadoNino {
  const kwPorHogar = media(hogares.map((h) => h.kwPunta)) * s.reduccionPunta;
  const kwhMesPorHogar = media(hogares.map((h) => h.ahorroKwhMes));
  const mw = (kwPorHogar * e.participacion * e.escala) / 1000;
  const gwhAnio = (kwhMesPorHogar * 12 * e.participacion * e.escala) / 1e6;
  const necesaria = kwPorHogar > 0 ? (e.metaMW * 1000) / (kwPorHogar * e.escala) : Infinity;
  const r = riesgoPorAlza(hogares, e.alza, e.participacion, s);
  // Se compara con una décima de MW, que es como se muestra la cifra
  const cumple = Math.round(mw * 10) >= Math.round(e.metaMW * 10);
  return {
    kwPorHogar,
    kwhMesPorHogar,
    mw,
    gwhAnio,
    participacionNecesaria: Math.min(1, necesaria),
    alcanzable: necesaria <= 1,
    cumple,
    avance: e.metaMW > 0 ? Math.min(1, mw / e.metaMW) : 1,
    riesgoSin: r.sin,
    riesgoCon: r.con,
    enRiesgoSin: r.enRiesgoSin,
    muestraKw: kwPorHogar * e.participacion * hogares.length,
    muestraMwhAnio: (kwhMesPorHogar * 12 * e.participacion * hogares.length) / 1000,
  };
}

/**
 * Curva promedio de 24 h con el plan: la punta baja `participacion × reduccionPunta` y esa energía se
 * usa antes de las 6 p. m. (de 12 m. a 5 p. m.).
 */
export function curvaConPlan(perfil: number[], participacion: number, reduccionPunta: number): number[] {
  const f = participacion * reduccionPunta;
  const movido = HORAS_PUNTA.reduce((a, h) => a + perfil[h] * f, 0);
  const destino = [12, 13, 14, 15, 16, 17];
  return perfil.map((v, h) =>
    HORAS_PUNTA.includes(h) ? v * (1 - f) : destino.includes(h) ? v + movido / destino.length : v,
  );
}

/** Equivalencias para leer las cifras: hogares apagados a las 8 p. m. y hogares de consumo anual. */
export function equivalencias(r: ResultadoNino, kw8pm: number, kwhMesHogar: number) {
  return {
    hogaresApagados: kw8pm > 0 ? (r.mw * 1000) / kw8pm : 0,
    hogaresAnio: kwhMesHogar > 0 ? (r.gwhAnio * 1e6) / (kwhMesHogar * 12) : 0,
  };
}

/**
 * De dónde sale el ahorro, sumando los planes de todos los hogares:
 * - parte de la reducción en punta que viene de usar la alta potencia antes de las 6 p. m.;
 * - parte del ahorro anual que viene de desconectar lo que queda en espera;
 * - parte del ahorro anual que viene de Eficiencia energética.
 */
export function fuentesDelAhorro(
  planes: { plan: PasoPlan[]; kwhPuntaMes: number; kwhMes: number }[],
  diasMes = 30.4,
) {
  let puntaPotencia = 0;
  let puntaTotal = 0;
  let espera = 0;
  let eficiencia = 0;
  let total = 0;
  for (const h of planes) {
    puntaTotal += h.kwhPuntaMes;
    total += h.kwhMes;
    for (const p of h.plan) {
      if (p.senal === 'potencia' && p.kwPunta) puntaPotencia += p.kwPunta * HORAS_PUNTA.length * diasMes;
      if (p.tipo === 'accion' && p.senal === 'base') espera += p.kwhMes ?? 0;
      if (p.productoId === 'EFICIENCIA') eficiencia += p.kwhMes ?? 0;
    }
  }
  return {
    potenciaEnPunta: puntaTotal ? Math.min(1, puntaPotencia / puntaTotal) : 0,
    esperaAnual: total ? espera / total : 0,
    eficienciaAnual: total ? eficiencia / total : 0,
  };
}
