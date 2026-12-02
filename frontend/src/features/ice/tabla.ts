import type { HogarDatos, SegmentoId } from '../../domain/types';

export type Orden = 'consumo' | 'ice' | 'mora' | 'ritmo';
export type Filtro = SegmentoId | 'todos';

/** Filtro, búsqueda y orden de la Tabla ICE (función pura, probada). */
export function filtrarHogares(hs: HogarDatos[], codigo: string, seg: Filtro, orden: Orden): HogarDatos[] {
  const q = codigo.trim().toUpperCase().replaceAll(/[\s-]/g, '');
  const lista = hs.filter((h) => (seg === 'todos' || h.segmento === seg) && (!q || h.id.includes(q)));
  const clave: Record<Orden, (h: HogarDatos) => number> = {
    consumo: (h) => -h.kwhMes,
    ice: (h) => h.ice,
    mora: (h) => -h.mora.prob,
    ritmo: (h) => h.ritmo?.dia ?? 2, // los más nocturnos primero; no evaluables al final
  };
  return [...lista].sort((a, b) => clave[orden](a) - clave[orden](b));
}
