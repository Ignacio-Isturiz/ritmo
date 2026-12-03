/**
 * Proyección isométrica y barrio de ritmos. Port directo de src/assets/referencia/iso.py y barrio.py
 * (mismo cálculo), para dibujar el barrio con los datos que entregue el back.
 *
 *   x' = ox + (x − y)·cos30·k      y' = oy + (x + y)·sin30·k − z·k
 *
 * Las caras se ordenan por profundidad (algoritmo del pintor).
 */
import type { SegmentoId } from '../../domain/types';

const C = Math.cos(Math.PI / 6);
const S = Math.sin(Math.PI / 6);
type P3 = [number, number, number];

export interface Figura {
  d: number;
  tipo: 'poligono' | 'circulo' | 'zona' | 'texto';
  puntos?: string;
  fill?: string;
  stroke?: string;
  sw?: number;
  clase?: string;
  hogar?: string;
  cx?: number;
  cy?: number;
  r?: number;
  texto?: string;
}

export class Iso {
  items: Figura[] = [];
  constructor(
    private k: number,
    private ox: number,
    private oy: number,
  ) {}
  P(x: number, y: number, z: number): [number, number] {
    return [this.ox + (x - y) * C * this.k, this.oy + (x + y) * S * this.k - z * this.k];
  }
  pts(ps: P3[]): string {
    return ps
      .map((p) =>
        this.P(...p)
          .map((v) => v.toFixed(1))
          .join(','),
      )
      .join(' ');
  }
  poly(ps: P3[], fill: string, d: number, extra: Partial<Figura> = {}) {
    this.items.push({ d, tipo: 'poligono', puntos: this.pts(ps), fill, ...extra });
  }
  box(
    x0: number,
    y0: number,
    z0: number,
    dx: number,
    dy: number,
    dz: number,
    top: string | null,
    left: string,
    right: string,
    d?: number,
  ) {
    const [x1, y1, z1] = [x0 + dx, y0 + dy, z0 + dz];
    const dd = d ?? (x0 + x1) / 2 + (y0 + y1) / 2 + (z0 + z1) / 2;
    this.poly(
      [
        [x0, y1, z0],
        [x1, y1, z0],
        [x1, y1, z1],
        [x0, y1, z1],
      ],
      left,
      dd,
    );
    this.poly(
      [
        [x1, y0, z0],
        [x1, y1, z0],
        [x1, y1, z1],
        [x1, y0, z1],
      ],
      right,
      dd,
    );
    if (top)
      this.poly(
        [
          [x0, y0, z1],
          [x1, y0, z1],
          [x1, y1, z1],
          [x0, y1, z1],
        ],
        top,
        dd + 0.01,
      );
  }
  ordenadas(): Figura[] {
    return [...this.items].sort((a, b) => a.d - b.d);
  }
}

export interface CasaBarrio {
  id: string;
  segmento: SegmentoId;
  kwhDia: number;
  ice: number;
  riesgo: boolean;
  inyecta: boolean;
}

/** Orden de las islas, de atrás hacia adelante (el del diseño v3). */
export const ORDEN: SegmentoId[] = ['diurno', 'punta', 'sinRasgo', 'permanente', 'reactiva', 'autogenera'];
const PASO = 2.3;

export interface Barrio {
  figuras: Figura[];
  etiquetas: { x: number; y: number; segmento: SegmentoId }[];
  viewBox: string;
  /** Lo que ocupan las casas y las islas (sin rótulos), para encuadrar el dibujo. */
  caja: { x0: number; x1: number; y0: number; y1: number };
}

function puntosDe(f: Figura): [number, number][] {
  if (f.puntos) return f.puntos.split(' ').map((p) => p.split(',').map(Number) as [number, number]);
  if (f.cx != null && f.cy != null) return [[f.cx, f.cy]];
  return [];
}

