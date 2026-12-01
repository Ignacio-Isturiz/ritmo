import { NavLink, Outlet, useNavigation } from 'react-router'

export function Layout() {
  const navegando = useNavigation().state === 'loading'
  return (
    <>
      <header className="cabecera">
        <NavLink to="/" className="marca">Ritmo</NavLink>
        <nav aria-label="Principal">
          <NavLink to="/" end>Hogares</NavLink>
          <NavLink to="/impacto">Impacto</NavLink>
        </nav>
      </header>
      <main className="contenido" aria-busy={navegando}>
        {navegando && <p className="cargando" role="status">Cargando…</p>}
        <Outlet />
      </main>
    </>
  )
}
