import { useState, type ReactNode } from 'react';
import s from './charts.module.css';
import { useGlobo } from './Globo';
import { useAncho } from './useAncho';

export interface Punto {
  id: string;
  x: number;
  y: number;
  color: string;
  etiqueta?: string;
  r?: number;
}

interface Props {
  puntos: Punto[];
  alto?: number;
  ejeX: string;
  ejeY: string;
  /** Zona resaltada: polígono en unidades de datos, con su rótulo en la esquina superior derecha. */
  zona?: { puntos: [number, number][]; texto: string };
  /** Líneas guía punteadas que parten la nube en cuatro (en unidades de datos). */
  guias?: { x: number; y: number };
  descripcion: string;
  onPunto?: (id: string) => void;
  formatoX?: (v: number) => string;
  formatoY?: (v: number) => string;
  /** Interpretación del punto en el globo; por defecto dice en qué cuadrante está. */
  interpretar?: (p: Punto) => ReactNode;
  /** Rótulo corto del eje Y, sin el rango (para gráficas bajas); el globo sigue usando `ejeY`. */
  rotuloY?: string;
}

const NF = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 });
const minus = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

/**
 * Dispersión en SVG propio. Ejes con flecha en texto y sus extremos; cada punto tiene globo de lectura
 * al pasar el cursor o enfocarlo.
 */