export function construirBarrio(casas: CasaBarrio[], escala = 17, ox = 430, oy = 110): Barrio {
  const g = new Iso(escala, ox, oy);
  const porSeg = new Map<SegmentoId, CasaBarrio[]>(
    ORDEN.map((s) => [s, casas.filter((c) => c.segmento === s).sort((a, b) => b.ice - a.ice)]),
  );
  const etiquetas: Barrio['etiquetas'] = [];

  ORDEN.forEach((seg, r) => {
    const hs = porSeg.get(seg)!;
    const n = hs.length;
    if (!n) return;
    const x = r * 5.0;
    const y0 = ((9 - n) * PASO) / 2;
    // Isla: tierra y pasto
    g.box(x - 0.6, y0 - 0.6, -1.2, 2.8, n * PASO + 0.2, 0.8, null, '#7A5B43', '#654A36', -500 + r);
    g.box(x - 0.6, y0 - 0.6, -0.4, 2.8, n * PASO + 0.2, 0.4, '#A3D65C', '#86C23A', '#74AE2E', -490 + r);
    // Bajo la esquina delantera de la isla, alineada a la derecha: forman una escalera sin tocar casas
    const [lx, ly] = g.P(r * 5.0 + 2.2, y0 + n * PASO - 0.4, -1.2);
    etiquetas.push({ x: lx - 8, y: ly + 20, segmento: seg });

    hs.forEach((c, k) => {
      const yy = y0 + k * PASO;
      const hh = Math.max(0.6, 1.0 + ((c.kwhDia - 2) / 6) * 2.0);
      const d = x + yy;
      // Base: banda del ICE (también es el borde de selección)
      g.poly(
        [
          [x - 0.25, yy - 0.25, 0.02],
          [x + 1.85, yy - 0.25, 0.02],
          [x + 1.85, yy + 1.85, 0.02],
          [x - 0.25, yy + 1.85, 0.02],
        ],
        c.ice >= 60 ? '#7AD400' : '#D5A000',
        d - 0.5,
        { clase: 'seleccion', hogar: c.id, sw: 3 },
      );
      g.box(x, yy, 0, 1.6, 1.6, hh, null, '#F4F1EA', '#DCD7CC', d);
      const ventana = { clase: 'ventana', hogar: c.id, stroke: '#0E2A1C', sw: 1 };
      g.poly(
        [
          [x + 0.45, yy + 1.61, hh * 0.35],
          [x + 1.15, yy + 1.61, hh * 0.35],
          [x + 1.15, yy + 1.61, hh * 0.75],
          [x + 0.45, yy + 1.61, hh * 0.75],
        ],
        '#FFD978',
        d + 0.1,
        ventana,
      );
      g.poly(
        [
          [x + 1.61, yy + 0.45, hh * 0.35],
          [x + 1.61, yy + 1.15, hh * 0.35],
          [x + 1.61, yy + 1.15, hh * 0.75],
          [x + 1.61, yy + 0.45, hh * 0.75],
        ],
        '#FFD978',
        d + 0.1,
        ventana,
      );
      const ym = yy + 0.8;
      const zr = hh + 0.9;
      g.poly(
        [
          [x + 1.6, yy, hh],
          [x + 1.6, yy + 1.6, hh],
          [x + 1.6, ym, zr],
        ],
        '#DCD7CC',
        d + 0.2,
      );
      g.poly(
        [
          [x - 0.15, yy - 0.15, hh - 0.1],
          [x + 1.75, yy - 0.15, hh - 0.1],
          [x + 1.75, ym, zr],
          [x - 0.15, ym, zr],
        ],
        '#163A28',
        d + 0.3,
      );
      g.poly(
        [
          [x - 0.15, ym, zr],
          [x + 1.75, ym, zr],
          [x + 1.75, yy + 1.75, hh - 0.1],
          [x - 0.15, yy + 1.75, hh - 0.1],
        ],
        '#1F4A33',
        d + 0.4,
      );
      if (c.inyecta) {
        const rp = (xx: number, t: number): P3 => [
          xx,
          ym + t * (yy + 1.75 - ym),
          zr + t * (hh - 0.1 - zr) + 0.03,
        ];
        g.poly([rp(0.1 + x, 0.2), rp(1.5 + x, 0.2), rp(1.5 + x, 0.8), rp(0.1 + x, 0.8)], '#24465A', d + 0.5, {
          stroke: '#7AD400',
          sw: 1,
          clase: 'panel',
        });
      }
      if (c.riesgo) {
        const [tx, ty] = g.P(x + 0.8, yy + 0.8, zr + 0.9);
        g.items.push({
          d: d + 0.6,
          tipo: 'circulo',
          cx: tx,
          cy: ty,
          r: 6,
          fill: '#D56B00',
          stroke: '#FFFFFF',
          sw: 2,
          clase: 'mora',
          hogar: c.id,
        });
      }
      // Zona de clic transparente
      const a = g.P(x - 0.3, yy - 0.3, 0);
      const b = g.P(x + 1.9, yy - 0.3, 0);
      const cc = g.P(x + 1.9, yy + 1.9, 0);
      const dd = g.P(x - 0.3, yy + 1.9, 0);
      const top = g.P(x + 0.8, yy + 0.8, zr + 1.2);
      const pts = [dd, cc, b, top, a].map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ');
      // cx/cy: punto más alto de la casa, donde se ancla la marca del hogar seleccionado
      g.items.push({
        d: 10_000 + d,
        tipo: 'zona',
        puntos: pts,
        clase: 'zona-clic',
        hogar: c.id,
        cx: top[0],
        cy: top[1],
      });
    });
  });

  // viewBox ajustado a lo dibujado (como `vb` en la referencia)
  const nums = g.items.flatMap(puntosDe);
  const xs = nums.map((p) => p[0]).concat(etiquetas.map((e) => e.x));
  const ys = nums.map((p) => p[1]).concat(etiquetas.map((e) => e.y));
  const x0 = Math.min(...xs) - 70;
  const x1 = Math.max(...xs) + 70;
  // Arriba queda espacio para la marca del hogar seleccionado
  const y0 = Math.min(...ys) - 44;
  const y1 = Math.max(...ys) + 12;
  const cx = nums.map((p) => p[0]);
  const cy = nums.map((p) => p[1]);
  return {
    figuras: g.ordenadas(),
    etiquetas,
    viewBox: `${x0.toFixed(0)} ${y0.toFixed(0)} ${(x1 - x0).toFixed(0)} ${(y1 - y0).toFixed(0)}`,
    caja: { x0: Math.min(...cx), x1: Math.max(...cx), y0: Math.min(...cy), y1: Math.max(...cy) },
  };
}

/** Ventana encendida = el hogar consume a esa hora más que su promedio del día. */
export function ventanaEncendida(perfil24: number[], hora: number): boolean {
  const media = perfil24.reduce((a, b) => a + b, 0) / perfil24.length;
  return perfil24[hora] >= media;
}
