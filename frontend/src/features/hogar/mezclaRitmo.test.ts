import { describe, expect, it } from 'vitest';
import { cargarFuente } from '../../services/datos';
import { horaPico, mezcla, nombreRitmo } from './mezclaRitmo';

describe('ritmo diario', () => {
  it('la mezcla suma 100', () => {
    expect(mezcla(0.446)).toEqual({ dia: 44.6, noche: 55.4 });
  });
  it('sin ritmo el hogar queda «No evaluable»', () => {
    expect(nombreRitmo(null)).toBe('No evaluable');
  });
  it('las curvas del notebook tienen pico de día a la 1 p. m. y de noche a las 10 p. m.', async () => {
    const { sistema, hogares } = await cargarFuente();
    expect(horaPico(sistema.ritmos.dia)).toBe('1 p. m.');
    expect(horaPico(sistema.ritmos.noche)).toBe('10 p. m.');
    expect(hogares.filter((h) => h.ritmo === null).map((h) => h.id)).toEqual(['H15']);
  });
});
