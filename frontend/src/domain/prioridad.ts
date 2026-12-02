/**
 * Orden de atención de EPM. No es un modelo: es una regla de presentación sobre dos cifras del notebook
 * (ahorro del plan El Niño y probabilidad de mora), cada una escalada de 0 a 1 entre los hogares.
 */
import { num, pct } from './formato';
import type { HogarDatos } from './types';

export const PESO_AHORRO = 0.6;
export const PESO_MORA = 0.4;
export const TAMANO_LISTA = 8;

export interface Prioridad {
  hogar: HogarDatos;
  puesto: number;
  puntaje: number;
  razones: string[];
}

const escalar = (x: number, xs: number[]) => {
  const min = Math.min(...xs);
  const max = Math.max(...xs);
  return max === min ? 0 : (x - min) / (max - min);
};

function razones(h: HogarDatos, masConsumo: string): string[] {
  const out = [`Ahorro posible: ${num(h.ahorro.kwhMes, 1)} kWh al mes.`];
  if (h.mora.facturasConMora)
    out.push(`${h.mora.facturasConMora} de ${h.mora.facturasEtiquetadas} facturas con mora.`);
  if (h.id === masConsumo) out.push(`El consumo más alto: ${num(h.kwhMes)} kWh al mes.`);
  const fuerte = h.pistas.filter((p) => p.confianza === 'alta' || p.confianza === 'media');
  if (fuerte.some((p) => p.senal === 'base'))
    out.push(`El ${pct(h.pctPermanente)} de su consumo es permanente.`);
  if (fuerte.some((p) => p.senal === 'punta'))
    out.push(`El ${pct(h.pctPunta)} de su energía va de 6 a 9 p. m.`);
  if (fuerte.some((p) => p.senal === 'motores')) out.push('Reactiva en exceso (motores).');
  if (fuerte.some((p) => p.senal === 'diurno')) out.push('Consumo alto de día.');
  return out.slice(0, 3);
}

export function prioridades(hogares: HogarDatos[]): Prioridad[] {
  const ahorros = hogares.map((h) => h.ahorro.kwhMes);
  const probs = hogares.map((h) => h.mora.prob);
  const masConsumo = [...hogares].sort((a, b) => b.kwhMes - a.kwhMes)[0]?.id ?? '';
  return hogares
    .map((h) => ({
      hogar: h,
      puntaje: PESO_AHORRO * escalar(h.ahorro.kwhMes, ahorros) + PESO_MORA * escalar(h.mora.prob, probs),
      razones: razones(h, masConsumo),
    }))
    .sort((a, b) => b.puntaje - a.puntaje)
    .map((p, i) => ({ ...p, puesto: i + 1 }));
}
