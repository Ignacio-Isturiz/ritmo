/**
 * Íconos con volumen del kit v3 (`assets/v3/ritmo-kit-v3/iconos-3d/<nombre>-<tono>.svg`).
 * - `Icon3D`: el ícono solo.
 * - `IconTile`: el cuadro 3D de 40 px con el ícono al 64 %, en el tono que le corresponde.
 */
import { useId, useLayoutEffect, useRef, type ComponentType, type RefObject, type SVGProps } from 'react';
import s from './icon3d.module.css';

type Svg = ComponentType<SVGProps<SVGSVGElement> & { ref?: RefObject<SVGSVGElement | null> }>;

const ARCHIVOS = import.meta.glob<Svg>('../assets/v3/ritmo-kit-v3/iconos-3d/*.svg', {
  eager: true,
  query: '?react',
  import: 'default',
});

export const NOMBRES_3D = [
  'alerta',
  'analisis',
  'bateria',
  'comunidad',
  'consumo',
  'energia',
  'hogares',
  'impacto',
  'informe',
  'inicio',
  'mas',
  'nota',
  'oportunidades',
  'pagos',
  'plan',
  'prioridades',
  'recibo',
  'reportes',
  'simulador',
  'tabla',
] as const;

export type Nombre3D = (typeof NOMBRES_3D)[number];
/** green: sobre cuadro claro · lime: sobre oscuro · ink: sobre cítrico · muted: menú · orange · white */
export type Tono3D = 'green' | 'lime' | 'ink' | 'muted' | 'orange' | 'white';

function componente(name: Nombre3D, tone: Tono3D): Svg | undefined {
  return ARCHIVOS[`../assets/v3/ritmo-kit-v3/iconos-3d/${name}-${tone}.svg`];
}

/**
 * prefixIds hace únicos los ids por archivo; además se renombran por instancia para que un ícono
 * oculto (p. ej. dentro de `.solo-movil`) nunca deje sin degradado a su gemelo visible.
 */
function useIdsPropios(ref: RefObject<SVGSVGElement | null>) {
  const sufijo = useId().replaceAll(':', '');
  useLayoutEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const mapa = new Map<string, string>();
    for (const el of svg.querySelectorAll('[id]')) {
      const nuevo = `${el.id}-${sufijo}`;
      mapa.set(el.id, nuevo);
      el.id = nuevo;
    }
    if (!mapa.size) return;
    for (const el of svg.querySelectorAll('*')) {
      for (const attr of ['fill', 'stroke', 'filter', 'clip-path', 'mask']) {
        const v = el.getAttribute(attr);
        const m = v && /^url\(#(.+)\)$/.exec(v);
        if (m && mapa.has(m[1])) el.setAttribute(attr, `url(#${mapa.get(m[1])})`);
      }
    }
  }, [ref, sufijo]);
}

export function Icon3D({
  name,
  tone = 'green',
  size = 24,
  className,
}: {
  name: Nombre3D;
  tone?: Tono3D;
  size?: number;
  className?: string;
}) {
  const ref = useRef<SVGSVGElement>(null);
  useIdsPropios(ref);
  const C = componente(name, tone);
  if (!C) return null;
  return (
    <C
      ref={ref}
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
      focusable="false"
      style={{ overflow: 'visible' }}
    />
  );
}

/** Cuadros del kit: claro, oscuro, cítrico (activo), sobre verde, menú apagado y durazno. */
export type TipoTile = 'light' | 'dark' | 'lime' | 'onGreen' | 'navOff' | 'peach';

const TONO_DEL_TILE: Record<TipoTile, Tono3D> = {
  light: 'green',
  dark: 'lime',
  lime: 'ink',
  onGreen: 'green',
  navOff: 'muted',
  peach: 'orange',
};

export function IconTile({
  kind = 'light',
  name,
  tone,
  size = 40,
  className,
}: {
  kind?: TipoTile;
  name: Nombre3D;
  /** Cambia el tono por defecto del cuadro (p. ej. una alerta naranja sobre cuadro blanco). */
  tone?: Tono3D;
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={[s.tile, `tile-${kind}`, className].filter(Boolean).join(' ')}
      style={{ width: size, height: size }}
    >
      <Icon3D name={name} tone={tone ?? TONO_DEL_TILE[kind]} size={Math.round(size * 0.64)} />
    </span>
  );
}
