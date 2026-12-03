import { TEXTO_PUNTA } from '../../domain/catalogo';
import { num, pct, pesos } from '../../domain/formato';
import type { PasoPlan } from '../../domain/types';
import { Card, Chip, Cifra, cx, Ticks } from '../../ui';
import s from './plan.module.css';

export interface CifraPaso {
  valor: number;
  formato: (x: number) => string;
  unidad: string;
  /** Unidad corta para filas («kWh»). */
  corta: string;
  nota: string;
}

/** Cifra principal de un paso: kWh ahorrados al mes, kWh que salen de la punta, o nada (sin estimación). */
export function cifraPaso(p: PasoPlan): CifraPaso | null {
  if (p.kwhMes !== null && p.kwhMes > 0)
    return {
      valor: p.kwhMes,
      formato: (x) => num(x, 1),
      unidad: 'kWh/mes',
      corta: 'kWh',
      nota: `≈ ${pesos(p.pesosMes ?? 0)} al mes`,
    };
  if (p.movidoKwhMes !== null && p.movidoKwhMes > 0)
    return {
      valor: p.movidoKwhMes,
      formato: (x) => num(x, 1),
      unidad: 'kWh/mes',
      corta: 'kWh movidos',
      nota: `Fuera de la hora punta (${TEXTO_PUNTA}). Mover no baja tu factura: cuida los embalses.`,
    };
  return null;
}

const ETIQUETA = { accion: 'Sin compra', producto: 'Producto sugerido' } as const;

/**
 * Tarjeta de un paso del plan, con la señal que lo justifica («Por qué»).
 * `epm`: la parte del ahorro y los pesos van en una línea («23 % del ahorro · ≈ $3.158»).
 */
export function PasoCard({ p, vista = 'cliente' }: { p: PasoPlan; vista?: 'cliente' | 'epm' }) {
  const c = cifraPaso(p);
  const epm = vista === 'epm';
  const conParte = p.parte !== null && p.parte > 0;
  const pesosParte = p.kwhMes ? ' · ≈ ' + pesos(p.pesosMes ?? 0) : '';
  const parteTexto = epm
    ? `${pct(p.parte ?? 0)} del ahorro${pesosParte}`
    : `${pct(p.parte ?? 0)} de tu ahorro`;
  const nota = c && !(epm && conParte && p.kwhMes) ? c.nota : null;
  return (
    <Card className={s.paso} aria-label={`Paso ${p.orden}: ${p.titulo}`}>
      <div className={s.cabeza}>
        <span className={cx(s.num, p.tipo === 'producto' && s.numOscuro)}>{p.orden}</span>
        <Chip tono={p.tipo === 'accion' ? 'positivo' : 'oscuro'}>{ETIQUETA[p.tipo]}</Chip>
      </div>
      <h2 className={s.titulo}>{p.titulo}</h2>
      <div className={s.cifra}>
        {c && <Cifra valor={c.valor} formato={c.formato} unidad={c.unidad} color="var(--green)" />}
        {!c && epm && <span className={s.sinEstimacion}>Sin estimación</span>}
        {!c && !epm && (
          <span className="muted">El notebook no estima un ahorro en kWh para este producto.</span>
        )}
      </div>
      <div className={s.detalle}>
        {nota && <span className="muted">{nota}</span>}
        {conParte && (
          <span className={s.parte}>
            <Ticks valor={(p.parte ?? 0) * 100} color="var(--green)" label={parteTexto} />
            <span className="strong">{parteTexto}</span>
          </span>
        )}
      </div>
      <div className={s.porque}>
        <span>Por qué</span>
        <span>{p.porque}</span>
      </div>
    </Card>
  );
}

/** Fila compacta de un paso (celular, informe). */
export function PasoFila({ p }: { p: PasoPlan }) {
  const c = cifraPaso(p);
  return (
    <li className={s.fila}>
      <span className={cx(s.num, p.tipo === 'producto' && s.numOscuro)}>{p.orden}</span>
      <div className={s.filaTexto}>
        <span className={p.tipo === 'accion' ? s.tagAccion : s.tagProducto}>{ETIQUETA[p.tipo]}</span>
        <span className="strong">{p.titulo}</span>
      </div>
      <span className={s.filaValor}>{c ? `${c.formato(c.valor)} ${c.corta}` : '—'}</span>
    </li>
  );
}
