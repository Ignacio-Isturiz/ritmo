/**
 * «Pregúntale a Ritmo» flotante: está en todas las pantallas, sabe en cuál estás, hace el recorrido,
 * explica tarjetas («¿Qué es esto?») y lleva a la vista donde está la respuesta.
 */
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { useRol } from '../../app/RoleProvider';
import type { HogarCliente, HogarDatos } from '../../domain/types';
import { epmService } from '../../services/epmService';
import { useServicio } from '../../services/useServicio';
import { cx, prefiereMenosMovimiento } from '../../ui';
import { Simbolo } from '../../ui/Logo';
import { Burbuja } from '../chat/Burbuja';
import { RespuestaViva } from '../chat/RespuestaViva';
import type { Accion, ContextoChat } from '../chat/tipos';
import { useConversacion, type Mensaje } from '../chat/useConversacion';
import { documentoFichas, exportarPrioridades, exportarTablaIce } from '../reportes/acciones';
import { paginasInformeCliente } from '../reportes/InformeCliente';
import { useImprimir } from '../reportes/imprimir';
import { useGuia } from './GuiaProvider';
import { buscarVista, sugerirVista } from './vistas';
import chat from '../chat/chat.module.css';
import s from './guia.module.css';

type Descargar = (a: Extract<Accion, { tipo: 'descargar' }>) => void;

function descargasEpm(hogares: HogarDatos[], imprimir: (t: string, n: ReactNode) => void): Descargar {
  return (a) => {
    if (a.recurso === 'tabla-ice') void exportarTablaIce(hogares);
    else if (a.recurso === 'prioridades') void exportarPrioridades(hogares);
    else if (a.recurso === 'ficha' && a.hogar) {
      const h = hogares.find((x) => x.id === a.hogar);
      if (h) imprimir(`Ficha RITMO ${h.id}`, documentoFichas([h]));
    }
  };
}

function descargasCliente(h: HogarCliente, imprimir: (t: string, n: ReactNode) => void): Descargar {
  return (a) => {
    if (a.recurso === 'informe-cliente')
      imprimir(
        `Informe RITMO hogar ${h.id}`,
        paginasInformeCliente(h).map((p) => <div key={p.titulo}>{p.nodo}</div>),
      );
  };
}

/** Datos para el motor básico (sin IA) y las descargas. */
function useContextoChat(): { ctx: ContextoChat; descargar: Descargar; zona: ReactNode } | null {
  const { rol, cliente } = useRol();
  const { imprimir, zona } = useImprimir();
  const r = useServicio<ContextoChat>(async () => {
    if (rol === 'cliente' && cliente) {
      const [hogar, c] = await Promise.all([cliente.hogar(), cliente.contexto()]);
      return { rol: 'cliente', hogar, periodo: c.periodo };
    }
    const [hogares, sistema] = await Promise.all([epmService.hogares(), epmService.sistema()]);
    return { rol: 'epm', hogares, sistema };
  }, [rol, cliente]);
  if (r.estado !== 'listo') return null;
  const ctx = r.datos;
  const descargar =
    ctx.rol === 'epm' ? descargasEpm(ctx.hogares, imprimir) : descargasCliente(ctx.hogar, imprimir);
  return { ctx, descargar, zona };
}

/** Si la IA no ofreció «Llévame allá», lo propone la app según la pregunta. */
function LlevarRespaldo({ preguntas }: { preguntas: string[] }) {
  const guia = useGuia()!;
  const { rol } = useRol();
  const { pathname } = useLocation();
  // La pregunta más reciente manda; si no dice nada («llévame allá»), se mira la conversación anterior.
  const [sug] = useState(() => preguntas.map((q) => sugerirVista(rol, q, pathname)).find(Boolean) ?? null);
  if (!sug) return null;
  const v = buscarVista(rol, sug.vista)!;
  return (
    <div className={s.respaldo}>
      <button type="button" className={chat.accion} onClick={() => guia.llevar(sug.vista, sug.hogar)}>
        Llévame allá: {sug.hogar ? `ficha de ${sug.hogar}` : v.titulo} ›
      </button>
    </div>
  );
}

