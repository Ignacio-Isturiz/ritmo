import SimboloCitrico from '../assets/logo/ritmo-simbolo-citrico.svg?react';
import SimboloVerde from '../assets/logo/ritmo-simbolo-verde.svg?react';
import { Icon3D, type Nombre3D, type Tono3D } from './Icon3D';

/** Nombres de la app → ícono 3D del kit v3. */
export const ICONO_3D = {
  inicio: 'inicio',
  consumo: 'consumo',
  nota: 'nota',
  pistas: 'energia',
  recibo: 'recibo',
  pagos: 'pagos',
  plan: 'plan',
  simulador: 'simulador',
  informe: 'informe',
  mas: 'mas',
  hogares: 'hogares',
  prioridades: 'prioridades',
  analisis: 'analisis',
  oportunidades: 'oportunidades',
  nino: 'impacto',
  reportes: 'reportes',
  alerta: 'alerta',
  bateria: 'bateria',
  comunidad: 'comunidad',
  energia: 'energia',
  tabla: 'tabla',
} as const satisfies Record<string, Nombre3D>;

export type IconName = keyof typeof ICONO_3D | 'chat' | 'chat-claro';

interface Props {
  name: IconName;
  size?: number;
  /** Tono del ícono 3D (por defecto verde, para fondos claros). */
  tone?: Tono3D;
  className?: string;
}

/** Íconos de la app: los 3D del kit v3. El del chat es el símbolo del logo. */
export function Icon({ name, size = 24, tone = 'green', className }: Props) {
  if (name === 'chat' || name === 'chat-claro') {
    const Simbolo = name === 'chat' ? SimboloCitrico : SimboloVerde;
    return <Simbolo width={size} height={size} className={className} aria-hidden="true" focusable="false" />;
  }
  return <Icon3D name={ICONO_3D[name]} tone={tone} size={size} className={className} />;
}
