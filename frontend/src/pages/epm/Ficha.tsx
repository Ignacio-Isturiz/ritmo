import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { lecturaCurvas } from '../../charts/Globo';
import { EJE_24H, Leyenda, LineChart } from '../../charts/LineChart';
import { RUTAS } from '../../config/routes';
import { BANDAS, CONFIANZA, NIVEL_MORA, PRODUCTOS } from '../../domain/catalogo';
import { hora, mesNombre, num, pct, pesos } from '../../domain/formato';
import { mediana } from '../../domain/ice';
import { prioridades, TAMANO_LISTA, type Prioridad } from '../../domain/prioridad';
import type { HogarDatos, ProductoId, Sistema } from '../../domain/types';
import { EscenaHogar } from '../../features/hogar/EscenaHogar';
import { TarjetaRitmo } from '../../features/hogar/Ritmo';
import { PistaCard } from '../../features/nilm/PistaCard';
import n from '../../features/nilm/nilm.module.css';
import { PasoCard } from '../../features/plan/Paso';
import ps from '../../features/plan/plan.module.css';
import { Historial } from '../../features/recibo/Historial';
import { resumenPagos, textoTarde } from '../../features/recibo/recibo';
import { documentoFichas } from '../../features/reportes/acciones';
import { useImprimir } from '../../features/reportes/imprimir';
import { epmService } from '../../services/epmService';
import { useServicio } from '../../services/useServicio';
import { Card, Cifra, cx, EmptyState, Icon, IconTile, StatCard, Tabs, type Nombre3D } from '../../ui';
import { BotonDescarga } from './CabeceraHogares';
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

const ICONO_PRODUCTO: Record<ProductoId, Nombre3D> = {
  EFICIENCIA: 'energia',
  SOLAR: 'inicio',
  SOLAR_COMUNITARIA: 'comunidad',
  SOLAR_BATERIAS: 'bateria',
  EPM_A_TU_PUERTA: 'hogares',
  PREPAGO: 'pagos',
};

/** «Ahorro posible: 18,9 kWh al mes.» → rótulo «Ahorro posible» y cifra «18,9 kWh al mes». */
function partirRazon(r: string): { rotulo: string | null; valor: string } {
  const limpio = r.replace(/\.$/, '');
  const dosPuntos = /^([^:]+): (.+)$/.exec(limpio);
  if (dosPuntos) return { rotulo: dosPuntos[1], valor: dosPuntos[2] };
  const facturas = /^(\d+ de \d+) facturas con mora$/.exec(limpio);
  if (facturas) return { rotulo: 'Facturas con mora', valor: facturas[1] };
  const permanente = /^El (.+ %) de su consumo es permanente$/.exec(limpio);
  if (permanente) return { rotulo: 'Consumo permanente', valor: permanente[1] };
  const punta = /^El (.+ %) de su energía va (de .+)$/.exec(limpio);
  if (punta) return { rotulo: `Energía ${punta[2]}`, valor: punta[1] };
  return { rotulo: null, valor: limpio };
}

