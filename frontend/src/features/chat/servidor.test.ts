import { afterEach, describe, expect, it, vi } from 'vitest';
import { marcas } from '../../charts/GraficaDatos';
import { hojasInforme, nombreArchivo } from './informe';
import {
  aplicar,
  armarHistorial,
  ChatNoDisponible,
  leerEventos,
  preguntarServidor,
  RESPUESTA_VACIA,
  type BloqueInforme,
  type Evento,
} from './servidor';

afterEach(() => vi.unstubAllGlobals());

const informe: BloqueInforme = {
  tipo: 'informe',
  titulo: 'Consumo: Niño 2026',
  formatos: ['pdf', 'xlsx'],
  secciones: [
    {
      titulo: 'Ranking [top] / mes',
      texto: 'a',
      grafica: null,
      tabla: { columnas: ['Hogar'], filas: [['H01']] },
    },
    { titulo: 'Ranking [top] / mes', texto: 'b', grafica: null, tabla: { columnas: ['Hogar'], filas: [] } },
    { titulo: 'Sin tabla', texto: 'c', grafica: null, tabla: null },
  ],
};

describe('eventos del servidor', () => {
  it('lee eventos completos y guarda el trozo a medias', () => {
    const r = leerEventos('data: {"evento":"fin"}\n\ndata: {"eve');
    expect(r.eventos).toEqual([{ evento: 'fin' }]);
    expect(r.resto).toBe('data: {"eve');
  });

  it('une el texto, separa los bloques y no repite fuentes', () => {
    const eventos: Evento[] = [
      { evento: 'texto', delta: 'Hola ' },
      { evento: 'texto', delta: 'EPM' },
      { evento: 'bloque', bloque: { tipo: 'fuente', texto: 'tabla ICE' } },
      { evento: 'bloque', bloque: { tipo: 'fuente', texto: 'tabla ICE' } },
      { evento: 'bloque', bloque: informe },
      { evento: 'fin' },
    ];
    const r = eventos.reduce(aplicar, RESPUESTA_VACIA);
    expect(r.partes.map((p) => p.tipo)).toEqual(['texto', 'informe']);
    expect(r.partes[0]).toMatchObject({ texto: 'Hola EPM' });
    expect(r.fuentes).toEqual(['tabla ICE']);
    expect(r.listo).toBe(true);
  });

  it('avisa si la respuesta se corta', async () => {
    const cuerpo = 'data: {"evento":"texto","delta":"a"}\n\n';
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(cuerpo)));
    const recibidos: Evento[] = [];
    await preguntarServidor(
      { rol: 'epm', mensajes: [] },
      (e) => recibidos.push(e),
      new AbortController().signal,
    );
    expect(recibidos.map((e) => e.evento)).toEqual(['texto', 'error']);
  });

  it('sin clave, lanza ChatNoDisponible con el motivo', async () => {
    const cuerpo = JSON.stringify({ error: { message: 'Falta la clave' } });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(cuerpo, { status: 503 })));
    const intento = preguntarServidor({ rol: 'epm', mensajes: [] }, () => {}, new AbortController().signal);
    await expect(intento).rejects.toThrow(ChatNoDisponible);
  });

  it('el historial empieza por el usuario y no supera el límite', () => {
    const previos = Array.from({ length: 40 }, (_, i) => ({
      rol: i % 2 ? ('ritmo' as const) : ('usuario' as const),
      texto: `m${i}`,
    }));
    const h = armarHistorial(previos, 'nueva');
    expect(h[0].rol).toBe('usuario');
    expect(h.length).toBeLessThanOrEqual(21);
    expect(h.at(-1)).toEqual({ rol: 'usuario', texto: 'nueva' });
  });
});

describe('descargas', () => {
  it('arma hojas de Excel con nombres válidos y sin repetir', () => {
    const nombres = hojasInforme(informe).map((h) => h.nombre);
    expect(nombres).toHaveLength(3);
    expect(new Set(nombres).size).toBe(3);
    for (const n of nombres) expect(n).toMatch(/^[^[\]:*?/\\]{1,31}$/);
  });

  it('el nombre del archivo no lleva tildes ni símbolos', () => {
    expect(nombreArchivo(informe.titulo, 'xlsx')).toBe('ritmo-consumo-nino-2026.xlsx');
  });

  it('las marcas del eje cubren los datos', () => {
    const t = marcas(0, 87);
    expect(t[0]).toBe(0);
    expect(t.at(-1)).toBeGreaterThanOrEqual(87);
  });
});
