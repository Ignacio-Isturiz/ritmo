import { num, pct, pesos } from '../../domain/formato';
import type { PasoPlan } from '../../domain/types';
import { Card, Chip, Cifra, cx, Ticks } from '../../ui';
import s from './plan.module.css';

/** Cifra principal de un paso: kWh al mes, kW en punta o pesos (reactiva). */
export function cifraPaso(p: PasoPlan): {
  valor: number;
  formato: (x: number) => string;
  unidad: string;
  nota: string;
} {
  if (p.kwhMes !== null)
    return {
      valor: p.kwhMes,
      formato: (x) => num(x),
      unidad: 'kWh/mes',
      nota: `≈ ${pesos(p.pesosMes ?? 0)} al mes`,
    };
  if (p.kwPunta !== null)
    return {
      valor: -p.kwPunta,
      formato: (x) => num(x, 2),
      unidad: 'kW',
      nota: 'En la hora punta, de 6 a 10 p. m.',
    };
  return {
    valor: p.pesosMes ?? 0,
    formato: (x) => pesos(x),
    unidad: 'al mes',
    nota: 'Menos reactiva en exceso en tu recibo',
  };
}

function parteTexto(p: PasoPlan): string | null {
  if (p.parte === null) return null;
  return p.kwhMes !== null ? `${pct(p.parte)} de tu ahorro` : `${pct(p.parte)} menos en hora punta`;
}

/** Tarjeta de un paso del plan, con la señal que lo justifica («Por qué»). */
export function PasoCard({ p }: { p: PasoPlan }) {
  const c = cifraPaso(p);
  const parte = parteTexto(p);
  return (
    <Card className={s.paso} aria-label={`Paso ${p.orden}: ${p.titulo}`}>
      <div className={s.cabeza}>
        <span className={cx(s.num, p.tipo === 'producto' && s.numOscuro)}>{p.orden}</span>
        <Chip tono={p.tipo === 'accion' ? 'positivo' : 'oscuro'}>
          {p.tipo === 'accion' ? 'Sin compra' : 'Producto sugerido'}
        </Chip>
      </div>
      <h2 className={s.titulo}>{p.titulo}</h2>
      <div className={s.cifra}>
        <Cifra valor={c.valor} formato={c.formato} unidad={c.unidad} color="var(--green)" />
        <span className="muted">{c.nota}</span>
      </div>
      {parte && (
        <div className={s.parte}>
          <Ticks valor={(p.parte ?? 0) * 100} color="var(--green)" label={parte} />
          <span className="strong">{parte}</span>
        </div>
      )}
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
        <span className={p.tipo === 'accion' ? s.tagAccion : s.tagProducto}>
          {p.tipo === 'accion' ? 'Sin compra' : 'Producto sugerido'}
        </span>
        <span className="strong">{p.titulo}</span>
      </div>
      <span className={s.filaValor}>
        {c.formato(c.valor)}
        {c.unidad === 'kWh/mes' ? ' kWh' : c.unidad === 'kW' ? ' kW' : ''}
      </span>
    </li>
  );
}
