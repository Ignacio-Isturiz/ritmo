import { useMemo, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { useGlobo } from '../../charts/Globo';
import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { RUTAS } from '../../config/routes';
import { NIVEL_MORA, ORDEN_SEGMENTOS, SEGMENTOS } from '../../domain/catalogo';
import { num } from '../../domain/formato';
import type { ClaveSub, HogarDatos, SegmentoId } from '../../domain/types';
import { valorSub } from '../../features/ice/textos';
import { nombreRitmo } from '../../features/hogar/mezclaRitmo';
import { Segmento } from '../../features/ice/Segmento';
import { filtrarHogares, type Filtro, type Orden } from '../../features/ice/tabla';
import { exportarTablaIce } from '../../features/reportes/acciones';
import { epmService } from '../../services/epmService';
import { useServicio } from '../../services/useServicio';
import { Button, Campo, Card, Chip, cx, EmptyState, Icon, Selector, Ticks } from '../../ui';
import g from '../pages.module.css';
import { BotonDescarga, CabeceraHogares, TabsHogaresMovil } from './CabeceraHogares';
import p from './epm.module.css';

const CLAVES: ClaveSub[] = ['permanente', 'pago', 'punta', 'intensidad', 'reactiva'];
/** Nombre corto de cada subíndice, para el globo de la tabla. */
const NOMBRE_SUB: Record<ClaveSub, string> = {
  permanente: 'Permanente',
  pago: 'Pago',
  punta: 'Punta',
  intensidad: 'Intensidad',
  reactiva: 'Reactiva',
};
const POR_PAGINA = 8;

const ORDENES: { valor: Orden; label: string; texto: string }[] = [
  { valor: 'consumo', label: 'Consumo', texto: 'de mayor a menor consumo' },
  { valor: 'ice', label: 'ICE', texto: 'de menor a mayor ICE' },
  { valor: 'mora', label: 'Riesgo de mora', texto: 'de mayor a menor riesgo de mora' },
  { valor: 'ritmo', label: 'Ritmo', texto: 'de más nocturno a más diurno' },
];

interface Filtros {
  codigo: string;
  seg: Filtro;
  orden: Orden;
}

/** El subíndice más bajo: lo que más baja el ICE del hogar. */
function masLoBaja(h: HogarDatos): string {
  const vals = CLAVES.filter((k) => h.sub[k] != null).sort((a, b) => h.sub[a]! - h.sub[b]!);
  return vals[0] ? NOMBRE_SUB[vals[0]] : '—';
}

function Contenido({
  hogares,
  filtros,
  cambiar,
}: {
  hogares: HogarDatos[];
  filtros: Filtros;
  cambiar: (f: Partial<Filtros>) => void;
}) {
  const { codigo, seg, orden } = filtros;
  const [pagina, setPagina] = useState(0);
  const { ref, enElemento, cerrar, globo } = useGlobo<HTMLDivElement>();
  const lista = useMemo(() => filtrarHogares(hogares, codigo, seg, orden), [hogares, codigo, seg, orden]);
  const paginas = Math.max(1, Math.ceil(lista.length / POR_PAGINA));
  const pag = Math.min(pagina, paginas - 1);
  const visibles = lista.slice(pag * POR_PAGINA, (pag + 1) * POR_PAGINA);
  const activos = (codigo.trim() ? 1 : 0) + (seg !== 'todos' ? 1 : 0);
  const filtrar = (f: Partial<Filtros>) => {
    setPagina(0);
    cambiar(f);
  };
  const limpiar = () => filtrar({ codigo: '', seg: 'todos' });
  const segmentos: { valor: Filtro; label: string }[] = [
    { valor: 'todos', label: 'Todos' },
    ...ORDEN_SEGMENTOS.map((s) => ({ valor: s, label: SEGMENTOS[s].nombre })),
  ];
  const lecturaIce = (h: HogarDatos, el: Element) =>
    enElemento(el, {
      titulo: `${h.id} · ICE ${num(h.ice, 1)}`,
      filas: [
        { nombre: 'Rango probable', valor: `${num(h.iceRango.p5, 1)} – ${num(h.iceRango.p95, 1)}` },
        { nombre: 'Puesto', valor: `${h.puestoIce} de ${hogares.length}` },
        { nombre: 'Lo que más lo baja', valor: masLoBaja(h) },
      ],
    });

  return (
    <div className={p.hogares}>
      <TabsHogaresMovil />
      <div className={p.filtros} data-guia="filtros" role="search" aria-label="Filtrar hogares">
        <div className={p.filtrosFila}>
          <div className={p.campoCodigo}>
            <Campo
              label="Código"
              valor={codigo}
              onCambio={(v) => filtrar({ codigo: v })}
              placeholder="H09"
              inputMode="search"
            />
          </div>
          <div className={cx(p.grupoDerecha, 'solo-pc')}>
            {activos > 0 && (
              <button type="button" className={p.limpiar} onClick={limpiar}>
                Quitar filtros ({activos})
              </button>
            )}
            <span className={p.rotulo} id="ordenar-por">
              Ordenar por
            </span>
            <div className={p.orden} role="group" aria-labelledby="ordenar-por">
              {ORDENES.map((o) => (
                <button
                  key={o.valor}
                  type="button"
                  className={p.ordenBtn}
                  aria-pressed={orden === o.valor}
                  onClick={() => filtrar({ orden: o.valor })}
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
                onClick={() => filtrar({ seg: s.valor })}
              >
                {s.valor === 'todos' ? (
                  `Todos · ${hogares.length}`
                ) : (
                  <>
                    <i style={{ '--seg': SEGMENTOS[s.valor].color } as CSSProperties} aria-hidden="true" />
                    {s.label}
                  </>
                )}
              </button>
            ))}
          </div>
        </div>
        <div className={cx(g.pila, 'solo-movil')} style={{ width: '100%', gap: 8 }}>
          <Selector label="Segmento" valor={seg} opciones={segmentos} onCambio={(v) => filtrar({ seg: v })} />
          <Selector label="Orden" valor={orden} opciones={ORDENES} onCambio={(v) => filtrar({ orden: v })} />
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
            <h2 id="tabla-ice" className="sr-only">
              Tabla ICE
            </h2>
            <div ref={ref} className={p.tablaCaja} onMouseLeave={cerrar}>
              <table className={cx(g.tabla, p.tablaIce)}>
                <colgroup>
                  <col style={{ width: 80 }} />
                  <col />
                  <col style={{ width: 86 }} />
                  <col style={{ width: 214 }} />
                  {CLAVES.map((k) => (
                    <col key={k} style={{ width: 66 }} />
                  ))}
                  <col style={{ width: 84 }} />
                  <col style={{ width: 70 }} />
                </colgroup>
                <thead>
                  <tr>
                    <th scope="col">Hogar</th>
                    <th scope="col">Segmento</th>
                    <th scope="col" className={p.der}>
                      kWh/mes
                    </th>
                    <th scope="col">ICE</th>
                    <th scope="col" className={p.der}>
                      Perm.
                    </th>
                    <th scope="col" className={p.der}>
                      Pago
                    </th>
                    <th scope="col" className={p.der}>
                      Punta
                    </th>
                    <th scope="col" className={p.der}>
                      Intens.
                    </th>
                    <th scope="col" className={p.der}>
                      Reactiva
                    </th>
                    <th scope="col">Mora</th>
                    <th scope="col">
                      <span className="sr-only">Ficha</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visibles.map((h) => (
                    <tr key={h.id}>
                      <th scope="row" className={p.celdaGrande}>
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
                      <td className={cx(p.celdaGrande, p.der)}>{num(h.kwhMes)}</td>
                      <td>
                        <button
                          type="button"
                          className={p.barraIce}
                          aria-label={`ICE ${num(h.ice, 1)}, rango probable ${num(h.iceRango.p5, 1)} a ${num(h.iceRango.p95, 1)}, puesto ${h.puestoIce} de ${hogares.length}`}
                          onMouseEnter={(e) => lecturaIce(h, e.currentTarget)}
                          onFocus={(e) => lecturaIce(h, e.currentTarget)}
                          onBlur={cerrar}
                        >
                          <strong className={p.celdaGrande}>{num(h.ice, 1)}</strong>
                          <Ticks
                            valor={h.ice}
                            total={20}
                            color={h.ice >= 60 ? 'var(--green)' : 'var(--amber)'}
                          />
                        </button>
                      </td>
                      {CLAVES.map((k) => (
                        <td key={k} className={cx(p.der, 'strong', g.num)}>
                          {valorSub(h.sub[k])}
                        </td>
                      ))}
                      <td>
                        <Chip tono={h.mora.nivel}>{NIVEL_MORA[h.mora.nivel]}</Chip>
                      </td>
                      <td className={p.der}>
                        <Link
                          to={RUTAS.epm.hogar(h.id)}
                          state={{ desde: 'hogares' }}
                          className={p.enlaceFicha}
                          aria-label={`Ficha de ${h.id}`}
                        >
                          Ficha ›
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {globo}
            </div>
            <div className={p.paginacion}>
              <span className="muted" aria-live="polite">
                Hogares {pag * POR_PAGINA + 1} a {pag * POR_PAGINA + visibles.length} de {lista.length} ·{' '}
                {ORDENES.find((o) => o.valor === orden)!.texto}
              </span>
              <nav className={p.paginas} aria-label="Páginas de la tabla">
                <button
                  type="button"
                  aria-label="Página anterior"
                  disabled={pag === 0}
                  onClick={() => setPagina(pag - 1)}
                >
                  ‹
                </button>
                {Array.from({ length: paginas }, (_, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={`Página ${i + 1}`}
                    aria-current={i === pag ? 'page' : undefined}
                    onClick={() => setPagina(i)}
                  >
                    {i + 1}
                  </button>
                ))}
                <button
                  type="button"
                  aria-label="Página siguiente"
                  disabled={pag >= paginas - 1}
                  onClick={() => setPagina(pag + 1)}
                >
                  ›
                </button>
              </nav>
              <span />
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
    </div>
  );
}

export default function Hogares() {
  const r = useServicio(() => epmService.hogares(), []);
  const [filtros, setFiltros] = useState<Filtros>({ codigo: '', seg: 'todos', orden: 'consumo' });
  const cambiar = (f: Partial<Filtros>) => setFiltros((x) => ({ ...x, ...f }));
  /** Lo que se descarga es lo que se ve: con los filtros y el orden de la tabla. */
  const descargar = (formato?: 'csv') => {
    if (r.estado !== 'listo') return;
    void exportarTablaIce(filtrarHogares(r.datos, filtros.codigo, filtros.seg, filtros.orden), formato);
  };
  return (
    <Pagina
      titulo="Hogares"
      subtitulo="ICE, subíndices y segmento de cada hogar"
      accion={
        <CabeceraHogares
          descargas={
            <>
              <BotonDescarga texto="Excel" label="Descargar la tabla en Excel" onClick={() => descargar()} />
              <BotonDescarga texto="CSV" label="Descargar la tabla en CSV" onClick={() => descargar('csv')} />
            </>
          }
        />
      }
    >
      <ConDatos r={r} forma="tabla">
        {(hs) => <Contenido hogares={hs} filtros={filtros} cambiar={cambiar} />}
      </ConDatos>
    </Pagina>
  );
}
