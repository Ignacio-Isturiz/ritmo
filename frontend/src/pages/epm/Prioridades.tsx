import { Link, useNavigate } from 'react-router-dom';
import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { Scatter } from '../../charts/Scatter';
import { RUTAS } from '../../config/routes';
import { NIVEL_MORA } from '../../domain/catalogo';
import { num, pct } from '../../domain/formato';
import { prioridades, TAMANO_LISTA } from '../../domain/prioridad';
import type { HogarDatos, Sistema } from '../../domain/types';
import { razonPrincipal } from '../../features/prioridades/prioridades';
import { exportarPrioridades } from '../../features/reportes/acciones';
import { epmService } from '../../services/epmService';
import { useServicio } from '../../services/useServicio';
import { Button, Card, CardTitle, Chip, cx } from '../../ui';
import g from '../pages.module.css';
import p from './epm.module.css';

function Contenido({ hogares, sistema }: { hogares: HogarDatos[]; sistema: Sistema }) {
  const navigate = useNavigate();
  const todas = prioridades(hogares);
  const lista = todas.slice(0, TAMANO_LISTA);
  const puestos = new Map(todas.map((x) => [x.hogar.id, x.puesto]));
  const abrir = (id: string) => navigate(RUTAS.epm.hogar(id), { state: { desde: 'prioridades' } });
  const ahorros = hogares.map((h) => h.ahorro.kwhMes);
  const probs = hogares.map((h) => h.mora.prob);
  const xMed = (Math.max(...ahorros) + Math.min(...ahorros)) / 2;
  const yMed = (Math.max(...probs) + Math.min(...probs)) / 2;
  const enLista = (id: string) => (puestos.get(id) ?? 99) <= TAMANO_LISTA;
  return (
    <>
      <Card tono="crema" className="solo-movil">
        <span className="strong">60 % ahorro posible + 40 % riesgo de mora</span>
      </Card>
      <div className={g.grid}>
        <Card className={g.c8} aria-labelledby="atender">
          <CardTitle id="atender">
            <span className="solo-pc">A quién atender primero</span>
            <span className="sr-only solo-movil">Lista de prioridades</span>
          </CardTitle>
          <table className={cx(g.tabla, p.rank, 'solo-pc')}>
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Hogar</th>
                <th scope="col">Por qué</th>
                <th scope="col">Ahorro posible</th>
                <th scope="col">Mora</th>
                <th scope="col">
                  <span className="sr-only">Abrir</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {lista.map((x) => (
                <tr key={x.hogar.id} className={p.filaClic} onClick={() => abrir(x.hogar.id)}>
                  <td>{x.puesto}</td>
                  <td className={p.rankHogar}>
                    <Link
                      to={RUTAS.epm.hogar(x.hogar.id)}
                      state={{ desde: 'prioridades' }}
                      style={{ textDecoration: 'none' }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      {x.hogar.id}
                    </Link>
                  </td>
                  <td>{razonPrincipal(x)}</td>
                  <td className={p.ahorro}>
                    <b>{num(x.hogar.ahorro.kwhMes, 1)}</b> kWh/mes
                  </td>
                  <td>
                    <Chip tono={x.hogar.mora.nivel}>{NIVEL_MORA[x.hogar.mora.nivel]}</Chip>
                  </td>
                  <td>
                    <span className={p.chev} aria-hidden="true">
                      ›
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted solo-pc">Toca un hogar para abrir su ficha.</p>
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
        <div className={cx(g.c4, g.pila, 'solo-pc')}>
          <Card aria-labelledby="rinde">
            <CardTitle id="rinde">Dónde rinde más una visita</CardTitle>
            <Scatter
              alto={210}
              ejeX="Ahorro posible"
              ejeY="Riesgo de mora"
              zona={{
                x0: xMed,
                x1: Math.max(...ahorros),
                y0: yMed,
                y1: Math.max(...probs),
                texto: 'Atender primero',
              }}
              puntos={hogares.map((h) => ({
                id: h.id,
                x: h.ahorro.kwhMes,
                y: h.mora.prob,
                color: enLista(h.id) ? '#D56B00' : '#8FB09A',
                etiqueta:
                  enLista(h.id) && ((puestos.get(h.id) ?? 99) <= 4 || h.mora.prob > 0.6) ? h.id : undefined,
                r: enLista(h.id) ? 6 : 4,
              }))}
              onPunto={abrir}
              descripcion={`Ahorro posible frente a riesgo de mora de los ${hogares.length} hogares. En naranja, los ${lista.length} de la lista.`}
            />
          </Card>
          <Card aria-labelledby="ordena">
            <CardTitle id="ordena">Cómo se ordena</CardTitle>
            <p className="muted">
              Puntaje = 60 % ahorro del plan El Niño + 40 % probabilidad de mora, las dos del análisis del
              equipo y escaladas de 0 a 1 entre los {hogares.length} hogares. El riesgo medio empieza en el
              umbral del modelo ({pct(sistema.mora.umbral)}).
            </p>
          </Card>
        </div>
      </div>
    </>
  );
}

export default function Prioridades() {
  const r = useServicio(() => Promise.all([epmService.hogares(), epmService.sistema()]), []);
  return (
    <Pagina
      titulo="Prioridades"
      subtitulo="Por potencial de ahorro y riesgo de mora"
      accion={
        r.estado === 'listo' ? (
          <Button variante="outline" onClick={() => void exportarPrioridades(r.datos[0])}>
            Descargar lista
          </Button>
        ) : undefined
      }
    >
      <ConDatos r={r} forma="tabla">
        {([hs, s]) => <Contenido hogares={hs} sistema={s} />}
      </ConDatos>
    </Pagina>
  );
}
