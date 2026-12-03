import { Link, useNavigate } from 'react-router-dom';
import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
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
import { Button, Card, CardTitle, Chip, cx } from '../../ui';
import g from '../pages.module.css';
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
  return (
    <>
      <Card tono="crema" className="solo-movil">
        <span className="strong">60 % ahorro posible + 40 % riesgo de mora</span>
      </Card>
      <div className={g.grid}>
        <Card className={g.c7} aria-labelledby="atender">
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
        <Card className={cx(g.c5, 'solo-pc')} aria-labelledby="rinde">
          <CardTitle id="rinde">Dónde rinde más una visita</CardTitle>
          <Leyenda
            items={[
              { texto: `En la lista (${lista.length})`, color: NARANJA, tipo: 'punto' },
              { texto: 'Resto de hogares', color: VERDE_SUAVE, tipo: 'punto' },
            ]}
          />
          <Lienzo min={300} resta={4}>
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
                  etiqueta: enLista(h.id) && (puesto(h.id) <= 4 || h.mora.prob > 0.6) ? h.id : undefined,
                  r: enLista(h.id) ? 7 : 5,
                }))}
                onPunto={abrir}
                descripcion={`Ahorro posible frente a riesgo de mora de los ${hogares.length} hogares. En naranja, los ${lista.length} de la lista.`}
              />
            )}
          </Lienzo>
          <p className="muted">
            En la zona sombreada, el puntaje alcanza para entrar en la lista. Pasa el cursor por un punto para
            leerlo; haz clic para abrir su ficha.
          </p>
          <details className={p.comoSeCalcula}>
            <summary>Cómo se calcula</summary>
            Puntaje = 60 % ahorro del plan El Niño + 40 % probabilidad de mora, escaladas de 0 a 1 entre los{' '}
            {hogares.length} hogares. Por eso la zona es una diagonal: mucho ahorro compensa poco riesgo y al
            revés. El riesgo medio empieza en el umbral del modelo ({pct(sistema.mora.umbral)}).
          </details>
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
