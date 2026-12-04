/* Primitivas sin lógica de negocio. Los datos entran por props. */
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ElementType,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { Link, NavLink, type LinkProps } from 'react-router-dom';
import { Icon, ICONO_3D, type IconName } from './Icon';
import { Icon3D, IconTile, type Nombre3D, type TipoTile, type Tono3D } from './Icon3D';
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
  /** Ancla para el recorrido guiado y «¿Qué es esto?». */
  'data-guia'?: string;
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
  alto,
}: {
  valor: number;
  max?: number;
  total?: number;
  color?: string;
  label?: string;
  /** Alto de las marcas en px (por defecto 20). */
  alto?: number;
}) {
  const on = Math.round((Math.max(0, Math.min(valor, max)) / max) * total);
  const c = color ?? (valor / max < 0.5 ? 'var(--orange)' : 'var(--green)');
  return (
    <span
      className={s.ticks}
      style={alto ? { height: alto } : undefined}
      role="img"
      aria-label={label ?? `${Math.round(valor)} de ${max}`}
    >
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
  colorUnidad,
  mediana,
  grandeEnMovil,
  className,
  textoPrefijo,
}: {
  valor: number;
  formato: (x: number) => string;
  unidad?: ReactNode;
  prefijo?: ReactNode;
  /** Lo que dice el prefijo cuando es un elemento (p. ej. un «$» pequeño): lo leen los lectores de pantalla. */
  textoPrefijo?: string;
  color?: string;
  /** Color de la unidad (por defecto, gris; blanco en tarjeta oscura). */
  colorUnidad?: string;
  /** Cifra secundaria de 24 px. */
  mediana?: boolean;
  /** Mantiene 56 px también en celular (por defecto baja a 24). */
  grandeEnMovil?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const caja = useRef<HTMLSpanElement>(null);
  const numero = useRef<HTMLSpanElement>(null);
  const yaConto = useRef(false);
  const final = formato(valor);
  useAjusteAncho(caja, numero, final);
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
  return (
    <span
      ref={caja}
      className={cx(s.cifra, mediana && s.cifraMed, grandeEnMovil && s.cifraGrande, className)}
    >
      <span className="sr-only">
        {typeof prefijo === 'string' ? prefijo : (textoPrefijo ?? '')}
        {final} {typeof unidad === 'string' ? unidad : ''}
      </span>
      <span ref={numero} className={s.cifraNum} style={{ color }} aria-hidden="true">
        {prefijo}
        <span ref={ref}>{final}</span>
      </span>
      {unidad && (
        <span className={s.cifraUnidad} style={{ color: colorUnidad }} aria-hidden="true">
          {unidad}
        </span>
      )}
    </span>
  );
}
/**
 * Si la cifra no cabe en el ancho de su contenedor (zoom alto, tarjeta estrecha), baja su tamaño
 * en proporción con la variable --ajuste, en vez de salirse de la tarjeta. El ancho natural se mide con
 * el texto final, antes de que empiece el conteo.
 */
function useAjusteAncho(
  caja: RefObject<HTMLSpanElement | null>,
  numero: RefObject<HTMLSpanElement | null>,
  texto: string,
) {
  useLayoutEffect(() => {
    const el = caja.current;
    const n = numero.current;
    const padre = el?.parentElement;
    if (!el || !n || !padre || typeof ResizeObserver === 'undefined') return;
    // La cifra y su unidad van en una línea. Si no caben, el número se achica un poco; si tuviera que
    // achicarse mucho (unidad larga en tarjeta estrecha), la unidad baja a la línea de abajo.
    let natural = 0;
    let resto = 0;
    const medir = () => {
      el.style.removeProperty('--ajuste');
      delete el.dataset.apilada;
      natural = n.scrollWidth;
      resto = Math.max(0, el.scrollWidth - natural);
    };
    const ajustar = () => {
      const cs = getComputedStyle(padre);
      const ancho = padre.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const enLinea = ancho - resto;
      const apilar = resto > 0 && natural > enLinea && (enLinea <= 0 || enLinea / natural < 0.6);
      if (apilar) el.dataset.apilada = '';
      else delete el.dataset.apilada;
      const libre = apilar ? ancho : enLinea;
      if (natural > libre && libre > 0) el.style.setProperty('--ajuste', (libre / natural).toFixed(3));
      else el.style.removeProperty('--ajuste');
    };
    medir();
    ajustar();
    // El tamaño base cambia con los cortes de pantalla (56 → 24 px en celular): se vuelve a medir
    // solo cuando el texto ya es el final, para no medir a mitad del conteo.
    const ro = new ResizeObserver(() => {
      if (n.textContent?.endsWith(texto)) medir();
      ajustar();
    });
    ro.observe(padre);
    return () => ro.disconnect();
  }, [caja, numero, texto]);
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

type IconoApp = Exclude<IconName, 'chat' | 'chat-claro'>;

/**
 * Tarjeta de cifra v3: cuadro 3D + etiqueta (y un chip opcional a la derecha), la cifra de 56 con su
 * unidad de 24 y una nota de 15. `oscura` la pinta en tinta con la cifra en cítrico.
 * Pasa `valor`/`formato` para una Cifra, o `children` para algo propio en su lugar.
 */
export function StatCard({
  icono,
  label,
  chip,
  valor,
  formato,
  unidad,
  color,
  nota,
  oscura,
  tonoIcono,
  className,
  children,
  ...rest
}: {
  icono: IconoApp;
  /** Color del ícono 3D (por defecto el del tipo de tarjeta). */
  tonoIcono?: Tono3D;
  label: ReactNode;
  chip?: ReactNode;
  valor?: number;
  formato?: (x: number) => string;
  unidad?: ReactNode;
  color?: string;
  nota?: ReactNode;
  oscura?: boolean;
  className?: string;
  children?: ReactNode;
  'aria-label'?: string;
  'data-guia'?: string;
}) {
  return (
    <Card tono={oscura ? 'oscura' : 'blanca'} className={cx(s.statCard, className)} {...rest}>
      <div className={s.statHead}>
        <span className={s.statTitulo}>
          <IconTile kind={oscura ? 'dark' : 'light'} name={ICONO_3D[icono]} tone={tonoIcono} />
          <span className={s.statLabel}>{label}</span>
        </span>
        {chip}
      </div>
      {valor != null && formato ? (
        <Cifra
          valor={valor}
          formato={formato}
          unidad={unidad}
          color={color ?? (oscura ? 'var(--lime)' : undefined)}
          grandeEnMovil
        />
      ) : (
        children
      )}
      {nota && <p className={s.statNota}>{nota}</p>}
    </Card>
  );
}

export interface ItemAlerta {
  icono: IconoApp;
  titulo: ReactNode;
  texto?: ReactNode;
  /** «alerta» pinta el ícono en naranja. */
  tono?: 'normal' | 'alerta';
  /** Si se da, la fila entera es un enlace. */
  to?: string;
}

/** Tarjeta verde de avisos / alertas (#007934) con un enlace «Ver todas ›» arriba a la derecha. */
export function AlertCard({
  titulo,
  enlace,
  items,
  vacio,
  className,
  ...rest
}: {
  titulo: string;
  enlace?: { to: string; texto: string };
  items: ItemAlerta[];
  /** Texto cuando no hay nada que avisar. */
  vacio?: ReactNode;
  className?: string;
  'data-guia'?: string;
}) {
  const id = useId();
  return (
    <section
      className={cx(s.card, s.alertCard, className)}
      aria-labelledby={rest['data-guia'] ? undefined : id}
      {...rest}
    >
      <div className={s.alertHead}>
        <h2 className={s.cardTitle} id={id}>
          {titulo}
        </h2>
        {enlace && (
          <Link to={enlace.to} className={s.alertLink}>
            {enlace.texto} <span aria-hidden="true">›</span>
          </Link>
        )}
      </div>
      {items.length === 0 && vacio && <p>{vacio}</p>}
      <ul className={s.alertLista}>
        {items.map((it, i) => {
          const cuerpo = (
            <>
              <IconTile
                kind="onGreen"
                name={ICONO_3D[it.icono]}
                tone={it.tono === 'alerta' ? 'orange' : 'green'}
              />
              <span className={s.alertTexto}>
                <strong>{it.titulo}</strong>
                {it.texto && <span>{it.texto}</span>}
              </span>
            </>
          );
          return (
            <li key={i}>
              {it.to ? (
                <Link to={it.to} className={s.alertFila}>
                  {cuerpo}
                </Link>
              ) : (
                <div className={s.alertFila}>{cuerpo}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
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
export function SinEvidencia({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx(s.emptyDashed, className)}>{children}</div>;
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
/**
 * Lista desplegable con el estilo del sistema (el `<select>` nativo no deja dar estilo a sus opciones).
 * Patrón «combobox de solo selección» de WAI-ARIA: flechas, Inicio/Fin, Enter/Espacio y Escape.
 */
export function Selector<T extends string>({
  label,
  valor,
  opciones,
  onCambio,
  blanco,
  oscuro,
  rotuloOculto,
  className,
  placeholder,
}: {
  className?: string;
  label: string;
  /** Si no coincide con ninguna opción, se muestra `placeholder`. */
  valor: T;
  /** Texto cuando aún no hay nada elegido (p. ej. «Ir a un hogar»). */
  placeholder?: string;
  opciones: { valor: T; label: string }[];
  onCambio: (v: T) => void;
  blanco?: boolean;
  /** Sobre fondo oscuro (menú lateral). */
  oscuro?: boolean;
  /** El rótulo solo lo leen los lectores de pantalla. */
  rotuloOculto?: boolean;
}) {
  const id = useId();
  const raiz = useRef<HTMLDivElement>(null);
  const lista = useRef<HTMLUListElement>(null);
  const [abierto, setAbierto] = useState(false);
  const indice = opciones.findIndex((o) => o.valor === valor);
  const elegido = Math.max(0, indice);
  const sinElegir = indice < 0 && placeholder != null;
  const [activo, setActivo] = useState(elegido);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => {
      if (!raiz.current?.contains(e.target as Node)) setAbierto(false);
    };
    document.addEventListener('mousedown', fuera);
    return () => document.removeEventListener('mousedown', fuera);
  }, [abierto]);

  // Desplaza solo la lista (no la página) para que la opción activa quede a la vista
  useEffect(() => {
    const ul = lista.current;
    const el = ul?.querySelector<HTMLElement>(`[data-i="${activo}"]`);
    if (!abierto || !ul || !el) return;
    if (el.offsetTop < ul.scrollTop) ul.scrollTop = el.offsetTop - 6;
    else if (el.offsetTop + el.offsetHeight > ul.scrollTop + ul.clientHeight)
      ul.scrollTop = el.offsetTop + el.offsetHeight - ul.clientHeight + 6;
  }, [abierto, activo]);

  const [haciaArriba, setHaciaArriba] = useState(false);
  const abrir = () => {
    const r = raiz.current?.getBoundingClientRect();
    setHaciaArriba(!!r && window.innerHeight - r.bottom < 300 && r.top > window.innerHeight - r.bottom);
    setActivo(elegido);
    setAbierto(true);
  };
  const elegir = (i: number) => {
    onCambio(opciones[i].valor);
    setAbierto(false);
  };
  const actual = abierto ? activo : elegido;
  /** A qué opción lleva cada tecla de movimiento. */
  const destino: Record<string, number> = {
    ArrowDown: abierto ? activo + 1 : elegido,
    ArrowUp: abierto ? activo - 1 : elegido,
    Home: 0,
    End: opciones.length - 1,
  };
  const tecla = (e: ReactKeyboardEvent) => {
    if (e.key in destino) {
      e.preventDefault();
      if (!abierto) abrir();
      setActivo(Math.max(0, Math.min(opciones.length - 1, destino[e.key])));
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (abierto) elegir(actual);
      else abrir();
      return;
    }
    if (abierto && (e.key === 'Escape' || e.key === 'Tab')) {
      if (e.key === 'Escape') e.preventDefault();
      setAbierto(false);
    }
  };

  return (
    <div
      ref={raiz}
      className={cx(
        s.field,
        s.selector,
        blanco && s.fieldWhite,
        oscuro && s.selectorOscuro,
        abierto && s.selectorAbierto,
        className,
      )}
    >
      <span id={`${id}-l`} className={rotuloOculto ? 'sr-only' : s.fieldLabel}>
        {label}
      </span>
      <button
        type="button"
        role="combobox"
        className={s.select}
        aria-haspopup="listbox"
        aria-expanded={abierto}
        aria-controls={`${id}-o`}
        aria-labelledby={`${id}-l`}
        aria-activedescendant={abierto ? `${id}-${activo}` : undefined}
        onClick={() => (abierto ? setAbierto(false) : abrir())}
        onKeyDown={tecla}
      >
        {sinElegir ? placeholder : opciones[elegido]?.label}
      </button>
      {abierto && (
        <ul
          ref={lista}
          id={`${id}-o`}
          role="listbox"
          aria-labelledby={`${id}-l`}
          className={cx(s.opciones, haciaArriba && s.opcionesArriba)}
        >
          {opciones.map((o, i) => (
            // El foco se queda en el botón (aria-activedescendant); el ratón elige con clic.
            // eslint-disable-next-line jsx-a11y/click-events-have-key-events
            <li
              key={o.valor}
              id={`${id}-${i}`}
              data-i={i}
              role="option"
              aria-selected={i === indice}
              className={cx(s.opcion, i === activo && s.opcionActiva)}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActivo(i)}
              onClick={() => elegir(i)}
            >
              <span>{o.label}</span>
              {i === indice && (
                <span className={s.check} aria-hidden="true">
                  ✓
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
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

export { Icon, Icon3D, IconTile, ICONO_3D, cx };
export type { IconName, Nombre3D, TipoTile, Tono3D };
