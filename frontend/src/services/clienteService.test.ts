/**
 * Regla del reto: el cliente nunca ve otros hogares ni su probabilidad de mora.
 * Se prueba con los datos reales de src/data.
 */
import { describe, expect, it } from 'vitest';
import { crearClienteService } from './clienteService';
import { cargarFuente } from './datos';

describe('clienteService (permisos por rol)', () => {
  it('devuelve solo su hogar, sin mora ni prioridad', async () => {
    const h = await crearClienteService('H11').hogar();
    expect(h.id).toBe('H11');
    expect(h).not.toHaveProperty('mora');
    expect(h).not.toHaveProperty('prioridad');
  });

  it('no filtra ningún dato de otros hogares ni la probabilidad de mora', async () => {
    const { hogares } = await cargarFuente();
    for (const propio of ['H11', 'H15', 'H21']) {
      const svc = crearClienteService(propio);
      const texto = JSON.stringify([await svc.hogar(), await svc.contexto()]);
      for (const otro of hogares.map((x) => x.id).filter((id) => id !== propio)) {
        expect(texto, `${propio} no debe ver ${otro}`).not.toMatch(new RegExp(`\\b${otro}\\b`));
      }
      const datos = hogares.find((x) => x.id === propio)!;
      expect(texto).not.toContain('"prob"');
      expect(texto).not.toContain('facturasMora');
      expect(texto).not.toContain(`:${datos.mora.prob},`);
    }
  });

  it('el contexto no incluye alertas, caídas ni supuestos de mora', async () => {
    const c = await crearClienteService('H11').contexto();
    expect(c).not.toHaveProperty('alertas');
    expect(c).not.toHaveProperty('caidas');
    expect(Object.keys(c.supuestos)).not.toContain('umbralRiesgo');
    expect(Object.keys(c.supuestos)).not.toContain('elasticidadMora');
  });

  it('un hogar que no existe da error «no encontrado»', async () => {
    await expect(crearClienteService('H99').hogar()).rejects.toThrow('H99');
  });
});
