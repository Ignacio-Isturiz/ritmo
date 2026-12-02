/* Primitivas sin lógica de negocio. Los datos entran por props. */
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import {
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ElementType,
  type ReactNode,
} from 'react';
import { Link, NavLink, type LinkProps } from 'react-router-dom';
import { Icon, type IconName } from './Icon';
import s from './ui.module.css';

gsap.registerPlugin(useGSAP);

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

export const prefiereMenosMovimiento = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/* ---------------------------------------------------------------- Card */
type Tono = 'blanca' | 'oscura' | 'crema' | 'durazno';
export function Card({
  children,
  tono = 'blanca',
  className,
  style,
  as: As = 'section',
  plana,
  ...rest
}: {
  children: ReactNode;
  tono?: Tono;
  className?: string;
  style?: CSSProperties;
  as?: ElementType;
  plana?: boolean;
  'aria-label'?: string;
  'aria-labelledby'?: string;
}) {
  return (
    <As
      className={cx(
        s.card,
        tono === 'oscura' && s.cardDark,
        tono === 'crema' && s.cardCream,
        tono === 'durazno' && s.cardPeach,
        plana && s.cardFlat,
        className,
      )}
      style={style}
      {...rest}
    >
      {children}
    </As>
  );
}
export function CardTitle({
  children,
  id,
  as: As = 'h2',
}: {
  children: ReactNode;
  id?: string;
  as?: ElementType;
}) {
  return (
    <As className={s.cardTitle} id={id}>
      {children}
    </As>
  );
}
export function CardHead({ children }: { children: ReactNode }) {
  return <div className={s.cardHead}>{children}</div>;
}

/* ---------------------------------------------------------------- Button */
export type Variante = 'primary' | 'outline' | 'lime' | 'dark' | 'ghostDark';
interface BtnProps {
  variante?: Variante;
  pequeno?: boolean;
  bloque?: boolean;
  icono?: IconName;
}
export function Button({
  variante = 'primary',
  pequeno,
  bloque,
  icono,
  className,
  children,
  type = 'button',
  ...rest
}: BtnProps & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      className={cx(s.btn, s[variante], pequeno && s.btnSm, bloque && s.btnBlock, className)}
      {...rest}
    >
      {icono && <Icon name={icono} size={20} />}
      {children}
    </button>
  );
}
export function ButtonLink({
  variante = 'primary',
  pequeno,
  bloque,
  icono,
  className,
  children,
  ...rest
}: BtnProps & LinkProps) {
  return (
    <Link className={cx(s.btn, s[variante], pequeno && s.btnSm, bloque && s.btnBlock, className)} {...rest}>
      {icono && <Icon name={icono} size={20} />}
      {children}
    </Link>
  );
}
/** Enlace de texto verde con «›». */
export function TextLink({ children, claro, ...rest }: LinkProps & { claro?: boolean }) {
  return (
    <Link className={cx(s.link, claro && s.linkLime)} {...rest}>
      {children} <span aria-hidden="true">›</span>
    </Link>
  );
}

/* ---------------------------------------------------------------- Chip */
export type TonoChip =
  | 'bajo'
  | 'medio'
  | 'alto'
  | 'positivo'
  | 'atencion'
  | 'estimacion'
  | 'neutro'
  | 'oscuro'
  | 'lime'
  | 'escena';
export function Chip({
  tono = 'neutro',
  children,
  className,
}: {
  tono?: TonoChip;
  children: ReactNode;
  className?: string;
}) {
  return <span className={cx(s.chip, s[`c-${tono}`], className)}>{children}</span>;
}

