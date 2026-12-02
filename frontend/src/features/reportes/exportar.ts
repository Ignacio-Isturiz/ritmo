/** Exportar a Excel (SheetJS, cargado bajo demanda) y a CSV. */
import { BANDAS, NIVEL_MORA } from '../../domain/catalogo';
import type { Prioridad } from '../../domain/prioridad';
import { mezcla, nombreRitmo } from '../hogar/mezclaRitmo';
import type { HogarDatos } from '../../domain/types';

type Fila = Record<string, string | number>;

function siNo(x: boolean | undefined): string {
  if (x === undefined) return '';
  return x ? 'sí' : 'no';
}

export function filasTablaIce(hogares: HogarDatos[]): Fila[] {
  return hogares.map((h) => ({
    Hogar: h.id,
    Segmento: h.segmentoTexto,
    'kWh/mes': h.kwhMes,
    'Perfil de ritmo': nombreRitmo(h.ritmo),
    'Ritmo de día (%)': h.ritmo ? mezcla(h.ritmo.dia).dia : '',
    'Cambió de ritmo': siNo(h.ritmo?.cambio),
    ICE: h.ice,
    Banda: BANDAS[h.banda].nombre,
    Permanente: h.sub.permanente ?? '',
    Pago: h.sub.pago ?? '',
    Punta: h.sub.punta ?? '',
    Intensidad: h.sub.intensidad ?? '',
    Reactiva: h.sub.reactiva ?? '',
    'Riesgo de mora': NIVEL_MORA[h.mora.nivel],
    'Probabilidad de mora': h.mora.prob,
  }));
}

export function filasPrioridades(lista: Prioridad[], porque: (p: Prioridad) => string): Fila[] {
  return lista.map((p) => ({
    Puesto: p.puesto,
    Hogar: p.hogar.id,
    'Por qué': porque(p),
    'Ahorro posible (kWh/mes)': p.hogar.ahorro.kwhMes,
    'Ahorro posible ($/mes, estimación)': p.hogar.ahorro.pesosMes,
    'Riesgo de mora': NIVEL_MORA[p.hogar.mora.nivel],
    Puntaje: Math.round(p.puntaje * 1000) / 1000,
  }));
}

function descargar(blob: Blob, nombre: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const celdaCsv = (v: string | number) => {
  const s = String(v);
  return /[",\n;]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};

export function aCsv(filas: Fila[]): string {
  if (!filas.length) return '';
  const cols = Object.keys(filas[0]);
  return [
    cols.map(celdaCsv).join(','),
    ...filas.map((f) => cols.map((c) => celdaCsv(f[c] ?? '')).join(',')),
  ].join('\r\n');
}

export function descargarCsv(filas: Fila[], nombre: string) {
  // BOM para que Excel lea bien las tildes
  descargar(new Blob(['﻿' + aCsv(filas)], { type: 'text/csv;charset=utf-8' }), nombre);
}

export async function descargarExcel(filas: Fila[], nombre: string, hoja = 'Datos') {
  const XLSX = await import('xlsx');
  const ws = XLSX.utils.json_to_sheet(filas);
  ws['!cols'] = Object.keys(filas[0] ?? {}).map((k) => ({ wch: Math.max(10, k.length + 2) }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, hoja);
  XLSX.writeFile(wb, nombre);
}
