import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { RoleProvider } from '../../app/RoleProvider';
import Hogares from './Hogares';

describe('Tabla ICE', () => {
  it('muestra «sin resultados» y permite limpiar filtros', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/epm/hogares']}>
        <RoleProvider rol="epm">
          <Hogares />
        </RoleProvider>
      </MemoryRouter>,
    );
    const campo = await screen.findByLabelText('Código', {}, { timeout: 8000 }); // carga perezosa del JSON
    await user.type(campo, 'H-9999');
    expect(screen.getByText('No encontramos «H-9999»')).toBeInTheDocument();
    expect(screen.getByText(/Tienes 1 filtro activo/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Limpiar filtros' }));
    expect(screen.queryByText('No encontramos «H-9999»')).not.toBeInTheDocument();
    expect(screen.getByText(/22 hogares · de mayor a menor consumo/)).toBeInTheDocument();
  }, 15_000);
});
