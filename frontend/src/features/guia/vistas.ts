/**
 * Pantallas (y tarjetas) a las que el asistente puede llevar a la persona con «Llévame allá».
 * Los identificadores son los mismos de la herramienta `llevar_a_vista` del backend.
 */
import { RUTAS } from '../../config/routes';

export interface Vista {
  titulo: string;
  ruta: (hogar?: string) => string;
  /** Ancla de la tarjeta que se resalta al llegar (ver `anclas.ts`). */
  ancla?: string;
}

const fija = (r: string) => () => r;

export const VISTAS_EPM = {
  panel: { titulo: 'Panel general', ruta: fija(RUTAS.epm.panel), ancla: 'kpis' },
  alertas: { titulo: 'Alertas del panel', ruta: fija(RUTAS.epm.panel), ancla: 'alertas' },
  hogares: { titulo: 'Tabla ICE', ruta: fija(RUTAS.epm.hogares), ancla: 'tabla-ice' },
  productos: { titulo: 'Hogares por producto', ruta: fija(RUTAS.epm.productos), ancla: 'productos' },
  ficha: { titulo: 'Ficha del hogar', ruta: (h) => RUTAS.epm.hogar(h ?? 'H01'), ancla: 'resumen-ficha' },
  nino: { titulo: 'El Niño', ruta: fija(RUTAS.epm.nino), ancla: 'resumen' },
  nino_donde: { titulo: 'El Niño: dónde ahorrar', ruta: fija(RUTAS.epm.nino), ancla: 'donde' },
  nino_quien: { titulo: 'El Niño: a quién ayudar', ruta: fija(RUTAS.epm.nino), ancla: 'quien' },
  prioridades: { titulo: 'Prioridades', ruta: fija(RUTAS.epm.prioridades), ancla: 'atender' },
  prioridades_rinde: {
    titulo: 'Dónde rinde más una visita',
    ruta: fija(RUTAS.epm.prioridades),
    ancla: 'rinde',
  },
  patrones_curvas: { titulo: 'Curvas por segmento', ruta: fija(RUTAS.epm.analisis), ancla: 'curvas' },
  patrones_semana: {
    titulo: 'Entre semana y fin de semana',
    ruta: fija(RUTAS.epm.analisis),
    ancla: 'semana',
  },
  patrones_calor: { titulo: 'Mapa de calor hora y día', ruta: fija(RUTAS.epm.analisis), ancla: 'calor' },
  patrones_meses: { titulo: 'Mes a mes', ruta: fija(RUTAS.epm.analisis), ancla: 'mes' },
  relaciones: { titulo: 'Correlaciones', ruta: fija(RUTAS.epm.relaciones), ancla: 'corr' },
  relaciones_reactiva: {
    titulo: 'Reactiva y probabilidad de mora',
    ruta: fija(RUTAS.epm.relaciones),
    ancla: 'rm',
  },
  datos_calidad: { titulo: 'Calidad de los datos', ruta: fija(RUTAS.epm.datos), ancla: 'calidad' },
  datos_pesos: { titulo: 'Por qué estos pesos', ruta: fija(RUTAS.epm.datos), ancla: 'pesos' },
  reportes: { titulo: 'Reportes', ruta: fija(RUTAS.epm.reportes), ancla: 'fichas' },
} satisfies Record<string, Vista>;

