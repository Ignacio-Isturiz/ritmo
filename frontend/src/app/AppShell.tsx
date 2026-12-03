import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { RhythmLines } from '../charts/RhythmLines';
import { itemActivo, itemActivoMovil, NAV, type ItemNav } from '../config/nav';
import { RUTAS } from '../config/routes';
import { epmService } from '../services/epmService';
import { useServicio } from '../services/useServicio';
import { cx, Icon } from '../ui';
import { ICONO_3D } from '../ui/Icon';
import { IconTile } from '../ui/Icon3D';
import { Logo, Simbolo } from '../ui/Logo';
import { Asistente } from '../features/guia/Asistente';
import { GuiaProvider } from '../features/guia/GuiaProvider';
import { useRol } from './RoleProvider';
import { SelectorHogar } from './SelectorHogar';
import s from './shell.module.css';

function useDesde(): string | undefined {
  const { state } = useLocation() as { state: { desde?: string } | null };
  return state?.desde;
}

/** Perfil para la firma: el del hogar (Cliente) o el promedio de los 22 (EPM). */
function usePerfilFirma(): number[] | null {
  const { rol, cliente } = useRol();
  const r = useServicio<number[]>(
    () =>
      rol === 'cliente' && cliente
        ? cliente.hogar().then((h) => h.perfil24)
        : epmService.sistema().then((x) => x.perfilPromedio),
    [rol],
  );
  return r.estado === 'listo' ? r.datos : null;
}

const PLEGADO = 'ritmo.menu.plegado';

/** Menú lateral plegado (76 px) o abierto (236 px), recordado entre visitas. */
function useMenuPlegado(): [boolean, () => void] {
  const [plegado, setPlegado] = useState(() => {
    try {
      return localStorage.getItem(PLEGADO) === '1';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(PLEGADO, plegado ? '1' : '0');
    } catch {
      /* sin almacenamiento: el menú vuelve abierto en la próxima visita */
    }
  }, [plegado]);
  return [plegado, () => setPlegado((p) => !p)];
}

function ItemMenu({ it, activo, plegado }: { it: ItemNav; activo: boolean; plegado: boolean }) {
  return (
    <li>
      <NavLink
        to={it.to}
        end={it.end}
        className={cx(s.navItem, activo && s.navItemActivo)}
        aria-current={activo ? 'page' : undefined}
        title={plegado ? it.label : undefined}
      >
        <IconTile kind={activo ? 'lime' : 'navOff'} name={ICONO_3D[it.icon]} />
        <span className={plegado ? 'sr-only' : s.navTexto}>{it.label}</span>
      </NavLink>
    </li>
  );
}

function Chevrones() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M11 6l-6 6 6 6M19 6l-6 6 6 6"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** EPM: el mismo selector de hogar del cliente, en el menú; al elegir, abre la ficha de ese hogar. */
function IrAHogar() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const abierto = /^\/epm\/hogar\/([^/]+)/.exec(pathname)?.[1] ?? '';
  return (
    <div className={s.rolCard}>
      <SelectorHogar
        valor={abierto}
        label="Ir a la ficha de un hogar"
        placeholder="Ir a un hogar"
        onCambiar={(id) => navigate(RUTAS.epm.hogar(id), { state: { desde: 'hogares' } })}
        oscuro
        className={s.selectorMenu}
      />
    </div>
  );
}

export function Sidebar({ plegado = false, onPlegar }: { plegado?: boolean; onPlegar?: () => void }) {
  const { rol, hogarId, cambiarHogar } = useRol();
  const nav = NAV[rol];
  const { pathname } = useLocation();
  const activo = itemActivo(rol, pathname, useDesde());
  const perfil = usePerfilFirma();
  const rotulo = nav.rolTexto(hogarId);
  return (
    <aside className={cx(s.sidebar, plegado && s.sidebarPlegado)} aria-label="Menú principal">
      <div className={s.cabeza}>
        <Link to={nav.inicio} className={s.logo} aria-label="ritmo, ir al inicio">
          {plegado ? <Simbolo size={36} /> : <Logo sobreOscuro alto={36} />}
        </Link>
        <button
          type="button"
          className={s.plegar}
          onClick={onPlegar}
          aria-expanded={!plegado}
          aria-label={plegado ? 'Mostrar menú' : 'Ocultar menú'}
          title={plegado ? 'Mostrar menú' : 'Ocultar menú'}
        >
          <Chevrones />
        </button>
      </div>

      {plegado ? (
        <Link
          to={RUTAS.selector}
          className={s.rolMini}
          title={`${rotulo} · Cambiar`}
          aria-label={`${rotulo}. Cambiar`}
        >
          {hogarId ?? 'EPM'}
        </Link>
      ) : (
        <div className={s.rolCard}>
          {hogarId && cambiarHogar ? (
            <SelectorHogar valor={hogarId} onCambiar={cambiarHogar} oscuro className={s.selectorMenu} />
          ) : (
            <span>{rotulo}</span>
          )}
          <Link to={RUTAS.selector} aria-label="Cambiar de rol">
            Cambiar
          </Link>
        </div>
      )}
      {!plegado && rol === 'epm' && <IrAHogar />}

      <nav aria-label="Secciones" className={s.secciones}>
        <ul className={s.navList}>
          {nav.principales.map((it) => (
            <ItemMenu key={it.id} it={it} activo={activo === it.id} plegado={plegado} />
          ))}
        </ul>
        {/* Una línea separa los dos grupos (la palabra «Más» solo existe en la barra del celular) */}
        <hr className={s.separador} />
        <ul className={s.navList} aria-label="Otras secciones">
          {nav.mas.map((it) => (
            <ItemMenu key={it.id} it={it} activo={activo === it.id} plegado={plegado} />
          ))}
        </ul>
      </nav>
      {!plegado && (
        <div className={s.pie}>
          {perfil && <RhythmLines perfil={perfil} alto={56} opacidad={0.7} />}
          <span>{nav.firma}</span>
        </div>
      )}
    </aside>
  );
}

export function BottomNav() {
  const { rol } = useRol();
  const nav = NAV[rol];
  const { pathname } = useLocation();
  const activo = itemActivoMovil(rol, pathname, useDesde());
  const items: ItemNav[] = [...nav.principales, { id: 'mas', label: 'Más', to: nav.rutaMas, icon: 'mas' }];
  return (
    <nav className={s.bottom} aria-label="Secciones">
      {items.map((it) => {
        const on = activo === it.id;
        return (
          <Link
            key={it.id}
            to={it.to}
            className={cx(s.bItem, on && s.bItemActivo)}
            aria-current={on ? 'page' : undefined}
          >
            <span className={s.bIcon}>
              <Icon name={it.icon} tone={on ? 'ink' : 'muted'} />
            </span>
            <span>{it.labelCorto ?? it.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell() {
  const [plegado, plegar] = useMenuPlegado();
  return (
    <GuiaProvider>
      <div className={cx(s.shell, plegado && s.shellPlegado)}>
        <Sidebar plegado={plegado} onPlegar={plegar} />
        <main className={s.main} id="contenido">
          <Outlet />
        </main>
        <BottomNav />
      </div>
      <Asistente />
    </GuiaProvider>
  );
}
