/**
 * Lectura de lo que calcula el notebook del equipo (`outputs/`, `models/`, `pipeline/supuestos.py`).
 * Aquí no se calcula nada nuevo: solo se leen y se validan los archivos.
 */
import { join } from 'node:path';
import type {
  Banda,
  Confianza,
  ProductoId,
  RitmoHogar,
  SegmentoId,
  SenalId,
  Sistema,
  Uso,
} from '../../src/domain/types.ts';
import { leerCsv, leerTexto, numeroONull, type Fila } from './util.ts';

export interface IceNotebook {
  id: string;
  ice: number;
  banda: Banda;
  segmentoTexto: string;
  ritmo: RitmoHogar | null;
  sub: {
    permanente: number | null;
    pago: number | null;
    punta: number | null;
    intensidad: number | null;
    reactiva: number | null;
  };
  p5: number;
  p95: number;
  prob: number;
  kwhDia: number;
  autogeneracion: boolean;
  puesto: number;
}

export interface PistaNotebook {
  pista: string;
  confianza: string;
  evidencia: string;
}

export interface FichaNotebook {
  permanenteKw: number;
  pctPermanente: number;
  pctPunta: number;
  kwhPuntaDia: number;
  pistas: PistaNotebook[];
  facturasEtiquetadas: number;
  facturasConMora: number;
}

export interface Notebook {
  ice: Map<string, IceNotebook>;
  receta: Map<string, Fila[]>;
  plan: Map<string, Fila>;
  riesgo: Map<string, Fila[]>;
  nino: Fila[];
  fichas: Map<string, FichaNotebook>;
  umbralMora: number;
  ritmos: Sistema['ritmos'];
  usos: Map<string, Uso[]>;
  ventana: { desde: string; hasta: string };
  supuestos: Record<string, Record<string, unknown>>;
  resumen: string[];
}

const BANDAS: Record<string, Banda> = { bueno: 'bueno', medio: 'medio', atención: 'atencion' };

function leerRitmo(fila: Fila): RitmoHogar | null {
  if (fila.ritmo_dia === '') return null;
  const perfil = fila.perfil_ritmo;
  if (perfil !== 'nocturno' && perfil !== 'mixto' && perfil !== 'diurno')
    throw new Error(`Perfil de ritmo desconocido en tabla_ice.csv: ${perfil}`);
  return {
    dia: Number(fila.ritmo_dia),
    mitad1: Number(fila.ritmo_dia_mitad1),
    mitad2: Number(fila.ritmo_dia_mitad2),
    perfil,
    cambio: fila.cambio_ritmo === 'True',
  };
}

function leerIce(fila: Fila): IceNotebook {
  const banda = BANDAS[fila.banda];
  if (!banda) throw new Error(`Banda desconocida en tabla_ice.csv: ${fila.banda}`);
  return {
    id: fila.id_service,
    ice: Number(fila.ICE),
    banda,
    segmentoTexto: fila.segmento,
    ritmo: leerRitmo(fila),
    sub: {
      permanente: numeroONull(fila.sub_permanente),
      pago: numeroONull(fila.sub_pago),
      punta: numeroONull(fila.sub_punta),
      intensidad: numeroONull(fila.sub_intensidad),
      reactiva: numeroONull(fila.sub_reactiva),
    },
    p5: Number(fila.ice_p5),
    p95: Number(fila.ice_p95),
    prob: Number(fila.prob_mora_final),
    kwhDia: Number(fila.kwh_dia),
    autogeneracion: fila.autogeneracion === 'True',
    puesto: Number(fila.puesto),
  };
}

function leerUso(f: Fila): Uso {
  return {
    categoria: f.categoria as Uso['categoria'],
    kwhMes: Math.round(Number(f.kwh_mes) * 10) / 10,
    kwhPunta: Math.round(Number(f.kwh_mes_punta) * 10) / 10,
    kwhMin: Math.round(Number(f.kwh_mes_min) * 10) / 10,
    kwhMax: Math.round(Number(f.kwh_mes_max) * 10) / 10,
    fraccion: Math.round(Number(f.fraccion) * 1e3) / 1e3,
    estabilidad: f.estabilidad as Uso['estabilidad'],
  };
}

function agrupar(filas: Fila[]): Map<string, Fila[]> {
  const m = new Map<string, Fila[]>();
  for (const f of filas) m.set(f.id_service, [...(m.get(f.id_service) ?? []), f]);
  return m;
}

// ------------------------------------------------------------------ fichas_clientes.md

const RE_CONSUMO = /consumo permanente ([\d.]+) kW .*= (\d+)% del día/;
const RE_PUNTA = /En punta: (\d+)% del consumo \(([\d.]+) kWh\/día\)/;
const RE_PISTA = /^- ([a-z_]+): \*\*([^*]+)\*\* — (.+)$/;
const RE_MORA = /Facturas etiquetadas: (\d+) · con mora: (\d+)/;

function leerFicha(bloque: string): FichaNotebook {
  const lineas = bloque.split('\n');
  const consumo = RE_CONSUMO.exec(bloque);
  const punta = RE_PUNTA.exec(bloque);
  const mora = RE_MORA.exec(bloque);
  if (!consumo || !punta || !mora)
    throw new Error('fichas_clientes.md cambió de formato (consumo, punta o mora).');
  const inicio = lineas.findIndex((l) => l.startsWith('**Pistas de uso'));
  const fin = lineas.findIndex((l) => l.startsWith('**Mora'));
  const pistas = lineas
    .slice(inicio, fin)
    .map((l) => RE_PISTA.exec(l))
    .filter((m): m is RegExpExecArray => m !== null)
    .map((m) => ({ pista: m[1], confianza: m[2], evidencia: m[3] }));
  return {
    permanenteKw: Number(consumo[1]),
    pctPermanente: Number(consumo[2]) / 100,
    pctPunta: Number(punta[1]) / 100,
    kwhPuntaDia: Number(punta[2]),
    pistas,
    facturasEtiquetadas: Number(mora[1]),
    facturasConMora: Number(mora[2]),
  };
}

