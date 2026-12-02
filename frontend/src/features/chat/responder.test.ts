import { describe, expect, it } from 'vitest';
import { num } from '../../domain/formato';
import { aCliente } from '../../services/clienteService';
import { cargarFuente } from '../../services/datos';
import { porcentajeEn, SUGERENCIAS_CLIENTE, SUGERENCIAS_EPM } from './intents';
import { responder } from './responder';
import type { ContextoChat, Respuesta } from './tipos';

const texto = (r: Respuesta) => r.partes.map((p) => (typeof p === 'string' ? p : p.cifra)).join('');

async function contextos() {
  const { hogares, sistema } = await cargarFuente();
  const h11 = aCliente(
    hogares.find((h) => h.id === 'H11')!,
    hogares,
  );
  const cliente: ContextoChat = { rol: 'cliente', hogar: h11, periodo: sistema.periodo };
  const epm: ContextoChat = { rol: 'epm', hogares, sistema };
  return { cliente, epm, hogares, h11 };
}

describe('chat determinista', () => {
  it('no adivina aparatos ni marcas', async () => {
    const { cliente } = await contextos();
    const r = responder('¿Qué marca de nevera tengo?', cliente);
    expect(r.intencion).toBe('regla:aparatos');
    expect(texto(r)).toContain('No puedo saber');
  });

  it('no usa ubicación ni barrios', async () => {
    const { epm } = await contextos();
    expect(responder('¿En qué barrio viven?', epm).intencion).toBe('regla:ubicacion');
  });

  it('el cliente solo habla de su hogar y nunca de mora', async () => {
    const { cliente } = await contextos();
    expect(responder('¿Cuánto consume H05?', cliente).intencion).toBe('regla:solo-tu-hogar');
    const mora = responder('¿Cuál es mi riesgo de mora?', cliente);
    expect(mora.intencion).toBe('regla:sin-mora');
    expect(texto(mora)).not.toMatch(/\d{1,3} ?%/);
  });

  it('si no sabe, lo dice y sugiere preguntas válidas', async () => {
    const { cliente, epm } = await contextos();
    const r = responder('¿Cuál es el sentido de la vida?', cliente);
    expect(r.sinRespuesta).toBe(true);
    expect(r.sugerencias!.every((s) => SUGERENCIAS_CLIENTE.includes(s))).toBe(true);
    expect(responder('cuéntame un chiste', epm).sugerencias!.every((s) => SUGERENCIAS_EPM.includes(s))).toBe(
      true,
    );
  });

  it('cada respuesta trae su fuente', async () => {
    const { cliente, epm } = await contextos();
    for (const q of SUGERENCIAS_CLIENTE) expect(responder(q, cliente).fuente.length).toBeGreaterThan(3);
    for (const q of SUGERENCIAS_EPM) expect(responder(q, epm).fuente.length).toBeGreaterThan(3);
  });

  it('las cifras salen de los datos: nota del cliente', async () => {
    const { cliente, h11 } = await contextos();
    const r = responder('¿Por qué bajó mi nota?', cliente);
    expect(r.intencion).toBe('nota');
    expect(texto(r)).toContain(`${Math.round(h11.ice)} de 100`);
  });

  it('ranking EPM de consumo: los 5 con más kWh, en orden', async () => {
    const { epm, hogares } = await contextos();
    const r = responder('Hogares que más consumen', epm);
    const top = [...hogares].sort((a, b) => b.kwhMes - a.kwhMes).slice(0, 5);
    expect(r.tabla!.map((f) => f[0])).toEqual(top.map((h) => h.id));
    expect(r.tabla![0][2]).toBe(`${num(top[0].kwhMes)} kWh`);
  });

  it('un código que no existe no inventa un hogar', async () => {
    const { epm } = await contextos();
    const r = responder('H99', epm);
    expect(r.sinRespuesta).toBe(true);
    expect(texto(r)).toContain('No encontramos');
  });

  it('entiende «la mitad» y porcentajes', () => {
    expect(porcentajeEn('si participa la mitad')).toBe(0.5);
    expect(porcentajeEn('con 30 %')).toBeCloseTo(0.3);
    expect(porcentajeEn('nada')).toBeNull();
  });
});
