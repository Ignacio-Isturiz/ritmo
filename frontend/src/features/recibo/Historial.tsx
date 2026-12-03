import { fechaCorta, pesos } from '../../domain/formato';
import type { Factura } from '../../domain/types';
import { Chip, cx } from '../../ui';
import s from './recibo.module.css';
import t from './tabla.module.css';

const chipEstado = (f: Factura) => (
  <Chip tono={f.estado === 'Pendiente' ? 'atencion' : 'positivo'}>{f.estado}</Chip>
);

/** Días de retraso: 0 en gris; con retraso, en grande (ámbar si son pocos, naranja desde 10). */
function DiasTarde({ f }: { f: Factura }) {
  if (!f.pagada) return <span aria-label="Sin pagar">—</span>;
  if (f.diasTarde <= 0) return <span className="muted">0</span>;
  return (
    <span
      className={cx(s.diasTarde, f.diasTarde >= 10 && s.diasTardeAlto)}
      aria-label={`${f.diasTarde} ${f.diasTarde === 1 ? 'día' : 'días'} tarde`}
    >
      {f.diasTarde}
    </span>
  );
}

/** Historial de recibos: tabla en PC, tarjetas en celular. Sin los cancelados. */
export function Historial({
  facturas,
  max = 7,
  compacta,
}: {
  facturas: Factura[];
  max?: number;
  /** Filas más bajas, para que quepa en la ficha sin desplazar la hoja. */
  compacta?: boolean;
}) {
  const historial = facturas.filter((f) => f.estado !== 'Cancelada').slice(0, max);
  return (
    <>
      <table className={cx(t.tabla, compacta && s.tablaCompacta, 'solo-pc')}>
        <thead>
          <tr>
            <th scope="col">Emitido</th>
            <th scope="col">Valor</th>
            <th scope="col">Vence</th>
            <th scope="col">Pagado el</th>
            <th scope="col" className={s.derecha}>
              Días tarde
            </th>
            <th scope="col">Medio</th>
            <th scope="col">Estado</th>
          </tr>
        </thead>
        <tbody>
          {historial.map((f) => (
            <tr key={f.emitida + f.valor}>
              <td className="strong">{fechaCorta(f.emitida)}</td>
              <td className={s.monto}>{pesos(f.valor)}</td>
              <td>{fechaCorta(f.vence)}</td>
              <td>{f.pagada ? fechaCorta(f.pagada) : '—'}</td>
              <td className={s.derecha}>
                <DiasTarde f={f} />
              </td>
              <td>{f.medio ?? '—'}</td>
              <td>{chipEstado(f)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className={cx(s.facturas, 'solo-movil')} aria-label="Historial">
        {historial.map((f) => (
          <li key={f.emitida + f.valor} className={s.factura}>
            <span className="strong">{fechaCorta(f.emitida)}</span>
            <span className={s.monto}>{pesos(f.valor)}</span>
            <span className="muted">Vence {fechaCorta(f.vence)}</span>
            {chipEstado(f)}
          </li>
        ))}
      </ul>
    </>
  );
}
