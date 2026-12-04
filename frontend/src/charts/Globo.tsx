import { useCallback, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import s from './charts.module.css';

export interface FilaLectura {
  nombre: ReactNode;
  valor: ReactNode;
  color?: string;
}

/** Lo que dice el globo: qué es el punto, sus cifras y una interpretación corta. */
export interface Lectura {
  titulo: ReactNode;
  filas?: FilaLectura[];
  texto?: ReactNode;
}

interface Estado {
  x: number;
  y: number;
  l: Lectura;
}

/**
 * Globo de lectura al pasar el cursor (o enfocar) una marca de una gráfica. Se dibuja dentro del
 * contenedor `ref`, que debe tener `position: relative`. Es solo visual: la misma información ya está
 * en el texto accesible de cada gráfica.
 */
export function useGlobo<T extends HTMLElement = HTMLDivElement>(externo?: RefObject<T>) {
  const propio = useRef<T>(null);
  const ref = externo ?? propio;
  const [estado, setEstado] = useState<Estado | null>(null);
  const enPunto = useCallback((x: number, y: number, l: Lectura) => setEstado({ x, y, l }), []);
  const enElemento = useCallback(
    (el: Element, l: Lectura) => {
      const caja = ref.current?.getBoundingClientRect();
      if (!caja) return;
      const r = el.getBoundingClientRect();
      setEstado({ x: r.left + r.width / 2 - caja.left, y: r.top - caja.top, l });
    },
    [ref],
  );
  const cerrar = useCallback(() => setEstado(null), []);
  const globo = estado ? <Globo {...estado} ancho={ref.current?.clientWidth || Infinity} /> : null;
  return { ref, enPunto, enElemento, cerrar, globo };
}

/**
 * El globo se centra sobre la marca, pero se mide y se corre para no salirse nunca de su contenedor
 * (si se saliera, la hoja ganaría un scroll lateral y se movería al tocar una marca cerca del borde).
 */
function Globo({ x, y, l, ancho }: Estado & { ancho: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [izq, setIzq] = useState<number | null>(null);
  const [abajo, setAbajo] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    const w = el?.offsetWidth ?? 0;
    const max = Number.isFinite(ancho) ? ancho - w - 4 : Infinity;
    setIzq(Math.max(4, Math.min(max, x - w / 2)));
    // Arriba de la marca si cabe en la pantalla; si no, debajo (nunca empuja la hoja hacia abajo)
    const padre = el?.offsetParent?.getBoundingClientRect();
    const arriba = (padre?.top ?? 0) + y - (el?.offsetHeight ?? 0) - 16;
    const minimo = el?.closest('#contenido')?.getBoundingClientRect().top ?? 0;
    setAbajo(arriba < minimo);
  }, [x, y, ancho, l]);
  return (
    <div
      ref={ref}
      className={[s.globo, abajo ? s.globoAbajo : ''].filter(Boolean).join(' ')}
      style={{ left: izq ?? x, top: y, ['--tx' as string]: izq == null ? '-50%' : '0px' }}
      aria-hidden="true"
    >
      <strong className={s.globoTitulo}>{l.titulo}</strong>
      {l.filas && l.filas.length > 0 && (
        <span className={s.globoFilas}>
          {l.filas.map((f, i) => (
            <span key={i} className={s.globoFila}>
              <i style={{ background: f.color ?? 'transparent' }} />
              <span>{f.nombre}</span>
              <b>{f.valor}</b>
            </span>
          ))}
        </span>
      )}
      {l.texto && <span className={s.globoTexto}>{l.texto}</span>}
    </div>
  );
}

/* ---------- Interpretaciones de uso común ---------- */

const pctTexto = (x: number) => `${Math.round(Math.abs(x) * 100)} %`;

/** Una hora frente al resto del día de la misma curva. */
export function lecturaHora(valores: number[], h: number): string {
  const v = valores[h];
  const media = valores.reduce((a, b) => a + b, 0) / (valores.length || 1);
  if (v === Math.max(...valores)) return 'Es la hora de mayor consumo del día.';
  if (v === Math.min(...valores)) return 'Es la hora más tranquila del día.';
  const d = media ? v / media - 1 : 0;
  if (Math.abs(d) < 0.1) return 'Está cerca del promedio del día.';
  return `Está ${pctTexto(d)} ${d > 0 ? 'por encima' : 'por debajo'} del promedio del día.`;
}

/** Dos o más curvas en el mismo punto. */
export function lecturaCurvas(series: { nombre: string; valor: number }[]): string {
  if (series.length === 1) return '';
  if (series.length === 2) {
    const [a, b] = series;
    const d = b.valor ? a.valor / b.valor - 1 : 0;
    if (Math.abs(d) < 0.05) return `${a.nombre} y ${b.nombre} van casi iguales en este punto.`;
    return `${a.nombre} va ${pctTexto(d)} ${d > 0 ? 'por encima' : 'por debajo'} de ${b.nombre.charAt(0).toLowerCase()}${b.nombre.slice(1)}.`;
  }
  const orden = [...series].sort((x, y) => y.valor - x.valor);
  return `Aquí consume más ${orden[0].nombre.toLowerCase()} y menos ${orden.at(-1)!.nombre.toLowerCase()}.`;
}

/** Correlación en palabras. */
export function lecturaCorrelacion(r: number, a: string, b: string): string {
  if (a === b) return 'Una variable comparada consigo misma siempre da 1.';
  const f = Math.abs(r);
  let fuerza = 'casi no tienen relación';
  if (f >= 0.7) fuerza = 'tienen una relación fuerte';
  else if (f >= 0.4) fuerza = 'tienen una relación moderada';
  else if (f >= 0.2) fuerza = 'tienen una relación débil';
  if (f < 0.2) return `${a} y ${b} ${fuerza}: conocer una no dice mucho de la otra.`;
  const sentido =
    r > 0 ? 'cuando una sube, la otra también tiende a subir' : 'cuando una sube, la otra tiende a bajar';
  return `${a} y ${b} ${fuerza}: ${sentido}.`;
}
