/**
 * ETL ligero: CSV del reto -> src/data/*.json
 *
 * Uso:  node scripts/build-data.ts <carpeta-con-los-csv> [--mora ../outputs/tabla_ice.csv]
 *       (por defecto: ../data/raw y ../outputs/tabla_ice.csv)
 *
 * Calcula perfiles de 24 h, kWh/día, consumo permanente (percentil 10), % en punta (6 a 10 p. m.),
 * reactiva por kWh, segmentos (reglas sobre la forma del perfil), pistas NILM, ICE (5 subíndices),
 * portafolio (máx. 3 productos con su señal), plan, recibo, pagos y mora.
 * La probabilidad de mora viene del modelo supervisado del notebook si existe su salida;
 * si no, se estima con el historial de pagos (ver docs/decisiones/007).
 *
 * Node 24 ejecuta TypeScript directamente (solo sintaxis borrable).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  Alerta,
  Banda,
  ConceptoRecibo,
  Confianza,
  Factura,
  HogarDatos,
  LineaRecibo,
  MesConsumo,
  NivelMora,
  PasoPlan,
  Pista,
  ProductoId,
  ProductoPortafolio,
  ProductoRecomendado,
  Recibo,
  SegmentoId,
  SenalId,
  Sistema,
  Subindices,
} from '../src/domain/types.ts';

// ---------------------------------------------------------------- supuestos (documentados)
const PUNTA = [18, 19, 20, 21]; // 6 a 10 p. m.
const DIA = [9, 10, 11, 12, 13, 14, 15, 16];
const DIAS_MES = 30.4;
const UMBRAL_CAIDA = 0.25; // día < 25 % de la mediana del hogar…
const DIAS_MIN_CAIDA = 3; // …durante al menos 3 días seguidos
const UMBRAL_PICO_KWH = 0.6; // una hora por encima de 0,6 kWh = alta potencia
const SUPUESTOS: Sistema['supuestos'] = {
  reduccionPunta: 0.15, // cada hogar que participa baja 15 % su demanda en punta
  reduccionPermanente: 0.2, // cada acción sobre la carga base baja 20 % el permanente
  solarDia: 0.5, // paneles: cubren 50 % del consumo de 9 a. m. a 5 p. m.
  comunitariaPunta: 0.3, // solar comunitaria / baterías: 30 % del consumo en punta
  reactivaEpm: 0.5, // mantenimiento de motores: baja 50 % la reactiva en exceso
  elasticidadMora: 1.5, // el alza sube la probabilidad de mora 1,5 veces su porcentaje
  reduccionEfectoMax: 0.35, // el ahorro del plan compensa el alza en la factura, hasta 35 %
  umbralRiesgo: 0.3, // probabilidad desde la que un hogar está «en riesgo»
  umbralMoraAlta: 0.5,
};
const MAX_SUBIDA_ICE = 15;
const PESOS = { punta: 0.3, permanente: 0.25, similares: 0.2, regularidad: 0.15, reactiva: 0.1 };

// ---------------------------------------------------------------- argumentos
const aqui = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (k: string) => {
  const i = args.indexOf(k);
  return i >= 0 ? args[i + 1] : undefined;
};
const RAW = resolve(
  args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--mora') ?? join(aqui, '../../data/raw'),
);
const MORA_CSV = resolve(opt('--mora') ?? join(aqui, '../../outputs/tabla_ice.csv'));
const OUT = join(aqui, '../src/data');

// ---------------------------------------------------------------- utilidades
function leerCsv(nombre: string): Record<string, string>[] {
  const ruta = join(RAW, nombre);
  if (!existsSync(ruta)) throw new Error(`Falta ${ruta}. Pasa la carpeta de los CSV como argumento.`);
  let txt = readFileSync(ruta, 'utf8');
  if (txt.charCodeAt(0) === 0xfeff) txt = txt.slice(1);
  return parseCsv(txt);
}

/** CSV RFC 4180: comillas dobles, comas y saltos de línea dentro de campos. */
function parseCsv(txt: string): Record<string, string>[] {
  const filas: string[][] = [];
  let fila: string[] = [];
  let campo = '';
  let enComillas = false;
  for (let i = 0; i < txt.length; i++) {
    const ch = txt[i];
    if (enComillas) {
      if (ch === '"') {
        if (txt[i + 1] === '"') {
          campo += '"';
          i++;
        } else enComillas = false;
      } else campo += ch;
    } else if (ch === '"') enComillas = true;
    else if (ch === ',') {
      fila.push(campo);
      campo = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && txt[i + 1] === '\n') i++;
      fila.push(campo);
      campo = '';
      if (fila.length > 1 || fila[0] !== '') filas.push(fila);
      fila = [];
    } else campo += ch;
  }
  if (campo !== '' || fila.length) {
    fila.push(campo);
    filas.push(fila);
  }
  const [cab, ...resto] = filas;
  return resto.map((f) => Object.fromEntries(cab.map((c, i) => [c, f[i] ?? ''])));
}

