import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { RhythmLines } from '../charts/RhythmLines';
import { itemActivo, itemActivoMovil, NAV, type ItemNav } from '../config/nav';
import { RUTAS } from '../config/routes';
import { epmService } from '../services/epmService';
import { useServicio } from '../services/useServicio';
import { cx, Icon } from '../ui';
import { Logo } from '../ui/Logo';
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

function ItemMenu({ it, activo }: { it: ItemNav; activo: boolean }) {
  return (
    <li>
      <NavLink
        to={it.to}
        end={it.end}
        className={cx(s.navItem, activo && s.navItemActivo)}
        aria-current={activo ? 'page' : undefined}
      >
        <Icon name={it.icon === 'chat' && activo ? 'chat-claro' : it.icon} />
        <span>{it.label}</span>
      </NavLink>
    </li>
  );
}

export function Sidebar() {
  const { rol, hogarId, cambiarHogar } = useRol();
  const nav = NAV[rol];
  const { pathname } = useLocation();
  const activo = itemActivo(rol, pathname, useDesde());
  const perfil = usePerfilFirma();
  return (
    <aside className={s.sidebar} aria-label="Menú principal">
      <Link to={nav.inicio} className={s.logo} aria-label="ritmo, ir al inicio">
        <Logo sobreOscuro alto={38} />
      </Link>
      <div className={s.rolCard}>
        <span>{cambiarHogar ? 'Cliente' : nav.rolTexto(hogarId)}</span>
        <Link to={RUTAS.selector} aria-label="Cambiar de rol">
          Cambiar
        </Link>
        {hogarId && cambiarHogar && (
          <SelectorHogar valor={hogarId} onCambiar={cambiarHogar} oscuro className={s.selectorMenu} />
        )}
      </div>
      <nav aria-label="Secciones">
        <ul className={s.navList}>
          {nav.principales.map((it) => (
            <ItemMenu key={it.id} it={it} activo={activo === it.id} />
          ))}
        </ul>
        {/* «Más» solo existe en celular (barra inferior); aquí basta una línea entre los dos grupos */}
        <hr className={s.separador} />
        <ul className={s.navList} aria-label="Otras secciones">
          {nav.mas.map((it) => (
            <ItemMenu key={it.id} it={it} activo={activo === it.id} />
          ))}
        </ul>
      </nav>
      <div className={s.pie}>
        {perfil && <RhythmLines perfil={perfil} alto={56} opacidad={0.7} />}
        <span>{nav.firma}</span>
      </div>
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
              <Icon name={it.icon} />
            </span>
            <span>{it.labelCorto ?? it.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell() {
  return (
    <GuiaProvider>
      <div className={s.shell}>
        <Sidebar />
        <main className={s.main} id="contenido">
          <Outlet />
        </main>
        <BottomNav />
      </div>
      <Asistente />
    </GuiaProvider>
  );
}
