import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { SEGMENTOS } from '../../domain/catalogo';
import { prefiereMenosMovimiento } from '../../ui';
import s from '../escena.module.css';
import { construirBarrio, ventanaEncendida, type Barrio, type CasaBarrio } from './geometria';

gsap.registerPlugin(useGSAP);

export interface CasaConPerfil extends CasaBarrio {
  perfil24: number[];
}

interface Props {
  casas: CasaConPerfil[];
  hora: number;
  noche: boolean;
  seleccion: string | null;
  onSeleccion?: (id: string) => void;
  /** Texto accesible de cada casa. */
  etiqueta?: (c: CasaConPerfil) => string;
  /** Casa bajo el cursor o con el foco (null al salir), con su zona para anclar un globo. */
  onSenalar?: (id: string | null, zona: Element | null) => void;
  /** Muestra siempre el nombre de cada segmento (si no, solo al señalar una de sus casas). */
  etiquetasFijas?: boolean;
  /**
   * Solo para mirar (portada): sin casas que se puedan tocar ni nombres de segmento; el dibujo es una
   * imagen con `descripcion` como texto accesible.
   */
  soloVer?: boolean;
  descripcion?: string;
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

/** Ancho aproximado de un carácter de los nombres de segmento (15 px, negrita), en px. */
const ANCHO_LETRA = 8.8;
/** Ancho mínimo del dibujo, en px, para mostrar los nombres de segmento sin que se monten. */
const ANCHO_CON_ROTULOS = 520;

/**
 * Encuadre del dibujo: centrado en las casas y con espacio justo para los nombres de segmento (que
 * miden 15 px de verdad, así que en unidades del dibujo dependen de la escala `u`) y para la marca
 * del hogar elegido.
 */
function encuadre(b: Barrio, u: number, conRotulos: boolean, cimaY: number | null): string {
  const { caja } = b;
  const etiquetas = conRotulos ? b.etiquetas : [];
  const izq = Math.min(
    caja.x0,
    ...etiquetas.map((e) => e.x - (SEGMENTOS[e.segmento].nombre.length * ANCHO_LETRA + 8) * u),
  );
  // Se centra el conjunto (nombres + casas), no solo las casas: así no queda un hueco a la derecha
  const centro = (izq + caja.x1) / 2;
  const mitad = (caja.x1 - izq) / 2 + 6 * u;
  // Arriba solo se reserva lugar para la marca del hogar elegido si sobresale de las casas
  // Mismo aire arriba y abajo (16 px), para que el barrio no quede pegado a la tira de horas
  const y0 = Math.min(caja.y0 - 16 * u, cimaY == null ? Infinity : cimaY - 6 - 48 * u);
  const y1 = Math.max(caja.y1, ...etiquetas.map((e) => e.y + 5 * u)) + 16 * u;
  return `${(centro - mitad).toFixed(1)} ${y0.toFixed(1)} ${(2 * mitad).toFixed(1)} ${(y1 - y0).toFixed(1)}`;
}

/**
 * Unidades del dibujo por píxel de pantalla (`u`) y el encuadre que les corresponde: el SVG se
 * escala para llenar su caja, y los textos (nombres de segmento y marca) deben medir 15 px de verdad.
 */
function useEncuadre(
  ref: RefObject<SVGSVGElement | null>,
  b: Barrio,
  permitirRotulos: boolean,
  cimaY: number | null,
): { u: number; viewBox: string; conRotulos: boolean } {
  const [u, setU] = useState(1);
  const [ancho, setAncho] = useState(0);
  // En un dibujo angosto (celular) los nombres de segmento se montarían unos sobre otros: no se
  // dibujan, y el globo de cada casa ya dice su segmento.
  const conRotulos = permitirRotulos && ancho >= ANCHO_CON_ROTULOS;
  const viewBox = encuadre(b, u, conRotulos, cimaY);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const [, , w, h] = viewBox.split(' ').map(Number);
    const medir = () => {
      const r = el.getBoundingClientRect();
      setAncho(Math.round(r.width));
      const escala = Math.min(r.width / w, r.height / h);
      // Solo cambia si la diferencia se nota: el encuadre depende de u y no debe oscilar
      if (escala > 0) setU((p) => (Math.abs(1 / escala - p) / p > 0.01 ? 1 / escala : p));
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, viewBox]);
  return { u, viewBox, conRotulos };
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
  soloVer = false,
  descripcion,
}: Props) {
  const ref = useRef<SVGSVGElement>(null);
  const primera = useRef(true);
  const [senalada, setSenalada] = useState<string | null>(null);
  const barrio = useMemo(() => construirBarrio(casas), [casas]);
  const porId = useMemo(() => new Map(casas.map((c) => [c.id, c])), [casas]);
  const segSenalado = senalada ? porId.get(senalada)?.segmento : undefined;
  const cima = barrio.figuras.find((f) => f.tipo === 'zona' && f.hogar === seleccion);
  const { u, viewBox, conRotulos } = useEncuadre(
    ref,
    barrio,
    !soloVer,
    seleccion ? (cima?.cy ?? null) : null,
  );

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
      viewBox={viewBox}
      className={s.barrioSvg}
      style={{ '--u': u } as CSSProperties}
      role={soloVer ? 'img' : 'group'}
      aria-label={descripcion ?? 'Barrio de ritmos: los hogares en 3D, agrupados por segmento.'}
    >
      {barrio.figuras.map((f, i) => {
        if (soloVer && f.tipo === 'zona') return null;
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
              aria-label={etiqueta?.(c) ?? c.id}
              onClick={() => onSeleccion?.(f.hogar!)}
              onMouseEnter={(e) => senalar(f.hogar!, e.currentTarget)}
              onMouseLeave={() => senalar(null, null)}
              onFocus={(e) => senalar(f.hogar!, e.currentTarget)}
              onBlur={() => senalar(null, null)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSeleccion?.(f.hogar!);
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
      {(conRotulos ? barrio.etiquetas : []).map((e) => (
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
