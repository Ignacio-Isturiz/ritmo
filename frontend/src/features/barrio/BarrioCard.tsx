import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useRef, useState } from 'react';
import { HourStrip } from '../../charts/HourStrip';
import { esNoche, esPunta, NIVEL_MORA, SEGMENTOS } from '../../domain/catalogo';
import { hora, num } from '../../domain/formato';
import type { HogarDatos } from '../../domain/types';
import { cx, prefiereMenosMovimiento } from '../../ui';
import s from '../escena.module.css';
import { Barrio3D, type CasaConPerfil } from './Barrio3D';

gsap.registerPlugin(useGSAP);

function colorHora(h: number, sel: boolean, noche: boolean): string {
  if (sel) return '#7AD400';
  if (esPunta(h)) return '#D56B00';
  return noche ? '#2F5A44' : '#AFC3A6';
}

export const aCasa = (h: HogarDatos): CasaConPerfil => ({
  id: h.id,
  segmento: h.segmento,
  kwhDia: h.kwhDia,
  ice: h.ice,
  riesgo: h.mora.nivel !== 'bajo',
  inyecta: h.inyecta,
  perfil24: h.perfil24,
});

interface Props {
  casas: CasaConPerfil[];
  perfilPromedio: number[];
  seleccion: string | null;
  onSeleccion: (id: string) => void;
  hogares: HogarDatos[];
}

/** Tarjeta del barrio: escenario de noche o de día según la hora, tira de 24 h y leyenda. */
export function BarrioCard({ casas, perfilPromedio, seleccion, onSeleccion, hogares }: Props) {
  const [h, setH] = useState(20);
  const noche = esNoche(h);
  const ref = useRef<HTMLElement>(null);
  const primera = useRef(true);
  useGSAP(
    () => {
      const bg = noche ? '#0E2A1C' : '#E3ECD9';
      if (primera.current || prefiereMenosMovimiento()) {
        gsap.set(ref.current, { backgroundColor: bg });
        primera.current = false;
      } else gsap.to(ref.current, { backgroundColor: bg, duration: 0.5 });
    },
    { dependencies: [noche] },
  );
  const porId = new Map(hogares.map((x) => [x.id, x]));
  return (
    <section
      ref={ref}
      className={cx(s.escena, !noche && s.dia)}
      aria-labelledby="barrio-titulo"
      style={{ height: '100%' }}
    >
      <div className={s.cabeza}>
        <h2 id="barrio-titulo" className="t-24">
          <span className="solo-pc">Barrio de ritmos · </span>
          {hora(h)}
        </h2>
        <span className="solo-pc" style={{ opacity: 0.85 }}>
          Agrupados por cómo consumen, no por dónde viven
        </span>
      </div>
      <div className={s.lienzo}>
        <Barrio3D
          casas={casas}
          hora={h}
          noche={noche}
          seleccion={seleccion}
          onSeleccion={onSeleccion}
          etiqueta={(c) => {
            const x = porId.get(c.id)!;
            return `${c.id}, ${SEGMENTOS[c.segmento].nombre}, ICE ${c.ice}, ${num(x.kwhMes)} kWh al mes, riesgo de mora ${NIVEL_MORA[x.mora.nivel].toLowerCase()}`;
          }}
        />
      </div>
      <HourStrip
        valores={perfilPromedio}
        seleccion={h}
        onSeleccion={setH}
        oscuro={noche}
        alto={44}
        eje={null}
        color={(hh, sel) => colorHora(hh, sel, noche)}
        etiqueta={(hh) => `${hora(hh)}: ${num(perfilPromedio[hh], 2)} kWh promedio`}
        descripcion="Consumo promedio por hora. Elige una hora para ver qué ventanas se encienden."
      />
      <div className={cx(s.leyendaBarrio, 'solo-pc')}>
        <div>
          <span>
            <i className={s.cuadro} style={{ background: '#7AD400' }} /> ICE 60+
          </span>
          <span>
            <i className={s.cuadro} style={{ background: '#D5A000' }} /> ICE &lt; 60
          </span>
          <span>
            <i className={s.punto} /> Riesgo de mora
          </span>
        </div>
        <span>Altura = consumo · ventana encendida = consumo alto a esa hora</span>
      </div>
    </section>
  );
}
