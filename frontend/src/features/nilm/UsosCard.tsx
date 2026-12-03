import { useState, type CSSProperties, type ReactNode } from 'react';
import { useGlobo } from '../../charts/Globo';
import { USOS } from '../../domain/catalogo';
import { num, pct, pesos } from '../../domain/formato';
import type { CategoriaUso, HogarDatos, Uso } from '../../domain/types';
import { Card, CardHead, CardTitle, cx } from '../../ui';
import s from './usos.module.css';

/** Reparte 100 cuadritos entre los usos por el método del mayor resto (siempre suman 100). */
export function cuadritos(usos: Pick<Uso, 'categoria' | 'fraccion'>[]): CategoriaUso[] {
  const total = usos.reduce((a, u) => a + u.fraccion, 0) || 1;
  const base = usos.map((u) => {
    const exacto = (u.fraccion / total) * 100;
    return { u, n: Math.floor(exacto), resto: exacto - Math.floor(exacto) };
  });
  let faltan = 100 - base.reduce((a, b) => a + b.n, 0);
  [...base]
    .sort((a, b) => b.resto - a.resto)
    .forEach((b) => {
      if (faltan > 0) {
        b.n += 1;
        faltan -= 1;
      }
    });
  return base.flatMap((b) => Array.from({ length: b.n }, () => b.u.categoria));
}

/**
 * En qué se va la energía de un hogar: reparto estimado por categoría de uso (NILM), dibujado como
 * un mosaico de 100 cuadritos («de cada 100 kWh…»). El mosaico se adapta al ancho de la tarjeta; al
 * señalar un uso (en el mosaico o en la lista) se resaltan sus cuadritos y aparece su lectura.
 */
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
  const [foco, setFoco] = useState<CategoriaUso | null>(null);
  const orden = [...h.usos].sort((a, b) => b.fraccion - a.fraccion);
  const mayor = orden[0];
  const celdas = cuadritos(orden);
  /** Cuadritos de cada uso: la frase y el globo dicen lo mismo que se ve en el mosaico. */
  const deCada100 = (cat: CategoriaUso) => celdas.filter((c) => c === cat).length;

  const lectura = (u: Uso, el: Element) => {
    setFoco(u.categoria);
    enElemento(el, {
      titulo: USOS[u.categoria].nombre,
      filas: [
        { nombre: 'De cada 100 kWh', valor: String(deCada100(u.categoria)), color: USOS[u.categoria].color },
        { nombre: 'Al mes', valor: `${num(u.kwhMes)} kWh · ≈ ${pesos(u.kwhMes * h.tarifa)}` },
      ],
      texto:
        u.categoria === mayor?.categoria
          ? 'Es donde más se le va la energía: el primer lugar para buscar ahorro.'
          : `Estimación entre ${num(u.kwhMin)} y ${num(u.kwhMax)} kWh al mes.`,
    });
  };
  const soltar = () => {
    setFoco(null);
    cerrar();
  };

  return (
    <Card aria-labelledby="usos" className={cx(s.card, cabeza != null && s.compacto, className)}>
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
      {mayor && (
        <p className={s.frase}>
          De cada 100 kWh, <strong>{deCada100(mayor.categoria)}</strong> se van en{' '}
          {USOS[mayor.categoria].nombre.toLowerCase()}.
        </p>
      )}
      <div ref={ref} className={s.mosaicoCaja} onMouseLeave={soltar}>
        <div
          className={cx(s.mosaico, foco && s.mosaicoFoco)}
          role="img"
          aria-label={orden.map((u) => `${USOS[u.categoria].nombre} ${pct(u.fraccion)}`).join(', ')}
        >
          {celdas.map((c, i) => (
            <span
              key={i}
              className={cx(s.celda, foco === c && s.celdaFoco)}
              style={{ '--c': USOS[c].color } as CSSProperties}
              onMouseEnter={(e) =>
                lectura(
                  h.usos.find((u) => u.categoria === c)!,
                  e.currentTarget,
                )
              }
            />
          ))}
        </div>
        {globo}
      </div>
      <ul className={s.lista} onMouseLeave={soltar}>
        {orden.map((u) => (
          <li
            key={u.categoria}
            className={cx(foco && foco !== u.categoria && s.atenuado)}
            onMouseEnter={(e) => lectura(u, e.currentTarget)}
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
