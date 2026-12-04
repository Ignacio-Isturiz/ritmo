import { NotaTermometro } from '../../charts/NotaTermometro';
import { BANDAS } from '../../domain/catalogo';
import { num, pct } from '../../domain/formato';
import { banda as bandaDe, iceEnergia } from '../../domain/ice';
import type { Banda, ClaveSub, Subindices } from '../../domain/types';
import { Chip, Cifra, cx, IconTile, Ticks, type TonoChip } from '../../ui';
import s from './ice.module.css';
import { colorSub, notaConMejoras, puntosParte, valorSub, type TextoSub } from './textos';

const TONO_BANDA: Record<Banda, TonoChip> = { bueno: 'positivo', medio: 'atencion', atencion: 'alto' };
export const tonoBanda = (b: Banda): TonoChip => TONO_BANDA[b];

/** «Tu nota ICE · 46 /100 · Ritmo medio» con el termómetro de marcas. */
export function NotaResumen({
  ice,
  banda,
  similares,
  etiqueta = 'Tu nota ICE',
  termometro = true,
  meta,
  termometroMovil,
  pagina,
}: {
  ice: number;
  banda: Banda;
  similares: number;
  etiqueta?: string;
  termometro?: boolean;
  /** Nota proyectada con las mejoras elegidas (se dibuja en el termómetro). */
  meta?: number;
  /** Muestra el termómetro también en celular. */
  termometroMovil?: boolean;
  /** Pantalla «Mi nota»: cuadro 3D junto a la etiqueta y el chip al lado de la cifra. */
  pagina?: boolean;
}) {
  return (
    <div className={s.nota}>
      <span className={cx('muted', pagina && s.notaEtiqueta)}>
        {pagina && <IconTile name="nota" />}
        <span className="solo-pc">{etiqueta}</span>
        <span className="solo-movil">Tu nota</span>
      </span>
      <div className={cx(pagina && s.notaCifra)}>
        <Cifra valor={ice} formato={(x) => num(x)} unidad="/100" grandeEnMovil />
        <span className="solo-pc">
          <Chip tono={tonoBanda(banda)}>{BANDAS[banda].chip}</Chip>
        </span>
      </div>
      {termometro && (
        <div className={cx(s.notaTermo, !termometroMovil && 'solo-pc')}>
          <NotaTermometro valor={Math.round(ice)} referencia={similares} meta={meta} />
        </div>
      )}
    </div>
  );
}

const etiquetaSub = (x: TextoSub) =>
  x.valor === null ? `${x.nombre}: no evaluable` : `${x.nombre}: ${valorSub(x.valor)} de 100`;

/** Lista compacta: nombre, cifra, 20 marcas y una frase. */
export function SubindicesCompactos({ subs }: { subs: TextoSub[] }) {
  return (
    <ul className={s.lista}>
      {subs.map((x) => (
        <li key={x.clave}>
          <div className={s.filaTop}>
            <span>{x.nombre}</span>
            <span className={s.valor} style={{ color: colorSub(x.valor) }}>
              {valorSub(x.valor)}
            </span>
          </div>
          <Ticks valor={x.valor ?? 0} color={colorSub(x.valor)} label={etiquetaSub(x)} />
          <span className="muted">{x.corto}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Partes de Mi nota como plan de mejora: cada parte muestra su valor, cuánto pesa, qué la explica y
 * cuántos puntos sumaría llevarla a 60. El cliente marca las que quiere mejorar y ve su nota proyectada.
 */
export function PartesNota({
  subs,
  sub,
  ice,
  elegidas,
  onCambiar,
}: {
  subs: TextoSub[];
  sub: Partial<Subindices>;
  ice: number;
  elegidas: ClaveSub[];
  onCambiar: (claves: ClaveSub[]) => void;
}) {
  const meta = notaConMejoras(sub, elegidas);
  const subida = Math.round(meta - iceEnergia(sub));
  const alternar = (k: ClaveSub) =>
    onCambiar(elegidas.includes(k) ? elegidas.filter((x) => x !== k) : [...elegidas, k]);
  return (
    <>
      <ul className={s.partes}>
        {subs.map((x) => {
          const puntos = puntosParte(sub, x.clave);
          const elegida = elegidas.includes(x.clave);
          return (
            <li key={x.clave} className={cx(s.parte, elegida && s.parteElegida)}>
              <div className={s.parteCab}>
                <span className={s.parteNombre}>
                  <strong>{x.nombre}</strong>
                  <span className={s.peso}>pesa {pct(x.peso)}</span>
                </span>
                <span className={s.parteValor}>
                  <Ticks valor={x.valor ?? 0} total={20} color={colorSub(x.valor)} label={etiquetaSub(x)} />
                  <span className={s.valor} style={{ color: colorSub(x.valor) }}>
                    {valorSub(x.valor)}
                  </span>
                </span>
                {puntos > 0 ? (
                  <button
                    type="button"
                    className={s.mejorar}
                    aria-pressed={elegida}
                    onClick={() => alternar(x.clave)}
                  >
                    <span>{elegida ? '✓ Mejorar a 60' : 'Mejorar a 60'}</span>
                    <b>+{num(puntos, 0)}</b>
                  </button>
                ) : (
                  <span className={s.yaBien}>{x.valor === null ? 'No evaluable' : 'Ya está bien'}</span>
                )}
              </div>
              <p className={s.parteTexto}>
                {x.detalle} <span className="muted">Para subirla: {x.subir}</span>
              </p>
            </li>
          );
        })}
      </ul>
      <div className={s.proyeccion} aria-live="polite">
        {elegidas.length ? (
          <>
            <span>Si mejoras lo que marcaste, tu nota pasaría de</span>
            <strong>
              {num(ice)} → {num(meta)}
            </strong>
            <Chip tono={tonoBanda(bandaDe(meta))}>{BANDAS[bandaDe(meta)].chip}</Chip>
            <span className="muted">+{subida} puntos</span>
          </>
        ) : (
          <span>Marca una o más partes para ver hasta dónde puede subir tu nota.</span>
        )}
      </div>
    </>
  );
}
