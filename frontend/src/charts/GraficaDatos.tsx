/**
 * Gráfica genérica a partir de una tabla (columnas y filas): barras, líneas, dispersión, calor y medidor.
 * SVG propio, un solo eje, colores validados para daltonismo y detalle al pasar el cursor.
 */
import { useState } from 'react';
import s from './grafica.module.css';
import { useAncho } from './useAncho';

type Celda = string | number | boolean | null;

export interface DatosGrafica {
  grafica: 'barras' | 'lineas' | 'dispersion' | 'calor' | 'medidor';
  titulo: string;
  x: string;
  y: string[];
  unidad: string;
  columnas: string[];
  filas: Celda[][];
}

/** Orden fijo, validado sobre blanco (banda de luz, croma, daltonismo y contraste). */
export const COLORES_SERIE = ['#007934', '#2a6fb0', '#d56b00', '#a8447a'];
const GUIA = '#e3e8dd';
const GRIS = '#5b615c';
const TINTA = '#0e2a1c';

export function formatoValor(v: Celda): string {
  if (v === null) return '—';
  if (typeof v === 'boolean') return v ? 'Sí' : 'No';
  if (typeof v === 'string') return v;
  const opciones = Math.abs(v) < 1 ? { maximumSignificantDigits: 3 } : { maximumFractionDigits: 2 };
  return new Intl.NumberFormat('es-CO', opciones).format(v);
}

const numero = (v: Celda) => (typeof v === 'number' ? v : Number(v ?? Number.NaN));
const columna = (d: DatosGrafica, nombre: string) => {
  const i = d.columnas.indexOf(nombre);
  return d.filas.map((f) => f[i] ?? null);
};
const series = (d: DatosGrafica) =>
  d.y.slice(0, COLORES_SERIE.length).map((nombre, i) => ({
    nombre,
    color: COLORES_SERIE[i],
    valores: columna(d, nombre).map(numero),
  }));

/** Marcas «redondas» para el eje: 0, 5, 10… */
export function marcas(min: number, max: number, cuantas = 4): number[] {
  const rango = max - min || Math.abs(max) || 1;
  const bruto = rango / cuantas;
  const base = 10 ** Math.floor(Math.log10(bruto));
  const paso = [1, 2, 2.5, 5, 10].map((m) => m * base).find((m) => m >= bruto) ?? bruto;
  const desde = Math.floor(min / paso);
  const hasta = Math.ceil((min + rango) / paso);
  return Array.from({ length: hasta - desde + 1 }, (_, i) => Number(((desde + i) * paso).toPrecision(12)));
}

interface Marco {
  ancho: number;
  alto: number;
}
const M = { izq: 56, der: 12, sup: 18, inf: 28 };

function escalaY(valores: number[], { alto }: Marco, desdeCero: boolean) {
  const finitos = valores.filter(Number.isFinite);
  const min = Math.min(...finitos, desdeCero ? 0 : Infinity);
  const max = Math.max(...finitos, desdeCero ? 0 : -Infinity);
  const t = marcas(min, max);
  const [bajo, alto_] = [t[0], t.at(-1)!];
  const y = (v: number) => M.sup + (1 - (v - bajo) / (alto_ - bajo || 1)) * (alto - M.sup - M.inf);
  return { y, t };
}

function EjeY({ t, y, ancho }: { t: number[]; y: (v: number) => number; ancho: number }) {
  return (
    <g>
      {t.map((v) => (
        <g key={v}>
          <line x1={M.izq} x2={ancho - M.der} y1={y(v)} y2={y(v)} stroke={GUIA} />
          <text x={M.izq - 8} y={y(v) + 4} textAnchor="end" fontSize={12} fill={GRIS}>
            {formatoValor(v)}
          </text>
        </g>
      ))}
    </g>
  );
}

/** Etiquetas del eje X sin montarse unas sobre otras. */
function EjeX({ textos, x, marco }: { textos: string[]; x: (i: number) => number; marco: Marco }) {
  const largo = Math.min(11, Math.max(0, ...textos.map((t) => t.length)));
  const cabe = Math.max(1, Math.floor((marco.ancho - M.izq) / (largo * 7 + 14)));
  const cada = Math.ceil(textos.length / cabe);
  return (
    <g>
      {textos.map((t, i) =>
        i % cada === 0 ? (
          <text key={i} x={x(i)} y={marco.alto - 8} textAnchor="middle" fontSize={12} fill={GRIS}>
            {t.length > 11 ? `${t.slice(0, 10)}…` : t}
          </text>
        ) : null,
      )}
    </g>
  );
}

