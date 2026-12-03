import { describe, expect, it } from 'vitest';
import { pantallaDe, PANTALLAS } from './pantallas';
import { sugerirVista, VISTAS_CLIENTE, VISTAS_EPM } from './vistas';

describe('guía de pantallas', () => {
  it('cada vista lleva a una tarjeta que la guía de su pantalla explica', () => {
    for (const [rol, vistas] of [
      ['epm', VISTAS_EPM],
      ['cliente', VISTAS_CLIENTE],
    ] as const) {
      for (const [id, v] of Object.entries(vistas)) {
        const p = pantallaDe(rol, v.ruta('H05'));
        expect(
          p.pasos.map((x) => x.ancla),
          `${rol}:${id}`,
        ).toContain(v.ancla);
      }
    }
  });

  it('cada pantalla tiene explicación, recorrido y preguntas', () => {
    for (const p of [...PANTALLAS.epm, ...PANTALLAS.cliente]) {
      expect(p.aqui.length, p.id).toBeGreaterThan(20);
      expect(p.pasos.length, p.id).toBeGreaterThan(0);
      expect(p.preguntas.length, p.id).toBeGreaterThan(0);
    }
  });

  it('reconoce subpestañas antes que la pestaña madre', () => {
    expect(pantallaDe('epm', '/epm/analisis/relaciones').id).toBe('relaciones');
    expect(pantallaDe('epm', '/epm/analisis').id).toBe('patrones');
    expect(pantallaDe('cliente', '/cliente/consumo/pistas').id).toBe('pistas');
    expect(pantallaDe('cliente', '/cliente').id).toBe('inicio');
  });

  it('el respaldo de «Llévame allá» entiende hogares y temas', () => {
    const q = 'dame un informe de la h12, quiero ver su NILM';
    expect(sugerirVista('epm', q, '/epm')).toEqual({ vista: 'ficha', hogar: 'H12' });
    expect(sugerirVista('epm', q, '/epm/hogar/H12')).toBeNull();
    expect(sugerirVista('epm', '¿Qué hogares tienen más riesgo de mora?', '/epm')?.vista).toBe('prioridades');
    expect(sugerirVista('cliente', '¿Por qué me cobran reactiva?', '/cliente')?.vista).toBe('reactiva');
    expect(sugerirVista('cliente', '¿En qué se me va la energía?', '/cliente')?.vista).toBe('en_que_se_va');
    expect(sugerirVista('epm', 'pero llévame a ella', '/epm')).toBeNull();
  });
});
