import type { ReactNode } from 'react';
import { USOS } from '../../domain/catalogo';
import { num, pct, pesos } from '../../domain/formato';
import type { HogarDatos } from '../../domain/types';
import { Card, CardHead, CardTitle, cx } from '../../ui';
import s from './usos.module.css';

/** En qué se va la energía de un hogar: reparto estimado por categoría de uso (NILM). */
export function UsosCard({
  h,
  className,
  children,
}: {
  h: Pick<HogarDatos, 'id' | 'usos' | 'tarifa' | 'inyecta'>;
  className?: string;
  /** Contenido extra bajo el reparto (por ejemplo, las señales). */
  children?: ReactNode;
}) {
  return (
    <Card aria-labelledby="usos" className={cx(s.card, className)}>
      <CardHead>
        <CardTitle id="usos">En qué se va · {h.id}</CardTitle>
        <span className={s.chip}>Estimación</span>
      </CardHead>
      <div className={s.barra} aria-hidden="true">
        {h.usos.map((u) => (
          <span key={u.categoria} style={{ flexGrow: u.fraccion, background: USOS[u.categoria].color }} />
        ))}
      </div>
      <ul className={s.lista}>
        {h.usos.map((u) => (
          <li
            key={u.categoria}
            title={`${num(u.kwhMes)} kWh al mes (entre ${num(u.kwhMin)} y ${num(u.kwhMax)}) · estabilidad ${u.estabilidad}`}
          >
            <i style={{ background: USOS[u.categoria].color }} aria-hidden="true" />
            <span>{USOS[u.categoria].nombre}</span>
            <span className={s.pesos}>≈ {pesos(u.kwhMes * h.tarifa)}</span>
            <strong>{pct(u.fraccion)}</strong>
          </li>
        ))}
      </ul>
      <p className={s.nota}>
        Pesos al mes. Los datos no traen consumo por aparato.
        {h.inyecta && ' Con paneles, no se ve todo el consumo de día.'}
      </p>
      {children}
    </Card>
  );
}
