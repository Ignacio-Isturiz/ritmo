import type { Prioridad } from '../../domain/prioridad';

/** La razón principal sin repetir el ahorro (que tiene su propia columna). */
export const razonPrincipal = (p: Prioridad) => (p.razones[1] ?? p.razones[0] ?? '').replace(/\.$/, '');
/** Todas las razones menos el ahorro, en una línea. */
export const porqueTexto = (p: Prioridad) => p.razones.slice(1).join(' ') || p.razones[0] || '';
