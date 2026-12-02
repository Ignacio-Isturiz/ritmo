/** Repositorio del rol EPM: ve los 22 hogares, la mora y las prioridades. */
import { prioridades, TAMANO_LISTA, type Prioridad } from '../domain/prioridad';
import type { HogarDatos, ProductoPortafolio, Sistema } from '../domain/types';
import { cargarFuente, HogarNoEncontrado } from './datos';

export { TAMANO_LISTA };

export const epmService = {
  async hogares(): Promise<HogarDatos[]> {
    return (await cargarFuente()).hogares;
  },
  async hogar(id: string): Promise<HogarDatos> {
    const h = (await cargarFuente()).hogares.find((x) => x.id === id.toUpperCase());
    if (!h) throw new HogarNoEncontrado(id);
    return h;
  },
  async sistema(): Promise<Sistema> {
    return (await cargarFuente()).sistema;
  },
  async portafolio(): Promise<ProductoPortafolio[]> {
    return (await cargarFuente()).portafolio;
  },
  /** Todos los hogares en orden de atención (60 % ahorro + 40 % mora). */
  async prioridades(): Promise<Prioridad[]> {
    return prioridades((await cargarFuente()).hogares);
  },
};

export type EpmService = typeof epmService;
