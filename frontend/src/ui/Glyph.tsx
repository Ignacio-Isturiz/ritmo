import AltaPotencia from '../assets/glifos/alta-potencia.svg?react';
import CargaBase from '../assets/glifos/carga-base.svg?react';
import Dia from '../assets/glifos/dia.svg?react';
import Iluminacion from '../assets/glifos/iluminacion-tv.svg?react';
import Motores from '../assets/glifos/motores.svg?react';
import Solar from '../assets/glifos/solar.svg?react';
import Consumo from '../assets/iconos/consumo.svg?react';
import s from './ui.module.css';

/** `punta` usa el glifo «subida al anochecer»; `dia` es la loma del consumo de día; `consumo` es el ícono de barras. */
const GLIFOS = {
  base: CargaBase,
  potencia: AltaPotencia,
  motores: Motores,
  punta: Iluminacion,
  solar: Solar,
  dia: Dia,
  consumo: Consumo,
};
export type GlyphName = keyof typeof GLIFOS;

const CAJA = { md: s.glyph, sm: s.glyphSm, cuadro: s.glyphCuadro };
const TRAZO = { md: [40, 20], sm: [28, 14], cuadro: [32, 16] };
const ICONO = { md: 22, sm: 18, cuadro: 22 };

/**
 * Glifo de señal NILM: la forma del ícono es la forma de la señal. Caja de 56 × 44 (`cuadro`: 44 × 44,
 * la de las pistas) con su color al 8 %.
 */
export function Glyph({
  name,
  color,
  size = 'md',
}: {
  name: GlyphName;
  color: string;
  size?: 'md' | 'sm' | 'cuadro';
}) {
  const G = GLIFOS[name];
  const [w, h] = TRAZO[size];
  return (
    <span className={CAJA[size]} style={{ color, background: `${color}14` }} aria-hidden="true">
      {name === 'consumo' ? <G width={ICONO[size]} height={ICONO[size]} /> : <G width={w} height={h} />}
    </span>
  );
}
