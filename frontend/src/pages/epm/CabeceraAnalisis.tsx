import type { ReactNode } from 'react';
import { TABS } from '../../config/tabs';
import { IconTile, TabsRutas, type Nombre3D } from '../../ui';
import p from './epm.module.css';

/** Pestañas de Análisis: arriba a la derecha en PC (`pc`), bajo el título en celular. */
export function TabsAnalisis({ pc }: { pc?: boolean }) {
  return (
    <div className={pc ? 'solo-pc' : 'solo-movil'}>
      <TabsRutas label="Análisis" items={TABS.analisis} />
    </div>
  );
}

/** Cabecera de tarjeta v3: cuadro 3D, título de 24, una línea gris debajo y algo opcional a la derecha. */
export function CabezaTarjeta({
  id,
  icono,
  titulo,
  sub,
  derecha,
}: {
  id: string;
  icono: Nombre3D;
  titulo: ReactNode;
  sub?: ReactNode;
  derecha?: ReactNode;
}) {
  return (
    <div className={p.cabeza}>
      <IconTile name={icono} />
      <div className={p.cabezaTextos}>
        <h2 id={id} className="t-24">
          {titulo}
        </h2>
        {sub && <p className="muted">{sub}</p>}
      </div>
      {derecha && <div className={p.cabezaNota}>{derecha}</div>}
    </div>
  );
}
