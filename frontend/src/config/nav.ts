/**
 * Única fuente del menú. Alimenta el menú lateral (PC) y la barra inferior (celular):
 * mismos íconos, nombres y orden en los dos.
 */
import type { IconName } from '../ui/Icon';
import { RUTAS } from './routes';

export type Rol = 'cliente' | 'epm';

export interface ItemNav {
  id: string;
  label: string;
  /** Nombre corto para la barra inferior del celular. */
  labelCorto?: string;
  to: string;
  icon: IconName;
  /** Solo activo en la ruta exacta. */
  end?: boolean;
  /** Prefijos de otras rutas en las que también está activo. */
  activoEn?: string[];
}

export interface NavRol {
  principales: ItemNav[];
  mas: ItemNav[];
  rutaMas: string;
  inicio: string;
  /** «EPM · Analista», «Cliente · Hogar H11». */
  rolTexto: (hogar?: string) => string;
  /** Chip corto de la barra superior en celular. */
  chip: (hogar?: string) => string;
  /** Texto bajo la firma del menú lateral. */
  firma: string;
}

export const NAV: Record<Rol, NavRol> = {
  cliente: {
    principales: [
      { id: 'inicio', label: 'Inicio', to: RUTAS.cliente.inicio, icon: 'inicio', end: true },
      { id: 'consumo', label: 'Consumo', to: RUTAS.cliente.consumo, icon: 'consumo' },
      { id: 'plan', label: 'Mi plan / El Niño', labelCorto: 'Mi plan', to: RUTAS.cliente.plan, icon: 'plan' },
      { id: 'recibo', label: 'Recibo', to: RUTAS.cliente.recibo, icon: 'recibo' },
    ],
    mas: [
      { id: 'nota', label: 'Mi nota', to: RUTAS.cliente.nota, icon: 'nota' },
      { id: 'informe', label: 'Mi informe', to: RUTAS.cliente.informe, icon: 'informe' },
      { id: 'chat', label: 'Pregúntale a Ritmo', to: RUTAS.cliente.chat, icon: 'chat' },
    ],
    rutaMas: RUTAS.cliente.mas,
    inicio: RUTAS.cliente.inicio,
    rolTexto: (h) => `Cliente · Hogar ${h ?? ''}`.trim(),
    chip: (h) => `${h ?? 'Cliente'} · Cambiar`,
    firma: 'Tu ritmo de 24 horas',
  },
  epm: {
    principales: [
      { id: 'panel', label: 'Panel', to: RUTAS.epm.panel, icon: 'inicio', end: true },
      {
        id: 'hogares',
        label: 'Hogares / ICE',
        to: RUTAS.epm.hogares,
        icon: 'hogares',
        activoEn: ['/epm/hogar/'],
      },
      { id: 'nino', label: 'El Niño', to: RUTAS.epm.nino, icon: 'nino' },
      { id: 'prioridades', label: 'Prioridades', to: RUTAS.epm.prioridades, icon: 'prioridades' },
    ],
    mas: [
      { id: 'analisis', label: 'Análisis', to: RUTAS.epm.analisis, icon: 'analisis' },
      { id: 'reportes', label: 'Reportes', to: RUTAS.epm.reportes, icon: 'reportes' },
      { id: 'chat', label: 'Pregúntale a Ritmo', to: RUTAS.epm.chat, icon: 'chat' },
    ],
    rutaMas: RUTAS.epm.mas,
    inicio: RUTAS.epm.panel,
    rolTexto: () => 'EPM · Analista',
    chip: () => 'EPM · Cambiar',
    firma: 'El ritmo de los 22 hogares',
  },
};

/** Descripción corta de cada opción del grupo «Más» (pantalla Más en celular). */
export const DESCRIPCION_MAS: Record<string, string> = {
  'cliente:nota': 'Qué sube o baja tu nota',
  'cliente:informe': 'PDF de 3 páginas',
  'cliente:chat': 'Respuestas sobre tu hogar',
  'epm:analisis': 'Patrones, relaciones, datos y método',
  'epm:reportes': 'Tabla ICE, fichas, El Niño',
  'epm:chat': 'Rankings, diagnósticos y reportes',
};

/**
 * Qué opción del menú está activa. La ficha del hogar marca «Prioridades» si se abrió desde allí
 * (lo indica `desde`) y «Hogares» en los demás casos.
 */
function sinBarraFinal(ruta: string): string {
  let r = ruta;
  while (r.length > 1 && r.endsWith('/')) r = r.slice(0, -1);
  return r || '/';
}

export function itemActivo(rol: Rol, pathname: string, desde?: string): string | null {
  const nav = NAV[rol];
  const ruta = sinBarraFinal(pathname);
  if (desde && ruta.startsWith('/epm/hogar/')) {
    const it = [...nav.principales, ...nav.mas].find((i) => i.id === desde);
    if (it) return it.id;
  }
  for (const it of [...nav.principales, ...nav.mas]) {
    if (ruta === it.to) return it.id;
    if (!it.end && ruta.startsWith(it.to + '/')) return it.id;
    if (it.activoEn?.some((p) => ruta.startsWith(p))) return it.id;
  }
  if (ruta === nav.rutaMas) return 'mas';
  return null;
}

/** En la barra inferior, las opciones del grupo «Más» encienden el botón «Más». */
export function itemActivoMovil(rol: Rol, pathname: string, desde?: string): string | null {
  const id = itemActivo(rol, pathname, desde);
  if (id && NAV[rol].mas.some((i) => i.id === id)) return 'mas';
  return id;
}
