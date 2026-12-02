import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { Rol } from '../config/nav';
import { crearClienteService, type ClienteService } from '../services/clienteService';

interface ContextoRol {
  rol: Rol;
  /** Hogar del rol Cliente. */
  hogarId?: string;
  cliente?: ClienteService;
  cambiarHogar?: (id: string) => void;
}

const Ctx = createContext<ContextoRol | null>(null);

export function RoleProvider({
  rol,
  hogarId,
  cambiarHogar,
  children,
}: {
  rol: Rol;
  hogarId?: string;
  cambiarHogar?: (id: string) => void;
  children: ReactNode;
}) {
  const valor = useMemo<ContextoRol>(
    () => ({
      rol,
      hogarId,
      cambiarHogar,
      cliente: rol === 'cliente' && hogarId ? crearClienteService(hogarId) : undefined,
    }),
    [rol, hogarId, cambiarHogar],
  );
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useRol(): ContextoRol {
  const c = useContext(Ctx);
  if (!c) throw new Error('useRol fuera de RoleProvider');
  return c;
}

/** Servicio del cliente (solo dentro del rol Cliente). */
export function useCliente(): ClienteService {
  const c = useRol().cliente;
  if (!c) throw new Error('useCliente solo en el rol Cliente');
  return c;
}
