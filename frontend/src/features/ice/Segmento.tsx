import type { CSSProperties } from 'react';
import { SEGMENTOS } from '../../domain/catalogo';
import type { SegmentoId } from '../../domain/types';
import s from './ice.module.css';

/**
 * Segmento del notebook para tablas: el rasgo en una pastilla con el color del segmento (el mismo de
 * las curvas de Análisis y del barrio) y, debajo, el nivel de consumo y una nota opcional.
 */
export function Segmento({
  id,
  texto,
  nota,
  enLinea,
}: {
  id: SegmentoId;
  texto: string;
  nota?: string;
  /** Pastilla y nivel en la misma línea, para tablas compactas. */
  enLinea?: boolean;
}) {
  const seg = SEGMENTOS[id];
  // «consumo bajo · permanente alto» → nivel «consumo bajo»
  const partes = texto.split('·').map((x) => x.trim());
  const nivel = partes.length > 1 ? partes[0] : undefined;
  const detalle = [nivel, nota].filter(Boolean).join(' · ');
  return (
    <span className={enLinea ? s.segmentoLinea : s.segmento}>
      <span className={s.segPastilla} style={{ '--seg': seg.color } as CSSProperties}>
        <i aria-hidden="true" />
        {seg.nombre}
      </span>
      {detalle && <span className={s.segDetalle}>{detalle}</span>}
    </span>
  );
}
