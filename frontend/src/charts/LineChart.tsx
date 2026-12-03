import { useState, type ReactNode } from 'react';
import s from './charts.module.css';
import { lecturaCurvas, useGlobo } from './Globo';
import { useAncho } from './useAncho';

export interface Serie {
  id: string;
  valores: number[];
  color: string;
  discontinua?: boolean;
  grosor?: number;
  /** Nombre en el globo de lectura. */
  nombre?: string;
}

const NF = new Intl.NumberFormat('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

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
  /** Nombre de cada punto del eje X («8 p. m.»). Activa el globo de lectura al pasar el cursor. */
  etiquetaX?: (i: number) => string;
  /** Unidad de los valores en el globo. */
  unidad?: string;
  formato?: (v: number) => string;
  /** Interpretación del punto; por defecto compara las curvas. */
  interpretar?: (i: number) => ReactNode;
  /** Curva suave (monótona: nunca pasa por encima ni por debajo de los datos). */
  suave?: boolean;
}

/**
 * Trazo cúbico monótono (Fritsch–Carlson) por los puntos: suaviza sin inventar picos ni valles
 * que no estén en los datos.
 */
export function curvaMonotona(p: [number, number][]): string {
  const n = p.length;
  if (n < 2) return '';
  const d = p.slice(1).map(([x1, y1], i) => (y1 - p[i][1]) / (x1 - p[i][0] || 1));
  const m = p.map((_, i) => {
    if (i === 0) return d[0];
    if (i === n - 1) return d[n - 2];
    return d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  });
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const h = a * a + b * b;
    if (h > 9) {
      const t = 3 / Math.sqrt(h);
      m[i] = t * a * d[i];
      m[i + 1] = t * b * d[i];
    }
  }
  const f = (v: number) => v.toFixed(1);
  let s = `M${f(p[0][0])},${f(p[0][1])}`;
  for (let i = 0; i < n - 1; i++) {
    const dx = (p[i + 1][0] - p[i][0]) / 3;
    s += `C${f(p[i][0] + dx)},${f(p[i][1] + m[i] * dx)} ${f(p[i + 1][0] - dx)},${f(p[i + 1][1] - m[i + 1] * dx)} ${f(p[i + 1][0])},${f(p[i + 1][1])}`;
  }
  return s;
}

/** Líneas en SVG propio: rectas entre puntos (o curva suave), puntas redondas, guías horizontales suaves. */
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
  etiquetaX,
  unidad = 'kWh',
  formato = (v) => NF.format(v),
  interpretar,
  suave,
}: Props) {
  const [ref, medido] = useAncho<HTMLDivElement>();
  const { enPunto, cerrar, globo } = useGlobo(ref);
  const [activo, setActivo] = useState<number | null>(null);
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
  const paso = n > 1 ? x(1) - x(0) : ancho;
  const nombre = (sr: Serie) => sr.nombre ?? sr.id;

  const mostrar = (i: number) => {
    if (!etiquetaX) return;
    setActivo(i);
    const vals = series.map((sr) => ({ nombre: nombre(sr), valor: sr.valores[i] }));
    const enBanda = banda && i >= banda.desde && i <= banda.hasta;
    const texto = interpretar?.(i) ?? lecturaCurvas(vals);
    enPunto(x(i), Math.min(...series.map((sr) => y(sr.valores[i] ?? vMin))), {
      titulo: enBanda ? `${etiquetaX(i)} · hora punta` : etiquetaX(i),
      filas: series.map((sr) => ({
        nombre: nombre(sr),
        valor: `${formato(sr.valores[i])} ${unidad}`.trim(),
        color: sr.color,
      })),
      texto: texto || undefined,
    });
  };
  const ocultar = () => {
    setActivo(null);
    cerrar();
  };

  return (
    <div ref={ref} className={`${s.wrap} ${oscuro ? s.oscuro : ''}`}>
      <svg
        width={ancho}
        height={alto}
        className={s.svg}
        role="img"
        aria-label={descripcion}
        onMouseLeave={etiquetaX ? ocultar : undefined}
      >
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
        {series.map((sr) => {
          const pts = sr.valores.map((v, i): [number, number] => [x(i), y(v)]);
          const trazo = {
            fill: 'none',
            stroke: sr.color,
            strokeWidth: sr.grosor ?? 2.5,
            strokeLinecap: 'round' as const,
            strokeLinejoin: 'round' as const,
            strokeDasharray: sr.discontinua ? '6 5' : undefined,
          };
          return suave ? (
            <path key={sr.id} d={curvaMonotona(pts)} {...trazo} />
          ) : (
            <polyline
              key={sr.id}
              points={pts.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(' ')}
              {...trazo}
            />
          );
        })}
        {activo !== null && (
          <g pointerEvents="none">
            <line
              x1={x(activo)}
              x2={x(activo)}
              y1={0}
              y2={alto}
              stroke={oscuro ? 'rgba(255,255,255,0.5)' : '#5B615C'}
              strokeDasharray="3 3"
            />
            {series.map((sr) => (
              <circle
                key={sr.id}
                cx={x(activo)}
                cy={y(sr.valores[activo])}
                r={4.5}
                fill={sr.color}
                stroke={oscuro ? '#0E2A1C' : '#FFFFFF'}
                strokeWidth={2}
              />
            ))}
          </g>
        )}
        {etiquetaX &&
          Array.from({ length: n }, (_, i) => (
            <rect
              key={i}
              x={x(i) - paso / 2}
              y={0}
              width={Math.max(1, paso)}
              height={alto}
              fill="transparent"
              onMouseEnter={() => mostrar(i)}
            />
          ))}
      </svg>
      {globo}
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