/** Lista con sintaxis de Python (comillas simples, None, True) -> objetos. */
function listaPython(s: string): Record<string, unknown>[] {
  if (!s || !s.trim()) return [];
  const json = s
    .replace(/'/g, '"')
    .replace(/\bNone\b/g, 'null')
    .replace(/\bTrue\b/g, 'true')
    .replace(/\bFalse\b/g, 'false')
    .replace(/\bnan\b/g, 'null');
  return JSON.parse(json) as Record<string, unknown>[];
}

/** Algunas facturas repiten el bloque de conceptos 2 o 3 veces: se queda una copia. */
function sinBloquesRepetidos<T>(xs: T[]): T[] {
  const k = (x: T) => JSON.stringify(x);
  for (let p = 1; p <= xs.length / 2; p++) {
    if (xs.length % p) continue;
    if (xs.every((x, i) => k(x) === k(xs[i % p]))) return xs.slice(0, p);
  }
  return xs;
}

const r1 = (x: number) => Math.round(x * 10) / 10;
const r2 = (x: number) => Math.round(x * 100) / 100;
const r3 = (x: number) => Math.round(x * 1000) / 1000;
const suma = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const media = (xs: number[]) => (xs.length ? suma(xs) / xs.length : 0);
function cuantil(xs: number[], q: number): number {
  const s = [...xs].sort((a, b) => a - b);
  const pos = (s.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return s[lo] + (s[hi] - s[lo]) * (pos - lo);
}
const mediana = (xs: number[]) => cuantil(xs, 0.5);
function pearson(a: number[], b: number[]): number {
  const ma = media(a);
  const mb = media(b);
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < a.length; i++) {
    num += (a[i] - ma) * (b[i] - mb);
    da += (a[i] - ma) ** 2;
    db += (b[i] - mb) ** 2;
  }
  return da && db ? num / Math.sqrt(da * db) : 0;
}
/** Rango medio (0 = mejor). `menorEsMejor`: el valor más bajo recibe la mejor nota. */
function notaPorRango(valores: number[], menorEsMejor: boolean): number[] {
  const n = valores.length;
  return valores.map((v) => {
    const mejores = valores.filter((w) => (menorEsMejor ? w < v : w > v)).length;
    const empates = valores.filter((w) => w === v).length - 1;
    const rango = mejores + empates / 2; // 0 … n-1
    return Math.round(95 - (75 * rango) / (n - 1)); // de 95 (mejor) a 20 (peor)
  });
}
const banda = (ice: number): Banda =>
  ice >= 80 ? 'eficiente' : ice >= 60 ? 'estable' : ice >= 40 ? 'ajustar' : 'desordenado';

const diaUtc = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};
const keyDe = (t: number) => new Date(t).toISOString().slice(0, 10);
const DIA_MS = 86_400_000;
/** Lunes = 0. */
const diaSemana = (key: string) => (new Date(diaUtc(key)).getUTCDay() + 6) % 7;
const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];
const fechaLarga = (key: string) => {
  const [, m, d] = key.split('-').map(Number);
  return `${d} de ${MESES[m - 1]}`;
};
const kwh2 = (x: number) => x.toFixed(2).replace('.', ',');
const pct = (x: number) => `${Math.round(x * 100)} %`;

// ---------------------------------------------------------------- 1. consumos
console.log(`Leyendo CSV de ${RAW}`);
interface Dia {
  key: string;
  kwh: number[]; // 24, NaN si falta
  iny: number;
  rex: number;
  horas: number;
}
const porHogar = new Map<string, Map<string, Dia>>();
let lecturas = 0;
let negativos = 0;
let ceros = 0;
const cerosPorHogar = new Map<string, number>();
const vistos = new Set<string>();
let duplicados = 0;
let primera = '9999';
let ultima = '0000';
{
  let txt = readFileSync(join(RAW, 'consumos.csv'), 'utf8');
  if (txt.charCodeAt(0) === 0xfeff) txt = txt.slice(1);
  const lineas = txt.split(/\r?\n/);
  const cab = lineas[0].split(',');
  const ix = (c: string) => cab.indexOf(c);
  const [iId, iDate, iCons, iInj, iRex] = ['id_service', 'date', 'cons', 'injec', 'reactive_ex'].map(ix);
  for (let n = 1; n < lineas.length; n++) {
    const l = lineas[n];
    if (!l) continue;
    const c = l.split(',');
    const id = c[iId];
    const fecha = c[iDate];
    const clave = id + fecha;
    if (vistos.has(clave)) {
      duplicados++;
      continue;
    }
    vistos.add(clave);
    const cons = Number(c[iCons]);
    if (!Number.isFinite(cons)) continue;
    if (cons < 0) {
      negativos++;
      continue;
    }
    lecturas++;
    if (cons === 0) {
      ceros++;
      cerosPorHogar.set(id, (cerosPorHogar.get(id) ?? 0) + 1);
    }
    const key = fecha.slice(0, 10);
    const h = Number(fecha.slice(11, 13));
    if (key < primera) primera = key;
    if (key > ultima) ultima = key;
    let dias = porHogar.get(id);
    if (!dias) porHogar.set(id, (dias = new Map()));
    let d = dias.get(key);
    if (!d) dias.set(key, (d = { key, kwh: Array(24).fill(NaN), iny: 0, rex: 0, horas: 0 }));
    if (Number.isNaN(d.kwh[h])) d.horas++;
    d.kwh[h] = cons;
    d.iny += Number(c[iInj]) || 0;
    d.rex += Number(c[iRex]) || 0;
  }
}
const IDS = [...porHogar.keys()].sort();
console.log(`${lecturas} lecturas · ${IDS.length} hogares · ${primera} a ${ultima}`);

// Días completos, caídas bruscas y ventana común
interface InfoHogar {
  id: string;
  dias: Dia[]; // completos, ordenados
  caidos: Set<string>;
  aviso: { desde: string } | null;
  horasIny: number;
  primero: string;
  ultimo: string;
  esperadas: number;
  presentes: number;
}
const info = new Map<string, InfoHogar>();
for (const id of IDS) {
  const todos = [...porHogar.get(id)!.values()].sort((a, b) => a.key.localeCompare(b.key));
  const completos = todos.filter((d) => d.horas === 24);
  // Inyecta si entrega energía a la red al menos 10 días con más de 0,5 kWh
  const inyecta = todos.filter((d) => d.iny > 0.5).length >= 10;
  const caidos = new Set<string>();
  let aviso: InfoHogar['aviso'] = null;
  if (!inyecta) {
    const med = mediana(completos.map((d) => suma(d.kwh)));
    // series diarias consecutivas (incluye días incompletos con su suma parcial)
    let racha: string[] = [];
    const cerrar = (final: boolean) => {
      if (racha.length >= DIAS_MIN_CAIDA) {
        racha.forEach((k) => caidos.add(k));
        if (final) aviso = { desde: racha[0] };
      }
      racha = [];
    };
    todos.forEach((d, i) => {
      const parcial = d.horas < 24;
      const total = suma(d.kwh.filter((x) => !Number.isNaN(x)));
      const bajo = parcial ? total / d.horas < (UMBRAL_CAIDA * med) / 24 : total < UMBRAL_CAIDA * med;
      if (bajo) racha.push(d.key);
      else cerrar(false);
      if (i === todos.length - 1) cerrar(true);
    });
  }
  const primero = todos[0].key;
  const ultimo = todos[todos.length - 1].key;
  info.set(id, {
    id,
    dias: completos,
    caidos,
    aviso,
    horasIny: inyecta ? 1 : 0,
    primero,
    ultimo,
    esperadas: 0,
    presentes: suma(todos.map((d) => d.horas)),
  });
}
// Horas con dato: entre la primera y la última lectura de cada hogar
let esperadas = 0;
let presentes = 0;
for (const id of IDS) {
  const dias = [...porHogar.get(id)!.values()];
  const horasTodas = dias
    .flatMap((d) => d.kwh.map((x, h) => (Number.isNaN(x) ? null : `${d.key} ${String(h).padStart(2, '0')}`)))
    .filter(Boolean) as string[];
  horasTodas.sort();
  const ini = horasTodas[0];
  const fin = horasTodas[horasTodas.length - 1];
  const t = (s: string) => diaUtc(s.slice(0, 10)) + Number(s.slice(11)) * 3_600_000;
  esperadas += (t(fin) - t(ini)) / 3_600_000 + 1;
  presentes += horasTodas.length;
}
const horasConDato = presentes / esperadas;

