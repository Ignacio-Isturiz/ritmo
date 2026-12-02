import type { ComponentType, SVGProps } from 'react';
import Analisis from '../assets/iconos/analisis.svg?react';
import Consumo from '../assets/iconos/consumo.svg?react';
import ElNino from '../assets/iconos/el-nino.svg?react';
import Hogares from '../assets/iconos/hogares.svg?react';
import Informe from '../assets/iconos/informe-descargar.svg?react';
import Inicio from '../assets/iconos/inicio-panel.svg?react';
import Mas from '../assets/iconos/mas.svg?react';
import Nota from '../assets/iconos/nota.svg?react';
import Oportunidades from '../assets/iconos/oportunidades.svg?react';
import Pagos from '../assets/iconos/pagos.svg?react';
import Pistas from '../assets/iconos/pistas.svg?react';
import Plan from '../assets/iconos/plan.svg?react';
import Prioridades from '../assets/iconos/prioridades.svg?react';
import Recibo from '../assets/iconos/recibo.svg?react';
import Reportes from '../assets/iconos/reportes.svg?react';
import Simulador from '../assets/iconos/simulador.svg?react';
import SimboloCitrico from '../assets/logo/ritmo-simbolo-citrico.svg?react';
import SimboloVerde from '../assets/logo/ritmo-simbolo-verde.svg?react';

type Svg = ComponentType<SVGProps<SVGSVGElement> & { title?: string }>;

const ICONOS = {
  inicio: Inicio,
  consumo: Consumo,
  nota: Nota,
  pistas: Pistas,
  recibo: Recibo,
  pagos: Pagos,
  plan: Plan,
  simulador: Simulador,
  informe: Informe,
  mas: Mas,
  hogares: Hogares,
  prioridades: Prioridades,
  analisis: Analisis,
  oportunidades: Oportunidades,
  nino: ElNino,
  reportes: Reportes,
} satisfies Record<string, Svg>;

export type IconName = keyof typeof ICONOS | 'chat' | 'chat-claro';

interface Props {
  name: IconName;
  size?: number;
  className?: string;
}

/** Íconos propios (trazo de 2 px, `currentColor`). El del chat es el símbolo del logo. */
export function Icon({ name, size = 24, className }: Props) {
  if (name === 'chat' || name === 'chat-claro') {
    const Simbolo = name === 'chat' ? SimboloCitrico : SimboloVerde;
    return <Simbolo width={size} height={size} className={className} aria-hidden="true" focusable="false" />;
  }
  const C = ICONOS[name];
  return <C width={size} height={size} className={className} aria-hidden="true" focusable="false" />;
}
