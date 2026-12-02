/** El Niño: lecturas del plan del notebook. Aquí solo se agrupa y ordena; no se cambian supuestos. */
import type { CategoriaUso, HogarDatos, Uso } from './types';

export const CATEGORIAS: CategoriaUso[] = ['base', 'noche', 'motores', 'potentes', 'sin_identificar'];

export interface UsoSistema {
  categoria: CategoriaUso;
  kwhMes: number;
  kwhPunta: number;
  /** Parte del consumo de todo el día y parte del consumo de 6 a 9 p. m. */
  parte: number;
  partePunta: number;
}

/** Reparto estimado (NILM) de los hogares juntos. */
export function usosDelSistema(hogares: { usos: Uso[] }[]): UsoSistema[] {
  const usos = hogares.flatMap((h) => h.usos);
  const suma = (xs: Uso[], k: 'kwhMes' | 'kwhPunta') => xs.reduce((a, u) => a + u[k], 0);
  const total = suma(usos, 'kwhMes') || 1;
  const punta = suma(usos, 'kwhPunta') || 1;
  return CATEGORIAS.map((categoria) => {
    const del = usos.filter((u) => u.categoria === categoria);
    const kwhMes = suma(del, 'kwhMes');
    const kwhPunta = suma(del, 'kwhPunta');
    return { categoria, kwhMes, kwhPunta, parte: kwhMes / total, partePunta: kwhPunta / punta };
  });
}

/** El uso identificado más grande y el que le sigue (sin contar «Otros equipos»). */
export function focos(usos: Uso[]): Uso[] {
  return usos
    .filter((u) => u.categoria !== 'sin_identificar')
    .sort((a, b) => b.kwhMes - a.kwhMes)
    .slice(0, 2);
}

export interface CasoNino {
  hogar: HogarDatos;
  focos: Uso[];
  reciboSin: number;
  reciboCon: number;
  /** Cumpliendo el plan deja de estar en riesgo. */
  sale: boolean;
}

/** Casas que quedarían en apuros con el alza. Primero las que ni cumpliendo el plan salen. */
export function casasEnApuros(hogares: HogarDatos[]): CasoNino[] {
  const exceso = (c: CasoNino) => c.reciboCon - (c.hogar.nino.capacidad ?? 0);
  return hogares
    .filter((h) => h.nino.enRiesgoSin)
    .map((h) => ({
      hogar: h,
      focos: focos(h.usos),
      reciboSin: h.nino.facturaRef + h.nino.alzaSinPlan,
      reciboCon: h.nino.facturaRef + h.nino.alzaConPlan,
      sale: !h.nino.enRiesgoCon,
    }))
    .sort((a, b) => Number(a.sale) - Number(b.sale) || exceso(b) - exceso(a));
}
