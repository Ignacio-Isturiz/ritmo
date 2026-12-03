import { useEffect, useRef, type ReactNode } from 'react';
import { useCaja } from '../../charts/useAncho';
import { Button } from '../../ui';
import s from './hoja.module.css';

/** Una hoja escalada para caber entera (ancho y alto) en su caja. */
function HojaAjustada({ children }: { children: ReactNode }) {
  const [ref, { w, h }] = useCaja<HTMLDivElement>({ w: 720, h: 930 });
  const k = Math.min(w / 720, h / 930, 1.4);
  return (
    <div ref={ref} className={s.visorHoja}>
      <div style={{ width: 720 * k, height: 930 * k, flexShrink: 0 }}>
        <div className={s.escala} style={{ transform: `scale(${k})`, width: 720 }}>
          {children}
        </div>
      </div>
    </div>
  );
}

/**
 * Visor de las páginas del informe en un diálogo nativo: se abre con la página elegida, se pasa de
 * página con los botones o con las flechas del teclado y se cierra con Esc.
 */
export function Visor({
  paginas,
  indice,
  onCambiar,
  onCerrar,
  onDescargar,
}: {
  paginas: { titulo: string; nodo: ReactNode }[];
  indice: number | null;
  onCambiar: (i: number) => void;
  onCerrar: () => void;
  onDescargar: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const abierto = indice !== null;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (abierto && !d.open) d.showModal();
    if (!abierto && d.open) d.close();
  }, [abierto]);

  const ir = (paso: number) => {
    if (indice === null) return;
    onCambiar((indice + paso + paginas.length) % paginas.length);
  };
  const teclas = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') ir(1);
    if (e.key === 'ArrowLeft') ir(-1);
  };
  const p = indice === null ? null : paginas[indice];

  return (
    // El diálogo nativo ya es interactivo y accesible; las flechas son un atajo extra.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={ref}
      className={s.visor}
      aria-label={p ? `Página ${indice! + 1}: ${p.titulo}` : 'Visor del informe'}
      onClose={onCerrar}
      onKeyDown={teclas}
    >
      {p && (
        <div className={s.visorCuerpo}>
          <div className={s.visorBarra}>
            <span className="strong">
              {indice! + 1} / {paginas.length} · {p.titulo}
            </span>
            <div className={s.visorPuntos}>
              {paginas.map((x, i) => (
                <button
                  key={x.titulo}
                  type="button"
                  aria-label={`Ir a la página ${i + 1}`}
                  aria-current={i === indice}
                  onClick={() => onCambiar(i)}
                />
              ))}
            </div>
            <div className={s.visorBotones}>
              <Button variante="outline" pequeno onClick={() => ir(-1)} aria-label="Página anterior">
                ‹ Anterior
              </Button>
              <Button variante="outline" pequeno onClick={() => ir(1)} aria-label="Página siguiente">
                Siguiente ›
              </Button>
              <Button pequeno onClick={onDescargar}>
                Descargar PDF
              </Button>
              <Button variante="lime" pequeno onClick={onCerrar}>
                Cerrar
              </Button>
            </div>
          </div>
          <HojaAjustada>{p.nodo}</HojaAjustada>
        </div>
      )}
    </dialog>
  );
}
