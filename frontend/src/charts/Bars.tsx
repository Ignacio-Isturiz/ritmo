import type { ReactNode } from 'react';
import s from './charts.module.css';

interface Props {
  valores: number[];
  etiquetas?: string[];
  colores?: (i: number) => string;
  alto?: number;
  /** Texto sobre algunas barras (por ejemplo, el último mes). */
  rotulo?: (i: number) => ReactNode | null;
  descripcion: string;
  separacion?: number;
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
}: Props) {
  const max = Math.max(...valores, 0) || 1;
  return (
    <div className={s.wrap}>
      <div className={s.barras} style={{ height: alto, gap: separacion }} role="img" aria-label={descripcion}>
        {valores.map((v, i) => (
          <div key={i} className={s.barCol}>
            {rotulo?.(i) != null && <span className={s.barValor}>{rotulo(i)}</span>}
            <div
              className={s.bar}
              style={{ height: `${(v / max) * 82}%`, background: colores?.(i) ?? 'var(--bar)' }}
            />
          </div>
        ))}
      </div>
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
  partes: { valor: number; color: string }[];
  descripcion: string;
  alto?: number;
}) {
  return (
    <div className={s.apilada} style={{ height: alto }} role="img" aria-label={descripcion}>
      {partes
        .filter((p) => p.valor > 0)
        .map((p, i) => (
          <span key={i} style={{ flexGrow: p.valor, flexBasis: 0, background: p.color }} />
        ))}
    </div>
  );
}