const vIni = keyDe(Math.max(...IDS.map((id) => diaUtc(info.get(id)!.primero))) + DIA_MS);
const vFin = keyDe(Math.min(...IDS.map((id) => diaUtc(info.get(id)!.ultimo)))); // exclusivo
console.log(`Ventana de la nota: ${vIni} a ${vFin} (exclusivo)`);

// ---------------------------------------------------------------- 2. variables por hogar
interface Variables {
  id: string;
  inyecta: boolean;
  kwhDia: number;
  permanente: number;
  pctPunta: number;
  pctDia: number;
  rexPorKwh: number;
  diasConPicos: number;
  picosPorHora: number[];
  p99: number;
  regularidad: number;
  perfil24: number[];
  perfilSemana: number[][];
  perfilLab: number[];
  perfilFinde: number[];
  diasValidos: number;
  tardeNoche: number; // media 18–23 / media 12–17
}
const vars = new Map<string, Variables>();
for (const id of IDS) {
  const inf = info.get(id)!;
  const dias = inf.dias.filter((d) => d.key >= vIni && d.key < vFin && !inf.caidos.has(d.key));
  const horas = dias.flatMap((d) => d.kwh);
  const total = suma(horas);
  const perfil24 = Array.from({ length: 24 }, (_, h) => media(dias.map((d) => d.kwh[h])));
  const semana = Array.from({ length: 7 }, (_, w) => {
    const ds = dias.filter((d) => diaSemana(d.key) === w);
    return Array.from({ length: 24 }, (_, h) => media(ds.map((d) => d.kwh[h])));
  });
  const lab = dias.filter((d) => diaSemana(d.key) < 5);
  const fin = dias.filter((d) => diaSemana(d.key) >= 5);
  const picosPorHora = Array(24).fill(0);
  let conPico = 0;
  for (const d of dias) {
    let alguno = false;
    d.kwh.forEach((x, h) => {
      if (x > UMBRAL_PICO_KWH) {
        picosPorHora[h]++;
        alguno = true;
      }
    });
    if (alguno) conPico++;
  }
  const corr = dias.map((d) => pearson(d.kwh, perfil24)).filter((x) => Number.isFinite(x));
  const mediaRango = (hs: number[]) => media(hs.map((h) => perfil24[h]));
  vars.set(id, {
    id,
    inyecta: inf.horasIny > 0,
    kwhDia: total / dias.length,
    permanente: cuantil(horas, 0.1),
    pctPunta: suma(dias.flatMap((d) => PUNTA.map((h) => d.kwh[h]))) / total,
    pctDia: suma(dias.flatMap((d) => DIA.map((h) => d.kwh[h]))) / total,
    rexPorKwh: suma(dias.map((d) => d.rex)) / total,
    diasConPicos: conPico / dias.length,
    picosPorHora,
    p99: cuantil(horas, 0.99),
    regularidad: media(corr),
    perfil24,
    perfilSemana: semana,
    perfilLab: Array.from({ length: 24 }, (_, h) => media(lab.map((d) => d.kwh[h]))),
    perfilFinde: Array.from({ length: 24 }, (_, h) => media(fin.map((d) => d.kwh[h]))),
    diasValidos: dias.length,
    tardeNoche: mediaRango([18, 19, 20, 21, 22, 23]) / mediaRango([12, 13, 14, 15, 16, 17]),
  });
}

// ---------------------------------------------------------------- 3. segmentos (reglas sobre la forma)
// El notebook mostró que k-means no da grupos estables con 22 hogares (resumen.md): se usan reglas
// legibles sobre el perfil. Orden de las reglas = prioridad.
function segmentoDe(v: Variables): SegmentoId {
  if (v.inyecta) return 'solar'; // entrega energía a la red
  if (v.permanente >= 0.12) return 'base'; // gasta 0,12 kWh o más cada hora sin uso
  if (v.pctPunta >= 0.22) return 'noche'; // 22 % o más de su energía de 6 a 10 p. m.
  if (v.pctDia >= 0.36) return 'dia'; // 36 % o más de 9 a. m. a 5 p. m.
  return 'bajo';
}
const segmento = new Map(IDS.map((id) => [id, segmentoDe(vars.get(id)!)]));

// ---------------------------------------------------------------- 4. facturas, pagos y mora
const facturasCsv = leerCsv('facturas.csv');
const diasMora = leerCsv('dias_mora.csv');
const fechaPago = leerCsv('fecha_pago.csv');
const portafolioCsv = leerCsv('portafolio.csv');
const billAHogar = new Map(fechaPago.map((r) => [r.id_bill, r.id_service]));
const moraAbierta = new Map<string, number[]>();
for (const r of diasMora) {
  const h = billAHogar.get(r.id_bill);
  if (!h) continue;
  if (!moraAbierta.has(h)) moraAbierta.set(h, []);
  moraAbierta.get(h)!.push(Number(r.days));
}

function concepto(nombre: string): ConceptoRecibo {
  const n = nombre.toLowerCase();
  if (n.includes('ajuste')) return 'otros';
  if (n.includes('reactiva')) return 'reactiva';
  if (n.includes('activa')) return 'activa';
  if (n.includes('alumbrado')) return 'alumbrado';
  if (n.includes('subsidio')) return 'subsidio';
  if (n.includes('contribuci')) return 'contribucion';
  return 'otros';
}

