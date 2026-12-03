import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { useGlobo } from '../../charts/Globo';
import { Lienzo } from '../../charts/Lienzo';
import { Leyenda } from '../../charts/LineChart';
import { Scatter, type Punto } from '../../charts/Scatter';
import { RUTAS } from '../../config/routes';
import { NIVEL_MORA } from '../../domain/catalogo';
import { num, pct } from '../../domain/formato';
import { PESO_AHORRO, PESO_MORA, prioridades, TAMANO_LISTA, type Prioridad } from '../../domain/prioridad';
import type { HogarDatos, Sistema } from '../../domain/types';
import { razonPrincipal } from '../../features/prioridades/prioridades';
import { exportarPrioridades } from '../../features/reportes/acciones';
import { epmService } from '../../services/epmService';
import { useServicio } from '../../services/useServicio';
import { Card, Chip, cx, IconTile } from '../../ui';
import g from '../pages.module.css';
import { BotonDescarga } from './CabeceraHogares';
import p from './epm.module.css';

const NARANJA = '#D56B00';
const VERDE_SUAVE = '#8FB09A';

const escala = (v: number, xs: number[]) => {
  const [min, max] = [Math.min(...xs), Math.max(...xs)];
  return max === min ? 0 : (v - min) / (max - min);
};

/**
 * Zona de «atender primero» en unidades de datos: la parte del plano donde el puntaje
 * (60 % ahorro + 40 % mora, escalados) supera el corte entre el último de la lista y el siguiente.
 * Es el rectángulo de los datos recortado por esa recta (Sutherland–Hodgman con un solo borde).
 */