function Linea({
  m,
  preguntas,
  imprimir,
  onAccion,
  onSugerencia,
}: {
  m: Mensaje;
  /** Preguntas anteriores a este mensaje, de la más reciente a la más antigua. */
  preguntas: string[];
  imprimir: (titulo: string, nodo: ReactNode) => void;
  onAccion: (a: Accion) => void;
  onSugerencia: (t: string) => void;
}) {
  if (m.de === 'usuario') return <p className={s.usuario}>{m.texto}</p>;
  if (m.de === 'ia') {
    const conVista = m.r.partes.some((p) => p.tipo === 'vista');
    return (
      <>
        <RespuestaViva r={m.r} imprimir={imprimir} />
        {m.r.listo && !m.r.error && !conVista && <LlevarRespaldo preguntas={preguntas} />}
      </>
    );
  }
  return <Burbuja r={m.r} aviso={m.aviso} onAccion={onAccion} onSugerencia={onSugerencia} panel />;
}

function Conversacion({ ctx, descargar }: { ctx: ContextoChat; descargar: Descargar }) {
  const guia = useGuia()!;
  const { pantalla } = guia;
  const { mensajes, ocupado, preguntar, detener } = useConversacion(ctx);
  const { imprimir, zona } = useImprimir();
  const [texto, setTexto] = useState('');
  const lista = useRef<HTMLDivElement>(null);
  const entrada = useRef<HTMLInputElement>(null);

  const enviar = (q: string) => {
    if (ocupado || !q.trim()) return;
    setTexto('');
    void preguntar(q, guia.contexto);
  };

  // Preguntas que llegan desde fuera (un botón «Pregúntale a Ritmo» o un enlace con ?q=).
  useEffect(() => {
    if (!guia.pendiente || ocupado) return;
    const q = guia.pendiente;
    guia.consumirPendiente();
    window.setTimeout(() => void preguntar(q, guia.contexto), 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guia.pendiente, ocupado]);

  useEffect(() => {
    if (guia.abierto) entrada.current?.focus({ preventScroll: true });
  }, [guia.abierto]);

  useEffect(() => {
    const el = lista.current;
    if (!el) return;
    el.scrollTo?.({ top: el.scrollHeight, behavior: prefiereMenosMovimiento() ? 'auto' : 'smooth' });
  }, [mensajes, ocupado]);

  const onAccion = (a: Accion) => (a.tipo === 'ir' ? guia.ir(a.to, a.estado) : descargar(a));
  const hayRecorrido = pantalla.pasos.length > 0;

  return (
    <>
      <div ref={lista} className={s.cuerpo} role="log" aria-live="polite" aria-label="Conversación">
        <div className={s.aqui}>
          <span className={s.kicker}>Aquí: {pantalla.nombre}</span>
          <p>{pantalla.aqui}</p>
          <div className={s.herramientas}>
            {hayRecorrido && (
              <button type="button" className={s.btnPrimario} onClick={guia.iniciarRecorrido}>
                Hazme un recorrido
              </button>
            )}
            <button
              type="button"
              className={cx(s.btnSecundario, guia.queEs && s.btnActivo)}
              aria-pressed={guia.queEs}
              onClick={guia.alternarQueEs}
            >
              ¿Qué es esto?
            </button>
          </div>
          {guia.queEs && (
            <p className={s.pista}>Toca cualquier tarjeta de la pantalla y te explico qué muestra.</p>
          )}
        </div>
        {mensajes.length === 0 && (
          <div className={s.sugerencias} role="group" aria-label="Preguntas sugeridas">
            {pantalla.preguntas.map((q) => (
              <button key={q} type="button" className={s.sugerencia} onClick={() => enviar(q)}>
                {q}
              </button>
            ))}
          </div>
        )}
        {mensajes.map((m, i) => {
          const preguntas = mensajes
            .slice(0, i)
            .flatMap((x) => (x.de === 'usuario' ? [x.texto] : []))
            .reverse();
          return (
            <Linea
              key={i}
              m={m}
              preguntas={preguntas}
              imprimir={imprimir}
              onAccion={onAccion}
              onSugerencia={enviar}
            />
          );
        })}
      </div>
      <form
        className={s.entrada}
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          enviar(texto);
        }}
      >
        <label htmlFor="pregunta-ritmo" className="sr-only">
          Escribe tu pregunta
        </label>
        <input
          ref={entrada}
          id="pregunta-ritmo"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Pregúntame lo que quieras…"
          autoComplete="off"
        />
        {ocupado ? (
          <button type="button" className={s.enviar} onClick={detener}>
            Detener
          </button>
        ) : (
          <button type="submit" className={s.enviar} disabled={!texto.trim()} aria-label="Enviar">
            ➤
          </button>
        )}
      </form>
      {zona}
    </>
  );
}