function Resumen({ h, hogares, prio }: { h: HogarDatos; hogares: HogarDatos[]; prio: Prioridad }) {
  const prom = hogares.reduce((a, x) => a + x.kwhMes, 0) / hogares.length;
  const dif = h.kwhMes / prom - 1;
  const enLista = prio.puesto <= TAMANO_LISTA;
  const iceSegmento = mediana(hogares.filter((x) => x.segmento === h.segmento).map((x) => x.ice));
  const titulo = enLista ? 'Por qué está primero' : 'Lo más relevante';
  return (
    <div className={p.fichaResumen}>
      <EscenaHogar
        perfil24={h.perfil24}
        pistas={h.pistas}
        usos={h.usos}
        inyecta={h.inyecta}
        className={p.fichaEscena}
      />
      <div className={p.fichaDerecha} data-guia="resumen-ficha">
        <div className={p.fichaCifras}>
          <StatCard
            icono="nota"
            label="ICE"
            valor={h.ice}
            formato={(x) => num(x, 1)}
            unidad="/100"
            nota={`${BANDAS[h.banda].nombre} · mediana del segmento: ${num(iceSegmento, 1)}`}
          />
          <StatCard
            icono="alerta"
            tonoIcono="orange"
            label="Probabilidad de mora"
            valor={h.mora.prob * 100}
            formato={(x) => num(x)}
            unidad="%"
            color="var(--orange)"
            nota={`Riesgo ${NIVEL_MORA[h.mora.nivel].toLowerCase()} · solo EPM`}
          />
          <StatCard
            icono="consumo"
            label="Consumo"
            valor={h.kwhMes}
            formato={(x) => num(x)}
            unidad="kWh/mes"
            nota={`${pct(Math.abs(dif))} ${dif >= 0 ? 'más' : 'menos'} que el promedio`}
          />
          <StatCard
            icono="plan"
            label="Ahorro posible"
            oscura
            valor={h.ahorro.kwhMes}
            formato={(x) => num(x, 1)}
            unidad="kWh/mes"
            nota={`≈ ${pesos(h.ahorro.pesosMes)} al mes · estimación`}
          />
        </div>
        <Card className={p.porque} aria-labelledby="porque">
          <div className={p.cabeza}>
            <IconTile name="prioridades" />
            <h2 id="porque" className="t-24">
              {titulo}
            </h2>
          </div>
          <ol className={p.razones}>
            {prio.razones.map((r, i) => {
              const { rotulo, valor } = partirRazon(r);
              return (
                <li key={r}>
                  <span className={p.razonNum}>{i + 1}</span>
                  <span className={p.razonTexto}>
                    {rotulo && <span className="muted">{rotulo}</span>}
                    <strong className="t-24">{valor}</strong>
                  </span>
                </li>
              );
            })}
          </ol>
        </Card>
      </div>
    </div>
  );
}

function ConsumoPistas({ h, ritmos }: { h: HogarDatos; ritmos: Sistema['ritmos'] }) {
  return (
    <div className={p.fichaPestana}>
      <div className={p.fichaFila2}>
        <Card aria-labelledby="cuando" className={p.cuandoCard}>
          <div className={p.cabeza}>
            <IconTile name="consumo" />
            <h2 id="cuando" className="t-24">
              Cuándo usa la energía
            </h2>
            <span className={p.cabezaNota}>
              <Leyenda
                items={[
                  { texto: h.id, color: '#007934' },
                  { texto: 'Su segmento', color: '#5B615C', tipo: 'discontinua' },
                ]}
              />
            </span>
          </div>
          <LineChart
            alto={80}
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
            descripcion={`Consumo por hora de ${h.id} frente a su segmento (${h.segmentoTexto}). ${pct(h.pctPunta)} en hora punta.`}
          />
        </Card>
        <TarjetaRitmo ritmo={h.ritmo} curvas={ritmos} vista="epm" compacta />
      </div>
      <div className={cx(n.pistas, p.pistasFicha)}>
        {h.pistas.map((x) => (
          <PistaCard key={x.senal} p={x} perfil24={h.perfil24} compacta />
        ))}
      </div>
    </div>
  );
}

function PagosMora({ h }: { h: HogarDatos }) {
  const r = resumenPagos(h.facturas);
  const pendiente = r.pendiente;
  return (
    <div className={p.fichaPestana}>
      <div className={p.fichaCuatro}>
        <StatCard
          icono="alerta"
          tonoIcono="orange"
          label="Probabilidad de mora"
          valor={h.mora.prob * 100}
          formato={(x) => num(x)}
          unidad="%"
          color="var(--orange)"
          nota={`Riesgo ${NIVEL_MORA[h.mora.nivel].toLowerCase()} · ICE de pago ${num(h.sub.pago ?? 0)}`}
        />
        <StatCard
          icono="recibo"
          label="Facturas con mora"
          valor={h.mora.facturasConMora}
          formato={(x) => num(x)}
          unidad={`de ${h.mora.facturasEtiquetadas}`}
          nota="Etiquetadas por el notebook"
        />
        <StatCard
          icono="pagos"
          label={`Últimos ${r.ultimas.length} recibos`}
          valor={r.aTiempo}
          formato={(x) => `${Math.round(x)} de ${r.ultimas.length}`}
          nota={r.tarde ? `A tiempo · ${textoTarde(r.tarde).toLowerCase()}` : 'Todos a tiempo'}
        />
        <StatCard
          icono="recibo"
          label="Por pagar"
          oscura
          nota={pendiente ? `Recibo de ${mesNombre(pendiente.emitida.slice(0, 7))}, pendiente` : 'Al día'}
        >
          <div className={p.porPagar}>
            <span className={p.porPagarSigno} aria-hidden="true">
              $
            </span>
            <Cifra
              valor={pendiente?.valor ?? 0}
              formato={(x) => num(x)}
              prefijo={<span className="sr-only">$</span>}
              color="var(--white)"
              grandeEnMovil
            />
          </div>
        </StatCard>
      </div>
      <Card aria-labelledby="hist" className={p.historialCard}>
        <div className={p.cabeza}>
          <IconTile name="recibo" />
          <h2 id="hist" className="t-24">
            Historial de recibos
          </h2>
          <span className={cx('muted', p.cabezaNota)}>Últimos 8</span>
        </div>
        <Historial facturas={h.facturas} max={8} compacta />
      </Card>
    </div>
  );
}