interface FacturaCruda extends Factura {
  lineas: LineaRecibo[];
}
const facturasPorHogar = new Map<string, FacturaCruda[]>();
const conteoEstados = { total: 0, pagadas: 0, pendientes: 0, canceladas: 0 };
for (const r of facturasCsv) {
  conteoEstados.total++;
  const estado = r.state as Factura['estado'];
  if (estado === 'Pagada') conteoEstados.pagadas++;
  else if (estado === 'Pendiente') conteoEstados.pendientes++;
  else conteoEstados.canceladas++;
  const conceptos = sinBloquesRepetidos(listaPython(r.concepts));
  const agrupadas = new Map<ConceptoRecibo, LineaRecibo>();
  for (const c of conceptos) {
    const k = concepto(String(c.concept ?? ''));
    const prev = agrupadas.get(k);
    const cantidad = Number(c.quantity) || 0;
    const total = Number(c.total) || 0;
    if (prev) {
      prev.cantidad += cantidad;
      prev.total += total;
    } else agrupadas.set(k, { concepto: k, cantidad, unitario: Number(c.unit_value) || 0, total });
  }
  const pagos = listaPython(r.platform_payments);
  const pagada = r.date_payment || null;
  const diasTarde = pagada
    ? Math.max(0, Math.round((diaUtc(pagada) - diaUtc(r.date_expiration)) / DIA_MS))
    : 0;
  const f: FacturaCruda = {
    emitida: r.date,
    vence: r.date_expiration,
    pagada,
    valor: r2(Number(r.payment_value)),
    estado,
    medio: pagos.length ? String(pagos[0].method ?? '').toUpperCase() || null : null,
    diasTarde,
    lineas: [...agrupadas.values()].map((l) => ({
      ...l,
      cantidad: r2(l.cantidad),
      unitario: r2(l.unitario),
      total: r2(l.total),
    })),
  };
  if (!facturasPorHogar.has(r.id_service)) facturasPorHogar.set(r.id_service, []);
  facturasPorHogar.get(r.id_service)!.push(f);
}
for (const fs of facturasPorHogar.values()) fs.sort((a, b) => b.emitida.localeCompare(a.emitida));

// Probabilidad de mora: modelo del notebook o, si falta, historial suavizado
let moraFuente: Sistema['moraFuente'] = 'historial';
const probNotebook = new Map<string, number>();
if (existsSync(MORA_CSV)) {
  let txt = readFileSync(MORA_CSV, 'utf8');
  if (txt.charCodeAt(0) === 0xfeff) txt = txt.slice(1);
  for (const r of parseCsv(txt))
    if (r.prob_mora_final) probNotebook.set(r.id_service, Number(r.prob_mora_final));
  if (probNotebook.size === IDS.length) moraFuente = 'notebook';
}
function probMora(id: string): number {
  if (moraFuente === 'notebook') return probNotebook.get(id)!;
  const fs = (facturasPorHogar.get(id) ?? []).filter((f) => f.estado !== 'Cancelada');
  const tarde = fs.filter((f) => f.diasTarde > 30).length + (moraAbierta.get(id)?.length ?? 0);
  return (tarde + 1) / (fs.length + 3);
}

// ---------------------------------------------------------------- 5. ICE
interface Rasgos {
  pctPunta: number;
  permanente: number;
  similaresRatio: number;
  regularidad: number;
  rexPorKwh: number;
}
const medianaSegmento = (seg: SegmentoId, sinId?: string) =>
  mediana(IDS.filter((i) => segmento.get(i) === seg && i !== sinId).map((i) => vars.get(i)!.kwhDia));
const rasgos = new Map<string, Rasgos>(
  IDS.map((id) => {
    const v = vars.get(id)!;
    const ref = medianaSegmento(segmento.get(id)!, id) || v.kwhDia;
    return [
      id,
      {
        pctPunta: v.pctPunta,
        permanente: v.permanente,
        similaresRatio: v.kwhDia / ref,
        regularidad: v.regularidad,
        rexPorKwh: v.rexPorKwh,
      },
    ];
  }),
);
function calcularIce(r: Map<string, Rasgos>): Map<string, { sub: Subindices; ice: number }> {
  const col = (k: keyof Rasgos) => IDS.map((id) => r.get(id)![k]);
  const punta = notaPorRango(col('pctPunta'), true);
  const permanente = notaPorRango(col('permanente'), true);
  const similares = notaPorRango(col('similaresRatio'), true);
  const regularidad = notaPorRango(col('regularidad'), false);
  const reactiva = notaPorRango(col('rexPorKwh'), true);
  return new Map(
    IDS.map((id, i) => {
      const sub = {
        punta: punta[i],
        permanente: permanente[i],
        similares: similares[i],
        regularidad: regularidad[i],
        reactiva: reactiva[i],
      };
      const ice =
        PESOS.punta * sub.punta +
        PESOS.permanente * sub.permanente +
        PESOS.similares * sub.similares +
        PESOS.regularidad * sub.regularidad +
        PESOS.reactiva * sub.reactiva;
      return [id, { sub, ice: Math.round(ice) }];
    }),
  );
}
const ice = calcularIce(rasgos);

// ---------------------------------------------------------------- 6. pistas NILM
const nivel = (x: number, alta: number, media: number, baja: number): Confianza =>
  x >= alta ? 'alta' : x >= media ? 'media' : x >= baja ? 'baja' : 'sin';
function franja(h: number): string {
  if (h < 6) return 'de madrugada';
  if (h < 12) return 'en la mañana';
  if (h < 15) return 'al mediodía';
  if (h < 18) return 'en la tarde';
  if (h < 22) return 'al anochecer';
  return 'de noche';
}
function pistasDe(id: string): Pista[] {
  const v = vars.get(id)!;
  const p = v.perfil24;
  const minimo = Math.min(...p);
  const base: Pista = {
    senal: 'base',
    confianza: v.inyecta ? 'sin' : nivel(v.permanente, 0.095, 0.07, 0.05),
    horas: p.map((x, h) => (x <= minimo * 1.35 ? h : -1)).filter((h) => h >= 0),
    descripcion: v.inyecta
      ? 'De día tus paneles cubren el consumo y la red no lo ve: no podemos medir tu carga base.'
      : `Consumo pequeño y constante: ${kwh2(v.permanente)} kWh cada hora, también de madrugada.`,
    accion: 'Desconecta de noche lo que queda en espera.',
  };
  const topPico = v.picosPorHora.indexOf(Math.max(...v.picosPorHora));
  const maxPico = Math.max(...v.picosPorHora);
  const potencia: Pista = {
    senal: 'potencia',
    confianza: nivel(v.diasConPicos, 0.25, 0.08, 0.02),
    horas: v.picosPorHora.map((n, h) => (maxPico > 0 && n >= maxPico * 0.5 ? h : -1)).filter((h) => h >= 0),
    descripcion: `Picos cortos que superan ${kwh2(UMBRAL_PICO_KWH).replace(/0$/, '')} kWh en una hora, sobre todo ${franja(topPico)}.`,
    accion: 'Usa lo de alta potencia antes de las 6 p. m.',
  };
  const motores: Pista = {
    senal: 'motores',
    confianza: v.inyecta ? 'sin' : nivel(v.rexPorKwh, 0.15, 0.1, 0.06),
    horas: [],
    descripcion: v.inyecta
      ? 'La reactiva que vemos viene de la conexión de tus paneles, no de motores.'
      : 'Energía reactiva en exceso en algunas horas del día.',
    accion: 'Revisa el mantenimiento de los equipos con motor.',
  };
  const iluminacion: Pista = {
    senal: 'iluminacion',
    confianza: nivel(v.tardeNoche, 1.3, 1.15, 1.05),
    horas: [18, 19, 20, 21, 22, 23].filter((h) => p[h] >= media(p)),
    descripcion: 'Subida moderada y sostenida desde las 6 p. m. hasta medianoche.',
    accion: 'Apaga luces y pantallas que nadie usa después de las 6 p. m.',
  };
  const solar: Pista = v.inyecta
    ? {
        senal: 'solar',
        confianza: 'alta',
        horas: DIA,
        descripcion: 'Tu casa entrega energía a la red de día: tienes paneles produciendo.',
        accion: 'Usa lo de alta potencia mientras tus paneles producen.',
      }
    : {
        senal: 'solar',
        confianza: 'sin',
        horas: [],
        descripcion: 'No vemos energía saliendo de tu casa hacia la red.',
        accion: 'Sin instalar nada: mira Solar comunitaria en tu plan.',
      };
  // Horas de motores: donde el hogar consume más de su media (aprox. de la reactiva por hora)
  if (motores.confianza !== 'sin')
    motores.horas = p
      .map((x, h) => (x >= cuantil(p, 0.85) && h >= 8 && h <= 17 ? h : -1))
      .filter((h) => h >= 0);
  return [base, iluminacion, potencia, motores, solar];
}

