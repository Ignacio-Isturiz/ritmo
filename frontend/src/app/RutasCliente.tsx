import { Route, Routes } from 'react-router-dom';
import ConsumoCuando from '../pages/cliente/ConsumoCuando';
import ConsumoPistas from '../pages/cliente/ConsumoPistas';
import Informe from '../pages/cliente/Informe';
import Inicio from '../pages/cliente/Inicio';
import AbrirChat from '../features/guia/AbrirChat';
import Mas from '../pages/Mas';
import Nota from '../pages/cliente/Nota';
import Pagos from '../pages/cliente/Pagos';
import Plan from '../pages/cliente/Plan';
import PlanSimulador from '../pages/cliente/PlanSimulador';
import Recibo from '../pages/cliente/Recibo';
import { NoEncontrada } from '../pages/NoEncontrada';
import { useHogarElegido } from '../services/hogarElegido';
import { AppShell } from './AppShell';
import { RoleProvider } from './RoleProvider';

/** Rutas del rol Cliente (se cargan con React.lazy al entrar al rol). */
export default function RutasCliente() {
  const [hogarId, elegirHogar] = useHogarElegido();
  return (
    <RoleProvider rol="cliente" hogarId={hogarId} cambiarHogar={elegirHogar}>
      {/* La clave reinicia la pantalla (y el chat) al cambiar de hogar */}
      <Routes key={hogarId}>
        <Route element={<AppShell />}>
          <Route index element={<Inicio />} />
          <Route path="consumo" element={<ConsumoCuando />} />
          <Route path="consumo/pistas" element={<ConsumoPistas />} />
          <Route path="nota" element={<Nota />} />
          <Route path="plan" element={<Plan />} />
          <Route path="plan/simulador" element={<PlanSimulador />} />
          <Route path="recibo" element={<Recibo />} />
          <Route path="recibo/pagos" element={<Pagos />} />
          <Route path="informe" element={<Informe />} />
          <Route path="chat" element={<AbrirChat />} />
          <Route path="mas" element={<Mas />} />
          <Route path="*" element={<NoEncontrada />} />
        </Route>
      </Routes>
    </RoleProvider>
  );
}
