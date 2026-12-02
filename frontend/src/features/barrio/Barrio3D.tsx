import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useMemo, useRef } from 'react';
import { SEGMENTOS } from '../../domain/catalogo';
import { prefiereMenosMovimiento } from '../../ui';
import s from '../escena.module.css';
import { construirBarrio, ventanaEncendida, type CasaBarrio } from './geometria';

gsap.registerPlugin(useGSAP);

export interface CasaConPerfil extends CasaBarrio {
  perfil24: number[];
}

interface Props {
  casas: CasaConPerfil[];
  hora: number;
  noche: boolean;
  seleccion: string | null;
  onSeleccion: (id: string) => void;
  /** Texto accesible de cada casa. */
  etiqueta: (c: CasaConPerfil) => string;
}

function trazo(f: { clase?: string; stroke?: string }, sel: boolean, color: string): string | undefined {
  if (sel) return color;
  return f.clase === 'seleccion' ? 'none' : f.stroke;
}

const APAGADA_NOCHE = '#35503F';
const APAGADA_DIA = '#CFE3E8';
const ENCENDIDA = '#FFD978';

/**
 * Barrio de ritmos: las 22 casas en islas por segmento (cómo consumen, nunca dónde viven).
 * Altura = kWh/día; base cítrica si ICE ≥ 60 y ámbar si < 60; punto naranja si hay riesgo de mora.
 * Las ventanas se encienden cuando el hogar consume más que su promedio a la hora elegida.
 */
export function Barrio3D({ casas, hora, noche, seleccion, onSeleccion, etiqueta }: Props) {
  const ref = useRef<SVGSVGElement>(null);
  const primera = useRef(true);
  const barrio = useMemo(() => construirBarrio(casas), [casas]);
  const porId = useMemo(() => new Map(casas.map((c) => [c.id, c])), [casas]);

  useGSAP(
    () => {
      const raiz = ref.current;
      if (!raiz) return;
      const ventanas = Array.from(raiz.querySelectorAll<SVGPolygonElement>('.ventana'));
      const color = (el: SVGPolygonElement) => {
        const c = porId.get(el.dataset.hogar ?? '');
        if (c && ventanaEncendida(c.perfil24, hora)) return ENCENDIDA;
        return noche ? APAGADA_NOCHE : APAGADA_DIA;
      };
      if (primera.current || prefiereMenosMovimiento()) {
        ventanas.forEach((v) => gsap.set(v, { fill: color(v) }));
        primera.current = false;
        return;
      }
      ventanas.forEach((v, i) =>
        gsap.to(v, { fill: color(v), duration: 0.4, delay: (i % 12) * 0.015, ease: 'power1.out' }),
      );
    },
    { scope: ref, dependencies: [hora, noche, porId] },
  );

  const colorEtiqueta = noche ? '#FFFFFF' : '#0E2A1C';
  return (
    <svg
      ref={ref}
      viewBox={barrio.viewBox}
      className={s.barrioSvg}
      role="group"
      aria-label="Barrio de ritmos: los hogares en 3D, agrupados por segmento."
    >
      {barrio.figuras.map((f, i) => {
        if (f.tipo === 'circulo')
          return (
            <circle
              key={i}
              cx={f.cx}
              cy={f.cy}
              r={f.r}
              fill={f.fill}
              stroke={f.stroke}
              strokeWidth={f.sw}
              className={f.clase}
              data-hogar={f.hogar}
            />
          );
        if (f.tipo === 'zona') {
          const c = porId.get(f.hogar!)!;
          return (
            <polygon
              key={i}
              points={f.puntos}
              className="zona-clic"
              data-hogar={f.hogar}
              role="button"
              tabIndex={0}
              aria-pressed={seleccion === f.hogar}
              aria-label={etiqueta(c)}
              onClick={() => onSeleccion(f.hogar!)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSeleccion(f.hogar!);
                }
              }}
            >
              <title>{f.hogar}</title>
            </polygon>
          );
        }
        const sel = f.clase === 'seleccion' && f.hogar === seleccion;
        return (
          <polygon
            key={i}
            points={f.puntos}
            fill={f.fill}
            className={f.clase}
            data-hogar={f.hogar}
            stroke={trazo(f, sel, colorEtiqueta)}
            strokeWidth={f.sw}
            strokeLinejoin="round"
          />
        );
      })}
      {barrio.etiquetas.map((e) => (
        <text
          key={e.segmento}
          x={e.x}
          y={e.y}
          textAnchor="middle"
          className="etiqueta"
          fill={colorEtiqueta}
          stroke={noche ? '#0E2A1C' : '#E3ECD9'}
          strokeWidth={4}
          paintOrder="stroke"
        >
          {SEGMENTOS[e.segmento].nombre}
        </text>
      ))}
    </svg>
  );
}
