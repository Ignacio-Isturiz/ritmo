/** Rutas de la app. Un solo lugar para no repetir cadenas. */
export const RUTAS = {
  selector: '/',
  cliente: {
    inicio: '/cliente',
    consumo: '/cliente/consumo',
    pistas: '/cliente/consumo/pistas',
    nota: '/cliente/nota',
    plan: '/cliente/plan',
    simulador: '/cliente/plan/simulador',
    recibo: '/cliente/recibo',
    pagos: '/cliente/recibo/pagos',
    informe: '/cliente/informe',
    chat: '/cliente/chat',
    mas: '/cliente/mas',
  },
  epm: {
    panel: '/epm',
    prioridades: '/epm/prioridades',
    hogar: (id: string) => `/epm/hogar/${id}`,
    hogares: '/epm/hogares',
    productos: '/epm/hogares/productos',
    nino: '/epm/nino',
    ninoSimulador: '/epm/nino/simulador',
    analisis: '/epm/analisis',
    relaciones: '/epm/analisis/relaciones',
    datos: '/epm/analisis/datos',
    reportes: '/epm/reportes',
    chat: '/epm/chat',
    mas: '/epm/mas',
  },
} as const;

/** Hogar de ejemplo del rol Cliente (demo sin inicio de sesión). */
export const HOGAR_DEMO = 'H11';