export function Scatter({
  puntos,
  alto = 220,
  ejeX,
  ejeY,
  zona,
  guias,
  descripcion,
  onPunto,
  formatoX = (v) => NF.format(v),
  formatoY = (v) => NF.format(v),
  interpretar,
  rotuloY,
}: Props) {
  const [ref, ancho] = useAncho<HTMLDivElement>(400);
  const { enPunto, cerrar, globo } = useGlobo(ref);
  const [activo, setActivo] = useState<string | null>(null);
  const xs = puntos.map((p) => p.x);
  const ys = puntos.map((p) => p.y);
  const xMin = Math.min(...xs);
  const xMax = Math.max(...xs);
  const yMin = Math.min(...ys);
  const yMax = Math.max(...ys);
  const L = 34;
  const R = 12;
  const T = 24;
  const B = 34;
  const X = (v: number) => L + 8 + ((v - xMin) / (xMax - xMin || 1)) * (ancho - L - R - 16);
  const Y = (v: number) => T + 8 + (1 - (v - yMin) / (yMax - yMin || 1)) * (alto - T - B - 16);
  const corteX = guias?.x ?? (xMin + xMax) / 2;
  const corteY = guias?.y ?? (yMin + yMax) / 2;

  const cuadrante = (p: Punto) =>
    `${p.x >= corteX ? 'Alto' : 'Bajo'} en ${minus(ejeX)} y ${p.y >= corteY ? 'alto' : 'bajo'} en ${minus(ejeY)}.`;

  const mostrar = (p: Punto) => {
    setActivo(p.id);
    enPunto(X(p.x), Y(p.y) - (p.r ?? 6), {
      titulo: p.id,
      filas: [
        { nombre: ejeX, valor: formatoX(p.x), color: p.color },
        { nombre: ejeY, valor: formatoY(p.y), color: p.color },
      ],
      texto: (
        <>
          {interpretar ? interpretar(p) : cuadrante(p)}
          {onPunto && (
            <span style={{ display: 'block', color: 'var(--lime)' }}>Clic para abrir la ficha</span>
          )}
        </>
      ),
    });
  };
  const ocultar = () => {
    setActivo(null);
    cerrar();
  };

  // Etiquetas sin montarse: a la derecha del punto, si choca a la izquierda, luego arriba; si no cabe, se omite
  // (el globo sigue mostrando el nombre).
  type Caja = { x0: number; x1: number; y0: number; y1: number };
  const rotulos = new Map<string, { x: number; y: number; anchor: 'start' | 'end' | 'middle' }>();
  // Los puntos también ocupan lugar: ninguna etiqueta queda encima de otro punto.
  const ocupadas: Caja[] = puntos.map((q) => {
    const [qx, qy, qr] = [X(q.x), Y(q.y), (q.r ?? 6) + 1];
    return { x0: qx - qr, x1: qx + qr, y0: qy - qr, y1: qy + qr };
  });
  const choca = (c: Caja, propio: Caja) =>
    c.x0 < 0 ||
    c.x1 > ancho ||
    c.y1 > alto - B + 4 ||
    ocupadas.some((b) => b !== propio && c.x0 < b.x1 && c.x1 > b.x0 && c.y0 < b.y1 && c.y1 > b.y0);
  for (const p of [...puntos].filter((q) => q.etiqueta).sort((a, b) => (b.r ?? 6) - (a.r ?? 6))) {
    const w = p.etiqueta!.length * 9.5;
    const [cx, cy, r] = [X(p.x), Y(p.y), p.r ?? 6];
    const opciones = [
      {
        caja: { x0: cx + r + 3, x1: cx + r + 3 + w, y0: cy - 9, y1: cy + 9 },
        x: cx + r + 3,
        y: cy + 5,
        anchor: 'start' as const,
      },
      {
        caja: { x0: cx - r - 3 - w, x1: cx - r - 3, y0: cy - 9, y1: cy + 9 },
        x: cx - r - 3,
        y: cy + 5,
        anchor: 'end' as const,
      },
      {
        caja: { x0: cx - w / 2, x1: cx + w / 2, y0: cy - r - 21, y1: cy - r - 3 },
        x: cx,
        y: cy - r - 7,
        anchor: 'middle' as const,
      },
      {
        caja: { x0: cx - w / 2, x1: cx + w / 2, y0: cy + r + 3, y1: cy + r + 21 },
        x: cx,
        y: cy + r + 17,
        anchor: 'middle' as const,
      },
    ];
    const propio = ocupadas[puntos.indexOf(p)];
    const libre = opciones.find((o) => !choca(o.caja, propio));
    if (!libre) continue;
    ocupadas.push(libre.caja);
    rotulos.set(p.id, { x: libre.x, y: libre.y, anchor: libre.anchor });
  }

  // El punto bajo el cursor se dibuja al final, encima de los demás.
  const ordenados = activo
    ? [...puntos.filter((p) => p.id !== activo), ...puntos.filter((p) => p.id === activo)]
    : puntos;

  return (
    <div ref={ref} className={s.wrap}>
      <svg
        width={ancho}
        height={alto}
        className={s.svg}
        role="img"
        aria-label={descripcion}
        onMouseLeave={ocultar}
      >
        {zona && zona.puntos.length > 2 && (
          <g>
            <polygon
              points={zona.puntos.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(' ')}
              fill="#FFF3E5"
              stroke="#F2B37A"
              strokeWidth={1.5}
              strokeDasharray="5 4"
              strokeLinejoin="round"
            />
            <text
              x={X(Math.max(...zona.puntos.map((q) => q[0]))) - 4}
              y={Y(Math.max(...zona.puntos.map((q) => q[1]))) - 12}
              textAnchor="end"
              fontSize={15}
              fontWeight={700}
              fill="#A34F00"
            >
              {zona.texto}
            </text>
          </g>
        )}
        {/* Guías que parten la nube en cuatro */}
        {guias && (
          <>
            <line x1={X(corteX)} x2={X(corteX)} y1={T} y2={alto - B} stroke="#C9D1C3" strokeDasharray="4 4" />
            <line
              x1={L}
              x2={ancho - R}
              y1={Y(corteY)}
              y2={Y(corteY)}
              stroke="#C9D1C3"
              strokeDasharray="4 4"
            />
          </>
        )}
        {/* Ejes */}
        <line x1={L} y1={T - 8} x2={L} y2={alto - B} stroke="#E3E8DD" strokeWidth={2} />
        <line x1={L} y1={alto - B} x2={ancho - R} y2={alto - B} stroke="#E3E8DD" strokeWidth={2} />
        <text
          transform={`translate(14 ${((T + alto - B) / 2).toFixed(1)}) rotate(-90)`}
          textAnchor="middle"
          fontSize={15}
          fill="#5B615C"
        >
          {rotuloY ? `${rotuloY} →` : `${ejeY} (${formatoY(yMin)} a ${formatoY(yMax)}) →`}
        </text>
        <text x={L} y={alto - 8} fontSize={15} fill="#5B615C">
          {formatoX(xMin)}
        </text>
        <text x={(L + ancho - R) / 2} y={alto - 8} textAnchor="middle" fontSize={15} fill="#5B615C">
          {ejeX} →
        </text>
        <text x={ancho - R} y={alto - 8} textAnchor="end" fontSize={15} fill="#5B615C">
          {formatoX(xMax)}
        </text>
        {ordenados.map((p) => {
          const on = p.id === activo;
          const contenido = (
            <>
              {on && (
                <circle
                  cx={X(p.x)}
                  cy={Y(p.y)}
                  r={(p.r ?? 6) + 5}
                  fill="none"
                  stroke="#0E2A1C"
                  strokeWidth={2}
                />
              )}
              <circle
                cx={X(p.x)}
                cy={Y(p.y)}
                r={p.r ?? 6}
                fill={p.color}
                stroke="#FFFFFF"
                strokeWidth={1.5}
              />
              {p.etiqueta && rotulos.has(p.id) && (
                <text
                  x={rotulos.get(p.id)!.x}
                  y={rotulos.get(p.id)!.y}
                  textAnchor={rotulos.get(p.id)!.anchor}
                  fontSize={15}
                  fontWeight={700}
                  fill="#0E2A1C"
                  stroke="#FFFFFF"
                  strokeWidth={3}
                  paintOrder="stroke"
                  pointerEvents="none"
                >
                  {p.etiqueta}
                </text>
              )}
            </>
          );
          const eventos = {
            onMouseEnter: () => mostrar(p),
            onFocus: () => mostrar(p),
            onBlur: ocultar,
          };
          return onPunto ? (
            <g
              key={p.id}
              role="button"
              tabIndex={0}
              aria-label={`Abrir ${p.id}`}
              style={{ cursor: 'pointer', outline: 'none' }}
              onClick={() => onPunto(p.id)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onPunto(p.id)}
              {...eventos}
            >
              <circle cx={X(p.x)} cy={Y(p.y)} r={14} fill="transparent" />
              {contenido}
            </g>
          ) : (
            <g key={p.id} {...eventos}>
              <circle cx={X(p.x)} cy={Y(p.y)} r={12} fill="transparent" />
              {contenido}
            </g>
          );
        })}
      </svg>
      {globo}
    </div>
  );
}