export const VISTAS_CLIENTE = {
  inicio: { titulo: 'Inicio', ruta: fija(RUTAS.cliente.inicio), ancla: 'nota-inicio' },
  consumo_cuando: { titulo: 'Cuándo usas la energía', ruta: fija(RUTAS.cliente.consumo), ancla: 'cuando' },
  consumo_semana: { titulo: 'Tu semana típica', ruta: fija(RUTAS.cliente.consumo), ancla: 'cuando' },
  consumo_meses: { titulo: 'Mes a mes', ruta: fija(RUTAS.cliente.consumo), ancla: 'cuando' },
  en_que_se_va: { titulo: 'En qué se va', ruta: fija(RUTAS.cliente.pistas), ancla: 'pistas' },
  nota: { titulo: 'Mi nota', ruta: fija(RUTAS.cliente.nota), ancla: 'sube' },
  plan: { titulo: 'Mi plan', ruta: fija(RUTAS.cliente.plan), ancla: 'pasos-plan' },
  plan_nino: { titulo: 'Mi plan ante El Niño', ruta: fija(RUTAS.cliente.plan), ancla: 'nino' },
  simulador: { titulo: 'Simulador', ruta: fija(RUTAS.cliente.simulador), ancla: 'comparacion' },
  recibo: { titulo: 'Recibo explicado', ruta: fija(RUTAS.cliente.recibo), ancla: 'recibo' },
  reactiva: { titulo: 'Cobro de reactiva', ruta: fija(RUTAS.cliente.recibo), ancla: 'cambiar' },
  pagos: { titulo: 'Mis pagos', ruta: fija(RUTAS.cliente.pagos), ancla: 'historial' },
  informe: { titulo: 'Mi informe', ruta: fija(RUTAS.cliente.informe), ancla: 'informe' },
} satisfies Record<string, Vista>;

export type VistaId = keyof typeof VISTAS_EPM | keyof typeof VISTAS_CLIENTE;

export function buscarVista(rol: 'epm' | 'cliente', id: string): Vista | undefined {
  const tabla: Record<string, Vista> = rol === 'epm' ? VISTAS_EPM : VISTAS_CLIENTE;
  return tabla[id];
}

/** Palabras que llevan a cada vista cuando la IA no ofreció el botón (respaldo simple, en orden). */
const PISTAS: Record<'epm' | 'cliente', [RegExp, string][]> = {
  epm: [
    [/ni[ñn]o/i, 'nino'],
    [/prioridad|atender|visitar|qui[eé]n.*primero/i, 'prioridades'],
    [/mora/i, 'prioridades'],
    [/producto|portafolio|receta/i, 'productos'],
    [/calor|hora|semana|fin de semana|patr[oó]n|segmento/i, 'patrones_curvas'],
    [/mes a mes|mensual|diciembre|meses/i, 'patrones_meses'],
    [/correlaci|relaci[oó]n/i, 'relaciones'],
    [/reactiva/i, 'relaciones_reactiva'],
    [/calidad|datos|m[eé]todo/i, 'datos_calidad'],
    [/peso/i, 'datos_pesos'],
    [/informe|reporte|excel|pdf/i, 'reportes'],
    [/\bice\b|ranking|tabla/i, 'hogares'],
    [/alerta/i, 'alertas'],
  ],
  cliente: [
    [/ni[ñn]o/i, 'plan_nino'],
    [/nota|ice/i, 'nota'],
    [/pista|nilm|en qu[eé] se (me )?va|aparato|nevera|ducha|lavadora/i, 'en_que_se_va'],
    [/simul|si cumplo/i, 'simulador'],
    [/plan|ahorr/i, 'plan'],
    [/reactiva/i, 'reactiva'],
    [/pago|pagu[eé]|al d[ií]a|debo/i, 'pagos'],
    [/recibo|cobr|factura/i, 'recibo'],
    [/semana/i, 'consumo_semana'],
    [/mes/i, 'consumo_meses'],
    [/hora|cu[aá]ndo|consum/i, 'consumo_cuando'],
    [/informe|pdf/i, 'informe'],
  ],
};

/**
 * Vista que corresponde a una pregunta. En EPM, un código de hogar (H01 a H22) lleva a su ficha.
 * Devuelve null si nada encaja o si la persona ya está en esa pantalla.
 */
export function sugerirVista(
  rol: 'epm' | 'cliente',
  pregunta: string,
  rutaActual: string,
): { vista: string; hogar: string | null } | null {
  const hogar = rol === 'epm' ? (/\bh\s?(\d{2})\b/i.exec(pregunta)?.[1] ?? null) : null;
  const elegida = hogar
    ? { vista: 'ficha', hogar: `H${hogar}` }
    : PISTAS[rol].map(([re, vista]) => (re.test(pregunta) ? { vista, hogar: null } : null)).find(Boolean);
  if (!elegida) return null;
  const v = buscarVista(rol, elegida.vista);
  if (!v || v.ruta(elegida.hogar ?? undefined) === rutaActual) return null;
  return elegida;
}