function Barras({ d, marco }: { d: DatosGrafica; marco: Marco }) {
  const ss = series(d);
  const textos = columna(d, d.x).map(formatoValor);
  const { y, t } = escalaY(
    ss.flatMap((q) => q.valores),
    marco,
    true,
  );
  const paso = (marco.ancho - M.izq - M.der) / textos.length;
  const grueso = Math.min(36, Math.max(1, (paso * 0.75) / ss.length - 2));
  const centro = (i: number) => M.izq + paso * (i + 0.5);
  const rotular = ss.length === 1 && textos.length <= 12 && paso > 40;
  return (
    <>
      <EjeY t={t} y={y} ancho={marco.ancho} />
      {ss.map((q, k) =>
        q.valores.map((v, i) => {
          if (!Number.isFinite(v)) return null;
          const izq = centro(i) + (k - ss.length / 2) * (grueso + 2) + 1;
          return (
            <g key={`${q.nombre}-${i}`}>
              <rect
                x={izq}
                y={Math.min(y(v), y(0))}
                width={grueso}
                height={Math.abs(y(v) - y(0))}
                rx={Math.min(4, grueso / 2)}
                fill={q.color}
              >
                <title>{`${textos[i]} · ${q.nombre}: ${formatoValor(v)} ${d.unidad}`}</title>
              </rect>
              {rotular && (
                <text
                  x={centro(i)}
                  y={Math.min(y(v), y(0)) - 5}
                  textAnchor="middle"
                  fontSize={12}
                  fill={TINTA}
                >
                  {formatoValor(v)}
                </text>
              )}
            </g>
          );
        }),
      )}
      <EjeX textos={textos} x={centro} marco={marco} />
    </>
  );
}

function Lineas({ d, marco }: { d: DatosGrafica; marco: Marco }) {
  const [activo, setActivo] = useState<number | null>(null);
  const ss = series(d);
  const textos = columna(d, d.x).map(formatoValor);
  const { y, t } = escalaY(
    ss.flatMap((q) => q.valores),
    marco,
    false,
  );
  const paso = (marco.ancho - M.izq - M.der - 24) / Math.max(1, textos.length - 1);
  const x = (i: number) => M.izq + 12 + paso * i;
  const lectura = (i: number) =>
    [textos[i], ...ss.map((q) => [q.nombre, formatoValor(q.valores[i])].join(': '))].join(' · ');
  const detalle = activo === null ? '' : lectura(activo);
  return (
    <>
      <EjeY t={t} y={y} ancho={marco.ancho} />
      {ss.map((q) => (
        <polyline
          key={q.nombre}
          fill="none"
          stroke={q.color}
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
          points={q.valores
            .map((v, i) => (Number.isFinite(v) ? `${x(i)},${y(v)}` : ''))
            .filter(Boolean)
            .join(' ')}
        />
      ))}
      {textos.map((_, i) => (
        <rect
          key={i}
          x={x(i) - paso / 2}
          y={M.sup}
          width={Math.max(paso, 1)}
          height={marco.alto - M.sup - M.inf}
          fill="transparent"
          onMouseEnter={() => setActivo(i)}
          onMouseLeave={() => setActivo(null)}
        />
      ))}
      {activo !== null && (
        <g pointerEvents="none">
          <line x1={x(activo)} x2={x(activo)} y1={M.sup} y2={marco.alto - M.inf} stroke={GRIS} />
          {ss.map((q) =>
            Number.isFinite(q.valores[activo]) ? (
              <circle key={q.nombre} cx={x(activo)} cy={y(q.valores[activo])} r={4} fill={q.color} />
            ) : null,
          )}
          <text x={M.izq} y={12} fontSize={12} fontWeight={700} fill={TINTA}>
            {detalle}
          </text>
        </g>
      )}
      <EjeX textos={textos} x={x} marco={marco} />
    </>
  );
}

function Dispersion({ d, marco }: { d: DatosGrafica; marco: Marco }) {
  const xs = columna(d, d.x).map(numero);
  const [q] = series(d);
  const nombre = d.columnas.findIndex((c, i) => c !== d.x && typeof d.filas[0]?.[i] === 'string');
  const { y, t } = escalaY(q.valores, marco, false);
  const tx = marcas(Math.min(...xs.filter(Number.isFinite)), Math.max(...xs.filter(Number.isFinite)));
  const x = (v: number) =>
    M.izq + 8 + ((v - tx[0]) / (tx.at(-1)! - tx[0] || 1)) * (marco.ancho - M.izq - M.der - 24);
  return (
    <>
      <EjeY t={t} y={y} ancho={marco.ancho} />
      {tx.map((v) => (
        <text key={v} x={x(v)} y={marco.alto - 8} textAnchor="middle" fontSize={12} fill={GRIS}>
          {formatoValor(v)}
        </text>
      ))}
      {xs.map((v, i) => {
        if (!Number.isFinite(v) || !Number.isFinite(q.valores[i])) return null;
        const quien = nombre >= 0 ? String(d.filas[i][nombre]) : '';
        return (
          <g key={i}>
            <circle cx={x(v)} cy={y(q.valores[i])} r={5} fill={q.color} stroke="#ffffff" strokeWidth={2}>
              <title>{`${quien} ${d.x}: ${formatoValor(v)} · ${q.nombre}: ${formatoValor(q.valores[i])}`}</title>
            </circle>
            {quien && xs.length <= 25 && (
              <text x={x(v) + 7} y={y(q.valores[i]) - 5} fontSize={11} fill={TINTA}>
                {quien}
              </text>
            )}
          </g>
        );
      })}
    </>
  );
}

