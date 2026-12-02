/** Exportar a Excel (SheetJS, cargado bajo demanda) y a CSV. */
import { BANDAS, NIVEL_MORA, SEGMENTOS } from '../../domain/catalogo';
import type { HogarDatos } from '../../domain/types';

type Fila = Record<string, string | number>;

export function filasTablaIce(hogares: HogarDatos[]): Fila[] {
  return hogares.map((h) => ({
    Hogar: h.id,
    Segmento: SEGMENTOS[h.segmento].nombre,
    'kWh/mes': h.kwhMes,
    ICE: h.ice,
    Banda: BANDAS[h.banda].nombre,
    Punta: h.sub.punta,
    Permanente: h.sub.permanente,
    Similares: h.sub.similares,
    Regularidad: h.sub.regularidad,
    Reactiva: h.sub.reactiva,
    'Riesgo de mora': NIVEL_MORA[h.mora.nivel],
    'Probabilidad de mora': h.mora.prob,
  }));
}

export function filasPrioridades(hogares: HogarDatos[], porque: (h: HogarDatos) => string): Fila[] {
  return hogares.map((h) => ({
    Puesto: h.prioridad?.puesto ?? '',
    Hogar: h.id,
    'Por qué': porque(h),
    'Ahorro posible (kWh/mes)': h.ahorro.kwhMes,
    'Ahorro posible ($/mes, estimación)': h.ahorro.pesosMes,
    'Riesgo de mora': NIVEL_MORA[h.mora.nivel],
    Puntaje: h.prioridad?.puntaje ?? '',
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
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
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