// ---------------------------------------------------------------- 7. portafolio y plan
const NOMBRES: Record<ProductoId, string> = {
  EFICIENCIA: 'Eficiencia energética',
  SOLAR: 'Solar',
  SOLAR_COMUNITARIA: 'Solar comunitaria',
  SOLAR_BATERIAS: 'Solar + Baterías',
  EPM_A_TU_PUERTA: 'EPM a tu puerta',
  PREPAGO: 'Energía prepago',
};
interface Calculo {
  pistas: Pista[];
  productos: ProductoRecomendado[];
  plan: PasoPlan[];
  ahorro: HogarDatos['ahorro'];
  tarifa: number;
  tarifaReactiva: number;
  kwPunta: number;
}
const calculos = new Map<string, Calculo>();
for (const id of IDS) {
  const v = vars.get(id)!;
  const pistas = pistasDe(id);
  const conf = (s: SenalId) => pistas.find((x) => x.senal === s)!.confianza;
  const facts = facturasPorHogar.get(id) ?? [];
  const ultimaConActiva = facts.find((f) => f.lineas.some((l) => l.concepto === 'activa' && l.unitario > 0));
  const tarifa = ultimaConActiva?.lineas.find((l) => l.concepto === 'activa')?.unitario ?? 734;
  const tarifaReactiva =
    facts
      .find((f) => f.lineas.some((l) => l.concepto === 'reactiva' && l.unitario > 0))
      ?.lineas.find((l) => l.concepto === 'reactiva')?.unitario ?? 299;
  const kwhMes = v.kwhDia * DIAS_MES;
  const kwhPuntaMes = kwhMes * v.pctPunta;
  const kwhDiaMes = kwhMes * v.pctDia;
  const permanenteMes = v.permanente * 24 * DIAS_MES;
  const kwPunta = media(PUNTA.map((h) => v.perfil24[h]));
  const reactivaMes = v.rexPorKwh * kwhMes;
  const moras = moraAbierta.get(id) ?? [];

  const fuerte = (c: Confianza) => c === 'alta' || c === 'media';
  const candidatos: ProductoRecomendado[] = [];
  const prod = (
    pid: ProductoId,
    senal: string,
    porque: string,
    kwh: number | null,
    pesosMes: number | null,
  ) =>
    candidatos.push({
      id: pid,
      senal,
      porque,
      ahorroKwhMes: kwh === null ? null : r1(kwh),
      ahorroPesosMes: pesosMes === null ? null : Math.round(pesosMes),
    });

  if (!v.inyecta && conf('base') === 'alta') {
    const k = permanenteMes * SUPUESTOS.reduccionPermanente;
    prod(
      'EFICIENCIA',
      'Carga base alta',
      `Tu consumo permanente es el ${pct((v.permanente * 24) / v.kwhDia)} de lo que gastas.`,
      k,
      k * tarifa,
    );
  }
  if (!v.inyecta && v.pctDia >= 0.4 && v.kwhDia >= 5) {
    const k = kwhDiaMes * SUPUESTOS.solarDia;
    prod(
      'SOLAR',
      'Consumo de día alto, sin inyección',
      `El ${pct(v.pctDia)} de tu energía se usa entre 9 a. m. y 5 p. m., cuando hay sol.`,
      k,
      k * tarifa,
    );
  }
  if (!v.inyecta && v.pctPunta >= 0.24) {
    const k = kwhPuntaMes * SUPUESTOS.comunitariaPunta;
    prod(
      'SOLAR_COMUNITARIA',
      'Mucho consumo en hora punta',
      `El ${pct(v.pctPunta)} de tu energía se va entre 6 y 10 p. m.`,
      k,
      k * tarifa,
    );
  }
  if (v.inyecta && v.pctPunta >= 0.25) {
    const k = kwhPuntaMes * SUPUESTOS.comunitariaPunta;
    prod(
      'SOLAR_BATERIAS',
      'Ya inyecta y tiene punta alta',
      `Ya produces energía de día y el ${pct(v.pctPunta)} de tu consumo cae entre 6 y 10 p. m.`,
      k,
      k * tarifa,
    );
  }
  // Producto solo con evidencia fuerte: confianza alta de motores
  if (conf('motores') === 'alta') {
    const k = reactivaMes * SUPUESTOS.reactivaEpm;
    prod(
      'EPM_A_TU_PUERTA',
      'Reactiva en exceso (motores)',
      `Pista de motores · confianza ${conf('motores')}: ${kwh2(v.rexPorKwh)} kVArh de reactiva en exceso por cada kWh.`,
      null,
      k * tarifaReactiva,
    );
  }
  // Prepago: 2 o más facturas con mora abiertas (una sola puede ser un descuido)
  if (moras.length >= 2) {
    prod(
      'PREPAGO',
      'Facturas con mora',
      `${moras.length} ${moras.length === 1 ? 'factura' : 'facturas'} con mora; pagar por adelantado ayuda a controlar el gasto.`,
      null,
      null,
    );
  }
  // Máximo 3: primero prepago si la mora pesa (3 o más facturas), luego por ahorro en pesos
  candidatos.sort((a, b) => {
    const peso = (p: ProductoRecomendado) =>
      p.id === 'PREPAGO' ? (moras.length >= 3 ? 1e12 : -1) : (p.ahorroPesosMes ?? 0);
    return peso(b) - peso(a);
  });
  const productos = candidatos.slice(0, 3);

  // Plan: primero acciones sin compra (máx. 2), luego productos con ahorro
  const plan: Omit<PasoPlan, 'orden' | 'parte'>[] = [];
  if (!v.inyecta && fuerte(conf('base'))) {
    const k = permanenteMes * SUPUESTOS.reduccionPermanente;
    plan.push({
      tipo: 'accion',
      titulo: 'Desconecta de noche lo que queda en espera',
      productoId: null,
      senal: 'base',
      confianza: conf('base'),
      kwhMes: r1(k),
      pesosMes: Math.round(k * tarifa),
      kwPunta: null,
      porque: `Carga base · confianza ${conf('base')}: ${kwh2(v.permanente)} kWh cada hora, también de madrugada.`,
    });
  }
  if (fuerte(conf('potencia')) || v.pctPunta >= 0.22) {
    const kw = kwPunta * SUPUESTOS.reduccionPunta;
    const c = conf('potencia');
    plan.push({
      tipo: 'accion',
      titulo: 'Usa lo de alta potencia antes de las 6 p. m.',
      productoId: null,
      senal: 'potencia',
      confianza: c,
      kwhMes: null,
      pesosMes: null,
      kwPunta: r2(kw),
      porque: fuerte(c)
        ? `Alta potencia · confianza ${c}: picos ${franja(v.picosPorHora.indexOf(Math.max(...v.picosPorHora)))}.`
        : `El ${pct(v.pctPunta)} de tu energía se va entre 6 y 10 p. m.`,
    });
  }
  for (const p of productos) {
    if (p.ahorroKwhMes === null && p.ahorroPesosMes === null) continue;
    const senal: SenalId =
      p.id === 'EFICIENCIA'
        ? 'base'
        : p.id === 'EPM_A_TU_PUERTA'
          ? 'motores'
          : p.id === 'SOLAR' || p.id === 'SOLAR_BATERIAS'
            ? 'solar'
            : 'iluminacion';
    plan.push({
      tipo: 'producto',
      titulo: NOMBRES[p.id],
      productoId: p.id,
      senal: p.id === 'SOLAR_COMUNITARIA' ? null : senal,
      confianza: null,
      kwhMes: p.ahorroKwhMes,
      pesosMes: p.ahorroPesosMes,
      kwPunta: null,
      porque: p.porque,
    });
  }
  const totalKwh = suma(plan.map((p) => p.kwhMes ?? 0));
  const totalPesos = suma(plan.map((p) => p.pesosMes ?? 0));
  const kwPuntaPlan = suma(plan.map((p) => p.kwPunta ?? 0));
  const planFinal: PasoPlan[] = plan.map((p, i) => ({
    ...p,
    orden: i + 1,
    parte:
      p.kwhMes !== null
        ? totalKwh
          ? r2(p.kwhMes / totalKwh)
          : null
        : p.kwPunta !== null
          ? r2(SUPUESTOS.reduccionPunta)
          : null,
  }));
  // kWh en punta que se dejan de usar con el plan completo
  let kwhPuntaAhorro = 0;
  for (const p of planFinal) {
    if (p.productoId === 'SOLAR_COMUNITARIA' || p.productoId === 'SOLAR_BATERIAS')
      kwhPuntaAhorro += p.kwhMes ?? 0;
    else if (p.senal === 'base') kwhPuntaAhorro += ((p.kwhMes ?? 0) * PUNTA.length) / 24;
    else if (p.kwPunta) kwhPuntaAhorro += p.kwPunta * PUNTA.length * DIAS_MES;
  }
  calculos.set(id, {
    pistas,
    productos,
    plan: planFinal,
    ahorro: {
      kwhMes: r1(totalKwh),
      pesosMes: Math.round(totalPesos),
      kwPunta: r3(kwPuntaPlan),
      kwhPuntaMes: r1(Math.min(kwhPuntaAhorro, kwhPuntaMes)),
    },
    tarifa: r2(tarifa),
    tarifaReactiva: r2(tarifaReactiva),
    kwPunta: r3(kwPunta),
  });
}

