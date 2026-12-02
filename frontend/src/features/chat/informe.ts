/** Descarga en Excel de los informes y tablas del chat (SheetJS, cargado bajo demanda). */
import type { BloqueInforme, Celda, TablaDatos } from './servidor';

export interface Hoja {
  nombre: string;
  filas: Celda[][];
}

/** Nombre de hoja válido para Excel (máximo 31 caracteres, sin símbolos reservados) y sin repetir. */
function nombreHoja(titulo: string, usados: Set<string>): string {
  const limpio = titulo.replaceAll(/[[\]:*?/\\']/g, ' ').trim() || 'Datos';
  let nombre = limpio.slice(0, 31);
  let copia = 1;
  while (usados.has(nombre.toLowerCase())) {
    copia += 1;
    nombre = `${limpio.slice(0, 27)} ${copia}`;
  }
  usados.add(nombre.toLowerCase());
  return nombre;
}

const filasDe = (t: TablaDatos): Celda[][] => [t.columnas, ...t.filas];

export function hojasInforme(b: BloqueInforme): Hoja[] {
  const usados = new Set<string>();
  const portada: Hoja = {
    nombre: nombreHoja('Informe', usados),
    filas: [[b.titulo], [], ...b.secciones.flatMap((x) => [[x.titulo], [x.texto], []])],
  };
  const tablas = b.secciones.flatMap((x) =>
    x.tabla ? [{ nombre: nombreHoja(x.titulo, usados), filas: filasDe(x.tabla) }] : [],
  );
  return [portada, ...tablas];
}

export function nombreArchivo(titulo: string, extension: string): string {
  const base = titulo
    .normalize('NFD')
    .replaceAll(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, '-')
    .replaceAll(/^-|-$/g, '')
    .slice(0, 60);
  return `ritmo-${base || 'informe'}.${extension}`;
}

async function guardar(hojas: Hoja[], archivo: string) {
  const XLSX = await import('xlsx');
  const libro = XLSX.utils.book_new();
  for (const h of hojas) {
    const ws = XLSX.utils.aoa_to_sheet(h.filas);
    const columnas = Math.max(...h.filas.map((f) => f.length), 1);
    ws['!cols'] = Array.from({ length: columnas }, (_, i) => ({
      wch: Math.min(60, Math.max(10, ...h.filas.map((f) => String(f[i] ?? '').length + 2))),
    }));
    XLSX.utils.book_append_sheet(libro, ws, h.nombre);
  }
  XLSX.writeFile(libro, archivo);
}

export const excelDeInforme = (b: BloqueInforme) => guardar(hojasInforme(b), nombreArchivo(b.titulo, 'xlsx'));

export const excelDeTabla = (titulo: string, t: TablaDatos) =>
  guardar([{ nombre: nombreHoja(titulo, new Set()), filas: filasDe(t) }], nombreArchivo(titulo, 'xlsx'));
