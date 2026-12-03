import type { ReactNode } from 'react';
import s from './charts.module.css';
import { lecturaHora, useGlobo } from './Globo';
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
  /** Texto accesible de cada barra (también es el título del globo). */
  etiqueta: (h: number) => string;
  descripcion: string;
  /** Interpretación de la hora en el globo; por defecto la compara con el resto del día. */
  interpretar?: (h: number) => ReactNode;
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
  interpretar,
}: Props) {
  const max = Math.max(...valores) || 1;
  const interactiva = !!onSeleccion;
  const [ref, ancho] = useAncho<HTMLDivElement>();
  const { enElemento, cerrar, globo } = useGlobo(ref);
  // Cinco rótulos («12 a. m.» ≈ 60 px) caben desde ~360 px; más estrecho, solo tres.
  const etiquetas = eje && ancho < 360 && eje.length > 3 ? reducirEje(eje) : eje;
  const mostrar = (el: Element, h: number) =>
    enElemento(el.firstElementChild ?? el, {
      titulo: etiqueta(h),
      texto: interpretar ? interpretar(h) : lecturaHora(valores, h),
    });
  return (
    <div ref={ref} className={`${s.wrap} ${oscuro ? s.oscuro : ''}`}>
      <div
        className={s.tira}
        style={{ height: alto }}
        role={interactiva ? 'group' : 'img'}
        aria-label={descripcion}
        onMouseLeave={cerrar}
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
              onMouseEnter={(e) => mostrar(e.currentTarget, h)}
              onFocus={(e) => mostrar(e.currentTarget, h)}
              onBlur={cerrar}
            >
              {barra}
            </button>
          ) : (
            <span
              key={h}
              className={s.hora}
              aria-hidden="true"
              onMouseEnter={(e) => mostrar(e.currentTarget, h)}
            >
              {barra}
            </span>
          );
        })}
      </div>
      {globo}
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
