import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { RhythmLines } from '../../charts/RhythmLines';
import { Ticks, prefiereMenosMovimiento } from '../../ui';
import { Simbolo } from '../../ui/Logo';
import { useImprimir } from '../reportes/imprimir';
import { RespuestaViva } from './RespuestaViva';
import s from './chat.module.css';
import type { Accion, ContextoChat, Respuesta } from './tipos';
import { useConversacion, type Mensaje } from './useConversacion';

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
  aviso,
  onAccion,
  onSugerencia,
}: {
  r: Respuesta;
  aviso?: string;
  onAccion: (a: Accion) => void;
  onSugerencia: (t: string) => void;
}) {
  return (
    <div className={s.bot}>
      <span className={s.avatar} aria-hidden="true">
        <Simbolo size={26} />
      </span>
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

/** Un mensaje de la conversación, según quién y cómo respondió. */
function Linea({
  m,
  imprimir,
  onAccion,
  onSugerencia,
}: {
  m: Mensaje;
  imprimir: (titulo: string, nodo: ReactNode) => void;
  onAccion: (a: Accion) => void;
  onSugerencia: (t: string) => void;
}) {
  if (m.de === 'usuario') return <p className={s.usuario}>{m.texto}</p>;
  if (m.de === 'ia') return <RespuestaViva r={m.r} imprimir={imprimir} />;
  return <Burbuja r={m.r} aviso={m.aviso} onAccion={onAccion} onSugerencia={onSugerencia} />;
}

/** «Pregúntale a Ritmo»: chat con IA sobre los datos; sin ella, respuestas básicas por reglas. */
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
  const { mensajes, ocupado, preguntar, detener } = useConversacion(ctx);
  const [texto, setTexto] = useState('');
  const { imprimir, zona } = useImprimir();
  const lista = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const inicial = useRef(false);

  const enviarPregunta = (q: string) => {
    if (ocupado) return;
    setTexto('');
    void preguntar(q);
  };

  useEffect(() => {
    if (preguntaInicial && !inicial.current) {
      inicial.current = true;
      // Con un respiro: en desarrollo React monta dos veces y cancelaría la primera petición.
      window.setTimeout(() => enviarPregunta(preguntaInicial), 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preguntaInicial]);

  // Sigue la respuesta mientras llega, salvo que la persona haya subido a leer.
  useEffect(() => {
    const el = lista.current;
    if (!el) return;
    const cerca = el.scrollHeight - el.scrollTop - el.clientHeight < 240;
    const propia = mensajes.at(-2)?.de === 'usuario' && ocupado;
    if (cerca || propia)
      el.scrollTo?.({ top: el.scrollHeight, behavior: prefiereMenosMovimiento() ? 'auto' : 'smooth' });
  }, [mensajes, ocupado]);

  const onAccion = (a: Accion) => {
    if (a.tipo === 'ir') navigate(a.to, a.estado ? { state: a.estado } : undefined);
    else onDescargar(a);
  };
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    enviarPregunta(texto);
  };

  return (
    <section
      className={mensajes.length ? `${s.panel} ${s.compacto}` : s.panel}
      aria-label="Pregúntale a Ritmo"
    >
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
        {mensajes.map((m, i) => (
          <Linea key={i} m={m} imprimir={imprimir} onAccion={onAccion} onSugerencia={enviarPregunta} />
        ))}
      </div>

      <div className={s.sugerencias} aria-label="Preguntas sugeridas" role="group">
        {sugerencias.map((t) => (
          <button key={t} type="button" className={s.sugerencia} onClick={() => enviarPregunta(t)}>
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
        {ocupado ? (
          <button type="button" className={s.enviar} onClick={detener}>
            Detener
          </button>
        ) : (
          <button type="submit" className={s.enviar} disabled={!texto.trim()}>
            Enviar
          </button>
        )}
      </form>
      {zona}
    </section>
  );
}
