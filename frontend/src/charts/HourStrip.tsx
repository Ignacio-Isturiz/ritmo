import s from './charts.module.css';
import { EJE_24H, reducirEje, type EtiquetaEje } from './LineChart';
import { useAncho } from './useAncho';

interface Props {
  valores: number[];
  /** Color de cada barra (hora, ¿está seleccionada?). */
  color: (h: number, seleccionada: boolean) => string;
  seleccion?: number;
  onSeleccion?: (h: number) => void;
  alto?: number;
  eje?: EtiquetaEje[] | null;
  oscuro?: boolean;
  /** Texto accesible de cada barra. */
  etiqueta: (h: number) => string;
  descripcion: string;
}

/** Tira de 24 barras (una por hora). Si recibe `onSeleccion`, cada barra es un botón. */
export function HourStrip({
  valores,
  color,
  seleccion,
  onSeleccion,
  alto = 56,
  eje = EJE_24H,
  oscuro,
  etiqueta,
  descripcion,
}: Props) {
  const max = Math.max(...valores) || 1;
  const interactiva = !!onSeleccion;
  const [ref, ancho] = useAncho<HTMLDivElement>();
  const etiquetas = eje && ancho < 480 && eje.length > 3 ? reducirEje(eje) : eje;
  return (
    <div ref={ref} className={`${s.wrap} ${oscuro ? s.oscuro : ''}`}>
      <div
        className={s.tira}
        style={{ height: alto }}
        role={interactiva ? 'group' : 'img'}
        aria-label={descripcion}
      >
        {valores.map((v, h) => {
          const sel = seleccion === h;
          const barra = (
            <span
              className={s.horaBar}
              style={{ height: `${Math.max(14, (v / max) * 100)}%`, background: color(h, sel) }}
            />
          );
          return interactiva ? (
            <button
              key={h}
              type="button"
              className={s.hora}
              aria-pressed={sel}
              aria-label={etiqueta(h)}
              onClick={() => onSeleccion!(h)}
            >
              {barra}
            </button>
          ) : (
            <span key={h} className={s.hora} aria-hidden="true">
              {barra}
            </span>
          );
        })}
      </div>
      {etiquetas && (
        <div className={s.ejeX} aria-hidden="true">
          {etiquetas.map((e) => (
            <span key={e.indice} style={{ left: `${(e.indice / 23) * 100}%` }}>
              {e.texto}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
