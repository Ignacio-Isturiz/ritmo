import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useRef } from 'react';
import s from './charts.module.css';

gsap.registerPlugin(useGSAP);

/** Catmull-Rom -> Bézier cúbica (misma fórmula que referencia/lineas_ritmo.py). */
export function suavizar(pts: [number, number][]): string {
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(i - 1, 0)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(i + 2, pts.length - 1)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

/** Los trazos de la firma, como en `wave_svg` de la referencia, con 5 trazos. */
export function trazosRitmo(
  perfil: number[],
  w = 560,
  h = 120,
  n = 5,
): { d: string; dx: number; opacidad: number }[] {
  const mx = Math.max(...perfil) || 1;
  return Array.from({ length: n }, (_, k) => {
    const sc = 0.55 + 0.18 * k;
    const pts: [number, number][] = [];
    for (let i = 0; i <= perfil.length; i++) {
      const v = perfil[i % perfil.length];
      pts.push([(i / perfil.length) * w, h - 8 - (v / mx) * (h - 20) * sc - k * 3]);
    }
    return { d: suavizar(pts), dx: (-k * 0.6 * w) / 24, opacidad: 1 - 0.18 * k };
  });
}

interface Props {
  perfil: number[];
  color?: string;
  opacidad?: number;
  alto?: number;
  grosor?: number;
  className?: string;
}

/**
 * Firma de autor («líneas de ritmo»): 5 trazos con la curva real de 24 h. Siempre de fondo.
 * Se dibujan una vez al aparecer (stroke-dashoffset con GSAP), salvo con movimiento reducido.
 */
export function RhythmLines({
  perfil,
  color = '#7AD400',
  opacidad = 0.55,
  alto = 120,
  grosor = 1.3,
  className,
}: Props) {
  const ref = useRef<SVGSVGElement>(null);
  const trazos = trazosRitmo(perfil);
  useGSAP(
    () => {
      const reducido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (reducido || !ref.current) return;
      const svg = ref.current;
      // El SVG se estira (preserveAspectRatio="none") y el trazo no escala: la longitud en pantalla
      // puede ser mayor que la del path, así que se escala y al terminar se limpia el guion.
      const k = Math.max(svg.clientWidth / 560, svg.clientHeight / 120, 1);
      svg.querySelectorAll('path').forEach((p) => {
        const len = (p.getTotalLength?.() ?? 0) * k;
        if (!len) return;
        gsap.fromTo(
          p,
          { strokeDasharray: len, strokeDashoffset: len },
          {
            strokeDashoffset: 0,
            duration: 1.6,
            ease: 'power2.out',
            onComplete: () => gsap.set(p, { clearProps: 'strokeDasharray,strokeDashoffset' }),
          },
        );
      });
    },
    { scope: ref, dependencies: [perfil.join(',')] },
  );
  return (
    <svg
      ref={ref}
      viewBox="0 0 560 120"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
      className={`${s.firma} ${className ?? ''}`}
      style={{ height: alto }}
    >
      {trazos.map((t, i) => (
        <path
          key={i}
          d={t.d}
          fill="none"
          stroke={color}
          strokeWidth={grosor}
          strokeOpacity={(opacidad * t.opacidad).toFixed(2)}
          vectorEffect="non-scaling-stroke"
          transform={`translate(${t.dx.toFixed(1)} 0)`}
        />
      ))}
    </svg>
  );
}