function leerFichas(ruta: string): Map<string, FichaNotebook> {
  const fichas = new Map<string, FichaNotebook>();
  for (const bloque of leerTexto(ruta).split(/^## /m).slice(1)) {
    const id = /^(H\d+)/.exec(bloque)?.[1];
    if (id) fichas.set(id, leerFicha(bloque));
  }
  return fichas;
}

// ------------------------------------------------------------------ supuestos.py

/** Lee los escenarios de un supuesto de pipeline/supuestos.py: `"nombre": { ... "escenarios": {...} }`. */
function escenariosDe(py: string, nombre: string): Record<string, unknown> {
  const i = py.indexOf(`"${nombre}"`);
  if (i < 0) throw new Error(`pipeline/supuestos.py no tiene el supuesto «${nombre}».`);
  const bloque = /"escenarios":\s*(\{[^}]*\})/.exec(py.slice(i));
  if (!bloque) throw new Error(`No se pudieron leer los escenarios de «${nombre}».`);
  return JSON.parse(bloque[1]) as Record<string, unknown>;
}

const NOMBRES_SUPUESTOS = [
  'horas_punta',
  'alza_tarifa',
  'adopcion',
  'reduccion_carga_permanente',
  'desplazamiento_punta',
  'destino_desplazamiento',
  'ahorro_conducta_nino',
];

export function leerNotebook(raiz: string): Notebook {
  const out = join(raiz, 'outputs');
  const ice = new Map(leerCsv(join(out, 'tabla_ice.csv')).map((f) => [f.id_service, leerIce(f)]));
  const resumen = leerTexto(join(out, 'resumen.md'));
  const ventana = /ventana común (\d{4}-\d\d-\d\d) a (\d{4}-\d\d-\d\d)/.exec(resumen);
  if (!ventana) throw new Error('outputs/resumen.md no indica la ventana común.');
  const explica = /explican (\d+)% de la variación entre días/.exec(resumen);
  if (!explica) throw new Error('outputs/resumen.md no indica cuánto explican los ritmos.');
  const curvas = leerCsv(join(out, 'ritmos_curvas.csv'));
  const py = leerTexto(join(raiz, 'pipeline', 'supuestos.py'));
  const config = JSON.parse(leerTexto(join(raiz, 'models', 'mora_config.json'))) as { umbral: number };
  return {
    ice,
    receta: agrupar(leerCsv(join(out, 'receta.csv'))),
    plan: new Map(leerCsv(join(out, 'plan_nino.csv')).map((f) => [f.id_service, f])),
    riesgo: agrupar(leerCsv(join(out, 'riesgo_alza.csv'))),
    nino: leerCsv(join(out, 'nino_resumen.csv')),
    fichas: leerFichas(join(out, 'fichas_clientes.md')),
    usos: new Map(
      [...agrupar(leerCsv(join(out, 'desagregacion.csv')))].map(([id, filas]) => [id, filas.map(leerUso)]),
    ),
    umbralMora: config.umbral,
    ritmos: {
      dia: curvas.map((f) => Math.round(Number(f.dia) * 1e4) / 1e4),
      noche: curvas.map((f) => Math.round(Number(f.noche) * 1e4) / 1e4),
      explica: Number(explica[1]) / 100,
    },
    ventana: { desde: ventana[1], hasta: ventana[2] },
    supuestos: Object.fromEntries(NOMBRES_SUPUESTOS.map((n) => [n, escenariosDe(py, n)])),
    resumen: resumen
      .split('\n')
      .filter((l) => l.startsWith('- **'))
      .map((l) => l.replaceAll('**', '').slice(2)),
  };
}

// ------------------------------------------------------------------ traducciones al contrato del front

const RASGOS: [string, SegmentoId][] = [
  ['punta alta', 'punta'],
  ['permanente alto', 'permanente'],
  ['diurno alto', 'diurno'],
  ['reactiva alta', 'reactiva'],
  ['autogenera', 'autogenera'],
  ['sin rasgo', 'sinRasgo'],
];

export function segmentoId(texto: string): SegmentoId {
  const r = RASGOS.find(([t]) => texto.includes(t));
  if (!r) throw new Error(`Segmento desconocido: ${texto}`);
  return r[1];
}

export function nivelConsumo(texto: string): 'bajo' | 'medio' | 'alto' {
  if (texto.includes('consumo alto')) return 'alto';
  if (texto.includes('consumo medio')) return 'medio';
  return 'bajo';
}

const CONFIANZAS: Record<string, Confianza> = {
  alta: 'alta',
  media: 'media',
  baja: 'baja',
  'sin evidencia': 'sin',
  'no evaluable': 'noEvaluable',
};
export const confianza = (t: string): Confianza => CONFIANZAS[t] ?? 'sin';

export const SENAL_DE_PISTA: Record<string, SenalId> = {
  carga_permanente: 'base',
  uso_en_punta: 'punta',
  eventos_alta_potencia: 'potencia',
  componente_reactiva: 'motores',
  consumo_diurno: 'diurno',
  autogeneracion: 'solar',
};

export const esProducto = (codigo: string): codigo is ProductoId =>
  ['EFICIENCIA', 'SOLAR', 'SOLAR_COMUNITARIA', 'SOLAR_BATERIAS', 'EPM_A_TU_PUERTA', 'PREPAGO'].includes(
    codigo,
  );
