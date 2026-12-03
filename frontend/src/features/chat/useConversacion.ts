/**
 * Estado de la conversación. Primero pregunta al chat con IA; si no está disponible (sin clave o sin
 * servidor), responde el motor básico de reglas y lo dice.
 */
import { useEffect, useRef, useState } from 'react';
import { responder } from './responder';
import {
  aplicar,
  armarHistorial,
  ChatNoDisponible,
  preguntarServidor,
  RESPUESTA_VACIA,
  resumenParaHistorial,
  type MensajeHistorial,
  type RespuestaIA,
} from './servidor';
import type { ContextoChat, Respuesta } from './tipos';

export type Mensaje =
  | { de: 'usuario'; texto: string }
  | { de: 'ritmo'; r: Respuesta; aviso?: string }
  | { de: 'ia'; r: RespuestaIA };

const textoBasico = (r: Respuesta) => r.partes.map((p) => (typeof p === 'string' ? p : p.cifra)).join('');

/** Solo los intercambios que tuvieron respuesta. */
function historialDe(mensajes: Mensaje[]): MensajeHistorial[] {
  const salida: MensajeHistorial[] = [];
  let pregunta = '';
  for (const m of mensajes) {
    if (m.de === 'usuario') {
      pregunta = m.texto;
      continue;
    }
    const texto = m.de === 'ia' ? resumenParaHistorial(m.r) : textoBasico(m.r);
    if (texto) salida.push({ rol: 'usuario', texto: pregunta }, { rol: 'ritmo', texto });
  }
  return salida;
}

export function useConversacion(ctx: ContextoChat) {
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [ocupado, setOcupado] = useState(false);
  const control = useRef<AbortController | null>(null);

  useEffect(() => () => control.current?.abort(), []);

  const cambiarUltimo = (f: (m: Mensaje) => Mensaje) =>
    setMensajes((todos) => [...todos.slice(0, -1), f(todos.at(-1)!)]);

  /** `contexto` (por ejemplo, la pantalla actual) va solo a la IA; en la conversación se ve la pregunta tal cual. */
  const preguntar = async (q: string, contexto?: string) => {
    const p = q.trim().slice(0, 4000);
    if (!p || control.current) return;
    const propio = new AbortController();
    control.current = propio;
    setOcupado(true);
    const historial = armarHistorial(historialDe(mensajes), contexto ? `${contexto} ${p}` : p);
    setMensajes((m) => [...m, { de: 'usuario', texto: p }, { de: 'ia', r: RESPUESTA_VACIA }]);
    try {
      await preguntarServidor(
        { rol: ctx.rol, hogar: ctx.rol === 'cliente' ? ctx.hogar.id : undefined, mensajes: historial },
        (e) => cambiarUltimo((m) => (m.de === 'ia' ? { de: 'ia', r: aplicar(m.r, e) } : m)),
        propio.signal,
      );
    } catch (e) {
      if (e instanceof ChatNoDisponible) {
        cambiarUltimo(() => ({ de: 'ritmo', r: responder(p, ctx), aviso: e.message }));
      } else {
        const mensaje = propio.signal.aborted ? 'Respuesta detenida.' : 'Algo falló al leer la respuesta.';
        cambiarUltimo((m) =>
          m.de === 'ia' ? { de: 'ia', r: aplicar(m.r, { evento: 'error', mensaje }) } : m,
        );
      }
    } finally {
      control.current = null;
      setOcupado(false);
    }
  };

  return { mensajes, ocupado, preguntar, detener: () => control.current?.abort() };
}