/** Lo que el globo nunca debe tapar: cifras y controles de la pantalla. */
const PROTEGIDO = [
  '[class*="cifra"]',
  'button',
  'a[href]',
  'input',
  'select',
  'textarea',
  '[role="tab"]',
  '[role="combobox"]',
  '[role="slider"]',
].join(', ');

interface Lugar {
  right: number;
  bottom: number;
  /** Justo encima del botón del chat (con su pico apuntándolo). */
  anclado: boolean;
}

interface Caja {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

function solape(a: Caja, b: Caja): number {
  const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return x > 0 && y > 0 ? x * y : 0;
}

function medida(nombre: string, porDefecto: number): number {
  return parseFloat(getComputedStyle(document.documentElement).getPropertyValue(nombre)) || porDefecto;
}

/**
 * Busca dónde poner el globo: primero justo encima del botón del chat; si ahí tapa una cifra o un
 * control, sube por el borde derecho o se corre a la izquierda del botón hasta encontrar un hueco.
 * Si no hay ninguno libre, elige el lugar que menos tape.
 */
function calcularLugar(globo: HTMLElement): Lugar {
  const w = globo.offsetWidth;
  const h = globo.offsetHeight;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  // Se mide el botón real (en celular está sobre la barra inferior).
  const boton = document.querySelector('[data-chat-fab]')?.getBoundingClientRect();
  const inset = boton ? vw - boton.right : medida('--fab-inset', 28);
  const piso = boton ? vh - boton.bottom : inset;
  const fab = boton?.width ?? medida('--fab', 56);
  const base = piso + fab + 12;
  const protegidas: Caja[] = [];
  for (const el of document.getElementById('contenido')?.querySelectorAll(PROTEGIDO) ?? []) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) protegidas.push(r);
  }
  const candidatos: Omit<Lugar, 'anclado'>[] = [];
  for (let b = base; b + h <= vh - 12; b += 8) candidatos.push({ right: inset, bottom: b });
  for (let b = piso; b + h <= vh - 12; b += 8) candidatos.push({ right: inset + fab + 12, bottom: b });
  if (!candidatos.length) candidatos.push({ right: inset, bottom: base });
  let mejor = candidatos[0];
  let menor = Infinity;
  for (const c of candidatos) {
    const caja = {
      left: vw - c.right - w,
      right: vw - c.right,
      top: vh - c.bottom - h,
      bottom: vh - c.bottom,
    };
    const tapa = protegidas.reduce((a, p) => a + solape(caja, p), 0);
    if (tapa < menor) {
      menor = tapa;
      mejor = c;
    }
    if (tapa === 0) break;
  }
  return { ...mejor, anclado: mejor.right === inset && mejor.bottom === base };
}

function GloboRecorrido() {
  const guia = useGuia()!;
  const ref = useRef<HTMLDivElement>(null);
  const [lugar, setLugar] = useState<Lugar | null>(null);
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ubicar = () => setLugar(calcularLugar(el));
    ubicar();
    // La pantalla puede estar cargando datos: se vuelve a mirar cuando cambia de tamaño.
    const contenido = document.getElementById('contenido');
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(ubicar);
    if (contenido) {
      ro?.observe(contenido);
      for (const hijo of contenido.children) ro?.observe(hijo);
    }
    const tarde = window.setTimeout(ubicar, 900);
    window.addEventListener('resize', ubicar);
    return () => {
      ro?.disconnect();
      window.clearTimeout(tarde);
      window.removeEventListener('resize', ubicar);
    };
  }, [pathname]);

  return (
    <div
      ref={ref}
      className={cx(s.saludo, lugar?.anclado && s.saludoAnclado)}
      style={lugar ? { right: lugar.right, bottom: lugar.bottom } : { visibility: 'hidden' }}
      role="status"
    >
      <button
        type="button"
        className={s.cerrarSaludo}
        onClick={guia.descartarRecorrido}
        aria-label="No mostrar el recorrido de esta pantalla"
      >
        ✕
      </button>
      <p>
        ¿Te muestro <b>{guia.pantalla.nombre}</b> parte por parte?
      </p>
      <div className={s.herramientas}>
        <button type="button" className={s.btnPrimario} onClick={guia.iniciarRecorrido}>
          Hazme un recorrido
        </button>
        <button type="button" className={s.btnSecundarioClaro} onClick={guia.descartarRecorrido}>
          Ahora no
        </button>
      </div>
    </div>
  );
}

