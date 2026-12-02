/** Ilustraciones de la app que acompañan una respuesta. No representan cifras. */
import Barrio from '../../assets/barrio/barrio-22-hogares-sin-fondo.svg?react';
import CasaPanelesNoche from '../../assets/casa/casa-con-paneles-noche.svg?react';
import CasaPaneles from '../../assets/casa/casa-con-paneles.svg?react';
import CasaNoche from '../../assets/casa/casa-noche.svg?react';
import Casa from '../../assets/casa/casa.svg?react';
import { Glyph, type GlyphName } from '../../ui/Glyph';
import s from './chat.module.css';
import type { BloqueIlustracion } from './servidor';

const DIBUJOS = {
  casa: Casa,
  casa_paneles: CasaPaneles,
  casa_noche: CasaNoche,
  casa_paneles_noche: CasaPanelesNoche,
  barrio: Barrio,
};

const GLIFOS: Record<string, { glifo: GlyphName; color: string }> = {
  base: { glifo: 'base', color: '#007934' },
  punta: { glifo: 'punta', color: '#d56b00' },
  potencia: { glifo: 'potencia', color: '#8a6200' },
  motores: { glifo: 'motores', color: '#3f6f8f' },
  diurno: { glifo: 'consumo', color: '#8a6200' },
  solar: { glifo: 'solar', color: '#007934' },
};

export function Ilustracion({ b }: { b: BloqueIlustracion }) {
  const Dibujo = DIBUJOS[b.nombre as keyof typeof DIBUJOS];
  const pista = GLIFOS[b.nombre];
  const barrio = b.nombre === 'barrio';
  // El barrio va sobre fondo oscuro porque sus rótulos son blancos.
  const oscuro = barrio || b.nombre.endsWith('noche');
  return (
    <figure className={`${s.ilustracion} ${oscuro ? s.noche : ''}`}>
      {Dibujo && <Dibujo className={barrio ? `${s.dibujo} ${s.barrio}` : s.dibujo} aria-hidden="true" />}
      {pista && <Glyph name={pista.glifo} color={pista.color} />}
      <figcaption>
        {b.hogar && <strong>{b.hogar} · </strong>}
        {b.pie}
      </figcaption>
    </figure>
  );
}
