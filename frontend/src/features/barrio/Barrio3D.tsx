import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react';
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
  /** Casa bajo el cursor o con el foco (null al salir), con su zona para anclar un globo. */
  onSenalar?: (id: string | null, zona: Element | null) => void;
  /** Muestra siempre el nombre de cada segmento (si no, solo al señalar una de sus casas). */
  etiquetasFijas?: boolean;
}

function trazo(
  f: { clase?: string; stroke?: string },
  sel: boolean,
  senalada: boolean,
  color: string,
): string | undefined {
  if (sel || senalada) return color;
  return f.clase === 'seleccion' ? 'none' : f.stroke;
}

const APAGADA_NOCHE = '#35503F';
const APAGADA_DIA = '#CFE3E8';
const ENCENDIDA = '#FFD978';
const LIMA = '#7AD400';
const TINTA = '#0E2A1C';

/**
 * Unidades del dibujo por píxel de pantalla: el SVG se escala para llenar su caja, y los textos
 * (nombres de segmento y marca) deben medir 15 px de verdad.
 */
function useUnidad(ref: RefObject<SVGSVGElement | null>, viewBox: string): number {
  const [u, setU] = useState(1);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const [, , w, h] = viewBox.split(' ').map(Number);
    const medir = () => {
      const r = el.getBoundingClientRect();
      const escala = Math.min(r.width / w, r.height / h);
      if (escala > 0) setU(1 / escala);
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, viewBox]);
  return u;
}

/** Marca del hogar elegido: una etiqueta lima con estrella que apunta al techo de la casa. */
function MarcaSeleccion({ x, y, id, u }: { x: number; y: number; id: string; u: number }) {
  const ancho = 30 + id.length * 10;
  return (
    <g
      transform={`translate(${x.toFixed(1)} ${(y - 6).toFixed(1)}) scale(${u.toFixed(3)})`}
      pointerEvents="none"
      aria-hidden="true"
    >
      <path d="M -7 -12 L 0 0 L 7 -12 Z" fill={LIMA} stroke={TINTA} strokeWidth={2} strokeLinejoin="round" />
      <rect
        x={-ancho / 2}
        y={-40}
        width={ancho}
        height={28}
        rx={14}
        fill={LIMA}
        stroke={TINTA}
        strokeWidth={2}
      />
      <path d="M -6 -12.5 L 6 -12.5" stroke={LIMA} strokeWidth={3} />
      <text x={0} y={-21} textAnchor="middle" className="marca" fill={TINTA}>
        ★ {id}
      </text>
    </g>
  );
}

/**
 * Barrio de ritmos: las 22 casas en islas por segmento (cómo consumen, nunca dónde viven).
 * Altura = kWh/día; base cítrica si ICE ≥ 60 y ámbar si < 60; punto naranja si hay riesgo de mora.
 * Las ventanas se encienden cuando el hogar consume más que su promedio a la hora elegida.
 * El nombre del segmento aparece al señalar una de sus casas; el hogar elegido lleva una marca con estrella.
 */
export function Barrio3D({
  casas,
  hora,
  noche,
  seleccion,
  onSeleccion,
  etiqueta,
  onSenalar,
  etiquetasFijas,
}: Props) {
  const ref = useRef<SVGSVGElement>(null);
  const primera = useRef(true);
  const [senalada, setSenalada] = useState<string | null>(null);
  const barrio = useMemo(() => construirBarrio(casas), [casas]);
  const porId = useMemo(() => new Map(casas.map((c) => [c.id, c])), [casas]);
  const segSenalado = senalada ? porId.get(senalada)?.segmento : undefined;
  const cima = barrio.figuras.find((f) => f.tipo === 'zona' && f.hogar === seleccion);
  const u = useUnidad(ref, barrio.viewBox);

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

  const senalar = (id: string | null, el: Element | null) => {
    setSenalada(id);
    onSenalar?.(id, el);
  };

  const colorEtiqueta = noche ? '#FFFFFF' : TINTA;
  return (
    <svg
      ref={ref}
      viewBox={barrio.viewBox}
      className={s.barrioSvg}
      style={{ '--u': u } as CSSProperties}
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
              onMouseEnter={(e) => senalar(f.hogar!, e.currentTarget)}
              onMouseLeave={() => senalar(null, null)}
              onFocus={(e) => senalar(f.hogar!, e.currentTarget)}
              onBlur={() => senalar(null, null)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSeleccion(f.hogar!);
                }
              }}
            />
          );
        }
        const esSel = f.clase === 'seleccion' && f.hogar === seleccion;
        const esSenalada = f.clase === 'seleccion' && f.hogar === senalada && !esSel;
        return (
          <polygon
            key={i}
            points={f.puntos}
            fill={f.fill}
            className={f.clase}
            data-hogar={f.hogar}
            stroke={trazo(f, esSel, esSenalada, colorEtiqueta)}
            strokeOpacity={esSenalada ? 0.55 : undefined}
            strokeWidth={esSel ? 4 : f.sw}
            strokeLinejoin="round"
          />
        );
      })}
      {barrio.etiquetas.map((e) => (
        <text
          key={e.segmento}
          x={e.x}
          y={e.y}
          textAnchor="end"
          className="etiqueta"
          fill={colorEtiqueta}
          stroke={noche ? TINTA : '#E3ECD9'}
          paintOrder="stroke"
          opacity={etiquetasFijas || e.segmento === segSenalado ? 1 : 0}
          aria-hidden="true"
        >
          {SEGMENTOS[e.segmento].nombre}
        </text>
      ))}
      {cima?.cx != null && cima.cy != null && seleccion && (
        <MarcaSeleccion x={cima.cx} y={cima.cy} id={seleccion} u={u} />
      )}
    </svg>
  );
}
