import type { ReactNode } from 'react';
import s from './charts.module.css';
import { useAncho } from './useAncho';

export interface Serie {
  id: string;
  valores: number[];
  color: string;
  discontinua?: boolean;
  grosor?: number;
}

export interface EtiquetaEje {
  indice: number;
  texto: string;
}

interface Props {
  series: Serie[];
  alto?: number;
  eje?: EtiquetaEje[];
  /** Franja resaltada (por ejemplo, la hora punta), en índices. */
  banda?: { desde: number; hasta: number; color?: string };
  lineasGuia?: number;
  min?: number;
  max?: number;
  descripcion: string;
  oscuro?: boolean;
  /** Ancho fijo en px (para impresión, donde no se puede medir). */
  anchoFijo?: number;
  children?: ReactNode;
}

/** Líneas en SVG propio: rectas entre puntos, puntas redondas, guías horizontales suaves. */
export function LineChart({
  series,
  alto = 200,
  eje,
  banda,
  lineasGuia = 4,
  min,
  max,
  descripcion,
  oscuro,
  anchoFijo,
}: Props) {
  const [ref, medido] = useAncho<HTMLDivElement>();
  const ancho = anchoFijo ?? medido;
  const todos = series.flatMap((x) => x.valores);
  const vMax = max ?? Math.max(...todos) * 1.08;
  const vMin = min ?? 0;
  const n = Math.max(...series.map((x) => x.valores.length));
  const pad = 4;
  const x = (i: number) => pad + (i / (n - 1)) * (ancho - pad * 2);
  const y = (v: number) => pad + (1 - (v - vMin) / (vMax - vMin || 1)) * (alto - pad * 2);
  const guia = oscuro ? 'rgba(255,255,255,0.12)' : '#E3E8DD';
  const etiquetas = eje && ancho < 480 && eje.length > 3 ? reducirEje(eje) : eje;

  return (
    <div ref={ref} className={`${s.wrap} ${oscuro ? s.oscuro : ''}`}>
      <svg width={ancho} height={alto} className={s.svg} role="img" aria-label={descripcion}>
        {banda && (
          <rect
            x={x(banda.desde) - (x(1) - x(0)) / 2}
            y={0}
            width={x(banda.hasta) - x(banda.desde) + (x(1) - x(0))}
            height={alto}
            fill={banda.color ?? '#FFF3E5'}
            rx={4}
          />
        )}
        {Array.from({ length: lineasGuia + 1 }, (_, i) => {
          const yy = pad + (i / lineasGuia) * (alto - pad * 2);
          return <line key={i} x1={0} x2={ancho} y1={yy} y2={yy} stroke={guia} strokeWidth={1} />;
        })}
        {series.map((sr) => (
          <polyline
            key={sr.id}
            fill="none"
            stroke={sr.color}
            strokeWidth={sr.grosor ?? 2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={sr.discontinua ? '6 5' : undefined}
            points={sr.valores.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')}
          />
        ))}
      </svg>
      {etiquetas && (
        <div className={s.ejeX} aria-hidden="true">
          {etiquetas.map((e) => (
            <span key={e.indice} style={{ left: `${(x(e.indice) / ancho) * 100}%` }}>
              {e.texto}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/** En pantallas angostas: primera, la del medio y última. */
export function reducirEje(eje: EtiquetaEje[]): EtiquetaEje[] {
  return [eje[0], eje[Math.floor(eje.length / 2)], eje.at(-1)!];
}

export const EJE_24H: EtiquetaEje[] = [
  { indice: 0, texto: '12 a. m.' },
  { indice: 6, texto: '6 a. m.' },
  { indice: 12, texto: '12 p. m.' },
  { indice: 18, texto: '6 p. m.' },
  { indice: 23, texto: '11 p. m.' },
];
export const EJE_24H_CORTO: EtiquetaEje[] = [
  { indice: 0, texto: '12 a. m.' },
  { indice: 12, texto: '12 p. m.' },
  { indice: 23, texto: '11 p. m.' },
];

function MarcaLeyenda({
  tipo,
  color,
}: {
  tipo?: 'linea' | 'discontinua' | 'punto' | 'cuadro';
  color: string;
}) {
  if (tipo === 'punto') return <span className={s.punto} style={{ background: color }} />;
  if (tipo === 'cuadro') return <span className={s.cuadro} style={{ background: color }} />;
  return (
    <span className={`${s.marcaLinea} ${tipo === 'discontinua' ? s.marcaLineaDash : ''}`} style={{ color }} />
  );
}

export function Leyenda({
  items,
}: {
  items: { texto: string; color: string; tipo?: 'linea' | 'discontinua' | 'punto' | 'cuadro' }[];
}) {
  return (
    <div className={s.leyenda}>
      {items.map((it) => (
        <span key={it.texto}>
          <MarcaLeyenda tipo={it.tipo} color={it.color} />
          {it.texto}
        </span>
      ))}
    </div>
  );
}
