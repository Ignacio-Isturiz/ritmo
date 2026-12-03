import { useState, type CSSProperties, type ReactNode } from 'react';
import { useGlobo } from '../../charts/Globo';
import { USOS } from '../../domain/catalogo';
import { num, pct, pesos } from '../../domain/formato';
import type { CategoriaUso, HogarDatos, Uso } from '../../domain/types';
import { Card, cx, IconTile } from '../../ui';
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

/** Nombres cortos para tarjetas estrechas (cliente). */
const CORTO: Record<CategoriaUso, string> = {
  base: 'Nevera y en espera',
  potentes: 'Ducha y potentes',
  motores: 'Lavadora y motores',
  noche: 'Iluminación y TV',
  sin_identificar: 'Otros equipos',
};

/**
 * En qué se va la energía de un hogar: reparto estimado por categoría de uso (NILM), dibujado como
 * un mosaico de 100 cuadritos («de cada 100 kWh…»). Al señalar un uso (en el mosaico o en la lista)
 * se resaltan sus cuadritos y aparece su lectura en el globo.
 */
export function UsosCard({
  h,
  className,
  children,
  cabeza,
  titulo = 'En qué se va',
  forma = 'cuadros',
  nombresCortos,
}: {
  h: Pick<HogarDatos, 'id' | 'usos' | 'tarifa' | 'inyecta'>;
  className?: string;
  /** Contenido extra bajo el reparto. */
  children?: ReactNode;
  /** Contenido sobre el reparto (opcional). */
  cabeza?: ReactNode;
  titulo?: string;
  /** Cuadritos redondeados (EPM) o puntos (cliente). */
  forma?: 'cuadros' | 'puntos';
  /** «Nevera y en espera» en vez de «Nevera y aparatos en espera». */
  nombresCortos?: boolean;
}) {
  const { ref, enElemento, cerrar, globo } = useGlobo<HTMLDivElement>();
  const [foco, setFoco] = useState<CategoriaUso | null>(null);
  const orden = [...h.usos].sort((a, b) => b.fraccion - a.fraccion);
  const mayor = orden[0];
  const celdas = cuadritos(orden);
  const nombre = (c: CategoriaUso) => (nombresCortos ? CORTO[c] : USOS[c].nombre);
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
    <Card aria-labelledby="usos" className={cx(s.card, className)}>
      {cabeza}
      <div className={s.cabeza}>
        <IconTile name="energia" />
        <div className={s.titulos}>
          <h2 className={s.titulo} id="usos">
            {titulo}
          </h2>
          {mayor && (
            <p className={s.frase}>
              {nombresCortos ? (
                <>
                  De cada 100 kWh, {deCada100(mayor.categoria)} van a {CORTO[mayor.categoria].toLowerCase()}
                </>
              ) : (
                <>
                  De cada 100 kWh, {deCada100(mayor.categoria)} se van en{' '}
                  {USOS[mayor.categoria].nombre.toLowerCase()}.
                </>
              )}
            </p>
          )}
        </div>
        <span className={s.chip}>Estimación</span>
      </div>
      <div ref={ref} className={s.mosaicoCaja} onMouseLeave={soltar}>
        <div
          className={cx(s.mosaico, forma === 'puntos' && s.puntos, foco && s.mosaicoFoco)}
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
            <span>{nombre(u.categoria)}</span>
            <span className={s.pesos}>
              {nombresCortos ? '' : '≈ '}
              {pesos(u.kwhMes * h.tarifa)}
            </span>
            <strong>{pct(u.fraccion)}</strong>
          </li>
        ))}
      </ul>
      {children}
    </Card>
  );
}