/** Un solo tono, de claro (poco) a oscuro (mucho). */
export function tonoCalor(t: number): string {
  const de = [232, 242, 226];
  const a = [0, 77, 33];
  return `rgb(${de.map((v, i) => Math.round(v + (a[i] - v) * t)).join(',')})`;
}

function Calor({ d, ancho }: { d: DatosGrafica; ancho: number }) {
  const xs = columna(d, d.x).map(formatoValor);
  const ys = columna(d, d.y[0]).map(formatoValor);
  const vs = columna(d, d.y[1]).map(numero);
  const cols = [...new Set(xs)];
  const filas = [...new Set(ys)];
  const finitos = vs.filter(Number.isFinite);
  const [min, max] = [Math.min(...finitos), Math.max(...finitos)];
  const celdaX = (ancho - M.izq - M.der) / cols.length;
  const celdaY = Math.max(10, Math.min(26, 260 / filas.length));
  const alto = filas.length * celdaY + M.inf;
  return (
    <svg width={ancho} height={alto} role="img" aria-label={d.titulo}>
      {filas.map((f, i) => (
        <text
          key={f}
          x={M.izq - 6}
          y={i * celdaY + celdaY / 2 + 4}
          textAnchor="end"
          fontSize={11}
          fill={GRIS}
        >
          {f.slice(0, 9)}
        </text>
      ))}
      {vs.map((v, i) =>
        Number.isFinite(v) ? (
          <rect
            key={i}
            x={M.izq + cols.indexOf(xs[i]) * celdaX}
            y={filas.indexOf(ys[i]) * celdaY}
            width={Math.max(1, celdaX - 2)}
            height={celdaY - 2}
            rx={2}
            fill={tonoCalor((v - min) / (max - min || 1))}
          >
            <title>{`${ys[i]} · ${xs[i]}: ${formatoValor(v)} ${d.unidad}`}</title>
          </rect>
        ) : null,
      )}
      <EjeX textos={cols} x={(i) => M.izq + celdaX * (i + 0.5)} marco={{ ancho, alto }} />
    </svg>
  );
}

function Medidor({ d }: { d: DatosGrafica }) {
  const v = Math.max(0, Math.min(100, numero(columna(d, d.x)[0])));
  return (
    <div className={s.medidor} role="img" aria-label={`${d.titulo}: ${formatoValor(v)} de 100`}>
      <strong>{formatoValor(v)}</strong>
      <span className={s.de}>de 100</span>
      <div className={s.riel}>
        <div style={{ width: `${v}%` }} />
      </div>
    </div>
  );
}

function Plano({ d, ancho }: { d: DatosGrafica; ancho: number }) {
  const marco = { ancho, alto: 260 };
  const Cuerpo = { barras: Barras, lineas: Lineas, dispersion: Dispersion }[
    d.grafica as 'barras' | 'lineas' | 'dispersion'
  ];
  return (
    <svg width={ancho} height={marco.alto} role="img" aria-label={d.titulo}>
      <Cuerpo d={d} marco={marco} />
    </svg>
  );
}

function Dibujo({ d, ancho }: { d: DatosGrafica; ancho: number }) {
  if (d.grafica === 'medidor') return <Medidor d={d} />;
  if (d.grafica === 'calor') return <Calor d={d} ancho={ancho} />;
  return <Plano d={d} ancho={ancho} />;
}

export function GraficaDatos({ d, anchoFijo }: { d: DatosGrafica; anchoFijo?: number }) {
  const [ref, medido] = useAncho<HTMLDivElement>(560);
  const varias = (d.grafica === 'barras' || d.grafica === 'lineas') && d.y.length > 1;
  const recortadas = d.grafica !== 'calor' && d.y.length > COLORES_SERIE.length;
  return (
    <figure className={s.figura}>
      <figcaption>
        {d.titulo}
        {d.unidad && <span> · {d.unidad}</span>}
      </figcaption>
      {varias && (
        <div className={s.leyenda}>
          {series(d).map((q) => (
            <span key={q.nombre}>
              <i style={{ background: q.color }} />
              {q.nombre}
            </span>
          ))}
        </div>
      )}
      <div ref={ref} className={s.lienzo}>
        <Dibujo d={d} ancho={anchoFijo ?? Math.max(240, medido)} />
      </div>
      {recortadas && (
        <p className={s.nota}>Se dibujan las primeras 4 series; las demás están en los datos.</p>
      )}
    </figure>
  );
}
