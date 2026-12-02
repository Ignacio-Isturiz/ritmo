/**
 * Único punto que lee los JSON de src/data/. Se cargan bajo demanda (import dinámico), así que la app
 * muestra su estado «cargando» mientras llegan. Para conectar un back real, cambiar solo este archivo.
 */
import type { HogarDatos, ProductoPortafolio, Sistema } from '../domain/types';

export interface Fuente {
  hogares: HogarDatos[];
  sistema: Sistema;
  portafolio: ProductoPortafolio[];
}

let cache: Promise<Fuente> | null = null;

export function cargarFuente(): Promise<Fuente> {
  if (!cache) {
    cache = Promise.all([
      import('../data/hogares.json'),
      import('../data/sistema.json'),
      import('../data/portafolio.json'),
    ])
      .then(([h, s, p]) => ({
        hogares: h.default as HogarDatos[],
        sistema: s.default as Sistema,
        portafolio: p.default as ProductoPortafolio[],
      }))
      .catch((e: unknown) => {
        cache = null; // permite reintentar
        throw e;
      });
  }
  return cache;
}

/** Códigos de los hogares, para el selector de la demo (solo códigos, ningún dato). */
export async function idsHogares(): Promise<string[]> {
  return (await cargarFuente()).hogares.map((h) => h.id).sort();
}

export class HogarNoEncontrado extends Error {
  constructor(public readonly id: string) {
    super(`No encontramos «${id}»`);
  }
}
