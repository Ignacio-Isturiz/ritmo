/** Formatos es-CO: punto de miles, coma decimal, «26 %», «8 p. m.», «$50.655». */

const fmt = (dec: number) =>
  new Intl.NumberFormat('es-CO', {
    minimumFractionDigits: dec,
    maximumFractionDigits: dec,
    useGrouping: 'always',
  });

const cache = new Map<number, Intl.NumberFormat>();
const nf = (dec: number) => {
  if (!cache.has(dec)) cache.set(dec, fmt(dec));
  return cache.get(dec)!;
};

export const MENOS = '−'; // signo menos tipográfico

export function num(x: number, dec = 0): string {
  const s = nf(dec).format(Math.abs(x));
  return (x < 0 && Math.abs(x) >= 0.5 * 10 ** -dec ? MENOS : '') + s;
}

export function pesos(x: number): string {
  const r = Math.round(x);
  return (r < 0 ? MENOS : '') + '$' + nf(0).format(Math.abs(r));
}

export function pct(x: number, dec = 0): string {
  return `${num(x * 100, dec)} %`;
}

/** Diferencia con signo: «+9 %», «−3 %». */
export function pctSigno(x: number): string {
  const v = Math.round(x * 100);
  let signo = '';
  if (v > 0) signo = '+';
  else if (v < 0) signo = MENOS;
  return `${signo}${Math.abs(v)} %`;
}

export function hora(h: number): string {
  const hh = ((h % 24) + 24) % 24;
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${h12} ${hh < 12 ? 'a. m.' : 'p. m.'}`;
}

export const MESES = [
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
export const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
export const DIAS_LARGOS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

const partes = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m, d };
};

/** «15 sep 2026» */
export function fechaCorta(iso: string): string {
  const { y, m, d } = partes(iso);
  return `${d} ${MESES[m - 1].slice(0, 3)} ${y}`;
}
/** «15 de septiembre de 2026» */
export function fechaLarga(iso: string): string {
  const { y, m, d } = partes(iso);
  return `${d} de ${MESES[m - 1]} de ${y}`;
}
/** «22 de agosto» */
export function diaMes(iso: string): string {
  const { m, d } = partes(iso);
  return `${d} de ${MESES[m - 1]}`;
}
/** «15 de sep.» */
export function diaMesCorto(iso: string): string {
  const { m, d } = partes(iso);
  return `${d} de ${MESES[m - 1].slice(0, 3)}.`;
}
/** «2026-07» -> «julio de 2026» */
export function mesAnio(mes: string): string {
  const [y, m] = mes.split('-').map(Number);
  return `${MESES[m - 1]} de ${y}`;
}
/** «2026-07» -> «julio» */
export function mesNombre(mes: string): string {
  return MESES[Number(mes.split('-')[1]) - 1];
}
/** «2026-07» -> «J» */
export function mesInicial(mes: string): string {
  return mesNombre(mes).charAt(0).toUpperCase();
}
export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Escala la cifra de una muestra a N hogares: «1.000.000». */
export function entero(x: number): string {
  return num(Math.round(x));
}
