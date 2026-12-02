import { describe, expect, it } from 'vitest';
import { cargarFuente } from '../../services/datos';
import { construirBarrio, ventanaEncendida, type CasaBarrio } from './geometria';

async function casas(): Promise<CasaBarrio[]> {
  const { hogares } = await cargarFuente();
  return hogares.map((h) => ({
    id: h.id,
    segmento: h.segmento,
    kwhDia: h.kwhDia,
    ice: h.ice,
    riesgo: h.mora.nivel !== 'bajo',
    inyecta: h.inyecta,
  }));
}

describe('barrio de ritmos', () => {
  it('dibuja una zona de clic y dos ventanas por hogar, y una etiqueta por segmento', async () => {
    const cs = await casas();
    const b = construirBarrio(cs);
    expect(b.figuras.filter((f) => f.clase === 'zona-clic')).toHaveLength(cs.length);
    expect(b.figuras.filter((f) => f.clase === 'ventana')).toHaveLength(cs.length * 2);
    expect(b.figuras.filter((f) => f.clase === 'panel')).toHaveLength(cs.filter((c) => c.inyecta).length);
    expect(b.figuras.filter((f) => f.clase === 'mora')).toHaveLength(cs.filter((c) => c.riesgo).length);
    expect(b.etiquetas).toHaveLength(new Set(cs.map((c) => c.segmento)).size);
  });
  it('las figuras quedan ordenadas por profundidad (algoritmo del pintor)', async () => {
    const b = construirBarrio(await casas());
    for (let i = 1; i < b.figuras.length; i++)
      expect(b.figuras[i].d).toBeGreaterThanOrEqual(b.figuras[i - 1].d);
  });
  it('ventana encendida cuando el hogar consume más que su promedio a esa hora', () => {
    const p = Array.from({ length: 24 }, (_, h) => (h === 20 ? 1 : 0.1));
    expect(ventanaEncendida(p, 20)).toBe(true);
    expect(ventanaEncendida(p, 4)).toBe(false);
  });
});
