import { describe, expect, it } from 'vitest';
import { notaConMejoras, puntosParte } from '../ice/textos';
import { cuadritos } from './UsosCard';

describe('cuadritos del mosaico de usos', () => {
  it('siempre reparte exactamente 100 cuadritos, en el orden de los usos', () => {
    const c = cuadritos([
      { categoria: 'base', fraccion: 0.634 },
      { categoria: 'sin_identificar', fraccion: 0.153 },
      { categoria: 'motores', fraccion: 0.101 },
      { categoria: 'noche', fraccion: 0.08 },
      { categoria: 'potentes', fraccion: 0.032 },
    ]);
    expect(c).toHaveLength(100);
    // 63,4 + el cuadrito sobrante (mayor resto: 0,4) = 64
    expect(c.filter((x) => x === 'base')).toHaveLength(64);
    expect(c[0]).toBe('base');
    expect(c.at(-1)).toBe('potentes');
  });

  it('normaliza si las fracciones no suman 1', () => {
    const c = cuadritos([
      { categoria: 'base', fraccion: 2 },
      { categoria: 'motores', fraccion: 2 },
    ]);
    expect(c.filter((x) => x === 'base')).toHaveLength(50);
  });
});

describe('mejorar partes de la nota', () => {
  const sub = { permanente: 5, pago: 90, punta: 5, intensidad: 75, reactiva: 38 };

  it('subir a 60 una parte baja suma puntos; una que ya pasa de 60 no suma', () => {
    expect(puntosParte(sub, 'permanente')).toBeGreaterThan(0);
    expect(puntosParte(sub, 'intensidad')).toBe(0);
  });

  it('sumar mejoras da al menos lo de cada una por separado', () => {
    const una = notaConMejoras(sub, ['permanente']);
    const dos = notaConMejoras(sub, ['permanente', 'punta']);
    expect(dos).toBeGreaterThan(una);
  });
});
