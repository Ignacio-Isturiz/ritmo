import { num } from '../../domain/formato';
import type { HogarNino } from '../../domain/simuladorNino';
import type { HogarDatos } from '../../domain/types';

export const aNino = (h: HogarDatos): HogarNino => ({
  kwPunta: h.kwPunta,
  ahorroKwhMes: h.ahorro.kwhMes,
  kwhMes: h.kwhMes,
  prob: h.mora.prob,
});

/** MW con una décima; por debajo de 1 MW se muestra en kW (muestra de 22 hogares). */
export function potencia(mw: number): { valor: number; unidad: string; formato: (x: number) => string } {
  if (mw >= 1) return { valor: mw, unidad: 'MW', formato: (x) => num(x, 1) };
  return { valor: mw * 1000, unidad: 'kW', formato: (x) => num(x, 2) };
}
export function energia(gwh: number): { valor: number; unidad: string; formato: (x: number) => string } {
  if (gwh >= 1) return { valor: gwh, unidad: 'GWh', formato: (x) => num(x) };
  return { valor: gwh * 1000, unidad: 'MWh', formato: (x) => num(x, 1) };
}

export const PASOS_NINO = [
  { titulo: 'Llueve menos', texto: 'Bajan los embalses y producir energía cuesta más.' },
  { titulo: 'La punta pesa más', texto: 'De 6 a 10 p. m. todos consumen a la vez: es la hora más cara.' },
  { titulo: 'RITMO ayuda', texto: 'Baja la punta, ahorra energía y avisa quién sufrirá el alza.' },
];
