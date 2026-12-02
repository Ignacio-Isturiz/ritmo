import { describe, expect, it } from 'vitest';
import { cargarFuente } from '../../services/datos';
import { filtrarHogares } from './tabla';

describe('filtrarHogares (Tabla ICE)', () => {
  it('ordena por consumo de mayor a menor', async () => {
    const { hogares } = await cargarFuente();
    const r = filtrarHogares(hogares, '', 'todos', 'consumo');
    expect(r).toHaveLength(hogares.length);
    for (let i = 1; i < r.length; i++) expect(r[i - 1].kwhMes).toBeGreaterThanOrEqual(r[i].kwhMes);
  });
  it('ordena por ICE de menor a mayor (primero quien más necesita ayuda)', async () => {
    const { hogares } = await cargarFuente();
    const r = filtrarHogares(hogares, '', 'todos', 'ice');
    for (let i = 1; i < r.length; i++) expect(r[i - 1].ice).toBeLessThanOrEqual(r[i].ice);
  });
  it('ordena por ritmo con los más nocturnos primero y los no evaluables al final', async () => {
    const { hogares } = await cargarFuente();
    const r = filtrarHogares(hogares, '', 'todos', 'ritmo');
    expect(r[0].id).toBe('H02');
    expect(r.at(-1)!.ritmo).toBeNull();
  });
  it('busca por código sin importar mayúsculas ni guiones', async () => {
    const { hogares } = await cargarFuente();
    expect(filtrarHogares(hogares, 'h-09', 'todos', 'consumo').map((h) => h.id)).toEqual(['H09']);
  });
  it('filtra por segmento y puede quedar vacío', async () => {
    const { hogares } = await cargarFuente();
    expect(filtrarHogares(hogares, '', 'autogenera', 'ice').every((h) => h.segmento === 'autogenera')).toBe(
      true,
    );
    expect(filtrarHogares(hogares, 'H9999', 'todos', 'consumo')).toHaveLength(0);
  });
});
