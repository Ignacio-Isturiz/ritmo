import type { ReactNode } from 'react';
import { TABS } from '../../config/tabs';
import { cx, TabsRutas } from '../../ui';
import p from './epm.module.css';

/** Flecha hacia una bandeja: «descargar». */
function IconoDescarga() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" />
    </svg>
  );
}

export function BotonDescarga({
  texto,
  label,
  onClick,
  primario,
  className,
}: {
  texto: string;
  label: string;
  onClick: () => void;
  /** Verde, como la acción principal de la pantalla (la ficha). */
  primario?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={cx(p.botonDescarga, primario && p.botonDescargaPrimario, className)}
      onClick={onClick}
      aria-label={label}
    >
      <IconoDescarga />
      {texto}
    </button>
  );
}

/**
 * Arriba a la derecha de «Hogares»: las pestañas «Tabla ICE / Por producto» y las descargas.
 * En celular solo van las pestañas (bajo el título).
 */
export function CabeceraHogares({ descargas }: { descargas?: ReactNode }) {
  return (
    <div className={cx(p.acciones, 'solo-pc')}>
      <TabsRutas label="Hogares" items={TABS.hogares} />
      {descargas}
    </div>
  );
}

export function TabsHogaresMovil() {
  return (
    <div className="solo-movil">
      <TabsRutas label="Hogares" items={TABS.hogares} />
    </div>
  );
}