// ICE si cumple todo el plan (los demás hogares no cambian)
function iceConPlan(id: string): number {
  const v = vars.get(id)!;
  const c = calculos.get(id)!;
  const kwhMes = v.kwhDia * DIAS_MES;
  const nuevoMes = kwhMes - c.ahorro.kwhMes;
  const pasosBase = c.plan.filter((p) => p.senal === 'base').length;
  const r = new Map(rasgos);
  const ant = rasgos.get(id)!;
  r.set(id, {
    pctPunta: (kwhMes * v.pctPunta - c.ahorro.kwhPuntaMes) / nuevoMes,
    permanente: v.permanente * (1 - SUPUESTOS.reduccionPermanente * pasosBase),
    similaresRatio: ant.similaresRatio * (nuevoMes / kwhMes),
    regularidad: ant.regularidad,
    rexPorKwh: c.productos.some((p) => p.id === 'EPM_A_TU_PUERTA')
      ? ant.rexPorKwh * (1 - SUPUESTOS.reactivaEpm)
      : ant.rexPorKwh,
  });
  // El ICE es relativo: si un hogar mejora, los demás también se mueven. Por eso la nota con plan
  // se limita a +15 puntos (estimación conservadora, ver docs/decisiones/012).
  const actual = ice.get(id)!.ice;
  return Math.min(actual + MAX_SUBIDA_ICE, Math.max(actual, calcularIce(r).get(id)!.ice));
}

