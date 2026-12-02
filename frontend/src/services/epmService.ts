/** Repositorio del rol EPM: ve los 22 hogares, la mora y las prioridades. */
import { prioridades, TAMANO_LISTA, type Prioridad } from '../domain/prioridad';
import { hogarNino, modeloNino, type HogarNino, type ModeloNino } from '../domain/simuladorNino';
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
  /** Hogares y modelo del escenario medio del notebook para el simulador de El Niño. */
  async datosNino(): Promise<{ hogares: HogarNino[]; modelo: ModeloNino; sistema: Sistema }> {
    const { hogares, sistema } = await cargarFuente();
    const medio = sistema.nino.escenarios.find((e) => e.escenario === 'medio')!;
    return {
      hogares: hogares.map((h) => hogarNino(h, sistema.mora.umbral)),
      modelo: modeloNino(medio, hogares.length),
      sistema,
    };
  },
};

export type EpmService = typeof epmService;
