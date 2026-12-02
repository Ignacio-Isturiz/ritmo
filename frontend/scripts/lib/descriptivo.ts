/**
 * Parte DESCRIPTIVA del ETL: solo agrega lo que miden los CSV (consumo por hora, por día y por mes,
 * recibos y pagos). No calcula notas, segmentos, pistas, mora ni recomendaciones: eso viene del notebook.
 */
import { join } from 'node:path';
import type { ConceptoRecibo, Factura, LineaRecibo, MesConsumo } from '../../src/domain/types.ts';
import {
  DIA_MS,
  diaSemana,
  diaUtc,
  diasDelMes,
  leerCsv,
  leerTexto,
  listaPython,
  media,
  numero,
  porTexto,
  promedioPerfiles,
  r1,
  r2,
  suma,
  texto,
} from './util.ts';

interface Dia {
  key: string;
  kwh: number[]; // 24 valores, NaN si falta la hora
  horas: number;
}

export interface Lecturas {
  porHogar: Map<string, Map<string, Dia>>;
  ids: string[];
  lecturas: number;
  duplicados: number;
  negativos: number;
  ceros: Map<string, number>;
  primera: string;
  ultima: string;
}

function nuevoDia(key: string): Dia {
  return { key, kwh: Array.from({ length: 24 }, () => Number.NaN), horas: 0 };
}

/** Lee consumos.csv línea a línea (son 250.000 filas) y arma los días de cada hogar. */
export function leerConsumos(carpeta: string): Lecturas {
  const lineas = leerTexto(join(carpeta, 'consumos.csv')).split(/\r?\n/);
  const cab = lineas[0].split(',');
  const [iId, iDate, iCons] = ['id_service', 'date', 'cons'].map((c) => cab.indexOf(c));
  const r: Lecturas = {
    porHogar: new Map(),
    ids: [],
    lecturas: 0,
    duplicados: 0,
    negativos: 0,
    ceros: new Map(),
    primera: '9999',
    ultima: '0000',
  };
  const vistos = new Set<string>();
  for (const l of lineas.slice(1)) {
    if (!l) continue;
    const c = l.split(',');
    const clave = c[iId] + c[iDate];
    const cons = Number(c[iCons]);
    if (vistos.has(clave)) r.duplicados++;
    else if (cons < 0) r.negativos++;
    else if (Number.isFinite(cons)) {
      vistos.add(clave);
      registrar(r, c[iId], c[iDate], cons);
    }
  }
  r.ids = [...r.porHogar.keys()].sort(porTexto);
  return r;
}

function registrar(r: Lecturas, id: string, fecha: string, cons: number) {
  r.lecturas++;
  if (cons === 0) r.ceros.set(id, (r.ceros.get(id) ?? 0) + 1);
  const key = fecha.slice(0, 10);
  const h = Number(fecha.slice(11, 13));
  if (key < r.primera) r.primera = key;
  if (key > r.ultima) r.ultima = key;
  let dias = r.porHogar.get(id);
  if (!dias) {
    dias = new Map();
    r.porHogar.set(id, dias);
  }
  let d = dias.get(key);
  if (!d) {
    d = nuevoDia(key);
    dias.set(key, d);
  }
  if (Number.isNaN(d.kwh[h])) d.horas++;
  d.kwh[h] = cons;
}

/** Proporción de horas con dato entre la primera y la última lectura de cada hogar. */
export function horasConDato(r: Lecturas): number {
  let esperadas = 0;
  let presentes = 0;
  for (const dias of r.porHogar.values()) {
    const ordenados = [...dias.values()].sort((a, b) => porTexto(a.key, b.key));
    const primero = ordenados[0];
    const ultimo = ordenados.at(-1)!;
    const hIni = primero.kwh.findIndex((x) => !Number.isNaN(x));
    const hFin = 23 - [...ultimo.kwh].reverse().findIndex((x) => !Number.isNaN(x));
    esperadas += (diaUtc(ultimo.key) - diaUtc(primero.key)) / (DIA_MS / 24) + hFin - hIni + 1;
    presentes += suma(ordenados.map((d) => d.horas));
  }
  return presentes / esperadas;
}

export interface Descriptivo {
  perfil24: number[];
  perfilSemana: number[][];
  perfilLab: number[];
  perfilFinde: number[];
  maximo: { dia: number; hora: number };
  meses: MesConsumo[];
  diasConDatos: number;
}

const perfilDe = (dias: Dia[]) => Array.from({ length: 24 }, (_, h) => media(dias.map((d) => d.kwh[h])));

function maximoSemana(semana: number[][]): { dia: number; hora: number } {
  let mejor = { dia: 0, hora: 0 };
  semana.forEach((fila, d) =>
    fila.forEach((x, h) => {
      if (x > semana[mejor.dia][mejor.hora]) mejor = { dia: d, hora: h };
    }),
  );
  return mejor;
}

function mesesDe(dias: Dia[]): MesConsumo[] {
  const porMes = new Map<string, { kwh: number; horas: number }>();
  for (const d of dias) {
    const m = d.key.slice(0, 7);
    const x = porMes.get(m) ?? { kwh: 0, horas: 0 };
    x.kwh += suma(d.kwh.filter((k) => !Number.isNaN(k)));
    x.horas += d.horas;
    porMes.set(m, x);
  }
  return [...porMes.entries()]
    .sort(([a], [b]) => porTexto(a, b))
    .map(([mes, x]) => ({ mes, kwh: r1(x.kwh), completo: x.horas >= diasDelMes(mes) * 24 * 0.97 }));
}

