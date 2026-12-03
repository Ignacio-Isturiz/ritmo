/** Cliente del chat con IA: `POST /api/v1/chat` responde en vivo con Server-Sent Events. */
import type { DatosGrafica } from '../../charts/GraficaDatos';

export interface TablaDatos {
  columnas: string[];
  filas: Celda[][];
  recortado?: boolean;
}
export type Celda = string | number | boolean | null;

export type BloqueGrafica = DatosGrafica & { tipo: 'grafica'; fuente: string };

export interface BloqueIlustracion {
  tipo: 'ilustracion';
  nombre: string;
  pie: string;
  hogar: string | null;
}

export interface SeccionInforme {
  titulo: string;
  texto: string;
  tabla: TablaDatos | null;
  grafica: Pick<DatosGrafica, 'grafica' | 'x' | 'y' | 'unidad'> | null;
}

export interface BloqueInforme {
  tipo: 'informe';
  titulo: string;
  formatos: ('pdf' | 'xlsx')[];
  secciones: SeccionInforme[];
}

/** Botón «Llévame allá»: abre una pantalla de la app y resalta la tarjeta (ver `guia/vistas.ts`). */
export interface BloqueVista {
  tipo: 'vista';
  vista: string;
  hogar: string | null;
  motivo: string;
}

export type Bloque =
  BloqueGrafica | BloqueIlustracion | BloqueInforme | BloqueVista | { tipo: 'fuente'; texto: string };

export type Evento =
  | { evento: 'texto'; delta: string }
  | { evento: 'herramienta'; nombre: string }
  | { evento: 'bloque'; bloque: Bloque }
  | { evento: 'error'; mensaje: string }
  | { evento: 'fin' };

export interface RespuestaIA {
  /** Texto y bloques en el orden en que llegaron. */
  partes: ({ tipo: 'texto'; texto: string } | Exclude<Bloque, { tipo: 'fuente' }>)[];
  fuentes: string[];
  haciendo: string | null;
  error: string | null;
  listo: boolean;
}

export const RESPUESTA_VACIA: RespuestaIA = {
  partes: [],
  fuentes: [],
  haciendo: null,
  error: null,
  listo: false,
};

const HACIENDO: Record<string, string> = {
  consultar_datos: 'Consultando los datos',
  mostrar_grafica: 'Dibujando la gráfica',
  mostrar_ilustracion: 'Preparando la ilustración',
  crear_informe: 'Armando el informe',
  riesgo_mora: 'Calculando con el modelo de mora',
  simular_nino: 'Simulando El Niño',
  simular_mi_plan: 'Simulando tu plan',
  leer_documento: 'Leyendo el análisis',
  llevar_a_vista: 'Buscando la pantalla',
};

function conTexto(r: RespuestaIA, delta: string): RespuestaIA {
  const ultima = r.partes.at(-1);
  const partes =
    ultima?.tipo === 'texto'
      ? [...r.partes.slice(0, -1), { tipo: 'texto' as const, texto: ultima.texto + delta }]
      : [...r.partes, { tipo: 'texto' as const, texto: delta }];
  return { ...r, partes, haciendo: null };
}

function conBloque(r: RespuestaIA, b: Bloque): RespuestaIA {
  if (b.tipo !== 'fuente') return { ...r, partes: [...r.partes, b] };
  return r.fuentes.includes(b.texto) ? r : { ...r, fuentes: [...r.fuentes, b.texto] };
}

/** Aplica un evento a la respuesta en curso (función pura). */
export function aplicar(r: RespuestaIA, e: Evento): RespuestaIA {
  switch (e.evento) {
    case 'texto':
      return conTexto(r, e.delta);
    case 'bloque':
      return conBloque(r, e.bloque);
    case 'herramienta':
      return { ...r, haciendo: HACIENDO[e.nombre] ?? 'Trabajando' };
    case 'error':
      return { ...r, error: e.mensaje, haciendo: null, listo: true };
    case 'fin':
      return { ...r, haciendo: null, listo: true };
  }
}

export interface MensajeHistorial {
  rol: 'usuario' | 'ritmo';
  texto: string;
}

/** Lo que Ritmo «dijo», en texto, para que la siguiente pregunta tenga contexto. */
export function resumenParaHistorial(r: RespuestaIA): string {
  return r.partes
    .map((p) => {
      if (p.tipo === 'texto') return p.texto;
      if (p.tipo === 'grafica') return `(Mostré la gráfica «${p.titulo}».)`;
      if (p.tipo === 'informe') return `(Creé el informe «${p.titulo}».)`;
      if (p.tipo === 'vista') return `(Ofrecí llevarte a la pantalla ${p.vista}.)`;
      return `(Mostré una ilustración: ${p.pie})`;
    })
    .join('\n')
    .trim();
}

const MAX_MENSAJES = 21;

/** Últimos intercambios completos más la pregunta nueva, dentro de los límites del servidor. */
export function armarHistorial(previos: MensajeHistorial[], pregunta: string): MensajeHistorial[] {
  const todos = [...previos, { rol: 'usuario' as const, texto: pregunta }].slice(-MAX_MENSAJES);
  while (todos[0].rol !== 'usuario') todos.shift();
  return todos.map((m) => ({ rol: m.rol, texto: m.texto.slice(0, 20_000) }));
}

/** El chat con IA no se puede usar (sin clave, sin servidor o sin datos). */
export class ChatNoDisponible extends Error {}

export function leerEventos(texto: string): { eventos: Evento[]; resto: string } {
  const trozos = texto.split('\n\n');
  const resto = trozos.pop() ?? '';
  const eventos = trozos
    .filter((t) => t.startsWith('data: '))
    .map((t) => JSON.parse(t.slice('data: '.length)) as Evento);
  return { eventos, resto };
}

async function abrir(cuerpo: unknown, signal: AbortSignal) {
  let r: Response;
  try {
    r = await fetch('/api/v1/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo),
      signal,
    });
  } catch (e) {
    if (signal.aborted) throw e;
    throw new ChatNoDisponible('No hay conexión con el servidor del chat.');
  }
  if (r.ok && r.body) return r.body.getReader();
  const detalle = (await r.json().catch(() => null)) as { error?: { message?: string } } | null;
  throw new ChatNoDisponible(detalle?.error?.message ?? 'El servidor del chat no está disponible.');
}

export async function preguntarServidor(
  cuerpo: { rol: 'epm' | 'cliente'; hogar?: string; mensajes: MensajeHistorial[] },
  alRecibir: (e: Evento) => void,
  signal: AbortSignal,
) {
  const lector = await abrir(cuerpo, signal);
  const utf8 = new TextDecoder();
  let pendiente = '';
  let cerrado = false;
  for (;;) {
    const { done, value } = await lector.read();
    if (done) break;
    const { eventos, resto } = leerEventos(pendiente + utf8.decode(value, { stream: true }));
    pendiente = resto;
    for (const e of eventos) {
      cerrado ||= e.evento === 'fin' || e.evento === 'error';
      alRecibir(e);
    }
  }
  if (!cerrado) alRecibir({ evento: 'error', mensaje: 'La respuesta se cortó antes de terminar.' });
}
