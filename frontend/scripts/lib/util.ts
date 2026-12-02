/** Utilidades del ETL: lectura de CSV, estadística básica y fechas. Sin dependencias. */
import { existsSync, readFileSync } from 'node:fs';

export type Fila = Record<string, string>;

/** Lee un archivo de texto quitando el BOM de UTF-8 si lo tiene. */
export function leerTexto(ruta: string): string {
  if (!existsSync(ruta)) throw new Error(`Falta ${ruta}.`);
  const txt = readFileSync(ruta, 'utf8').replaceAll('\r\n', '\n');
  return txt.codePointAt(0) === 0xfeff ? txt.slice(1) : txt;
}

/** CSV RFC 4180: comillas dobles, comas y saltos de línea dentro de campos. */
export function parseCsv(txt: string): Fila[] {
  const filas: string[][] = [];
  let fila: string[] = [];
  let campo = '';
  let enComillas = false;
  const cerrarCampo = () => {
    fila.push(campo);
    campo = '';
  };
  const cerrarFila = () => {
    cerrarCampo();
    if (fila.length > 1 || fila[0] !== '') filas.push(fila);
    fila = [];
  };
  for (let i = 0; i < txt.length; i++) {
    const ch = txt[i];
    if (enComillas) {
      if (ch !== '"') campo += ch;
      else if (txt[i + 1] === '"') {
        campo += '"';
        i++;
      } else enComillas = false;
    } else if (ch === '"') enComillas = true;
    else if (ch === ',') cerrarCampo();
    else if (ch === '\n') cerrarFila();
    else if (ch !== '\r') campo += ch;
  }
  if (campo !== '' || fila.length) cerrarFila();
  const [cab, ...resto] = filas;
  return resto.map((f) => Object.fromEntries(cab.map((c, i) => [c, f[i] ?? ''])));
}

export const leerCsv = (ruta: string): Fila[] => parseCsv(leerTexto(ruta));

/** Lista con sintaxis de Python (comillas simples, None, True, nan) → objetos. */
export function listaPython(s: string): Record<string, unknown>[] {
  if (!s?.trim()) return [];
  const json = s
    .replaceAll("'", '"')
    .replaceAll(/\bNone\b/g, 'null')
    .replaceAll(/\bTrue\b/g, 'true')
    .replaceAll(/\bFalse\b/g, 'false')
    .replaceAll(/\bnan\b/g, 'null');
  return JSON.parse(json) as Record<string, unknown>[];
}

export const texto = (x: unknown): string => (typeof x === 'string' ? x : '');
export const numero = (x: unknown): number => {
  const n = typeof x === 'number' ? x : Number(x);
  return Number.isFinite(n) ? n : 0;
};
/** Número o null si el campo está vacío o no es número. */
export const numeroONull = (x: string | undefined): number | null => {
  if (x === undefined || x.trim() === '') return null;
  const n = Number(x);
  return Number.isFinite(n) ? n : null;
};

export const r1 = (x: number) => Math.round(x * 10) / 10;
export const r2 = (x: number) => Math.round(x * 100) / 100;
export const r3 = (x: number) => Math.round(x * 1000) / 1000;
export const suma = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
export const media = (xs: number[]) => (xs.length ? suma(xs) / xs.length : 0);
export const porNumero = (a: number, b: number) => a - b;
export const porTexto = (a: string, b: string) => a.localeCompare(b);

export function cuantil(xs: number[], q: number): number {
  const s = [...xs].sort(porNumero);
  const pos = (s.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return s[lo] + (s[hi] - s[lo]) * (pos - lo);
}
export const mediana = (xs: number[]) => cuantil(xs, 0.5);

export function pearson(a: number[], b: number[]): number {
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

export const DIA_MS = 86_400_000;
export function diaUtc(key: string): number {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}
/** Lunes = 0. */
export const diaSemana = (key: string) => (new Date(diaUtc(key)).getUTCDay() + 6) % 7;
export function diasDelMes(mes: string): number {
  const [y, m] = mes.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** Promedio hora a hora de varias curvas de 24 h. */
export const promedioPerfiles = (ps: number[][]) =>
  Array.from({ length: 24 }, (_, h) => r3(media(ps.map((p) => p[h]))));

export const pct = (x: number) => `${Math.round(x * 100)} %`;
export const coma = (x: number, dec = 2) => x.toFixed(dec).replace('.', ',');
