import { StackBar } from '../../charts/Bars';
import { NotaTermometro } from '../../charts/NotaTermometro';
import { BANDAS, ORDEN_BANDAS, PESOS_ICE } from '../../domain/catalogo';
import { num, pct } from '../../domain/formato';
import type { Banda } from '../../domain/types';
import { Chip, Cifra, cx, Ticks, type TonoChip } from '../../ui';
import s from './ice.module.css';
import { colorSub, type TextoSub } from './textos';

export const tonoBanda = (b: Banda): TonoChip =>
  b === 'eficiente' || b === 'estable' ? 'positivo' : b === 'ajustar' ? 'atencion' : 'alto';

/** «Tu nota ICE · 43 /100 · Ritmo por ajustar» con el termómetro de marcas. */
export function NotaResumen({
  ice,
  banda,
  similares,
  etiqueta = 'Tu nota ICE',
  termometro = true,
}: {
  ice: number;
  banda: Banda;
  similares: number;
  etiqueta?: string;
  termometro?: boolean;
}) {
  return (
    <div className={s.nota}>
      <span className="muted">
        <span className="solo-pc">{etiqueta}</span>
        <span className="solo-movil">Tu nota</span>
      </span>
      <Cifra valor={ice} formato={(x) => num(x)} unidad="/100" />
      <span className="solo-pc">
        <Chip tono={tonoBanda(banda)}>{BANDAS[banda].chip}</Chip>
      </span>
      {termometro && (
        <div className={`${s.notaTermo} solo-pc`}>
          <NotaTermometro valor={ice} referencia={similares} />
        </div>
      )}
    </div>
  );
}

/** Lista compacta: nombre, cifra, 20 marcas y una frase. */
export function SubindicesCompactos({ subs }: { subs: TextoSub[] }) {
  return (
    <ul className={s.lista}>
      {subs.map((x) => (
        <li key={x.clave}>
          <div className={s.filaTop}>
            <span>{x.nombre}</span>
            <span className={s.valor} style={{ color: colorSub(x.valor) }}>
              {x.valor}
            </span>
          </div>
          <Ticks valor={x.valor} label={`${x.nombre}: ${x.valor} de 100`} />
          <span className="muted">{x.corto}</span>
        </li>
      ))}
    </ul>
  );
}

/** Filas de Mi nota: nombre y peso, marcas, cifra, explicación y cómo subirla. */
export function SubindicesFilas({ subs }: { subs: TextoSub[] }) {
  return (
    <ul className={s.filas}>
      {subs.map((x) => (
        <li key={x.clave} className={s.fila}>
          <div>
            <div className="strong">{x.nombre}</div>
            <div className="muted">Pesa {pct(x.peso)}</div>
          </div>
          <Ticks valor={x.valor} label={`${x.nombre}: ${x.valor} de 100`} />
          <span className={s.valor} style={{ color: colorSub(x.valor) }}>
            {x.valor}
          </span>
          <div>
            <div>{x.detalle}</div>
            <div className="muted">Para subirla: {x.subir}</div>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function BandasIce({ banda }: { banda: Banda }) {
  return (
    <ul className={s.bandas} aria-label="Rangos de la nota">
      {ORDEN_BANDAS.map((b) => (
        <li
          key={b}
          className={cx(b === banda && s.bandaActiva)}
          aria-current={b === banda ? 'true' : undefined}
        >
          <span>{BANDAS[b].rango}</span>
          <span>{BANDAS[b].nombre}</span>
        </li>
      ))}
    </ul>
  );
}

export function PesosIce() {
  return (
    <div className={s.pesos}>
      <span className="strong">Cuánto pesa cada parte</span>
      <StackBar
        partes={PESOS_ICE.map((p) => ({ valor: p.peso, color: p.color }))}
        descripcion={PESOS_ICE.map((p) => `${p.nombre} ${pct(p.peso)}`).join(', ')}
      />
      <div className={s.pesosEtiquetas} aria-hidden="true">
        {PESOS_ICE.map((p) => (
          <span key={p.clave} style={{ flexGrow: p.peso, flexBasis: 0 }}>
            {pct(p.peso)}
          </span>
        ))}
      </div>
    </div>
  );
}
