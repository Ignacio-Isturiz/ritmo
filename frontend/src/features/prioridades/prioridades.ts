import type { HogarDatos } from '../../domain/types';

/** La razón principal sin repetir el ahorro (que tiene su propia columna). */
export const razonPrincipal = (h: HogarDatos) =>
  (h.prioridad?.razones[1] ?? h.prioridad?.razones[0] ?? '').replace(/\.$/, '');
