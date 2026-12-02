/**
 * Regla del reto: el cliente nunca ve otros hogares ni su probabilidad de mora.
 * Se prueba con los datos reales de src/data.
 */
import { describe, expect, it } from 'vitest';
import { crearClienteService } from './clienteService';
import { cargarFuente } from './datos';

describe('clienteService (permisos por rol)', () => {
  it('devuelve solo su hogar, sin mora, sin el subíndice de pago y sin datos de riesgo', async () => {
    const h = await crearClienteService('H11').hogar();
    expect(h.id).toBe('H11');
    expect(h).not.toHaveProperty('mora');
    expect(h.sub).not.toHaveProperty('pago');
    expect(h.nino).not.toHaveProperty('capacidad');
    expect(h).not.toHaveProperty('iceRango');
  });

  it('no filtra otros hogares ni la probabilidad de mora (tampoco por el producto Prepago)', async () => {
    const { hogares } = await cargarFuente();
    for (const propio of ['H01', 'H11', 'H15', 'H21']) {
      const svc = crearClienteService(propio);
      const texto = JSON.stringify([await svc.hogar(), await svc.contexto()]);
      for (const otro of hogares.map((x) => x.id).filter((id) => id !== propio)) {
        expect(texto, `${propio} no debe ver ${otro}`).not.toMatch(new RegExp(String.raw`\b${otro}\b`));
      }
      expect(texto).not.toContain('"prob"');
      expect(texto).not.toMatch(/probabilidad de mora/i);
      expect(texto).not.toContain('PREPAGO');
    }
  });

  it('la nota del cliente es la del notebook sin el pago (no se puede despejar la probabilidad)', async () => {
    const { hogares } = await cargarFuente();
    const datos = hogares.find((x) => x.id === 'H15')!;
    const h = await crearClienteService('H15').hogar();
    expect(h.ice).not.toBe(datos.ice);
    expect(Object.keys(h.sub).sort()).toEqual(['intensidad', 'permanente', 'punta', 'reactiva']);
  });

  it('un hogar que no existe da error «no encontrado»', async () => {
    await expect(crearClienteService('H99').hogar()).rejects.toThrow('H99');
  });
});
