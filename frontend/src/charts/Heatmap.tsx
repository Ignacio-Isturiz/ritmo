import s from './charts.module.css';
import { useGlobo } from './Globo';

const PARADAS = ['#EEF6E0', '#C9E89A', '#7AD400', '#B5B000', '#D56B00'];

function mezclar(a: string, b: string, t: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
}
/** Escala de pálido (poco) a naranja (mucho). */
export function colorCalor(t: number): string {
  const x = Math.max(0, Math.min(1, t)) * (PARADAS.length - 1);
  const i = Math.min(PARADAS.length - 2, Math.floor(x));
  return mezclar(PARADAS[i], PARADAS[i + 1], x - i);
}

/** Dónde queda una celda dentro de toda la semana. */
function lecturaCelda(t: number): string {
  if (t >= 0.8) return 'De las horas de más consumo de toda la semana.';
  if (t >= 0.5) return 'Consumo alto para la semana.';
  if (t >= 0.2) return 'Consumo intermedio.';
  return 'De las horas más tranquilas de la semana.';
}

const NF = new Intl.NumberFormat('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

interface Props {
  /** Filas × 24 horas. */
  matriz: number[][];
  filas: string[];
  descripcion: string;
  eje?: string[];
  /** Nombre de cada hora en el globo de lectura. */
  etiquetaHora?: (h: number) => string;
  unidad?: string;
  /** Las filas crecen hasta llenar el alto de la tarjeta (celdas rectangulares). */
  llenar?: boolean;
}

/** Mapa de calor hora × día: celdas con radio de 4 px. */
export function Heatmap({
  matriz,
  filas,
  descripcion,
  eje = ['12 a. m.', '12 p. m.', '11 p. m.'],
  etiquetaHora = (h) => `${h}:00`,
  unidad = 'kWh',
  llenar,
}: Props) {
  const todos = matriz.flat();
  const min = Math.min(...todos);
  const max = Math.max(...todos);
  const { ref, enElemento, cerrar, globo } = useGlobo<HTMLDivElement>();
  return (
    <div
      ref={ref}
      className={llenar ? `${s.wrap} ${s.calorLleno}` : s.wrap}
      role="img"
      aria-label={descripcion}
    >
      <div className={s.calor} aria-hidden="true" onMouseLeave={cerrar}>
        {matriz.map((fila, d) => [
          <span key={`l${d}`} className={s.calorDia}>
            {filas[d]}
          </span>,
          ...fila.map((v, h) => {
            const t = (v - min) / (max - min || 1);
            return (
              <span
                key={`${d}-${h}`}
                className={s.celda}
                style={{ background: colorCalor(t) }}
                onMouseEnter={(e) =>
                  enElemento(e.currentTarget, {
                    titulo: `${filas[d]} · ${etiquetaHora(h)}`,
                    filas: [
                      {
                        nombre: 'Consumo promedio',
                        valor: `${NF.format(v)} ${unidad}`,
                        color: colorCalor(t),
                      },
                    ],
                    texto: lecturaCelda(t),
                  })
                }
              />
            );
          }),
        ])}
      </div>
      {globo}
      <div className={s.calorEje} aria-hidden="true" style={{ paddingLeft: 40 }}>
        {eje.map((e) => (
          <span key={e}>{e}</span>
        ))}
      </div>
    </div>
  );
}