/** Perfiles de 24 h (en la ventana común del notebook), semana típica y consumo mes a mes. */
export function describirHogar(r: Lecturas, id: string, desde: string, hasta: string): Descriptivo {
  const todos = [...r.porHogar.get(id)!.values()].sort((a, b) => porTexto(a.key, b.key));
  const ventana = todos.filter((d) => d.horas === 24 && d.key >= desde && d.key <= hasta);
  const semana = Array.from({ length: 7 }, (_, w) => perfilDe(ventana.filter((d) => diaSemana(d.key) === w)));
  return {
    perfil24: perfilDe(ventana),
    perfilSemana: semana,
    perfilLab: perfilDe(ventana.filter((d) => diaSemana(d.key) < 5)),
    perfilFinde: perfilDe(ventana.filter((d) => diaSemana(d.key) >= 5)),
    maximo: maximoSemana(semana),
    meses: mesesDe(todos),
    diasConDatos: ventana.length,
  };
}

/** Mes de referencia: el último mes completo sin una caída fuerte (≥ 50 % de la mediana de sus meses). */
export function mesDeReferencia(meses: MesConsumo[]): MesConsumo {
  const completos = meses.filter((m) => m.completo);
  const kwhs = completos.map((m) => m.kwh).sort((a, b) => a - b);
  const mediana = kwhs[Math.floor(kwhs.length / 2)] ?? 0;
  const validos = completos.filter((m) => m.kwh >= mediana * 0.5);
  return validos.at(-1) ?? meses.at(-1)!;
}

export function kwhPuntaDelMes(r: Lecturas, id: string, mes: string, horas: number[]): number {
  const dias = [...r.porHogar.get(id)!.values()].filter((d) => d.key.startsWith(mes));
  return r1(suma(dias.flatMap((d) => horas.map((h) => (Number.isNaN(d.kwh[h]) ? 0 : d.kwh[h])))));
}

export function promedioMeses(hogares: { meses: MesConsumo[] }[]): MesConsumo[] {
  const total = new Map<string, number[]>();
  for (const h of hogares) for (const m of h.meses) total.set(m.mes, [...(total.get(m.mes) ?? []), m.kwh]);
  const orden = [...total.keys()].sort(porTexto);
  return orden.map((mes, i) => ({
    mes,
    kwh: Math.round(suma(total.get(mes)!) / hogares.length),
    completo: i > 0 && i < orden.length - 1,
  }));
}

export { promedioPerfiles };

// ------------------------------------------------------------------ facturas

export interface Facturacion {
  porHogar: Map<string, (Factura & { lineas: LineaRecibo[] })[]>;
  conteo: { total: number; pagadas: number; pendientes: number; canceladas: number };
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

/** Algunas facturas repiten el bloque de conceptos 2 o 3 veces: se queda una copia. */
function sinBloquesRepetidos<T>(xs: T[]): T[] {
  const k = (x: T) => JSON.stringify(x);
  for (let p = 1; p <= xs.length / 2; p++) {
    if (xs.length % p === 0 && xs.every((x, i) => k(x) === k(xs[i % p]))) return xs.slice(0, p);
  }
  return xs;
}

function lineasDe(conceptos: string): LineaRecibo[] {
  const agrupadas = new Map<ConceptoRecibo, LineaRecibo>();
  for (const c of sinBloquesRepetidos(listaPython(conceptos))) {
    const k = concepto(texto(c.concept));
    const prev = agrupadas.get(k);
    if (prev) {
      prev.cantidad += numero(c.quantity);
      prev.total += numero(c.total);
    } else
      agrupadas.set(k, {
        concepto: k,
        cantidad: numero(c.quantity),
        unitario: numero(c.unit_value),
        total: numero(c.total),
      });
  }
  return [...agrupadas.values()].map((l) => ({
    ...l,
    cantidad: r2(l.cantidad),
    unitario: r2(l.unitario),
    total: r2(l.total),
  }));
}

function diasDeRetraso(pagada: string | null, vence: string): number {
  if (!pagada) return 0;
  return Math.max(0, Math.round((diaUtc(pagada) - diaUtc(vence)) / DIA_MS));
}

export function leerFacturas(carpeta: string): Facturacion {
  const conteo = { total: 0, pagadas: 0, pendientes: 0, canceladas: 0 };
  const porHogar: Facturacion['porHogar'] = new Map();
  for (const r of leerCsv(join(carpeta, 'facturas.csv'))) {
    const estado = r.state as Factura['estado'];
    conteo.total++;
    if (estado === 'Pagada') conteo.pagadas++;
    else if (estado === 'Pendiente') conteo.pendientes++;
    else conteo.canceladas++;
    const pagos = listaPython(r.platform_payments);
    const pagada = r.date_payment || null;
    const f = {
      emitida: r.date,
      vence: r.date_expiration,
      pagada,
      valor: r2(Number(r.payment_value)),
      estado,
      medio: pagos.length ? texto(pagos[0].method).toUpperCase() || null : null,
      diasTarde: diasDeRetraso(pagada, r.date_expiration),
      lineas: lineasDe(r.concepts),
    };
    porHogar.set(r.id_service, [...(porHogar.get(r.id_service) ?? []), f]);
  }
  for (const fs of porHogar.values()) fs.sort((a, b) => porTexto(b.emitida, a.emitida));
  return { porHogar, conteo };
}

/** Tarifa de energía activa del último recibo que la tiene. */
export function tarifaUltimoRecibo(fs: { lineas: LineaRecibo[] }[]): number {
  for (const f of fs) {
    const activa = f.lineas.find((l) => l.concepto === 'activa' && l.unitario > 0);
    if (activa) return r2(activa.unitario);
  }
  return 0;
}
