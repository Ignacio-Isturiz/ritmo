import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { RUTAS } from '../../config/routes';
import { TABS } from '../../config/tabs';
import { NIVEL_MORA, ORDEN_SEGMENTOS, SEGMENTOS } from '../../domain/catalogo';
import { num } from '../../domain/formato';
import type { ClaveSub, HogarDatos, SegmentoId } from '../../domain/types';
import { valorSub } from '../../features/ice/textos';
import { nombreRitmo } from '../../features/hogar/mezclaRitmo';
import { Segmento } from '../../features/ice/Segmento';
import { filtrarHogares, type Filtro, type Orden } from '../../features/ice/tabla';

const CLAVES: ClaveSub[] = ['permanente', 'pago', 'punta', 'intensidad', 'reactiva'];
import { exportarTablaIce } from '../../features/reportes/acciones';
import { epmService } from '../../services/epmService';
import { useServicio } from '../../services/useServicio';
import {
  Button,
  Campo,
  Card,
  CardHead,
  CardTitle,
  Chip,
  cx,
  EmptyState,
  Icon,
  Selector,
  TabsRutas,
  Ticks,
} from '../../ui';
import g from '../pages.module.css';
import p from './epm.module.css';

const ORDENES: { valor: Orden; label: string }[] = [
  { valor: 'consumo', label: 'Consumo' },
  { valor: 'ice', label: 'ICE' },
  { valor: 'mora', label: 'Riesgo de mora' },
  { valor: 'ritmo', label: 'Ritmo' },
];

