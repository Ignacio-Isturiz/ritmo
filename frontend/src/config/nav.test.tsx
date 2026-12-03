/** La navegación debe tener las mismas opciones en PC (menú lateral) y celular (barra inferior + «Más»). */
import { render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { BottomNav, Sidebar } from '../app/AppShell';
import { RoleProvider } from '../app/RoleProvider';
import Mas from '../pages/Mas';
import { itemActivo, itemActivoMovil, NAV, type Rol } from './nav';

function conRol(rol: Rol, ui: ReactNode) {
  return render(
    <MemoryRouter>
      <RoleProvider rol={rol} hogarId={rol === 'cliente' ? 'H11' : undefined}>
        {ui}
      </RoleProvider>
    </MemoryRouter>,
  );
}
const nombres = (el: HTMLElement) =>
  within(el)
    .getAllByRole('link')
    .map((a) => a.textContent?.trim());

describe.each<Rol>(['cliente', 'epm'])('navegación del rol %s', (rol) => {
  const nav = NAV[rol];

  it('menú lateral: las 4 secciones y debajo las del grupo «Más», sin el rótulo «Más»', () => {
    conRol(rol, <Sidebar />);
    const secciones = screen.getByRole('navigation', { name: 'Secciones' });
    expect(nombres(secciones)).toEqual([...nav.principales, ...nav.mas].map((i) => i.label));
    expect(within(secciones).queryByText('Más')).not.toBeInTheDocument();
  });

  it('barra inferior: las mismas 4 secciones, en el mismo orden, y «Más»', () => {
    conRol(rol, <BottomNav />);
    expect(nombres(screen.getByRole('navigation', { name: 'Secciones' }))).toEqual([
      ...nav.principales.map((i) => i.labelCorto ?? i.label),
      'Más',
    ]);
  });

  it('la pantalla «Más» del celular tiene exactamente las opciones del grupo «Más»', () => {
    conRol(rol, <Mas />);
    const destinos = screen
      .getAllByRole('link')
      .map((a) => a.getAttribute('href'))
      .filter((h) => h !== '/');
    expect(destinos).toEqual(nav.mas.map((i) => i.to));
  });
});

describe('opción activa', () => {
  it('la ficha marca Prioridades si se abrió desde allí y Hogares si no', () => {
    expect(itemActivo('epm', '/epm/hogar/H21', 'prioridades')).toBe('prioridades');
    expect(itemActivo('epm', '/epm/hogar/H21')).toBe('hogares');
  });
  it('las subsecciones activan su sección', () => {
    expect(itemActivo('cliente', '/cliente/consumo/pistas')).toBe('consumo');
    expect(itemActivo('epm', '/epm/analisis/datos')).toBe('analisis');
  });
  it('en celular, las opciones del grupo «Más» encienden «Más»', () => {
    expect(itemActivoMovil('epm', '/epm/analisis/relaciones')).toBe('mas');
    expect(itemActivoMovil('cliente', '/cliente/informe')).toBe('mas');
    expect(itemActivoMovil('cliente', '/cliente')).toBe('inicio');
  });
});
