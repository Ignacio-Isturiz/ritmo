import { fechaCorta, pesos } from '../../domain/formato';
import type { Factura } from '../../domain/types';
import { Chip, cx } from '../../ui';
import s from './recibo.module.css';
import t from './tabla.module.css';

const chipEstado = (f: Factura) => (
  <Chip tono={f.estado === 'Pendiente' ? 'atencion' : 'positivo'}>{f.estado}</Chip>
);

function textoRetraso(dias: number): string {
  if (dias <= 0) return '';
  return ` · ${dias} ${dias === 1 ? 'día' : 'días'} tarde`;
}

/** Historial de recibos: tabla en PC, tarjetas en celular. Sin los cancelados. */
export function Historial({ facturas, max = 7 }: { facturas: Factura[]; max?: number }) {
  const historial = facturas.filter((f) => f.estado !== 'Cancelada').slice(0, max);
  return (
    <>
      <table className={cx(t.tabla, 'solo-pc')}>
        <thead>
          <tr>
            <th scope="col">Emitido</th>
            <th scope="col">Valor</th>
            <th scope="col">Vence</th>
            <th scope="col">Pagado el</th>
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
              <td>
                {f.pagada ? fechaCorta(f.pagada) : '—'}
                {textoRetraso(f.diasTarde)}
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
