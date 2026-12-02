import type { ReactNode } from 'react';
import { useGlobo } from '../../charts/Globo';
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
  cabeza,
}: {
  h: Pick<HogarDatos, 'id' | 'usos' | 'tarifa' | 'inyecta'>;
  className?: string;
  /** Contenido extra bajo el reparto (por ejemplo, las señales). */
  children?: ReactNode;
  /** Contenido sobre el reparto; con él, el título pasa a ser un rótulo pequeño. */
  cabeza?: ReactNode;
}) {
  const { ref, enElemento, cerrar, globo } = useGlobo<HTMLDivElement>();
  const mayor = [...h.usos].sort((a, b) => b.fraccion - a.fraccion)[0]?.categoria;
  return (
    <Card aria-labelledby="usos" className={cx(s.card, className)}>
      {cabeza}
      <CardHead>
        {cabeza ? (
          <span className={s.subtitulo} id="usos">
            En qué se va su energía
          </span>
        ) : (
          <CardTitle id="usos">En qué se va · {h.id}</CardTitle>
        )}
        <span className={s.chip}>Estimación</span>
      </CardHead>
      <div ref={ref} className={s.barraCaja}>
        <div className={s.barra} aria-hidden="true" onMouseLeave={cerrar}>
          {h.usos.map((u) => (
            <span
              key={u.categoria}
              style={{ flexGrow: u.fraccion, background: USOS[u.categoria].color }}
              onMouseEnter={(e) =>
                enElemento(e.currentTarget, {
                  titulo: USOS[u.categoria].nombre,
                  filas: [
                    { nombre: 'Parte del consumo', valor: pct(u.fraccion), color: USOS[u.categoria].color },
                    { nombre: 'Al mes', valor: `${num(u.kwhMes)} kWh · ≈ ${pesos(u.kwhMes * h.tarifa)}` },
                  ],
                  texto:
                    u.categoria === mayor
                      ? 'Es donde más se le va la energía: el primer lugar para buscar ahorro.'
                      : `Estimación entre ${num(u.kwhMin)} y ${num(u.kwhMax)} kWh al mes.`,
                })
              }
            />
          ))}
        </div>
        {globo}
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
