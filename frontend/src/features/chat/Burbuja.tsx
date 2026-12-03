/** Respuesta del motor básico (sin IA): texto con cifras, tabla, acciones y sugerencias. */
import { Ticks } from '../../ui';
import { Simbolo } from '../../ui/Logo';
import s from './chat.module.css';
import type { Accion, Respuesta } from './tipos';

export function Burbuja({
  r,
  aviso,
  onAccion,
  onSugerencia,
  panel,
}: {
  r: Respuesta;
  aviso?: string;
  onAccion: (a: Accion) => void;
  onSugerencia: (t: string) => void;
  /** Panel «Pregúntale a Ritmo»: sin avatar, tarjeta translúcida y sugerencias fuera de la burbuja. */
  panel?: boolean;
}) {
  const sugerencias = r.sugerencias && r.sugerencias.length > 0 && (
    <div className={panel ? s.sugerenciasPanel : `${s.acciones} ${s.sugerenciasBot}`}>
      {r.sugerencias.map((t) => (
        <button key={t} type="button" className={s.sugerencia} onClick={() => onSugerencia(t)}>
          {t}
        </button>
      ))}
    </div>
  );
  return (
    <div className={panel ? s.botPanel : s.bot}>
      {!panel && (
        <span className={s.avatar} aria-hidden="true">
          <Simbolo size={26} />
        </span>
      )}
      <div className={s.burbuja}>
        {aviso && <span className={s.aviso}>Modo básico, sin IA. {aviso}</span>}
        <p>
          {r.partes.map((p, i) =>
            typeof p === 'string' ? (
              <span key={i}>{p}</span>
            ) : (
              <strong key={i} className={s.cifra}>
                {p.cifra}
              </strong>
            ),
          )}
        </p>
        {r.marcas != null && <Ticks valor={r.marcas} color="var(--lime)" />}
        {r.tabla && (
          <table className={s.tabla}>
            <tbody>
              {r.tabla.map((fila) => (
                <tr key={fila.join('|')}>
                  {fila.map((c, j) => (
                    <td key={j}>{c}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <span className={s.fuente}>Fuente: {r.fuente}</span>
        {r.acciones && r.acciones.length > 0 && (
          <div className={s.acciones}>
            {r.acciones.map((a) => (
              <button key={a.texto} type="button" className={s.accion} onClick={() => onAccion(a)}>
                {a.texto}
              </button>
            ))}
          </div>
        )}
        {!panel && sugerencias}
      </div>
      {panel && sugerencias}
    </div>
  );
}
