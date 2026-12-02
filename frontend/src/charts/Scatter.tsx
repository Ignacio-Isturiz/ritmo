import s from './charts.module.css';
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
  /** Zona resaltada en unidades de datos. */
  zona?: { x0: number; x1: number; y0: number; y1: number; texto: string };
  descripcion: string;
  onPunto?: (id: string) => void;
}

/** Dispersión en SVG propio. Ejes con flecha en texto, sin números (se lee por posición). */
export function Scatter({ puntos, alto = 220, ejeX, ejeY, zona, descripcion, onPunto }: Props) {
  const [ref, ancho] = useAncho<HTMLDivElement>(400);
  const xs = puntos.map((p) => p.x);
  const ys = puntos.map((p) => p.y);
  const xMin = Math.min(...xs, zona?.x0 ?? Infinity);
  const xMax = Math.max(...xs, zona?.x1 ?? -Infinity);
  const yMin = Math.min(...ys, zona?.y0 ?? Infinity);
  const yMax = Math.max(...ys, zona?.y1 ?? -Infinity);
  const L = 18;
  const R = 34;
  const T = 36;
  const B = 30;
  const X = (v: number) => L + ((v - xMin) / (xMax - xMin || 1)) * (ancho - L - R);
  const Y = (v: number) => T + (1 - (v - yMin) / (yMax - yMin || 1)) * (alto - T - B);
  return (
    <div ref={ref} className={s.wrap}>
      <svg width={ancho} height={alto} className={s.svg} role="img" aria-label={descripcion}>
        {zona && (
          <g>
            <rect
              x={X(zona.x0)}
              y={Y(zona.y1)}
              width={X(zona.x1) - X(zona.x0)}
              height={Y(zona.y0) - Y(zona.y1)}
              rx={8}
              fill="#FFF3E5"
            />
            <text
              x={X(zona.x1) - 8}
              y={Y(zona.y1) + 18}
              textAnchor="end"
              fontSize={15}
              fontWeight={700}
              fill="#A34F00"
            >
              {zona.texto}
            </text>
          </g>
        )}
        <line x1={L} y1={T - 10} x2={L} y2={alto - B} stroke="#E3E8DD" strokeWidth={2} />
        <line x1={L} y1={alto - B} x2={ancho - 4} y2={alto - B} stroke="#E3E8DD" strokeWidth={2} />
        <text x={L + 6} y={14} fontSize={15} fill="#5B615C">
          ↑ {ejeY}
        </text>
        <text x={ancho - 4} y={alto - 6} textAnchor="end" fontSize={15} fill="#5B615C">
          {ejeX} →
        </text>
        {puntos.map((p) => {
          const contenido = (
            <>
              <circle cx={X(p.x)} cy={Y(p.y)} r={p.r ?? 6} fill={p.color} />
              {p.etiqueta && (
                <text x={X(p.x) + 9} y={Y(p.y) + 5} fontSize={15} fontWeight={700} fill="#0E2A1C">
                  {p.etiqueta}
                </text>
              )}
            </>
          );
          return onPunto ? (
            <g
              key={p.id}
              role="button"
              tabIndex={0}
              aria-label={`Abrir ${p.id}`}
              style={{ cursor: 'pointer' }}
              onClick={() => onPunto(p.id)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onPunto(p.id)}
            >
              <circle cx={X(p.x)} cy={Y(p.y)} r={16} fill="transparent" />
              {contenido}
            </g>
          ) : (
            <g key={p.id}>{contenido}</g>
          );
        })}
      </svg>
    </div>
  );
}
