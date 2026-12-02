/** Lecturas del consumo del hogar en palabras simples. */
import { DIAS_LARGOS, mesNombre, pct } from '../../domain/formato';
import type { HogarCliente } from '../../domain/types';

export function franja(h: number): string {
  if (h < 6) return 'de madrugada';
  if (h < 12) return 'en la mañana';
  if (h < 15) return 'al mediodía';
  if (h < 18) return 'en la tarde';
  return 'por la noche';
}

/** «jueves por la noche» */
export function momentoMaximo(h: Pick<HogarCliente, 'maximo'>): string {
  return `${DIAS_LARGOS[h.maximo.dia]} ${franja(h.maximo.hora)}`;
}

/** «2 % más que en junio» */
export function frenteAlMesAnterior(h: Pick<HogarCliente, 'mesReferencia' | 'meses'>): string | null {
  const ref = h.mesReferencia;
  const i = h.meses.findIndex((m) => m.mes === ref.mes);
  if (ref.difPctAnterior === null || i < 1) return null;
  const d = ref.difPctAnterior;
  return `${pct(Math.abs(d))} ${d >= 0 ? 'más' : 'menos'} que en ${mesNombre(h.meses[i - 1].mes)}`;
}

/** kWh por día del mes de referencia. */
export function promedioDiaMes(h: Pick<HogarCliente, 'mesReferencia'>): number {
  const [y, m] = h.mesReferencia.mes.split('-').map(Number);
  return h.mesReferencia.kwh / new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** Últimos `n` meses hasta el mes de referencia. */
export function mesesHastaReferencia(h: Pick<HogarCliente, 'mesReferencia' | 'meses'>, n = 15) {
  const i = h.meses.findIndex((m) => m.mes === h.mesReferencia.mes);
  return h.meses
    .slice(Math.max(0, i - n + 1), i + 1)
    .filter((m) => m.completo || m.mes === h.mesReferencia.mes);
}
