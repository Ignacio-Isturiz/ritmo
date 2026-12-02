import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useRef, useState, type ReactNode } from 'react';
import { HourStrip } from '../../charts/HourStrip';
import { esNoche, esPunta, SENALES } from '../../domain/catalogo';
import { hora as fmtHora, num } from '../../domain/formato';
import type { Pista } from '../../domain/types';
import { Chip, cx, prefiereMenosMovimiento } from '../../ui';
import s from '../escena.module.css';
import { House3D } from './House3D';

gsap.registerPlugin(useGSAP);

const FONDO_NOCHE = '#0E2A1C';
const FONDO_DIA = '#E3ECD9';

export function momento(h: number): string {
  if (esPunta(h)) return 'Hora punta';
  if (h < 6) return 'Madrugada';
  if (h < 12) return 'Mañana';
  if (h < 18) return 'Tarde';
  return 'Noche';
}

interface Props {
  perfil24: number[];
  pistas: Pista[];
  inyecta: boolean;
  horaInicial?: number;
  /** Con tira de 24 horas clicable. */
  interactiva?: boolean;
  /** Contenido fijo arriba (en la ficha EPM: el código del hogar). */
  cabeza?: ReactNode;
  pie?: ReactNode;
  className?: string;
  altoCasa?: number;
}

/** Escenario de la casa: la hora elegida cambia el día y la noche, los kWh y las señales activas. */
export function EscenaHogar({
  perfil24,
  pistas,
  inyecta,
  horaInicial = 20,
  interactiva = true,
  cabeza,
  pie,
  className,
}: Props) {
  const [h, setH] = useState(horaInicial);
  const noche = esNoche(h);
  const ref = useRef<HTMLDivElement>(null);
  const primera = useRef(true);
  useGSAP(
    () => {
      const bg = noche ? FONDO_NOCHE : FONDO_DIA;
      if (primera.current || prefiereMenosMovimiento()) {
        gsap.set(ref.current, { backgroundColor: bg });
        primera.current = false;
      } else gsap.to(ref.current, { backgroundColor: bg, duration: 0.5, ease: 'power1.inOut' });
    },
    { dependencies: [noche] },
  );
  const activas = pistas
    .filter((p) => p.confianza !== 'sin' && p.horas.includes(h) && p.senal !== 'solar')
    .slice(0, 3);
  const titulo = `${fmtHora(h)} · ${num(perfil24[h], 2)} kWh`;
  const mover = (d: number) => setH((x) => (x + d + 24) % 24);
  const colorBarra = (hh: number, sel: boolean) => {
    if (sel) return '#7AD400';
    if (esPunta(hh)) return '#D56B00';
    return noche ? '#3E5E4E' : '#AFC3A6';
  };
  const senales = activas.length > 0 && (
    <div className={s.senales}>
      {activas.map((p) => (
        <Chip key={p.senal} tono="escena">
          {SENALES[p.senal].nombre}
        </Chip>
      ))}
    </div>
  );

  return (
    <section ref={ref} className={cx(s.escena, !noche && s.dia, className)} aria-label="Tu ritmo de 24 horas">
      {cabeza}
      {interactiva && (
        <>
          <div className={cx(s.cabeza, s.cabezaPc)}>
            <div className={s.horaTitulo} aria-live="polite">
              <h2 className="t-24">{titulo}</h2>
              <span className={s.horaSub}>{momento(h)}</span>
            </div>
            {senales}
          </div>
          <div className={s.movilNav}>
            <button type="button" className={s.flecha} onClick={() => mover(-1)} aria-label="Hora anterior">
              ‹
            </button>
            <div className={s.centro} aria-live="polite">
              <h2 className="t-24">{titulo}</h2>
              <span className={s.horaSub}>{momento(h)}</span>
            </div>
            <button type="button" className={s.flecha} onClick={() => mover(1)} aria-label="Hora siguiente">
              ›
            </button>
          </div>
        </>
      )}
      <House3D
        noche={noche}
        inyecta={inyecta}
        produce={inyecta && !noche}
        descripcion={`Casa a las ${fmtHora(h)}: ${noche ? 'de noche, ventanas encendidas' : 'de día'}${inyecta ? ', con paneles solares' : ''}.`}
      />
      {interactiva && (
        <HourStrip
          valores={perfil24}
          seleccion={h}
          onSeleccion={setH}
          color={colorBarra}
          oscuro={noche}
          alto={64}
          etiqueta={(hh) => `${fmtHora(hh)}: ${num(perfil24[hh], 2)} kWh`}
          descripcion="Consumo por hora. Elige una hora para verla en la casa."
        />
      )}
      {pie}
    </section>
  );
}