// ---------------------------------------------------------------- 8. meses
function mesesDe(id: string): MesConsumo[] {
  const dias = [...porHogar.get(id)!.values()];
  const porMes = new Map<string, { kwh: number; horas: number }>();
  for (const d of dias) {
    const m = d.key.slice(0, 7);
    const x = porMes.get(m) ?? { kwh: 0, horas: 0 };
    x.kwh += suma(d.kwh.filter((k) => !Number.isNaN(k)));
    x.horas += d.horas;
    porMes.set(m, x);
  }
  return [...porMes.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([mes, x]) => {
      const [y, m] = mes.split('-').map(Number);
      const diasMes = new Date(Date.UTC(y, m, 0)).getUTCDate();
      return { mes, kwh: r1(x.kwh), completo: x.horas >= diasMes * 24 * 0.97 };
    });
}

// ---------------------------------------------------------------- 9. prioridades
const probs = new Map(IDS.map((id) => [id, probMora(id)]));
const nivelMora = (p: number): NivelMora =>
  p >= SUPUESTOS.umbralMoraAlta ? 'alto' : p >= SUPUESTOS.umbralRiesgo ? 'medio' : 'bajo';
const ahorros = IDS.map((id) => calculos.get(id)!.ahorro.kwhMes);
const pr = IDS.map((id) => probs.get(id)!);
const norm = (x: number, xs: number[]) =>
  Math.max(...xs) === Math.min(...xs) ? 0 : (x - Math.min(...xs)) / (Math.max(...xs) - Math.min(...xs));
const puntajes = new Map(
  IDS.map((id) => [
    id,
    0.6 * norm(calculos.get(id)!.ahorro.kwhMes, ahorros) + 0.4 * norm(probs.get(id)!, pr),
  ]),
);
const ordenPrioridad = [...IDS].sort((a, b) => puntajes.get(b)! - puntajes.get(a)!);
const topConsumo = [...IDS].sort((a, b) => vars.get(b)!.kwhDia - vars.get(a)!.kwhDia);
function razones(id: string): string[] {
  const v = vars.get(id)!;
  const c = calculos.get(id)!;
  const moras = moraAbierta.get(id) ?? [];
  const out: string[] = [];
  out.push(`Ahorro posible: ${Math.round(c.ahorro.kwhMes)} kWh al mes.`);
  if (moras.length)
    out.push(
      `${moras.length} ${moras.length === 1 ? 'factura' : 'facturas'} con mora; la mayor, de ${Math.max(...moras)} días.`,
    );
  if (topConsumo[0] === id) out.push(`El consumo más alto: ${Math.round(v.kwhDia * DIAS_MES)} kWh al mes.`);
  else if (topConsumo.indexOf(id) < 5) out.push(`Consumo de ${Math.round(v.kwhDia * DIAS_MES)} kWh al mes.`);
  if (segmento.get(id) === 'base') out.push(`Consumo permanente de ${kwh2(v.permanente)} kWh cada hora.`);
  if (c.pistas.find((p) => p.senal === 'potencia')!.confianza === 'alta')
    out.push('Picos de alta potencia frecuentes.');
  if (c.productos.some((p) => p.id === 'EPM_A_TU_PUERTA')) out.push('Reactiva en exceso (motores).');
  if (v.pctDia >= 0.42) out.push('Consumo alto de día.');
  if (v.pctPunta >= 0.25) out.push(`El ${pct(v.pctPunta)} de su energía va de 6 a 10 p. m.`);
  return out.slice(0, 3);
}

// ---------------------------------------------------------------- 10. armar hogares
const hogares: HogarDatos[] = IDS.map((id) => {
  const v = vars.get(id)!;
  const inf = info.get(id)!;
  const c = calculos.get(id)!;
  const seg = segmento.get(id)!;
  const { sub, ice: nota } = ice.get(id)!;
  const otros = IDS.filter((i) => i !== id && segmento.get(i) === seg);
  const refSim = otros.length ? otros : IDS.filter((i) => i !== id);
  const simKwh = media(refSim.map((i) => vars.get(i)!.kwhDia));
  const meses = mesesDe(id);
  // Mes de referencia: el último mes completo sin días de caída
  const completos = meses.filter((m) => m.completo && ![...inf.caidos].some((k) => k.startsWith(m.mes)));
  const ref = completos[completos.length - 1];
  const prev = meses[meses.findIndex((m) => m.mes === ref.mes) - 1];
  const kwhPuntaRef = suma(
    inf.dias.filter((d) => d.key.startsWith(ref.mes)).flatMap((d) => PUNTA.map((h) => d.kwh[h])),
  );
  let maxD = 0;
  let maxH = 0;
  v.perfilSemana.forEach((fila, d) =>
    fila.forEach((x, h) => {
      if (x > v.perfilSemana[maxD][maxH]) {
        maxD = d;
        maxH = h;
      }
    }),
  );
  const facts = facturasPorHogar.get(id) ?? [];
  const ultimaValida = facts.find((f) => f.estado !== 'Cancelada');
  const recibo: Recibo | null = ultimaValida
    ? {
        emitida: ultimaValida.emitida,
        vence: ultimaValida.vence,
        valor: ultimaValida.valor,
        estado: ultimaValida.estado,
        lineas: ultimaValida.lineas,
      }
    : null;
  const moras = moraAbierta.get(id) ?? [];
  const p = probs.get(id)!;
  const puesto = ordenPrioridad.indexOf(id) + 1;
  return {
    id,
    segmento: seg,
    kwhDia: r2(v.kwhDia),
    kwhMes: Math.round(v.kwhDia * DIAS_MES),
    permanenteKwh: r3(v.permanente),
    pctPunta: r3(v.pctPunta),
    pctDia: r3(v.pctDia),
    reactivaPorKwh: r3(v.rexPorKwh),
    diasConPicos: r3(v.diasConPicos),
    inyecta: v.inyecta,
    ice: nota,
    banda: banda(nota),
    sub,
    iceConPlan: iceConPlan(id),
    similares: {
      n: refSim.length,
      ice: Math.round(mediana(refSim.map((i) => ice.get(i)!.ice))),
      kwhDia: r2(simKwh),
      perfil24: Array.from({ length: 24 }, (_, h) => r3(media(refSim.map((i) => vars.get(i)!.perfil24[h])))),
      difPct: r3(v.kwhDia / simKwh - 1),
    },
    perfil24: v.perfil24.map(r3),
    perfilSemana: v.perfilSemana.map((f) => f.map(r3)),
    maximo: { dia: maxD, hora: maxH },
    meses,
    mesReferencia: {
      mes: ref.mes,
      kwh: Math.round(ref.kwh),
      difPctAnterior: prev ? r3(ref.kwh / prev.kwh - 1) : null,
      kwhPunta: r1(kwhPuntaRef),
    },
    pistas: c.pistas,
    productos: c.productos,
    plan: c.plan,
    ahorro: c.ahorro,
    kwPunta: c.kwPunta,
    tarifa: c.tarifa,
    tarifaReactiva: c.tarifaReactiva,
    recibo,
    facturas: facts.map(({ lineas: _l, ...f }) => f),
    aviso: inf.aviso ? { tipo: 'caida', desde: (inf.aviso as { desde: string }).desde } : null,
    diasConDatos: v.diasValidos,
    mora: {
      prob: r3(p),
      nivel: nivelMora(p),
      facturasMora: moras.length,
      maxDias: moras.length ? Math.max(...moras) : 0,
    },
    prioridad: { puesto, puntaje: r3(puntajes.get(id)!), razones: razones(id) },
  };
});

