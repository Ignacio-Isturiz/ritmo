/**
 * Funciones del ICE con la MISMA fórmula del notebook (pipeline/scoring.py): promedio ponderado de los
 * subíndices disponibles, con los pesos renormalizados si falta alguno.
 */
import { PESOS_ICE } from './catalogo';
import type { Banda, ClaveSub, Subindices } from './types';

export function ice(sub: Partial<Subindices>, sin: ClaveSub[] = []): number | null {
  let num = 0;
  let den = 0;
  for (const p of PESOS_ICE) {
    const v = sub[p.clave];
    if (sin.includes(p.clave) || v === null || v === undefined) continue;
    num += v * p.peso;
    den += p.peso;
  }
  return den ? Math.round((num / den) * 10) / 10 : null;
}

/**
 * Nota del rol Cliente: el ICE del notebook sin el subíndice de pago, porque ese subíndice es
 * 100 × (1 − probabilidad de mora) y el cliente no puede verla.
 */
export const iceEnergia = (sub: Partial<Subindices>) => ice(sub, ['pago']) ?? 0;

export function banda(x: number): Banda {
  if (x >= 60) return 'bueno';
  if (x >= 40) return 'medio';
  return 'atencion';
}

/** Pesos de las partes que ve el cliente (sin pago), renormalizados a 100 %. */
export function pesosEnergia() {
  const partes = PESOS_ICE.filter((p) => p.clave !== 'pago');
  const total = partes.reduce((a, p) => a + p.peso, 0);
  return partes.map((p) => ({ ...p, peso: p.peso / total }));
}

export function mediana(xs: number[]): number {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
