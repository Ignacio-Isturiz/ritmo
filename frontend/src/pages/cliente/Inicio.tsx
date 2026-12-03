import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { useCliente } from '../../app/RoleProvider';
import { RUTAS } from '../../config/routes';
import { capital, diaMes, mesAnio, mesNombre, num, pct, pesos } from '../../domain/formato';
import type { HogarCliente } from '../../domain/types';
import { frenteAlMesAnterior } from '../../features/hogar/consumo';
import { EscenaHogar } from '../../features/hogar/EscenaHogar';
import { NotaResumen } from '../../features/ice/Nota';
import { UsosCard } from '../../features/nilm/UsosCard';
import usos from '../../features/nilm/usos.module.css';
import { resumenPagos } from '../../features/recibo/recibo';
import { useServicio } from '../../services/useServicio';
import { AlertCard, Card, cx, StatCard, TextLink, type ItemAlerta } from '../../ui';
import g from '../pages.module.css';

/** Avisos del hogar: días casi en cero (pista del notebook) y el recibo por pagar. */
function avisosDe(h: HogarCliente): ItemAlerta[] {
  const items: ItemAlerta[] = [];
  if (h.aviso)
    items.push({
      icono: 'alerta',
      tono: 'alerta',
      titulo: `${h.aviso.dias} días casi en cero`,
      texto: '¿Estuviste fuera?',
      to: RUTAS.cliente.consumo,
    });
  const pendiente = resumenPagos(h.facturas).pendiente;
  if (pendiente)
    items.push({
      icono: 'recibo',
      titulo: `Recibo de ${pesos(pendiente.valor)}`,
      texto: `Vence el ${diaMes(pendiente.vence)}.`,
      to: RUTAS.cliente.recibo,
    });
  return items;
}

function Contenido({ h }: { h: HogarCliente }) {
  const ref = h.mesReferencia;
  const mes = mesNombre(ref.mes);
  const siguiente = h.plan[0];
  return (
    <div className={cx(g.grid, g.alto, g.filasIguales)}>
      <StatCard
        icono="consumo"
        className={cx(g.c3, g.m1, g.mo4)}
        data-guia="consumo-mes"
        label={
          <>
            <span className="solo-pc">Consumo en {mes}</span>
            <span className="solo-movil">{capital(mes)}</span>
          </>
        }
        valor={ref.kwh}
        formato={(x) => num(x)}
        unidad="kWh"
        nota={<span className="solo-pc">{frenteAlMesAnterior(h)}</span>}
      />
      <StatCard
        icono="energia"
        className={cx(g.c3, 'solo-pc')}
        data-guia="permanente"
        label="Consumo permanente"
        valor={h.permanenteKw}
        formato={(x) => num(x, 2)}
        unidad="kW"
        nota={`El ${pct(h.pctPermanente)} de tu consumo, aunque nadie use nada`}
      />
      <StatCard
        icono="alerta"
        tonoIcono="orange"
        className={cx(g.c3, g.m1, g.mo5)}
        data-guia="punta"
        label="En hora punta"
        valor={h.pctPunta * 100}
        formato={(x) => num(x)}
        unidad="%"
        color="var(--orange)"
        nota={<span className="solo-pc">De 6 a 9 p. m., la hora más cara</span>}
      />
      <StatCard
        icono="plan"
        oscura
        className={cx(g.c3, g.m1, g.mo3)}
        data-guia="ahorro"
        label={
          <>
            <span className="solo-pc">Podrías ahorrar</span>
            <span className="solo-movil">Ahorro posible</span>
          </>
        }
        valor={h.ahorro.kwhMes}
        formato={(x) => num(x, 1)}
        unidad="kWh/mes"
        nota={<span className="solo-pc">≈ {pesos(h.ahorro.pesosMes)} al mes · estimación</span>}
      />

      <Card className={cx(g.c3, g.m1, g.mo2, g.llenar)} data-guia="nota-inicio">
        <NotaResumen ice={h.ice} banda={h.banda} similares={h.iceSimilares} />
        <div className="solo-pc">
          <TextLink to={RUTAS.cliente.nota}>Qué sube o baja mi nota</TextLink>
        </div>
      </Card>

      <div
        className={cx(g.c5, g.mo1, g.llenar, g.estrechoPrimero)}
        style={{ display: 'flex', flexDirection: 'column' }}
        data-guia="casa"
      >
        <EscenaHogar
          perfil24={h.perfil24}
          pistas={h.pistas}
          usos={h.usos}
          inyecta={h.inyecta}
          className={g.llenar}
        />
      </div>

      <div className={cx(g.c4, g.mo6, g.llenar, g.estrechoMitad, g.pila)}>
        <UsosCard h={h} className={usos.inicio} forma="puntos" nombresCortos />
        <AlertCard
          titulo="Avisos"
          className="solo-pc"
          enlace={{ to: RUTAS.cliente.pistas, texto: 'Ver pistas' }}
          items={avisosDe(h)}
          vacio="Nada pendiente por ahora."
        />
      </div>

      {siguiente && (
        <Card className={cx('solo-movil', g.mo7)}>
          <div className={g.paso}>
            <span className={g.numPaso}>1</span>
            <div className={g.texto2}>
              <span className={g.verde}>Tu siguiente paso</span>
              <span className="strong">{siguiente.titulo}</span>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
export default function Inicio() {
  const cliente = useCliente();
  const r = useServicio(() => cliente.hogar(), [cliente]);
  const sub =
    r.estado === 'listo'
      ? `Hogar ${r.datos.id} · datos del reto hasta ${mesAnio(r.datos.mesReferencia.mes)}`
      : `Hogar ${cliente.hogarId}`;
  return (
    <Pagina
      titulo="Hola, este es el ritmo de tu hogar"
      tituloMovil={`Hola, ${cliente.hogarId}`}
      subtitulo={sub}
    >
      <ConDatos r={r} forma="escena">
        {(h) => <Contenido h={h} />}
      </ConDatos>
    </Pagina>
  );
}
