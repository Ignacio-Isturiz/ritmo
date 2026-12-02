/** Repositorio del rol EPM: ve los 22 hogares, la mora y las prioridades. */
import type { HogarDatos, ProductoId, ProductoPortafolio, Sistema } from '../domain/types';
import type { HogarNino } from '../domain/simuladorNino';
import { cargarFuente, HogarNoEncontrado } from './datos';

/** La lista de prioridades muestra los 8 primeros. */
export const TAMANO_LISTA = 8;

export const epmService = {
  async hogares(): Promise<HogarDatos[]> {
    return (await cargarFuente()).hogares;
  },
  async hogar(id: string): Promise<HogarDatos> {
    const h = (await cargarFuente()).hogares.find((x) => x.id === id.toUpperCase());
    if (!h) throw new HogarNoEncontrado(id);
    return h;
  },
  async existe(id: string): Promise<boolean> {
    return (await cargarFuente()).hogares.some((x) => x.id === id.trim().toUpperCase());
  },
  async sistema(): Promise<Sistema> {
    return (await cargarFuente()).sistema;
  },
  async portafolio(): Promise<ProductoPortafolio[]> {
    return (await cargarFuente()).portafolio;
  },
  /** Los 8 primeros por puntaje (60 % ahorro + 40 % mora), en orden. */
  async prioridades(): Promise<HogarDatos[]> {
    const hs = (await cargarFuente()).hogares.filter(
      (h) => h.prioridad && h.prioridad.puesto <= TAMANO_LISTA,
    );
    return hs.sort((a, b) => a.prioridad!.puesto - b.prioridad!.puesto);
  },
  async candidatos(): Promise<Record<ProductoId, HogarDatos[]>> {
    const hs = (await cargarFuente()).hogares;
    const out = {} as Record<ProductoId, HogarDatos[]>;
    for (const p of (await cargarFuente()).portafolio)
      out[p.id] = hs.filter((h) => h.productos.some((x) => x.id === p.id));
    return out;
  },
  async datosNino(): Promise<{ hogares: HogarNino[]; sistema: Sistema }> {
    const { hogares, sistema } = await cargarFuente();
    return {
      hogares: hogares.map((h) => ({
        kwPunta: h.kwPunta,
        ahorroKwhMes: h.ahorro.kwhMes,
        kwhMes: h.kwhMes,
        prob: h.mora.prob,
      })),
      sistema,
    };
  },
};

export type EpmService = typeof epmService;
