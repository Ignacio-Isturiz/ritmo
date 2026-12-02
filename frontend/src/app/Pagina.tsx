import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { NAV } from '../config/nav';
import { RUTAS } from '../config/routes';
import { cx } from '../ui';
import { Simbolo } from '../ui/Logo';
import { useRol } from './RoleProvider';
import s from './shell.module.css';

interface Props {
  titulo: string;
  subtitulo?: ReactNode;
  /** Como máximo una acción arriba a la derecha (PC). */
  accion?: ReactNode;
  /** Título corto de la barra superior en celular. */
  tituloMovil?: string;
  /** Muestra «‹» en la barra superior del celular. */
  volver?: { to: string; texto: string };
  /** Subtítulo también visible en celular. */
  subtituloMovil?: boolean;
  oscura?: boolean;
  /** «oculto»: el encabezado de PC queda solo para lectores de pantalla (el chat tiene su propio saludo). */
  encabezadoPc?: 'visible' | 'oculto';
  children: ReactNode;
}

/**
 * Marco de cada pantalla: barra superior en celular (logo o «‹», título y chip de rol) y encabezado
 * en PC (título, subtítulo y una sola acción). El contenido es el mismo en ambos.
 */
export function Pagina({
  titulo,
  subtitulo,
  accion,
  tituloMovil,
  volver,
  subtituloMovil,
  oscura,
  encabezadoPc = 'visible',
  children,
}: Props) {
  const { rol, hogarId } = useRol();
  useEffect(() => {
    document.title = `${titulo} · RITMO`;
  }, [titulo]);
  return (
    <div className={cx(oscura && s.oscura)}>
      <header className={s.topbar}>
        {volver ? (
          <Link to={volver.to} className={s.volver} aria-label={`Volver a ${volver.texto}`}>
            ‹
          </Link>
        ) : (
          <Simbolo size={40} />
        )}
        <h1 className={cx('t-24', s.topTitulo)}>{tituloMovil ?? titulo}</h1>
        <Link to={RUTAS.selector} className={s.chipRol} aria-label="Cambiar de rol">
          {NAV[rol].chip(hogarId)}
        </Link>
      </header>
      <div className={cx(s.header, encabezadoPc === 'oculto' && 'sr-only')}>
        <div className={s.headerTexto}>
          {/* Solo uno de los dos h1 es visible (y accesible) a la vez: el otro tiene display:none */}
          <h1 className="t-24">{titulo}</h1>
          {subtitulo && <p className={s.subtitulo}>{subtitulo}</p>}
        </div>
        {accion}
      </div>
      {subtituloMovil && subtitulo && <p className={s.subMovil}>{subtitulo}</p>}
      <div className={s.contenido}>{children}</div>
    </div>
  );
}
