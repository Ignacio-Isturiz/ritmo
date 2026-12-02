import type { PerfilRitmo, RitmoHogar } from '../../domain/types';

export const COLOR_RITMO = { dia: '#d56b00', noche: '#2a6fb0' };

export const NOMBRE_RITMO: Record<PerfilRitmo, string> = {
  nocturno: 'Nocturno',
  mixto: 'Mixto',
  diurno: 'Diurno',
};

export const nombreRitmo = (r: RitmoHogar | null) => (r ? NOMBRE_RITMO[r.perfil] : 'No evaluable');

/** Porcentajes con un decimal que suman 100 (con enteros, 44,6 % se vería como el corte de 45 %). */
export function mezcla(dia: number): { dia: number; noche: number } {
  const d = Math.round(dia * 1000);
  return { dia: d / 10, noche: (1000 - d) / 10 };
}

/** Hora del pico de una curva de 24 valores, en lenguaje corriente. */
export function horaPico(curva: number[]): string {
  const h = curva.indexOf(Math.max(...curva));
  const doce = h % 12 || 12;
  return `${doce} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}
