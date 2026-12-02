import { num } from '../../domain/formato';

/** MW con una décima; por debajo de 1 MW se muestra en kW (muestra de 22 hogares). */
export function potencia(mw: number): { valor: number; unidad: string; formato: (x: number) => string } {
  if (mw >= 1) return { valor: mw, unidad: 'MW', formato: (x) => num(x, 1) };
  if (mw >= 0.001) return { valor: mw * 1000, unidad: 'kW', formato: (x) => num(x, 1) };
  return { valor: mw * 1e6, unidad: 'W', formato: (x) => num(x) };
}
export function energia(gwh: number): { valor: number; unidad: string; formato: (x: number) => string } {
  if (gwh >= 1) return { valor: gwh, unidad: 'GWh', formato: (x) => num(x, 1) };
  if (gwh >= 0.001) return { valor: gwh * 1000, unidad: 'MWh', formato: (x) => num(x, 1) };
  return { valor: gwh * 1e6, unidad: 'kWh', formato: (x) => num(x) };
}

export const PASOS_NINO = [
  { titulo: 'Llueve menos', texto: 'Bajan los embalses y producir energía cuesta más.' },
  { titulo: 'La punta pesa más', texto: 'De 6 a 9 p. m. todos consumen a la vez: es la hora más cara.' },
  { titulo: 'RITMO ayuda', texto: 'Baja la punta, ahorra energía y avisa quién sufrirá el alza.' },
];