function efectoProducto(x: HogarDatos['productos'][number], tarifa: number) {
  if (x.ahorroKwhMes)
    return (
      <p className={p.efecto}>
        <strong>{num(x.ahorroKwhMes, 1)} kWh/mes</strong> ≈ {pesos(x.ahorroKwhMes * tarifa)} al mes
      </p>
    );
  if (x.movidoKwhMes)
    return (
      <p className={p.efecto}>
        <strong>{num(x.movidoKwhMes, 1)} kWh/mes</strong> fuera de la punta
      </p>
    );
  return (
    <p className={p.efecto}>
      <strong className={p.efectoSin}>Sin estimación</strong> · el notebook no estima kWh
    </p>
  );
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
    <div className={p.fichaPestana}>
      <div className={p.productosFicha}>
        {h.productos.map((x) => (
          <Card key={x.id} className={p.productoFicha} aria-labelledby={`prod-${x.id}`}>
            <div className={p.cabeza}>
              <IconTile name={ICONO_PRODUCTO[x.id]} />
              <h2 id={`prod-${x.id}`} className="t-24">
                {PRODUCTOS[x.id]}
              </h2>
            </div>
            <div className={p.senal}>
              <span>Señal que lo origina · {CONFIANZA[x.confianza].texto.toLowerCase()}</span>
              <span>{x.evidencia}</span>
            </div>
            {efectoProducto(x, h.tarifa)}
          </Card>
        ))}
      </div>
      {h.plan.length > 0 && (
        <>
          <h2 className={p.planTitulo}>Plan en kWh y pesos</h2>
          <div className={cx(ps.pasos, p.pasosFicha)}>
            {h.plan.map((x) => (
              <PasoCard key={x.orden} p={x} vista="epm" />
            ))}
          </div>
        </>
      )}
    </div>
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
    <div className={p.ficha}>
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
      <div role="tabpanel" className={p.fichaPanel} aria-label={PESTANAS.find((x) => x.id === tab)!.label}>
        {tab === 'resumen' && <Resumen h={h} hogares={hogares} prio={prio} />}
        {tab === 'consumo' && <ConsumoPistas h={h} ritmos={ritmos} />}
        {tab === 'pagos' && <PagosMora h={h} />}
        {tab === 'productos' && <ProductosPlan h={h} />}
      </div>
    </div>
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
  const total = r.estado === 'listo' ? r.datos[1].length : 0;
  return (
    <Pagina
      titulo={`Ficha del hogar ${id.toUpperCase()}`}
      tituloMovil={`Ficha ${id.toUpperCase()}`}
      volver={{ to: origen.to, texto: origen.texto }}
      subtitulo={
        h ? `${h.segmentoTexto} · ICE ${num(h.ice, 1)} (puesto ${h.puestoIce} de ${total})` : undefined
      }
      accion={
        h ? (
          <BotonDescarga
            texto="Descargar ficha"
            label={`Descargar la ficha de ${h.id} en PDF`}
            primario
            onClick={() => imprimir(`Ficha RITMO ${h.id}`, documentoFichas([h]))}
          />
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