function zonaLista(ahorros: number[], probs: number[], corte: number): [number, number][] {
  const f = ([x, y]: [number, number]) =>
    PESO_AHORRO * escala(x, ahorros) + PESO_MORA * escala(y, probs) - corte;
  const [x0, x1, y0, y1] = [
    Math.min(...ahorros),
    Math.max(...ahorros),
    Math.min(...probs),
    Math.max(...probs),
  ];
  const esquinas: [number, number][] = [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ];
  const out: [number, number][] = [];
  esquinas.forEach((p, i) => {
    const q = esquinas[(i + 1) % esquinas.length];
    const [fp, fq] = [f(p), f(q)];
    if (fp >= 0) out.push(p);
    if (fp * fq < 0) {
      const t = fp / (fp - fq);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  });
  return out;
}

/** Por qué un hogar queda donde queda: qué pesa más en su puntaje. */
function lecturaPuntaje(x: Prioridad, ahorros: number[], probs: number[], total: number): string {
  const a = PESO_AHORRO * escala(x.hogar.ahorro.kwhMes, ahorros);
  const m = PESO_MORA * escala(x.hogar.mora.prob, probs);
  let motivo = 'Le suman casi igual el ahorro y el riesgo de mora.';
  if (a > m * 1.5) motivo = 'Lo que más le suma es su ahorro posible.';
  else if (m > a * 1.5) motivo = 'Lo que más le suma es su riesgo de mora.';
  return x.puesto <= TAMANO_LISTA
    ? `Puesto ${x.puesto} de la lista. ${motivo}`
    : `Puesto ${x.puesto} de ${total}, fuera de la lista. ${motivo}`;
}

function Contenido({ hogares, sistema }: { hogares: HogarDatos[]; sistema: Sistema }) {
  const navigate = useNavigate();
  const { ref, enElemento, cerrar, globo } = useGlobo<HTMLDivElement>();
  const [como, setComo] = useState(false);
  const todas = prioridades(hogares);
  const lista = todas.slice(0, TAMANO_LISTA);
  const porId = new Map(todas.map((x) => [x.hogar.id, x]));
  const abrir = (id: string) => navigate(RUTAS.epm.hogar(id), { state: { desde: 'prioridades' } });
  const ahorros = hogares.map((h) => h.ahorro.kwhMes);
  const probs = hogares.map((h) => h.mora.prob);
  // Corte entre el último de la lista y el siguiente: todo lo que queda por encima entra en la lista
  const corte = ((todas[TAMANO_LISTA - 1]?.puntaje ?? 0) + (todas[TAMANO_LISTA]?.puntaje ?? 0)) / 2;
  const puesto = (id: string) => porId.get(id)?.puesto ?? 99;
  const enLista = (id: string) => puesto(id) <= TAMANO_LISTA;
  const interpretar = (pt: Punto) => lecturaPuntaje(porId.get(pt.id)!, ahorros, probs, hogares.length);
  const verComo = (el: Element) => {
    if (como) {
      setComo(false);
      cerrar();
      return;
    }
    setComo(true);
    enElemento(el, {
      titulo: 'Cómo se calcula',
      texto: `Puntaje = ${pct(PESO_AHORRO)} ahorro del plan El Niño + ${pct(PESO_MORA)} probabilidad de mora, escaladas de 0 a 1 entre los ${hogares.length} hogares. Por eso la zona es una diagonal: mucho ahorro compensa poco riesgo y al revés. El riesgo medio empieza en el umbral del modelo (${pct(sistema.mora.umbral)}).`,
    });
  };
  return (
    <>
      <Card tono="crema" className="solo-movil">
        <span className="strong">
          {pct(PESO_AHORRO)} ahorro posible + {pct(PESO_MORA)} riesgo de mora
        </span>
      </Card>
      <div className={p.prioridades}>
        <Card className={p.atender} aria-labelledby="atender">
          <div className={p.cabeza}>
            <IconTile name="prioridades" />
            <h2 id="atender" className="t-24">
              <span className="solo-pc">A quién atender primero</span>
              <span className="sr-only solo-movil">Lista de prioridades</span>
            </h2>
            <span className={cx('muted', 'solo-pc', p.cabezaNota)}>Toca un hogar para abrir su ficha</span>
          </div>
          <div className={cx(p.rankCaja, 'solo-pc')}>
            <table className={cx(g.tabla, p.rank)}>
              <colgroup>
                <col style={{ width: 52 }} />
                <col style={{ width: 76 }} />
                <col style={{ width: 172 }} />
                <col />
                <col style={{ width: 96 }} />
                <col style={{ width: 66 }} />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Hogar</th>
                  <th scope="col">Por qué</th>
                  <th scope="col">Ahorro posible</th>
                  <th scope="col">Mora</th>
                  <th scope="col">
                    <span className="sr-only">Ficha</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {lista.map((x) => (
                  <tr key={x.hogar.id} className={p.filaClic} onClick={() => abrir(x.hogar.id)}>
                    <td className={p.rankPuesto}>{x.puesto}</td>
                    <th scope="row" className={p.rankHogar}>
                      {x.hogar.id}
                    </th>
                    <td>{razonPrincipal(x)}</td>
                    <td className={p.ahorro}>
                      <b>{num(x.hogar.ahorro.kwhMes, 1)}</b> kWh/mes
                    </td>
                    <td>
                      <Chip tono={x.hogar.mora.nivel}>{NIVEL_MORA[x.hogar.mora.nivel]}</Chip>
                    </td>
                    <td>
                      <Link
                        to={RUTAS.epm.hogar(x.hogar.id)}
                        state={{ desde: 'prioridades' }}
                        className={p.enlaceFicha}
                        aria-label={`Ficha de ${x.hogar.id}`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        Ficha ›
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ol className={cx(p.rankMovil, 'solo-movil')}>
            {lista.map((x) => (
              <li key={x.hogar.id}>
                <Link to={RUTAS.epm.hogar(x.hogar.id)} state={{ desde: 'prioridades' }}>
                  <span className="t-24" style={{ color: 'var(--gray)', gridRow: 'span 2' }}>
                    {x.puesto}
                  </span>
                  <span className="t-24">{x.hogar.id}</span>
                  <span style={{ gridRow: 'span 2' }}>
                    <Chip tono={x.hogar.mora.nivel}>{NIVEL_MORA[x.hogar.mora.nivel]}</Chip>
                  </span>
                  <span className={p.trunca}>{razonPrincipal(x)}</span>
                </Link>
              </li>
            ))}
          </ol>
        </Card>
        <Card className={cx(p.rinde, 'solo-pc')} aria-labelledby="rinde">
          <div className={p.cabeza}>
            <IconTile name="analisis" />
            <h2 id="rinde" className="t-24">
              Dónde rinde más una visita
            </h2>
          </div>
          <Leyenda
            items={[
              { texto: `En la lista (${lista.length})`, color: NARANJA, tipo: 'punto' },
              { texto: 'Resto de hogares', color: VERDE_SUAVE, tipo: 'punto' },
            ]}
          />
          <Lienzo min={260} resta={0}>
            {(alto) => (
              <Scatter
                alto={alto}
                ejeX="Ahorro posible"
                ejeY="Riesgo de mora"
                zona={{
                  puntos: zonaLista(ahorros, probs, corte),
                  texto: 'Zona de la lista',
                }}
                formatoX={(v) => `${num(v, 1)} kWh`}
                formatoY={(v) => pct(v)}
                interpretar={interpretar}
                puntos={hogares.map((h) => ({
                  id: h.id,
                  x: h.ahorro.kwhMes,
                  y: h.mora.prob,
                  color: enLista(h.id) ? NARANJA : VERDE_SUAVE,
                  etiqueta: enLista(h.id) ? h.id : undefined,
                  r: enLista(h.id) ? 7 : 5,
                }))}
                onPunto={abrir}
                descripcion={`Ahorro posible frente a riesgo de mora de los ${hogares.length} hogares. En naranja, los ${lista.length} de la lista.`}
              />
            )}
          </Lienzo>
          <div ref={ref} className={p.notaCaja}>
            <span>
              En la zona sombreada el puntaje alcanza para entrar en la lista: {pct(PESO_AHORRO)} ahorro
              posible, {pct(PESO_MORA)} riesgo de mora.
            </span>
            <button
              type="button"
              className={p.botonTexto}
              aria-expanded={como}
              onClick={(e) => verComo(e.currentTarget)}
            >
              Cómo se calcula ›
            </button>
            {globo}
          </div>
        </Card>
      </div>
    </>
  );
}

export default function Prioridades() {
  const r = useServicio(() => Promise.all([epmService.hogares(), epmService.sistema()]), []);
  return (
    <Pagina
      titulo="Prioridades"
      subtitulo="Por ahorro posible y riesgo de mora"
      accion={
        <BotonDescarga
          texto="Descargar lista"
          label="Descargar la lista de prioridades en Excel"
          onClick={() => r.estado === 'listo' && void exportarPrioridades(r.datos[0])}
        />
      }
    >
      <ConDatos r={r} forma="tabla">
        {([hs, s]) => <Contenido hogares={hs} sistema={s} />}
      </ConDatos>
    </Pagina>
  );
}
