import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { useCliente } from '../../app/RoleProvider';
import { TABS } from '../../config/tabs';
import { diaMesCorto, fechaLarga, mesAnio, MESES, num } from '../../domain/formato';
import type { HogarCliente } from '../../domain/types';
import { Historial } from '../../features/recibo/Historial';
import { resumenPagos, textoTarde } from '../../features/recibo/recibo';
import { useServicio } from '../../services/useServicio';
import { Card, Cifra, cx, IconTile, StatCard, TabsRutas } from '../../ui';
import g from '../pages.module.css';

/** «$50.655» con el «$» pequeño, como en el diseño. */
function Pesos56({ valor }: { valor: number }) {
  return (
    <Cifra
      valor={valor}
      formato={(x) => num(x)}
      prefijo={
        <span className={g.signoPeso} aria-hidden="true">
          $
        </span>
      }
      textoPrefijo="$"
      grandeEnMovil
    />
  );
}

function Contenido({ h }: { h: HogarCliente }) {
  const r = resumenPagos(h.facturas);
  const mes = (iso: string) => MESES[Number(iso.slice(5, 7)) - 1];
  const tarde = r.tarde ? textoTarde(r.tarde) : null;
  return (
    <div className={cx(g.grid, g.alto, g.filasIguales)}>
      <StatCard
        icono="recibo"
        className={g.c4}
        data-guia="por-pagar"
        label="Por pagar"
        nota={
          r.pendiente ? (
            <>
              <span className="solo-pc">Vence el {fechaLarga(r.pendiente.vence)}</span>
              <span className="solo-movil">Vence {diaMesCorto(r.pendiente.vence)}</span>
            </>
          ) : (
            'Estás al día'
          )
        }
      >
        <Pesos56 valor={r.pendiente?.valor ?? 0} />
      </StatCard>
      <StatCard
        icono="pagos"
        className={cx(g.c4, 'solo-pc')}
        label={`Últimos ${r.ultimas.length} recibos`}
        valor={r.aTiempo}
        formato={(x) => `${Math.round(x)} de ${r.ultimas.length}`}
        nota={
          tarde ? `A tiempo · ${tarde.charAt(0).toLowerCase()}${tarde.slice(1)}` : 'Todos pagados a tiempo'
        }
      />
      <StatCard
        icono="consumo"
        className={cx(g.c4, 'solo-pc')}
        label="Pago promedio"
        nota={r.desde && r.hasta ? `De ${mes(r.desde)} a ${mesAnio(r.hasta.slice(0, 7))}` : undefined}
      >
        <Pesos56 valor={r.promedio ?? 0} />
      </StatCard>
      <Card aria-labelledby="historial" className={cx(g.c12, g.llenar)}>
        <div className={g.entre}>
          <span className={g.fila}>
            <IconTile name="recibo" />
            <h2 id="historial" className="t-24">
              Historial<span className="sr-only"> de recibos</span>
            </h2>
          </span>
          <span className="muted solo-pc">
            Últimos {Math.min(7, h.facturas.filter((f) => f.estado !== 'Cancelada').length)} recibos
          </span>
        </div>
        <div className={g.tablaLlena}>
          <Historial facturas={h.facturas} />
        </div>
      </Card>
    </div>
  );
}
export default function Pagos() {
  const cliente = useCliente();
  const r = useServicio(() => cliente.hogar(), [cliente]);
  return (
    <Pagina
      titulo="Recibo"
      subtitulo="Tus recibos y su estado"
      accion={
        <div className="solo-pc">
          <TabsRutas label="Recibo" items={TABS.recibo} />
        </div>
      }
    >
      <div className="solo-movil">
        <TabsRutas label="Recibo" items={TABS.recibo} />
      </div>
      <ConDatos r={r} forma="tabla">
        {(h) => <Contenido h={h} />}
      </ConDatos>
    </Pagina>
  );
}
