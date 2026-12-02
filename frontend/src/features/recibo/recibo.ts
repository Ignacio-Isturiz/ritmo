/** Lecturas del recibo y del historial de pagos. Funciones puras. */
import { CONCEPTOS } from '../../domain/catalogo';
import { capital, MESES, num, pesos } from '../../domain/formato';
import type { Factura, LineaRecibo, Recibo } from '../../domain/types';

const ORDEN: LineaRecibo['concepto'][] = [
  'activa',
  'reactiva',
  'alumbrado',
  'subsidio',
  'contribucion',
  'otros',
];

export function lineasOrdenadas(r: Recibo): LineaRecibo[] {
  return [...r.lineas].sort((a, b) => ORDEN.indexOf(a.concepto) - ORDEN.indexOf(b.concepto));
}

/** «65,26 kWh × $734 · Lo que usaste en el mes.» */
export function detalleLinea(l: LineaRecibo): string {
  const c = CONCEPTOS[l.concepto];
  if (l.concepto === 'activa' || l.concepto === 'reactiva')
    return `${num(l.cantidad, 2)} kWh × ${pesos(l.unitario)} · ${c.explica}`;
  if (l.concepto === 'contribucion' && l.total === 0) return `No aplica · ${c.explica}`;
  return c.explica;
}

/** Mes del consumo que cobra el recibo: «septiembre de 2026». */
export function mesRecibo(r: Pick<Recibo, 'emitida'>): string {
  const [y, m] = r.emitida.split('-').map(Number);
  return `${MESES[m - 1]} de ${y}`;
}

export interface ResumenPagos {
  pendiente: Factura | null;
  ultimas: Factura[];
  aTiempo: number;
  tarde: Factura | null;
  promedio: number | null;
  desde: string | null;
  hasta: string | null;
}

/** Últimos 6 recibos (sin cancelados): cuántos a tiempo, el pago promedio y el que está por pagar. */
export function resumenPagos(facturas: Factura[]): ResumenPagos {
  const validas = facturas
    .filter((f) => f.estado !== 'Cancelada')
    .sort((a, b) => b.emitida.localeCompare(a.emitida));
  const ultimas = validas.slice(0, 6);
  const pagadas = validas.filter((f) => f.estado === 'Pagada').slice(0, 6);
  const tarde = ultimas.find((f) => f.estado === 'Pagada' && f.diasTarde > 0) ?? null;
  return {
    pendiente: validas.find((f) => f.estado === 'Pendiente') ?? null,
    ultimas,
    aTiempo: ultimas.filter((f) => f.estado === 'Pagada' && f.diasTarde === 0).length,
    tarde,
    promedio: pagadas.length ? pagadas.reduce((a, f) => a + f.valor, 0) / pagadas.length : null,
    desde: pagadas.length ? pagadas[pagadas.length - 1].emitida : null,
    hasta: pagadas.length ? pagadas[0].emitida : null,
  };
}

/** «Abril se pagó 2 días tarde» */
export function textoTarde(f: Factura): string {
  const m = MESES[Number(f.emitida.split('-')[1]) - 1];
  return `${capital(m)} se pagó ${f.diasTarde} ${f.diasTarde === 1 ? 'día' : 'días'} tarde`;
}
