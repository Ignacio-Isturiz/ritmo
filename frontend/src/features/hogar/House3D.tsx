import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useRef } from 'react';
import CasaPaneles from '../../assets/casa/casa-con-paneles.svg?react';
import Casa from '../../assets/casa/casa.svg?react';
import { prefiereMenosMovimiento } from '../../ui';
import s from '../escena.module.css';

gsap.registerPlugin(useGSAP);

export const VENTANA_NOCHE = '#FFD978';
export const VENTANA_DIA = '#CFE3E8';

interface Props {
  noche: boolean;
  /** Los paneles solo aparecen si el hogar inyecta energía. */
  inyecta: boolean;
  /** Paneles produciendo (de día). */
  produce?: boolean;
  descripcion: string;
}

/**
 * Casa isométrica (src/assets/casa, en línea). De noche las ventanas se encienden con un pequeño
 * desfase entre ellas (GSAP, 0,45 s); con movimiento reducido el cambio es directo.
 */
export function House3D({ noche, inyecta, produce = false, descripcion }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const primera = useRef(true);
  useGSAP(
    () => {
      const raiz = ref.current;
      if (!raiz) return;
      const ventanas = raiz.querySelectorAll('.ventana');
      const lineas = raiz.querySelectorAll('.panel-linea');
      const fill = noche ? VENTANA_NOCHE : VENTANA_DIA;
      const stroke = produce ? '#7AD400' : '#9DB3BF';
      if (primera.current || prefiereMenosMovimiento()) {
        gsap.set(ventanas, { fill });
        gsap.set(lineas, { stroke });
        primera.current = false;
        return;
      }
      gsap.to(ventanas, { fill, duration: 0.45, stagger: 0.06, ease: 'power1.out' });
      gsap.to(lineas, { stroke, duration: 0.45 });
    },
    { scope: ref, dependencies: [noche, produce] },
  );
  const C = inyecta ? CasaPaneles : Casa;
  return (
    <div ref={ref} className={s.casa}>
      <C className={noche ? 'noche' : 'dia'} role="img" aria-label={descripcion} />
    </div>
  );
}