/* ---------------------------------------------------------------- Tabs */
export interface TabRuta {
  label: string;
  /** Etiqueta corta para celular. */
  labelCorto?: string;
  to: string;
  end?: boolean;
}
/** Pestañas que son subsecciones (rutas). Se ajustan a varias líneas, nunca scroll horizontal. */
export function TabsRutas({ items, label }: { items: TabRuta[]; label: string }) {
  return (
    <nav aria-label={label} className={s.tabs}>
      {items.map((t) => (
        <NavLink
          key={t.to}
          to={t.to}
          end={t.end ?? true}
          replace
          className={({ isActive }) => cx(s.tab, isActive && s.tabActive)}
        >
          {t.labelCorto ? (
            <>
              <span className="solo-pc">{t.label}</span>
              <span className="solo-movil">{t.labelCorto}</span>
            </>
          ) : (
            t.label
          )}
        </NavLink>
      ))}
    </nav>
  );
}
/** Pestañas locales (sin cambiar de ruta). */
export function Tabs<T extends string>({
  items,
  valor,
  onCambio,
  label,
  className,
}: {
  items: { id: T; label: string }[];
  valor: T;
  onCambio: (v: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <div role="tablist" aria-label={label} className={cx(s.tabs, className)}>
      {items.map((t) => (
        <button
          key={t.id}
          role="tab"
          type="button"
          aria-selected={valor === t.id}
          className={cx(s.tab, valor === t.id && s.tabActive)}
          onClick={() => onCambio(t.id)}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------- Medidores de marcas */
/** Medidor de 20 marcas (nunca una barra continua). */
export function Ticks({
  valor,
  max = 100,
  total = 20,
  color,
  label,
}: {
  valor: number;
  max?: number;
  total?: number;
  color?: string;
  label?: string;
}) {
  const on = Math.round((Math.max(0, Math.min(valor, max)) / max) * total);
  const c = color ?? (valor / max < 0.5 ? 'var(--orange)' : 'var(--green)');
  return (
    <span className={s.ticks} role="img" aria-label={label ?? `${Math.round(valor)} de ${max}`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={s.tick} style={i < on ? { background: c } : undefined} />
      ))}
    </span>
  );
}
/** Confianza de una pista: 3 marcas + texto (no solo color). */
export function Confianza({ marcas, texto, color }: { marcas: number; texto: string; color?: string }) {
  return (
    <span className={s.conf} style={{ color }}>
      <span className={s.confTicks} aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span key={i} className={i < marcas ? s.on : undefined} />
        ))}
      </span>
      <span style={{ color: 'var(--ink)' }}>{texto}</span>
    </span>
  );
}

/* ---------------------------------------------------------------- Cifra */
/** Cifra protagonista de 56 px. Cuenta hasta su valor la primera vez que aparece (GSAP). */
export function Cifra({
  valor,
  formato,
  unidad,
  prefijo,
  color,
  mediana,
  grandeEnMovil,
  className,
}: {
  valor: number;
  formato: (x: number) => string;
  unidad?: ReactNode;
  prefijo?: ReactNode;
  color?: string;
  /** Cifra secundaria de 24 px. */
  mediana?: boolean;
  /** Mantiene 56 px también en celular (por defecto baja a 24). */
  grandeEnMovil?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const yaConto = useRef(false);
  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      if (yaConto.current || mediana || prefiereMenosMovimiento()) {
        el.textContent = formato(valor);
        return;
      }
      yaConto.current = true;
      const o = { v: 0 };
      gsap.to(o, {
        v: valor,
        duration: 0.9,
        ease: 'power2.out',
        onUpdate: () => {
          el.textContent = formato(o.v);
        },
        onComplete: () => {
          el.textContent = formato(valor);
        },
      });
    },
    { dependencies: [valor] },
  );
  const final = formato(valor);
  return (
    <span className={cx(s.cifra, mediana && s.cifraMed, grandeEnMovil && s.cifraGrande, className)}>
      <span className="sr-only">
        {typeof prefijo === 'string' ? prefijo : ''}
        {final} {typeof unidad === 'string' ? unidad : ''}
      </span>
      <span className={s.cifraNum} style={{ color }} aria-hidden="true">
        {prefijo}
        <span ref={ref}>{final}</span>
      </span>
      {unidad && (
        <span className={s.cifraUnidad} aria-hidden="true">
          {unidad}
        </span>
      )}
    </span>
  );
}
export function Stat({ label, children, nota }: { label: ReactNode; children: ReactNode; nota?: ReactNode }) {
  return (
    <div className={s.stat}>
      <span className={s.statLabel}>{label}</span>
      {children}
      {nota && <span className={s.statLabel}>{nota}</span>}
    </div>
  );
}

