import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { lecturaCurvas } from '../../charts/Globo';
import { EJE_24H, Leyenda, LineChart } from '../../charts/LineChart';
import { RUTAS } from '../../config/routes';
import { BANDAS, CONFIANZA, NIVEL_MORA, PRODUCTOS } from '../../domain/catalogo';
import { hora, num, pct, pctSigno, pesos } from '../../domain/formato';
import { mediana } from '../../domain/ice';
import { prioridades, TAMANO_LISTA, type Prioridad } from '../../domain/prioridad';
import type { HogarDatos, Sistema } from '../../domain/types';
import { EscenaHogar } from '../../features/hogar/EscenaHogar';
import { TarjetaRitmo } from '../../features/hogar/Ritmo';
import { PistaCard } from '../../features/nilm/PistaCard';
import { PasoCard } from '../../features/plan/Paso';
import ps from '../../features/plan/plan.module.css';
import { Historial } from '../../features/recibo/Historial';
import { resumenPagos, textoTarde } from '../../features/recibo/recibo';
import { documentoFichas } from '../../features/reportes/acciones';
import { useImprimir } from '../../features/reportes/imprimir';
import { epmService } from '../../services/epmService';
import { useServicio } from '../../services/useServicio';
import { Button, Card, CardTitle, Chip, Cifra, cx, EmptyState, Icon, Stat, Tabs } from '../../ui';
import g from '../pages.module.css';
import p from './epm.module.css';

type Pestana = 'resumen' | 'consumo' | 'pagos' | 'productos';
const PESTANAS: { id: Pestana; label: string }[] = [
  { id: 'resumen', label: 'Resumen' },
  { id: 'consumo', label: 'Consumo y pistas' },
  { id: 'pagos', label: 'Pagos y mora' },
  { id: 'productos', label: 'Productos y plan' },
];

const ORIGEN: Record<string, { texto: string; to: string }> = {
  prioridades: { texto: 'Prioridades', to: RUTAS.epm.prioridades },
  hogares: { texto: 'Hogares', to: RUTAS.epm.hogares },
  panel: { texto: 'Panel', to: RUTAS.epm.panel },
  chat: { texto: 'Chat', to: RUTAS.epm.chat },
  reportes: { texto: 'Reportes', to: RUTAS.epm.reportes },
};