// ---------------------------------------------------------------- 11. sistema
const SEG_ORDEN: SegmentoId[] = ['noche', 'base', 'bajo', 'dia', 'solar'];
const mediaPerfiles = (ps: number[][]) =>
  Array.from({ length: 24 }, (_, h) => r3(media(ps.map((p) => p[h]))));
const todosMeses = new Map<string, { kwh: number[]; completo: boolean }>();
for (const h of hogares)
  for (const m of h.meses) {
    const x = todosMeses.get(m.mes) ?? { kwh: [], completo: true };
    x.kwh.push(m.kwh);
    todosMeses.set(m.mes, x);
  }
const mesesOrden = [...todosMeses.keys()].sort();
const mesesPromedio: MesConsumo[] = mesesOrden.map((mes, i) => ({
  mes,
  kwh: Math.round(suma(todosMeses.get(mes)!.kwh) / IDS.length),
  completo: i > 0 && i < mesesOrden.length - 1,
}));
const varsCorr = ['Consumo', 'Base', '% punta', 'Reactiva', 'Picos', 'Mora', 'ICE'];
const colsCorr = [
  hogares.map((h) => h.kwhDia),
  hogares.map((h) => h.permanenteKwh),
  hogares.map((h) => h.pctPunta),
  hogares.map((h) => h.reactivaPorKwh),
  IDS.map((id) => vars.get(id)!.p99),
  hogares.map((h) => h.mora.facturasMora),
  hogares.map((h) => h.ice),
];
const matriz = colsCorr.map((a) => colsCorr.map((b) => r2(pearson(a, b))));

const cerosMax = [...cerosPorHogar.entries()].sort((a, b) => b[1] - a[1])[0];
const alertas: Alerta[] = [];
const peorMora = [...hogares].sort(
  (a, b) => b.mora.facturasMora - a.mora.facturasMora || b.mora.maxDias - a.mora.maxDias,
)[0];
if (peorMora.mora.facturasMora)
  alertas.push({
    hogar: peorMora.id,
    texto: `${peorMora.mora.facturasMora} facturas con mora; la mayor lleva ${peorMora.mora.maxDias} días.`,
    tono: 'alto',
  });
const baseAlta = hogares.filter((h) => h.segmento === 'base');
if (baseAlta.length) {
  const piso = Math.floor(Math.min(...baseAlta.map((h) => h.permanenteKwh)) * 100) / 100;
  alertas.push({
    hogar: null,
    texto: `${baseAlta.length} hogares de base alta gastan más de ${kwh2(piso)} kWh cada hora sin uso.`,
    tono: 'medio',
  });
}
for (const h of hogares)
  if (h.aviso)
    alertas.push({
      hogar: h.id,
      texto: `casi no consume desde el ${fechaLarga(h.aviso.desde)}.`,
      tono: 'neutro',
    });

const sistema: Sistema = {
  generado: new Date().toISOString().slice(0, 10),
  fuente: 'CSV del reto: consumos, facturas, cuentas, dias_mora, fecha_pago y portafolio',
  periodo: { desde: primera, hasta: ultima, meses: mesesOrden.length },
  ventanaNota: { desde: vIni, hasta: keyDe(diaUtc(vFin) - DIA_MS) },
  lecturas,
  duplicados,
  negativos,
  hogares: IDS.length,
  horasConDato: r3(horasConDato),
  facturas: conteoEstados,
  ceros: { total: ceros, hogar: cerosMax[0], parte: r3(cerosMax[1] / ceros) },
  caidas: hogares.filter((h) => h.aviso).map((h) => ({ hogar: h.id, desde: h.aviso!.desde })),
  perfilPromedio: mediaPerfiles(IDS.map((id) => vars.get(id)!.perfil24)),
  perfilLaborable: mediaPerfiles(IDS.map((id) => vars.get(id)!.perfilLab)),
  perfilFinde: mediaPerfiles(IDS.map((id) => vars.get(id)!.perfilFinde)),
  calor: Array.from({ length: 7 }, (_, d) => mediaPerfiles(IDS.map((id) => vars.get(id)!.perfilSemana[d]))),
  mesesPromedio,
  segmentos: SEG_ORDEN.map((s) => {
    const ids = IDS.filter((i) => segmento.get(i) === s);
    return { id: s, n: ids.length, perfil24: mediaPerfiles(ids.map((i) => vars.get(i)!.perfil24)) };
  }),
  correlaciones: { variables: varsCorr, matriz },
  alertas,
  supuestos: SUPUESTOS,
  moraFuente,
};

const portafolio: ProductoPortafolio[] = portafolioCsv.map((r) => ({
  id: r.codigo as ProductoId,
  nombre: NOMBRES[r.codigo as ProductoId] ?? r.producto,
  queEs: r.que_es,
}));

mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'hogares.json'), JSON.stringify(hogares));
writeFileSync(join(OUT, 'sistema.json'), JSON.stringify(sistema));
writeFileSync(join(OUT, 'portafolio.json'), JSON.stringify(portafolio, null, 2));

// ---------------------------------------------------------------- resumen en consola
console.log(`Mora: ${moraFuente}`);
console.table(
  hogares.map((h) => ({
    id: h.id,
    seg: h.segmento,
    kWhMes: h.kwhMes,
    perm: h.permanenteKwh,
    punta: h.pctPunta,
    ice: h.ice,
    plan: h.iceConPlan,
    ahorro: h.ahorro.kwhMes,
    prod: h.productos.map((p) => p.id.slice(0, 6)).join(' '),
    pistas: h.pistas.map((p) => p.senal.slice(0, 3) + ':' + p.confianza[0]).join(' '),
    mora: `${h.mora.nivel} ${h.mora.facturasMora}`,
    prio: h.prioridad?.puesto ?? '',
  })),
);
console.log(`Listo: ${OUT}`);
