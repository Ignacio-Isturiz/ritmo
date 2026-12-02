/** Subsecciones (pestañas), iguales en PC y celular. */
import type { TabRuta } from '../ui';
import { RUTAS } from './routes';

export const TABS = {
  consumo: [
    { label: 'Cuándo', to: RUTAS.cliente.consumo },
    { label: 'En qué se va', to: RUTAS.cliente.pistas },
  ],
  plan: [
    { label: 'Mi plan', to: RUTAS.cliente.plan },
    { label: 'Simulador', to: RUTAS.cliente.simulador },
  ],
  recibo: [
    { label: 'Recibo explicado', to: RUTAS.cliente.recibo },
    { label: 'Mis pagos', to: RUTAS.cliente.pagos },
  ],
  hogares: [
    { label: 'Tabla ICE', to: RUTAS.epm.hogares },
    { label: 'Por producto', to: RUTAS.epm.productos },
  ],
  nino: [
    { label: 'Impacto', to: RUTAS.epm.nino },
    { label: 'Simulador', to: RUTAS.epm.ninoSimulador },
  ],
  analisis: [
    { label: 'Patrones', to: RUTAS.epm.analisis },
    { label: 'Relaciones', to: RUTAS.epm.relaciones },
    { label: 'Datos y método', labelCorto: 'Datos', to: RUTAS.epm.datos },
  ],
} satisfies Record<string, TabRuta[]>;
