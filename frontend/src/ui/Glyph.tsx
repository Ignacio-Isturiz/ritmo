import AltaPotencia from '../assets/glifos/alta-potencia.svg?react';
import CargaBase from '../assets/glifos/carga-base.svg?react';
import Iluminacion from '../assets/glifos/iluminacion-tv.svg?react';
import Motores from '../assets/glifos/motores.svg?react';
import Solar from '../assets/glifos/solar.svg?react';
import Consumo from '../assets/iconos/consumo.svg?react';
import s from './ui.module.css';

/** `punta` usa el glifo «subida al anochecer»; `consumo` es el ícono de barras (no hay glifo de día). */
const GLIFOS = {
  base: CargaBase,
  potencia: AltaPotencia,
  motores: Motores,
  punta: Iluminacion,
  solar: Solar,
  consumo: Consumo,
};
export type GlyphName = keyof typeof GLIFOS;

/** Glifo de señal NILM: la forma del ícono es la forma de la señal. Caja de 56 × 44 con su color al 8 %. */
export function Glyph({ name, color, size = 'md' }: { name: GlyphName; color: string; size?: 'md' | 'sm' }) {
  const G = GLIFOS[name];
  return (
    <span
      className={size === 'sm' ? s.glyphSm : s.glyph}
      style={{ color, background: `${color}14` }}
      aria-hidden="true"
    >
      {name === 'consumo' ? (
        <G width={size === 'sm' ? 18 : 22} height={size === 'sm' ? 18 : 22} />
      ) : (
        <G width={size === 'sm' ? 28 : 40} height={size === 'sm' ? 14 : 20} />
      )}
    </span>
  );
}
