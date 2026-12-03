import type { ReactNode } from 'react';
import s from './charts.module.css';
import { useCaja } from './useAncho';

/**
 * Ocupa el alto que le sobra a la tarjeta y se lo da a la gráfica: así la gráfica crece o se encoge
 * con la ventana, el zoom y el dispositivo, sin dejar hueco al final de la tarjeta. `resta` es lo que
 * la gráfica dibuja fuera de su `alto` (ejes y rótulos).
 */
export function Lienzo({
  children,
  min = 230,
  resta = 30,
}: {
  children: (alto: number) => ReactNode;
  min?: number;
  resta?: number;
}) {
  const [ref, { h }] = useCaja<HTMLDivElement>({ w: 300, h: min });
  return (
    <div ref={ref} className={s.lienzo} style={{ minHeight: min }}>
      <div className={s.lienzoDentro}>{children(Math.max(min - resta, h - resta))}</div>
    </div>
  );
}
