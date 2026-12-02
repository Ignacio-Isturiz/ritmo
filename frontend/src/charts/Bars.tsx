import type { ReactNode } from 'react';
import s from './charts.module.css';
import { useGlobo, type Lectura } from './Globo';

interface Props {
  valores: number[];
  etiquetas?: string[];
  colores?: (i: number) => string;
  alto?: number;
  /** Texto sobre algunas barras (por ejemplo, el último mes). */
  rotulo?: (i: number) => ReactNode | null;
  descripcion: string;
  separacion?: number;
  /** Globo de lectura de cada barra al pasar el cursor. */
  lectura?: (i: number) => Lectura;
  /** Clic en una barra (solo con ratón; el control accesible debe estar aparte). */
  onBarra?: (i: number) => void;
}

/** Barras verticales con radio de 4 px. */
export function Bars({
  valores,
  etiquetas,
  colores,
  alto = 140,
  rotulo,
  descripcion,
  separacion = 8,
  lectura,
  onBarra,
}: Props) {
  const max = Math.max(...valores, 0) || 1;
  const { ref, enElemento, cerrar, globo } = useGlobo<HTMLDivElement>();
  return (
    <div ref={ref} className={s.wrap}>
      <div
        className={s.barras}
        style={{ height: alto, gap: separacion }}
        role="img"
        aria-label={descripcion}
        onMouseLeave={lectura ? cerrar : undefined}
      >
        {valores.map((v, i) => (
          // El clic en la barra es un atajo con ratón; quien la usa debe dar también un control accesible
          // (en Prioridades, el deslizador de visitas).
          // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
          <div
            key={i}
            className={s.barCol}
            style={onBarra ? { cursor: 'pointer' } : undefined}
            onClick={onBarra ? () => onBarra(i) : undefined}
            onMouseEnter={
              lectura
                ? (e) => enElemento(e.currentTarget.lastElementChild ?? e.currentTarget, lectura(i))
                : undefined
            }
          >
            {rotulo?.(i) != null && <span className={s.barValor}>{rotulo(i)}</span>}
            <div
              className={s.bar}
              style={{ height: `${(v / max) * 82}%`, background: colores?.(i) ?? 'var(--bar)' }}
            />
          </div>
        ))}
      </div>
      {globo}
      {etiquetas && (
        <div className={s.barEtiquetas} style={{ gap: separacion }} aria-hidden="true">
          {etiquetas.map((e, i) => (
            <span key={i}>{e}</span>
          ))}
        </div>
      )}
    </div>
  );
}

/** Barra horizontal apilada (composición del recibo, pesos del ICE). */
export function StackBar({
  partes,
  descripcion,
  alto = 18,
}: {
  partes: { valor: number; color: string; nombre?: string; texto?: string }[];
  descripcion: string;
  alto?: number;
}) {
  const { ref, enElemento, cerrar, globo } = useGlobo<HTMLDivElement>();
  const visibles = partes.filter((p) => p.valor > 0);
  const total = visibles.reduce((a, p) => a + p.valor, 0) || 1;
  return (
    <div ref={ref} className={s.wrap}>
      <div
        className={s.apilada}
        style={{ height: alto }}
        role="img"
        aria-label={descripcion}
        onMouseLeave={cerrar}
      >
        {visibles.map((p, i) => (
          <span
            key={i}
            style={{ flexGrow: p.valor, flexBasis: 0, background: p.color }}
            onMouseEnter={
              p.nombre
                ? (e) =>
                    enElemento(e.currentTarget, {
                      titulo: p.nombre,
                      filas: [
                        {
                          nombre: 'Parte del total',
                          valor: `${Math.round((p.valor / total) * 100)} %`,
                          color: p.color,
                        },
                      ],
                      texto: p.texto,
                    })
                : undefined
            }
          />
        ))}
      </div>
      {globo}
    </div>
  );
}