function Resumen({ h, hogares, prio }: { h: HogarDatos; hogares: HogarDatos[]; prio: Prioridad }) {
  const prom = hogares.reduce((a, x) => a + x.kwhMes, 0) / hogares.length;
  const dif = h.kwhMes / prom - 1;
  const enLista = prio.puesto <= TAMANO_LISTA;
  const razones = prio.razones;
  const iceSegmento = mediana(hogares.filter((x) => x.segmento === h.segmento).map((x) => x.ice));
  const titulo = enLista ? 'Por qué está primero' : 'Lo más relevante';
  return (
    <div className={g.grid}>
      <div className={cx(g.c5, g.mo2, g.estrechoIgual)} style={{ display: 'flex', flexDirection: 'column' }}>
        <EscenaHogar
          perfil24={h.perfil24}
          pistas={h.pistas}
          inyecta={h.inyecta}
          interactiva={false}
          className={g.llenar}
          cabeza={
            <div className={cx(g.entre, 'solo-pc')}>
              <span className="t-56">{h.id}</span>
              <Chip tono="lime">{h.segmentoTexto}</Chip>
            </div>
          }
          pie={
            <p className="solo-pc" style={{ opacity: 0.85 }}>
              Ventanas encendidas: consumo de noche ·{' '}
              {h.inyecta ? 'con paneles: entrega energía a la red' : 'sin paneles: no hay inyección'}
            </p>
          }
        />
      </div>
      <div className={cx(g.c7, g.mo1, g.estrechoIgual)} data-guia="resumen-ficha">
        <div className={g.grid}>
          <Card className={cx(g.c6, g.m1)}>
            <Stat
              label="ICE"
              nota={
                <span className="solo-pc">{`${BANDAS[h.banda].nombre} · mediana del segmento: ${num(iceSegmento, 1)}`}</span>
              }
            >
              <Cifra valor={h.ice} formato={(x) => num(x, 1)} unidad="/100" />
            </Stat>
          </Card>
          <Card className={cx(g.c6, g.m1)}>
            <Stat
              label={
                <>
                  <span className="solo-pc">Probabilidad de mora</span>
                  <span className="solo-movil">Mora</span>
                </>
              }
              nota={
                <span className="solo-pc">{`Riesgo ${NIVEL_MORA[h.mora.nivel].toLowerCase()} · solo EPM`}</span>
              }
            >
              <Cifra valor={h.mora.prob * 100} formato={(x) => `${num(x)} %`} color="var(--orange)" />
            </Stat>
          </Card>
          <Card className={cx(g.c6, g.m1)}>
            <Stat
              label="Consumo"
              nota={
                <span className="solo-pc">{`${pctSigno(dif).replace('+', '')} ${dif >= 0 ? 'más' : 'menos'} que el promedio`}</span>
              }
            >
              <Cifra valor={h.kwhMes} formato={(x) => num(x)} unidad="kWh/mes" />
            </Stat>
          </Card>
          <Card tono="oscura" className={cx(g.c6, g.m1)}>
            <Stat
              label={
                <>
                  <span className="solo-pc">Ahorro posible</span>
                  <span className="solo-movil">Ahorro</span>
                </>
              }
              nota={<span className="solo-pc">≈ {pesos(h.ahorro.pesosMes)} al mes · estimación</span>}
            >
              <Cifra
                valor={h.ahorro.kwhMes}
                formato={(x) => num(x, 1)}
                unidad="kWh/mes"
                color="var(--lime)"
              />
            </Stat>
          </Card>
          <Card className={cx(g.c12, 'solo-pc')} aria-labelledby="porque">
            <CardTitle id="porque">{titulo}</CardTitle>
            <ul className={p.razones}>
              {razones.map((r, i) => (
                <li key={r}>
                  <span className={g.numPaso}>{i + 1}</span>
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
      <Card className={cx('solo-movil', g.mo3)}>
        <span className="muted">{titulo}</span>
        <span className="strong">{razones.map((r) => r.replace(/\.$/, '')).join(' · ')}.</span>
      </Card>
    </div>
  );
}

function ConsumoPistas({ h, ritmos }: { h: HogarDatos; ritmos: Sistema['ritmos'] }) {
  return (
    <div className={g.grid}>
      <Card className={g.c12} aria-labelledby="cuando">
        <CardTitle id="cuando">Cuándo usa la energía</CardTitle>
        <Leyenda
          items={[
            { texto: h.id, color: '#007934' },
            { texto: `Su segmento (${h.segmentoTexto})`, color: '#5B615C', tipo: 'discontinua' },
          ]}
        />
        <LineChart
          alto={140}
          eje={EJE_24H}
          banda={{ desde: 18, hasta: 20 }}
          series={[
            {
              id: 's',
              nombre: 'Su segmento',
              valores: h.similares.perfil24,
              color: '#5B615C',
              discontinua: true,
              grosor: 2,
            },
            { id: 'h', nombre: h.id, valores: h.perfil24, color: '#007934' },
          ]}
          etiquetaX={hora}
          interpretar={(i) =>
            lecturaCurvas([
              { nombre: h.id, valor: h.perfil24[i] },
              { nombre: 'Su segmento', valor: h.similares.perfil24[i] },
            ])
          }
          descripcion={`Consumo por hora de ${h.id} frente a su segmento. ${pct(h.pctPunta)} en hora punta.`}
        />
      </Card>
      <TarjetaRitmo ritmo={h.ritmo} curvas={ritmos} vista="epm" className={g.c12} />
      {h.pistas.map((x) => (
        <div key={x.senal} className={g.c4} style={{ display: 'flex', flexDirection: 'column' }}>
          <PistaCard p={x} perfil24={h.perfil24} />
        </div>
      ))}
    </div>
  );
}

function PagosMora({ h }: { h: HogarDatos }) {
  const r = resumenPagos(h.facturas);
  return (
    <>
      <div className={g.grid}>
        <Card className={cx(g.c3, g.m1)}>
          <Stat
            label="Probabilidad de mora"
            nota={`Riesgo ${NIVEL_MORA[h.mora.nivel].toLowerCase()} · ICE de pago ${num(h.sub.pago ?? 0)}`}
          >
            <Cifra valor={h.mora.prob * 100} formato={(x) => `${num(x)} %`} color="var(--orange)" />
          </Stat>
        </Card>
        <Card className={cx(g.c3, g.m1)}>
          <Stat
            label="Facturas con mora"
            nota={`De ${h.mora.facturasEtiquetadas} etiquetadas por el notebook`}
          >
            <Cifra valor={h.mora.facturasConMora} formato={(x) => num(x)} />
          </Stat>
        </Card>
        <Card className={cx(g.c3, g.m1)}>
          <Stat
            label={`Últimos ${r.ultimas.length} recibos`}
            nota={r.tarde ? textoTarde(r.tarde) : 'Todos a tiempo'}
          >
            <Cifra
              valor={r.aTiempo}
              formato={(x) => `${Math.round(x)} de ${r.ultimas.length}`}
              unidad="a tiempo"
            />
          </Stat>
        </Card>
        <Card className={cx(g.c3, g.m1)}>
          <Stat label="Por pagar" nota={r.pendiente ? 'Recibo pendiente' : 'Al día'}>
            <Cifra valor={r.pendiente?.valor ?? 0} formato={pesos} />
          </Stat>
        </Card>
      </div>
      <Card aria-labelledby="hist">
        <CardTitle id="hist">Historial de recibos</CardTitle>
        <Historial facturas={h.facturas} max={8} />
      </Card>
    </>
  );
}

function efectoProducto(x: HogarDatos['productos'][number], tarifa: number): string {
  if (x.ahorroKwhMes) return `${num(x.ahorroKwhMes, 1)} kWh/mes · ≈ ${pesos(x.ahorroKwhMes * tarifa)}`;
  if (x.movidoKwhMes) return `${num(x.movidoKwhMes, 1)} kWh/mes fuera de la punta`;
  return 'Sin estimación de kWh en el notebook';
}

function ProductosPlan({ h }: { h: HogarDatos }) {
  if (!h.productos.length && !h.plan.length)
    return (
      <EmptyState
        variante="positivo"
        icono={<Icon name="plan" />}
        titulo="Sin productos recomendados"
        texto="Su ritmo no muestra una señal clara para ningún producto del portafolio. Las acciones sin costo ayudan a mantener la nota."
      />
    );
  return (
    <>
      <div className={g.grid}>
        {h.productos.map((x) => (
          <Card key={x.id} className={g.c4}>
            <CardTitle>{PRODUCTOS[x.id]}</CardTitle>
            <div className={p.senal}>
              <span>Señal que lo origina · {CONFIANZA[x.confianza].texto.toLowerCase()}</span>
              <span>{x.evidencia}</span>
            </div>
            <span className="strong" style={{ color: 'var(--green)' }}>
              {efectoProducto(x, h.tarifa)}
            </span>
          </Card>
        ))}
      </div>
      {h.plan.length > 0 && (
        <>
          <h2>Plan en kWh y pesos</h2>
          <div className={ps.pasos}>
            {h.plan.map((x) => (
              <PasoCard key={x.orden} p={x} />
            ))}
          </div>
        </>
      )}
    </>
  );
}

function Contenido({
  h,
  hogares,
  ritmos,
}: {
  h: HogarDatos;
  hogares: HogarDatos[];
  ritmos: Sistema['ritmos'];
}) {
  const [tab, setTab] = useState<Pestana>('resumen');
  const { state } = useLocation() as { state: { desde?: string } | null };
  const desde = state?.desde ?? 'hogares';
  const origen = ORIGEN[desde] ?? ORIGEN.hogares;
  const orden = prioridades(hogares);
  const i = orden.findIndex((x) => x.hogar.id === h.id);
  const prio = orden[i];
  const sig = orden[(i + 1) % orden.length].hogar;
  const puesto = prio.puesto;
  const enLista = puesto <= TAMANO_LISTA;
  return (
    <>
      <div className={p.fichaNav}>
        <Link to={origen.to} className={cx(p.navBtn, 'solo-pc')}>
          ‹ {origen.texto}
        </Link>
        <Tabs label={`Ficha de ${h.id}`} items={PESTANAS} valor={tab} onCambio={setTab} />
        <div className={cx(p.empuja, 'solo-pc')}>
          <span className="muted">
            {enLista ? `Prioridad ${puesto} de ${TAMANO_LISTA}` : `Puesto ${puesto} de ${hogares.length}`}
          </span>
          <Link
            to={RUTAS.epm.hogar(sig.id)}
            state={{ desde }}
            className={p.navBtn}
            onClick={() => setTab('resumen')}
          >
            Siguiente: {sig.id} ›
          </Link>
        </div>
      </div>
      <div role="tabpanel" className={g.pila} aria-label={PESTANAS.find((x) => x.id === tab)!.label}>
        {tab === 'resumen' && <Resumen h={h} hogares={hogares} prio={prio} />}
        {tab === 'consumo' && <ConsumoPistas h={h} ritmos={ritmos} />}
        {tab === 'pagos' && <PagosMora h={h} />}
        {tab === 'productos' && <ProductosPlan h={h} />}
      </div>
    </>
  );
}

export default function Ficha() {
  const { id = '' } = useParams();
  const r = useServicio(
    () => Promise.all([epmService.hogar(id), epmService.hogares(), epmService.sistema()]),
    [id],
  );
  const { imprimir, zona } = useImprimir();
  const { state } = useLocation() as { state: { desde?: string } | null };
  const origen = ORIGEN[state?.desde ?? 'hogares'] ?? ORIGEN.hogares;
  const h = r.estado === 'listo' ? r.datos[0] : null;
  return (
    <Pagina
      titulo={`Ficha del hogar ${id.toUpperCase()}`}
      tituloMovil={`Ficha ${id.toUpperCase()}`}
      volver={{ to: origen.to, texto: origen.texto }}
      subtitulo={
        h
          ? `${h.segmentoTexto} · ICE ${num(h.ice, 1)} (puesto ${h.puestoIce} de 22 en el notebook)`
          : undefined
      }
      accion={
        h ? (
          <Button onClick={() => imprimir(`Ficha RITMO ${h.id}`, documentoFichas([h]))}>
            Descargar ficha
          </Button>
        ) : undefined
      }
    >
      <ConDatos r={r} forma="escena">
        {([hogar, hogares, sistema]) => (
          <Contenido key={hogar.id} h={hogar} hogares={hogares} ritmos={sistema.ritmos} />
        )}
      </ConDatos>
      {zona}
    </Pagina>
  );
}
