import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { useCliente } from '../../app/RoleProvider';
import { TABS } from '../../config/tabs';
import { diaMesCorto, fechaLarga, mesAnio, MESES, pesos } from '../../domain/formato';
import type { HogarCliente } from '../../domain/types';
import { Historial } from '../../features/recibo/Historial';
import { resumenPagos, textoTarde } from '../../features/recibo/recibo';
import { useServicio } from '../../services/useServicio';
import { Card, CardTitle, Cifra, cx, Stat, TabsRutas } from '../../ui';
import g from '../pages.module.css';

function Contenido({ h }: { h: HogarCliente }) {
  const r = resumenPagos(h.facturas);
  const mes = (iso: string) => MESES[Number(iso.slice(5, 7)) - 1];
  return (
    <>
      <div className={g.grid}>
        <Card className={g.c4} data-guia="por-pagar">
          <Stat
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
            <Cifra valor={r.pendiente?.valor ?? 0} formato={pesos} />
          </Stat>
        </Card>
        <Card className={cx(g.c4, 'solo-pc')}>
          <Stat
            label={`Últimos ${r.ultimas.length} recibos`}
            nota={r.tarde ? textoTarde(r.tarde) : 'Todos pagados a tiempo'}
          >
            <Cifra
              valor={r.aTiempo}
              formato={(x) => `${Math.round(x)} de ${r.ultimas.length}`}
              unidad="a tiempo"
            />
          </Stat>
        </Card>
        <Card className={cx(g.c4, 'solo-pc')}>
          <Stat
            label="Pago promedio"
            nota={r.desde && r.hasta ? `De ${mes(r.desde)} a ${mesAnio(r.hasta.slice(0, 7))}` : undefined}
          >
            <Cifra valor={r.promedio ?? 0} formato={pesos} />
          </Stat>
        </Card>
      </div>
      <Card aria-labelledby="historial">
        <CardTitle id="historial">
          <span className="solo-pc">Historial</span>
          <span className="sr-only">Historial de recibos</span>
        </CardTitle>
        <Historial facturas={h.facturas} />
      </Card>
    </>
  );
}

export default function Pagos() {
  const cliente = useCliente();
  const r = useServicio(() => cliente.hogar(), [cliente]);
  return (
    <Pagina titulo="Recibo" subtitulo="Tus recibos y su estado">
      <TabsRutas label="Recibo" items={TABS.recibo} />
      <ConDatos r={r} forma="tabla">
        {(h) => <Contenido h={h} />}
      </ConDatos>
    </Pagina>
  );
}
