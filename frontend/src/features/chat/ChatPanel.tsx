import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { RhythmLines } from '../../charts/RhythmLines';
import { Ticks, prefiereMenosMovimiento } from '../../ui';
import { Simbolo } from '../../ui/Logo';
import { responder } from './responder';
import s from './chat.module.css';
import type { Accion, ContextoChat, Respuesta } from './tipos';

type Mensaje = { de: 'usuario'; texto: string } | { de: 'ritmo'; r: Respuesta };

interface Props {
  ctx: ContextoChat;
  saludo: string;
  promesas: string[];
  sugerencias: string[];
  perfilFirma: number[];
  /** Ejecuta descargas (Excel, PDF): las conoce cada página. */
  onDescargar: (a: Extract<Accion, { tipo: 'descargar' }>) => void;
  preguntaInicial?: string | null;
  bienvenida: ReactNode;
}

function Burbuja({
  r,
  onAccion,
  onSugerencia,
}: {
  r: Respuesta;
  onAccion: (a: Accion) => void;
  onSugerencia: (t: string) => void;
}) {
  return (
    <div className={s.bot}>
      <span className={s.avatar} aria-hidden="true">
        <Simbolo size={26} />
      </span>
      <div className={s.burbuja}>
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
        {r.sugerencias && r.sugerencias.length > 0 && (
          <div className={`${s.acciones} ${s.sugerenciasBot}`}>
            {r.sugerencias.map((t) => (
              <button key={t} type="button" className={s.sugerencia} onClick={() => onSugerencia(t)}>
                {t}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** «Pregúntale a Ritmo»: respuestas deterministas con cifra, fuente y botones. */
export function ChatPanel({
  ctx,
  saludo,
  promesas,
  sugerencias,
  perfilFirma,
  onDescargar,
  preguntaInicial,
  bienvenida,
}: Props) {
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [texto, setTexto] = useState('');
  const [escribiendo, setEscribiendo] = useState(false);
  const lista = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const inicial = useRef(false);

  const preguntar = (q: string) => {
    const p = q.trim();
    if (!p || escribiendo) return;
    setMensajes((m) => [...m, { de: 'usuario', texto: p }]);
    setTexto('');
    setEscribiendo(true);
    const r = responder(p, ctx);
    window.setTimeout(
      () => {
        setMensajes((m) => [...m, { de: 'ritmo', r }]);
        setEscribiendo(false);
      },
      prefiereMenosMovimiento() ? 0 : 650,
    );
  };

  useEffect(() => {
    if (preguntaInicial && !inicial.current) {
      inicial.current = true;
      preguntar(preguntaInicial);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preguntaInicial]);

  useEffect(() => {
    const el = lista.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: prefiereMenosMovimiento() ? 'auto' : 'smooth' });
  }, [mensajes, escribiendo]);

  const onAccion = (a: Accion) => {
    if (a.tipo === 'ir') navigate(a.to, a.estado ? { state: a.estado } : undefined);
    else onDescargar(a);
  };
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    preguntar(texto);
  };

  return (
    <section className={s.panel} aria-label="Pregúntale a Ritmo">
      <div className={s.fondoMovil} aria-hidden="true" />
      <RhythmLines perfil={perfilFirma} color="#FFFFFF" opacidad={0.4} alto={150} className={s.fondo} />
      <div className={s.cabeza}>
        <h2 className={s.saludo}>
          <span className={s.hola}>{saludo}</span>
          ¿En qué te <b>ayudo</b>?
        </h2>
        <ul className={s.promesas}>
          {promesas.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </div>

      <div ref={lista} className={s.mensajes} role="log" aria-live="polite" aria-label="Conversación">
        {mensajes.length === 0 && <p className={s.bienvenida}>{bienvenida}</p>}
        {mensajes.map((m, i) =>
          m.de === 'usuario' ? (
            <p key={i} className={s.usuario}>
              {m.texto}
            </p>
          ) : (
            <Burbuja key={i} r={m.r} onAccion={onAccion} onSugerencia={preguntar} />
          ),
        )}
        {escribiendo && (
          <div className={s.escribiendo} role="status" aria-label="Ritmo está escribiendo">
            <span />
            <span />
            <span />
          </div>
        )}
      </div>

      <div className={s.sugerencias} aria-label="Preguntas sugeridas" role="group">
        {sugerencias.map((t) => (
          <button key={t} type="button" className={s.sugerencia} onClick={() => preguntar(t)}>
            {t}
          </button>
        ))}
      </div>
      <form className={s.entrada} onSubmit={enviar}>
        <label htmlFor="pregunta" className="sr-only">
          Escribe tu pregunta
        </label>
        <input
          id="pregunta"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Escribe tu pregunta"
          autoComplete="off"
        />
        <button type="submit" className={s.enviar} disabled={!texto.trim()}>
          Enviar
        </button>
      </form>
    </section>
  );
}