function Contenido({ hogares }: { hogares: HogarDatos[] }) {
  const [codigo, setCodigo] = useState('');
  const [seg, setSeg] = useState<Filtro>('todos');
  const [orden, setOrden] = useState<Orden>('consumo');
  const lista = useMemo(() => filtrarHogares(hogares, codigo, seg, orden), [hogares, codigo, seg, orden]);
  const activos = (codigo.trim() ? 1 : 0) + (seg !== 'todos' ? 1 : 0);
  const limpiar = () => {
    setCodigo('');
    setSeg('todos');
  };
  const segmentos: { valor: Filtro; label: string }[] = [
    { valor: 'todos', label: 'Todos' },
    ...ORDEN_SEGMENTOS.map((s) => ({ valor: s, label: SEGMENTOS[s].nombre })),
  ];

  return (
    <>
      <div className={p.filtros} data-guia="filtros" role="search" aria-label="Filtrar hogares">
        <div className={p.filtrosFila}>
          <div className={p.campoCodigo}>
            <Campo label="Código" valor={codigo} onCambio={setCodigo} placeholder="H09" inputMode="search" />
          </div>
          <div className={cx(p.grupoDerecha, 'solo-pc')}>
            {activos > 0 && (
              <button type="button" className={p.limpiar} onClick={limpiar}>
                Quitar filtros ({activos})
              </button>
            )}
            <span className={p.rotulo} style={{ minWidth: 0 }} id="ordenar-por">
              Ordenar por
            </span>
            <div className={p.orden} role="group" aria-labelledby="ordenar-por">
              {ORDENES.map((o) => (
                <button
                  key={o.valor}
                  type="button"
                  className={p.ordenBtn}
                  aria-pressed={orden === o.valor}
                  onClick={() => setOrden(o.valor)}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className={cx(p.filtrosSegmentos, 'solo-pc')}>
          <span className={p.rotulo} id="segmento-filtro">
            Segmento
          </span>
          <div className={p.chips} role="group" aria-labelledby="segmento-filtro">
            {segmentos.map((s) => (
              <button
                key={s.valor}
                type="button"
                className={p.chipFiltro}
                aria-pressed={seg === s.valor}
                onClick={() => setSeg(s.valor)}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <div className={cx(g.pila, 'solo-movil')} style={{ width: '100%', gap: 8 }}>
          <Selector label="Segmento" valor={seg} opciones={segmentos} onCambio={setSeg} />
          <Selector label="Orden" valor={orden} opciones={ORDENES} onCambio={setOrden} />
        </div>
      </div>

      {lista.length === 0 ? (
        <EmptyState
          icono={<Icon name="hogares" />}
          titulo={`No encontramos «${codigo.trim() || SEGMENTOS[seg as SegmentoId]?.nombre}»`}
          texto={`Revisa el código o quita algún filtro. Tienes ${activos} ${activos === 1 ? 'filtro activo' : 'filtros activos'}.`}
          acciones={<Button onClick={limpiar}>Limpiar filtros</Button>}
        />
      ) : (
        <>
          <Card className={cx(p.tablaCard, 'solo-pc')} aria-labelledby="tabla-ice">
            <CardHead>
              <CardTitle id="tabla-ice">Tabla ICE</CardTitle>
              <div className={g.fila}>
                <span className="muted" aria-live="polite">
                  {lista.length} de {hogares.length} hogares
                </span>
                <Button variante="outline" pequeno onClick={() => void exportarTablaIce(lista)}>
                  Descargar Excel
                </Button>
                <Button variante="outline" pequeno onClick={() => void exportarTablaIce(lista, 'csv')}>
                  CSV
                </Button>
              </div>
            </CardHead>
            <div className={p.tablaScroll}>
              <table className={g.tabla}>
                <thead>
                  <tr>
                    <th scope="col">Hogar</th>
                    <th scope="col">Segmento</th>
                    <th scope="col">kWh/mes</th>
                    <th scope="col">ICE</th>
                    <th scope="col">Perm.</th>
                    <th scope="col">Pago</th>
                    <th scope="col">Punta</th>
                    <th scope="col">Intens.</th>
                    <th scope="col">Reactiva</th>
                    <th scope="col">Mora</th>
                    <th scope="col">
                      <span className="sr-only">Ficha</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {lista.map((h) => (
                    <tr key={h.id}>
                      <th scope="row" className="strong" style={{ color: 'var(--ink)', position: 'static' }}>
                        {h.id}
                      </th>
                      <td>
                        <Segmento
                          id={h.segmento}
                          texto={h.segmentoTexto}
                          nota={
                            h.ritmo ? `ritmo ${nombreRitmo(h.ritmo).toLowerCase()}` : 'ritmo no evaluable'
                          }
                        />
                      </td>
                      <td className={cx('strong', g.num)}>{num(h.kwhMes)}</td>
                      <td>
                        <span className={p.barraIce}>
                          <strong className={g.num} style={{ width: 34 }}>
                            {num(h.ice, 1)}
                          </strong>
                          <Ticks
                            valor={h.ice}
                            total={16}
                            color={h.ice >= 60 ? 'var(--green)' : 'var(--amber)'}
                            label={`ICE ${h.ice}`}
                          />
                        </span>
                      </td>
                      {CLAVES.map((k) => (
                        <td key={k} className={g.num}>
                          {valorSub(h.sub[k])}
                        </td>
                      ))}
                      <td>
                        <Chip tono={h.mora.nivel}>{NIVEL_MORA[h.mora.nivel]}</Chip>
                      </td>
                      <td>
                        <Link
                          to={RUTAS.epm.hogar(h.id)}
                          state={{ desde: 'hogares' }}
                          className="strong"
                          style={{ color: 'var(--green)', textDecoration: 'none', whiteSpace: 'nowrap' }}
                          aria-label={`Ficha de ${h.id}`}
                        >
                          Ficha ›
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
          <ul
            className={cx(g.pila, 'solo-movil')}
            style={{ listStyle: 'none', margin: 0, padding: 0 }}
            aria-label="Hogares"
          >
            {lista.map((h) => (
              <li key={h.id}>
                <Link to={RUTAS.epm.hogar(h.id)} state={{ desde: 'hogares' }} className={p.tarjetaHogar}>
                  <span className="t-24">
                    {h.id} · ICE {h.ice}
                  </span>
                  <Chip tono={h.mora.nivel}>{NIVEL_MORA[h.mora.nivel]}</Chip>
                  <span className="muted">
                    {SEGMENTOS[h.segmento].nombre} · {num(h.kwhMes)} kWh
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

export default function Hogares() {
  const r = useServicio(() => epmService.hogares(), []);
  return (
    <Pagina titulo="Hogares" subtitulo="ICE, subíndices y segmento de cada hogar">
      <TabsRutas label="Hogares" items={TABS.hogares} />
      <ConDatos r={r} forma="tabla">
        {(hs) => <Contenido hogares={hs} />}
      </ConDatos>
    </Pagina>
  );
}
