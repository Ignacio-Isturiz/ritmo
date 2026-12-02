import { Route, Routes } from 'react-router-dom';
import Analisis from '../pages/epm/Analisis';
import Chat from '../pages/epm/Chat';
import Datos from '../pages/epm/Datos';
import Ficha from '../pages/epm/Ficha';
import Hogares from '../pages/epm/Hogares';
import Nino from '../pages/epm/Nino';
import NinoSimulador from '../pages/epm/NinoSimulador';
import Panel from '../pages/epm/Panel';
import Prioridades from '../pages/epm/Prioridades';
import Productos from '../pages/epm/Productos';
import Relaciones from '../pages/epm/Relaciones';
import Reportes from '../pages/epm/Reportes';
import Mas from '../pages/Mas';
import { NoEncontrada } from '../pages/NoEncontrada';
import { AppShell } from './AppShell';
import { RoleProvider } from './RoleProvider';

/** Rutas del rol EPM (se cargan con React.lazy al entrar al rol). */
export default function RutasEpm() {
  return (
    <RoleProvider rol="epm">
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Panel />} />
          <Route path="prioridades" element={<Prioridades />} />
          <Route path="hogar/:id" element={<Ficha />} />
          <Route path="hogares" element={<Hogares />} />
          <Route path="hogares/productos" element={<Productos />} />
          <Route path="nino" element={<Nino />} />
          <Route path="nino/simulador" element={<NinoSimulador />} />
          <Route path="analisis" element={<Analisis />} />
          <Route path="analisis/relaciones" element={<Relaciones />} />
          <Route path="analisis/datos" element={<Datos />} />
          <Route path="reportes" element={<Reportes />} />
          <Route path="chat" element={<Chat />} />
          <Route path="mas" element={<Mas />} />
          <Route path="*" element={<NoEncontrada />} />
        </Route>
      </Routes>
    </RoleProvider>
  );
}