/* ---------------------------------------------------------------- Estados */
export function EmptyState({
  titulo,
  texto,
  icono,
  acciones,
  variante = 'neutro',
  children,
  etiqueta,
}: {
  titulo: ReactNode;
  texto?: ReactNode;
  icono?: ReactNode;
  acciones?: ReactNode;
  variante?: 'neutro' | 'positivo' | 'error';
  children?: ReactNode;
  etiqueta?: string;
}) {
  return (
    <div
      className={cx(
        s.empty,
        variante === 'positivo' && s.emptyPositivo,
        variante === 'error' && s.emptyError,
      )}
      role={variante === 'error' ? 'alert' : 'status'}
      aria-label={etiqueta}
    >
      {icono && <span className={s.emptyIcon}>{icono}</span>}
      <h2 className={s.cardTitle}>{titulo}</h2>
      {texto && <p className="muted">{texto}</p>}
      {children}
      {acciones && <div className={s.emptyActions}>{acciones}</div>}
    </div>
  );
}
/** «Sin evidencia»: punteado y neutro, nunca rojo. */
export function SinEvidencia({ children }: { children: ReactNode }) {
  return <div className={s.emptyDashed}>{children}</div>;
}
export function Skeleton({
  alto = 20,
  ancho = '100%',
  tarjeta,
  style,
}: {
  alto?: number | string;
  ancho?: number | string;
  tarjeta?: boolean;
  style?: CSSProperties;
}) {
  return (
    <div
      className={cx(s.skel, tarjeta && s.skelCard)}
      style={{ height: alto, width: ancho, ...style }}
      aria-hidden="true"
    />
  );
}

/* ---------------------------------------------------------------- Controles */
export function Segmented<T extends string | number>({
  opciones,
  valor,
  onCambio,
  label,
}: {
  opciones: { valor: T; label: string }[];
  valor: T;
  onCambio: (v: T) => void;
  label: string;
}) {
  return (
    <div className={s.segmented} role="group" aria-label={label}>
      {opciones.map((o) => (
        <button
          key={String(o.valor)}
          type="button"
          className={s.segBtn}
          aria-pressed={valor === o.valor}
          onClick={() => onCambio(o.valor)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
export function Slider({
  valor,
  min,
  max,
  paso = 1,
  onCambio,
  label,
  texto,
}: {
  valor: number;
  min: number;
  max: number;
  paso?: number;
  onCambio: (v: number) => void;
  label: string;
  texto?: string;
}) {
  const pos = `${((valor - min) / (max - min)) * 100}%`;
  return (
    <input
      type="range"
      className={s.slider}
      style={{ ['--pos' as string]: pos }}
      min={min}
      max={max}
      step={paso}
      value={valor}
      aria-label={label}
      aria-valuetext={texto}
      onChange={(e) => onCambio(Number(e.target.value))}
    />
  );
}
export function Campo({
  label,
  valor,
  onCambio,
  placeholder,
  blanco,
  onEnter,
  inputMode,
}: {
  label: string;
  valor: string;
  onCambio: (v: string) => void;
  placeholder?: string;
  blanco?: boolean;
  onEnter?: () => void;
  inputMode?: 'text' | 'search';
}) {
  const id = useId();
  return (
    <div className={cx(s.field, blanco && s.fieldWhite)}>
      <label htmlFor={id} className={s.fieldLabel}>
        {label}
      </label>
      <input
        id={id}
        className={s.fieldInput}
        value={valor}
        placeholder={placeholder}
        inputMode={inputMode}
        autoComplete="off"
        onChange={(e) => onCambio(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onEnter?.();
        }}
      />
    </div>
  );
}
export function Selector<T extends string>({
  label,
  valor,
  opciones,
  onCambio,
  blanco,
}: {
  label: string;
  valor: T;
  opciones: { valor: T; label: string }[];
  onCambio: (v: T) => void;
  blanco?: boolean;
}) {
  const id = useId();
  return (
    <div className={cx(s.field, blanco && s.fieldWhite)}>
      <label htmlFor={id} className={s.fieldLabel}>
        {label}
      </label>
      <select id={id} className={s.select} value={valor} onChange={(e) => onCambio(e.target.value as T)}>
        {opciones.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}
/** Franja blanca con un chip a la izquierda: «Aviso», «Estimación, no promesa». */
export function Aviso({
  chip,
  tono = 'estimacion',
  children,
}: {
  chip: string;
  tono?: TonoChip;
  children: ReactNode;
}) {
  return (
    <div className={s.aviso}>
      <Chip tono={tono}>{chip}</Chip>
      <span>{children}</span>
    </div>
  );
}

export { Icon, cx };
export type { IconName };