export function Asistente() {
  const guia = useGuia()!;
  const datos = useContextoChat();
  // El bot vuela junto a la explicación de lo resaltado y, 3 segundos después, vuelve a su esquina.
  const boton = useRef<HTMLButtonElement>(null);
  const [viaje, setViaje] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const foco = guia.foco;
    if (!foco) {
      setViaje(null);
      return;
    }
    let vuelta = 0;
    // Espera a que la tarjeta termine de desplazarse y la explicación tome su lugar.
    const ida = window.setTimeout(() => {
      const b = boton.current;
      if (!b) return;
      const r = (document.querySelector<HTMLElement>('[data-guia-globo]') ?? foco).getBoundingClientRect();
      const lado = b.offsetWidth;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      let x = r.right + 16;
      if (x + lado > vw - 8) x = r.left - lado - 16;
      if (x < 8) x = Math.min(Math.max(r.right - lado, 8), vw - lado - 8);
      const y = Math.min(Math.max(r.top - lado * 0.3, 8), vh - lado - 8);
      setViaje({ x: x - b.offsetLeft, y: y - b.offsetTop });
      vuelta = window.setTimeout(() => setViaje(null), 3700);
    }, 500);
    return () => {
      window.clearTimeout(ida);
      window.clearTimeout(vuelta);
    };
  }, [guia.foco]);

  useEffect(() => {
    if (!guia.abierto) return;
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && guia.cerrar();
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [guia]);

  return (
    <div data-guia-ui>
      {/* El panel queda montado aunque esté cerrado: la conversación no se pierde al cambiar de pantalla */}
      <section
        className={cx(s.panel, guia.abierto && s.panelAbierto)}
        aria-label="Pregúntale a Ritmo"
        hidden={!guia.abierto}
      >
        {/* Se cierra con el botón del chat (que pasa a ser una equis) o con Escape */}
        <header className={s.cabeza}>
          <span className={s.logoTile} aria-hidden="true">
            <Simbolo size={28} />
          </span>
          <div className={s.cabezaTexto}>
            <strong>Pregúntale a Ritmo</strong>
            <span>Te explico la pantalla y te llevo a lo que buscas</span>
          </div>
        </header>
        {datos ? (
          <Conversacion ctx={datos.ctx} descargar={datos.descargar} />
        ) : (
          <p className={s.cargando} role="status">
            Leyendo el ritmo…
          </p>
        )}
        {datos?.zona}
      </section>

      {/* Globo de recorrido: la primera vez en cada pantalla, hasta que se haga o se descarte */}
      {guia.recorridoPendiente && !guia.abierto && <GloboRecorrido />}

      <button
        type="button"
        ref={boton}
        data-chat-fab
        className={cx(s.burbuja, guia.abierto && !viaje && s.burbujaAbierta, viaje && s.viajando)}
        style={viaje ? { transform: `translate(${viaje.x}px, ${viaje.y}px)` } : undefined}
        onClick={() => (guia.abierto ? guia.cerrar() : guia.abrir())}
        aria-expanded={guia.abierto}
        aria-label={guia.abierto ? 'Cerrar el asistente' : 'Abrir Pregúntale a Ritmo'}
      >
        {guia.abierto && !viaje ? <span className={s.equis}>×</span> : <Simbolo size={34} />}
      </button>
    </div>
  );
}
