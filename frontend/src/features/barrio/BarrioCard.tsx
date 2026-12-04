import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useRef, useState, type ReactNode } from 'react';
import { lecturaHora, useGlobo } from '../../charts/Globo';
import { HourStrip } from '../../charts/HourStrip';
import { esNoche, esPunta, NIVEL_MORA, SEGMENTOS } from '../../domain/catalogo';
import { hora, num } from '../../domain/formato';
import type { HogarDatos } from '../../domain/types';
import { cx, prefiereMenosMovimiento } from '../../ui';
import s from '../escena.module.css';
import { Barrio3D, type CasaConPerfil } from './Barrio3D';
import { ventanaEncendida } from './geometria';

gsap.registerPlugin(useGSAP);

/** Tira de 24 h: apagadas en verde, hora punta en naranja; la elegida, encendida. */
function colorHora(h: number, sel: boolean, noche: boolean): string {
  const punta = esPunta(h);
  if (sel) return punta ? '#D56B00' : '#7AD400';
  if (punta) return noche ? '#8A4A12' : '#F2B27A';
  return noche ? '#2F5240' : '#B9CDAE';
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
  /** Rótulo de vidrio arriba a la derecha (p. ej. el hogar seleccionado). */
  rotulo?: ReactNode;
}

/** Tarjeta del barrio: escenario de noche o de día según la hora, tira de 24 h y leyenda. */
export function BarrioCard({ casas, perfilPromedio, seleccion, onSeleccion, hogares, rotulo }: Props) {
  const [h, setH] = useState(20);
  const noche = esNoche(h);
  const ref = useRef<HTMLElement>(null);
  const primera = useRef(true);
  const { ref: lienzo, enElemento, cerrar, globo } = useGlobo<HTMLDivElement>();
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
  const encendidas = (hh: number) => casas.filter((c) => ventanaEncendida(c.perfil24, hh)).length;

  const senalar = (id: string | null, zona: Element | null) => {
    if (!id || !zona) return cerrar();
    const x = porId.get(id)!;
    const casa = casas.find((c) => c.id === id)!;
    enElemento(zona, {
      titulo: `${id} · ${SEGMENTOS[x.segmento].nombre}`,
      filas: [
        { nombre: 'ICE', valor: num(x.ice, 1), color: x.ice >= 60 ? '#7AD400' : '#D5A000' },
        { nombre: 'Consumo', valor: `${num(x.kwhMes)} kWh/mes` },
        {
          nombre: 'Riesgo de mora',
          valor: NIVEL_MORA[x.mora.nivel],
          color: x.mora.nivel !== 'bajo' ? '#D56B00' : undefined,
        },
      ],
      texto: `${
        ventanaEncendida(casa.perfil24, h)
          ? `A las ${hora(h)} gasta más que su promedio: ventana encendida.`
          : `A las ${hora(h)} gasta menos que su promedio: ventana apagada.`
      }${id === seleccion ? '' : ' Clic para ver su resumen.'}`,
    });
  };

  return (
    <section
      ref={ref}
      className={cx(s.escena, !noche && s.dia)}
      aria-labelledby="barrio-titulo"
      style={{ height: '100%' }}
    >
      {/* Rótulos de vidrio sobre la escena (el vidrio solo existe aquí y en la casa) */}
      <div className={s.rotulos}>
        <div className={cx('vidrio', !noche && 'vidrio-dia', s.rotulo, s.rotuloCompacto, s.rotuloLinea)}>
          <h2 id="barrio-titulo" className={s.rotuloSub}>
            Barrio de ritmos<span className="sr-only">: toca una casa para leerla</span>
          </h2>
          <span className={s.rotuloCifra}>{hora(h)}</span>
        </div>
        {rotulo && (
          // En celular este dato va en una tarjeta propia, bajo la escena
          <div className={cx('vidrio', !noche && 'vidrio-dia', s.rotulo, s.rotuloCompacto, 'solo-pc')}>
            {rotulo}
          </div>
        )}
      </div>
      <div ref={lienzo} className={s.lienzo}>
        <Barrio3D
          casas={casas}
          hora={h}
          noche={noche}
          seleccion={seleccion}
          onSeleccion={onSeleccion}
          onSenalar={senalar}
          etiquetasFijas
          etiqueta={(c) => {
            const x = porId.get(c.id)!;
            return `${c.id}, ${SEGMENTOS[c.segmento].nombre}, ICE ${c.ice}, ${num(x.kwhMes)} kWh al mes, riesgo de mora ${NIVEL_MORA[x.mora.nivel].toLowerCase()}`;
          }}
        />
        {globo}
      </div>
      <HourStrip
        valores={perfilPromedio}
        seleccion={h}
        onSeleccion={setH}
        oscuro={noche}
        alto={36}
        color={(hh, sel) => colorHora(hh, sel, noche)}
        etiqueta={(hh) => `${hora(hh)}: ${num(perfilPromedio[hh], 2)} kWh promedio`}
        interpretar={(hh) =>
          `${lecturaHora(perfilPromedio, hh)} ${encendidas(hh)} de ${casas.length} casas encienden la ventana.${hh === h ? '' : ' Clic para ver el barrio a esta hora.'}`
        }
        descripcion="Consumo promedio por hora. Elige una hora para ver qué ventanas se encienden."
      />
    </section>
  );
}
