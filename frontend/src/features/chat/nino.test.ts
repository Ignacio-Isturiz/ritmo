import { describe, expect, it } from 'vitest';
import type { HogarCliente } from '../../domain/types';
import { cargarFuente } from '../../services/datos';
import { INTENCIONES_CLIENTE, INTENCIONES_EPM, normalizar } from './intents';

const { hogares, sistema } = await cargarFuente();
const cual = (lista: { id: string; patrones: RegExp[] }[], pregunta: string) =>
  lista.find((i) => i.patrones.some((p) => p.test(normalizar(pregunta))))?.id;

describe('chat: El Niño y NILM', () => {
  it('reconoce las preguntas sugeridas', () => {
    expect(cual(INTENCIONES_EPM, '¿Cómo ayudamos ante El Niño?')).toBe('nino');
    expect(cual(INTENCIONES_EPM, '¿En qué se va la energía?')).toBe('usos');
    expect(cual(INTENCIONES_CLIENTE, '¿Cómo me afecta El Niño?')).toBe('nino');
    expect(cual(INTENCIONES_CLIENTE, '¿En qué se va mi energía?')).toBe('usos');
  });

  it('responde con el plan del notebook y sin datos de riesgo al cliente', () => {
    const epm = INTENCIONES_EPM.find((i) => i.id === 'nino')!.responder({ hogares, sistema }, '');
    expect(JSON.stringify(epm)).toContain('9 a 4');
    const hogar = hogares.find((h) => h.id === 'H19') as unknown as HogarCliente;
    for (const id of ['nino', 'usos']) {
      const r = INTENCIONES_CLIENTE.find((i) => i.id === id)!.responder(
        { hogar, periodo: sistema.periodo },
        '',
      );
      expect(JSON.stringify(r)).not.toMatch(/mora|apuros|riesgo/i);
      expect(JSON.stringify(r)).toMatch(/estima/i);
    }
  });
});
