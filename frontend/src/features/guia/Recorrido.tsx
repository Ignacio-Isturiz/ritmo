/** Resaltado de una tarjeta con su explicación: sirve al recorrido, a «Llévame allá» y a «¿Qué es esto?». */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { prefiereMenosMovimiento } from '../../ui';
import type { Paso } from './pantallas';
import s from './guia.module.css';

export type PasoVivo = Paso & { el: HTMLElement };

interface Props {
  paso: PasoVivo;
  indice: number;
  total: number;
  suelto?: boolean;
  onAnterior: () => void;
  onSiguiente: () => void;
  onCerrar: () => void;
  onPreguntar: () => void;
}

const MARGEN = 8;
const ANCHO = 340;

function useRect(el: HTMLElement): DOMRect {
  const [rect, setRect] = useState(() => el.getBoundingClientRect());
  useLayoutEffect(() => {
    let id = 0;
    const medir = () => {
      setRect((r) => {
        const n = el.getBoundingClientRect();
        return n.top === r.top && n.left === r.left && n.width === r.width && n.height === r.height ? r : n;
      });
      id = requestAnimationFrame(medir);
    };
    medir();
    return () => cancelAnimationFrame(id);
  }, [el]);
  return rect;
}

/** Dónde poner la explicación: debajo si cabe; si no, arriba; si tampoco, abajo de la pantalla. */
function posicion(r: DOMRect, alto: number): React.CSSProperties {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  if (vw < 640) return { left: 12, right: 12, bottom: 96 };
  const left = Math.min(Math.max(12, r.left), vw - ANCHO - 12);
  if (r.bottom + MARGEN + alto + 12 < vh) return { left, top: r.bottom + MARGEN + 6 };
  if (r.top - MARGEN - alto - 12 > 0) return { left, top: r.top - MARGEN - alto - 6 };
  return { left, bottom: 16 };
}

export function Recorrido({
  paso,
  indice,
  total,
  suelto,
  onAnterior,
  onSiguiente,
  onCerrar,
  onPreguntar,
}: Props) {
  const rect = useRect(paso.el);
  const caja = useRef<HTMLDivElement>(null);
  const [alto, setAlto] = useState(180);
  const ultimo = indice === total - 1;

  useEffect(() => {
    paso.el.scrollIntoView({ block: 'center', behavior: prefiereMenosMovimiento() ? 'auto' : 'smooth' });
    caja.current?.focus({ preventScroll: true });
  }, [paso.el]);

  useLayoutEffect(() => {
    if (caja.current) setAlto(caja.current.offsetHeight);
  }, [paso]);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCerrar();
      else if (!suelto && e.key === 'ArrowRight') onSiguiente();
      else if (!suelto && e.key === 'ArrowLeft') onAnterior();
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [suelto, onCerrar, onSiguiente, onAnterior]);

  return (
    <div className={s.capa} data-guia-ui>
      <div className={s.velo} onClick={onCerrar} aria-hidden="true" />
      <div
        className={s.hueco}
        aria-hidden="true"
        style={{
          top: rect.top - MARGEN,
          left: rect.left - MARGEN,
          width: rect.width + MARGEN * 2,
          height: rect.height + MARGEN * 2,
        }}
      />
      <div
        ref={caja}
        className={s.globo}
        data-guia-globo
        style={posicion(rect, alto)}
        role="dialog"
        aria-modal="false"
        aria-labelledby="guia-paso-titulo"
        tabIndex={-1}
      >
        <button type="button" className={s.cerrarGlobo} onClick={onCerrar} aria-label="Cerrar">
          ×
        </button>
        <span className={s.kicker} id="guia-paso-titulo">
          {!suelto && total > 1 ? `${indice + 1} de ${total} · ` : 'Aquí: '}
          {paso.titulo}
        </span>
        <p className={s.globoTexto} aria-live="polite">
          {paso.texto}
        </p>
        <div className={s.globoBotones}>
          {!suelto && total > 1 ? (
            <>
              <button type="button" className={s.btnPrimario} onClick={onSiguiente}>
                {ultimo ? 'Terminar' : 'Siguiente'}
              </button>
              {indice > 0 && (
                <button type="button" className={s.btnTexto} onClick={onAnterior}>
                  Anterior
                </button>
              )}
              {!ultimo && (
                <button type="button" className={s.btnTexto} onClick={onCerrar}>
                  Terminar
                </button>
              )}
            </>
          ) : (
            <button type="button" className={s.btnPrimario} onClick={onCerrar}>
              Entendido
            </button>
          )}
          <button type="button" className={s.btnSecundario} onClick={onPreguntar}>
            Pregúntale a Ritmo
          </button>
        </div>
      </div>
    </div>
  );
}
