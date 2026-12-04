import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { useCliente } from '../../app/RoleProvider';
import { StackBar } from '../../charts/Bars';
import { TABS } from '../../config/tabs';
import { CONCEPTOS } from '../../domain/catalogo';
import { capital, diaMesCorto, pesos } from '../../domain/formato';
import type { HogarCliente } from '../../domain/types';
import { detalleLinea, lineasOrdenadas, mesRecibo } from '../../features/recibo/recibo';
import { QuePuedesCambiar } from '../../features/recibo/QuePuedesCambiar';
import s from '../../features/recibo/recibo.module.css';
import { useServicio } from '../../services/useServicio';
import { Aviso, Card, Chip, Cifra, cx, EmptyState, TabsRutas } from '../../ui';
import g from '../pages.module.css';

function Contenido({ h }: { h: HogarCliente }) {
  const r = h.recibo;
  if (!r)
    return (
      <EmptyState
        titulo="Todavía no tenemos un recibo tuyo"
        texto="Cuando llegue el primero, aquí te explicamos cada cobro."
      />
    );
  const lineas = lineasOrdenadas(r);
  const estado = r.estado === 'Pendiente' ? `Pendiente · vence el ${diaMesCorto(r.vence)}` : r.estado;
  return (
    <div className={cx(g.grid, g.alto, s.reciboGrid)}>
      <Card className={cx(g.c7, s.reciboCard)} aria-labelledby="recibo">
        <div className={g.entre} style={{ alignItems: 'flex-start' }}>
          <span className="muted" id="recibo">
            <span className="solo-pc">Recibo de {mesRecibo(r)}</span>
            <span className="solo-movil">{capital(mesRecibo(r).replace(' de ', ' '))}</span>
          </span>
          <Chip tono={r.estado === 'Pendiente' ? 'atencion' : 'positivo'}>
            <span className="solo-pc">{estado}</span>
            <span className="solo-movil">{r.estado}</span>
          </Chip>
        </div>
        <Cifra valor={r.valor} formato={pesos} grandeEnMovil />
        <div className="solo-pc">
          <StackBar
            alto={20}
            partes={lineas
              .filter((l) => l.total > 0)
              .map((l) => ({
                valor: l.total,
                color: CONCEPTOS[l.concepto].color,
                nombre: `: ${pesos(l.total)}`,
                texto: CONCEPTOS[l.concepto].explica,
              }))}
            descripcion={lineas.map((l) => `${CONCEPTOS[l.concepto].nombre} ${pesos(l.total)}`).join(', ')}
          />
        </div>
        <ul className={s.lineas}>
          {lineas.map((l) => (
            <li key={l.concepto} className={s.linea}>
              <span
                className={cx(s.cuadro, 'solo-pc')}
                style={{ background: CONCEPTOS[l.concepto].color }}
                aria-hidden="true"
              />
              <div className={g.texto2}>
                <span className={cx('strong', s.lineaNombre)}>{CONCEPTOS[l.concepto].nombre}</span>
                <span className={cx('muted solo-pc', s.lineaDetalle)}>{detalleLinea(l)}</span>
              </div>
              <span className={s.monto} style={l.total < 0 ? { color: 'var(--green)' } : undefined}>
                {pesos(l.total)}
              </span>
            </li>
          ))}
        </ul>
      </Card>

      <QuePuedesCambiar h={h} r={r} className={g.c5} />
      <div className={cx(g.c12, 'solo-movil')}>
        <Aviso chip="Aviso">
          Explicación con datos del reto. No es tu factura oficial. RITMO no recibe pagos.
        </Aviso>
      </div>
    </div>
  );
}

export default function Recibo() {
  const cliente = useCliente();
  const r = useServicio(() => cliente.hogar(), [cliente]);
  return (
    <Pagina
      titulo="Recibo"
      subtitulo={
        <>
          Qué te cobran y por qué
          <span className="solo-pc">
            {' '}
            · explicación con datos del reto, no es tu factura oficial; RITMO no recibe pagos
          </span>
        </>
      }
      accion={
        <div className="solo-pc">
          <TabsRutas label="Recibo" items={TABS.recibo} />
        </div>
      }
    >
      <div className="solo-movil">
        <TabsRutas label="Recibo" items={TABS.recibo} />
      </div>
      <ConDatos r={r}>{(h) => <Contenido h={h} />}</ConDatos>
    </Pagina>
  );
}
