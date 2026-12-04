import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { HourStrip } from '../charts/HourStrip';
import { EJE_24H_CORTO } from '../charts/LineChart';
import { esNoche, esPunta } from '../domain/catalogo';
import { hora, num } from '../domain/formato';
import { Barrio3D } from '../features/barrio/Barrio3D';
import { aCasa } from '../features/barrio/BarrioCard';
import { ventanaEncendida } from '../features/barrio/geometria';
import { epmService } from '../services/epmService';
import { useServicio } from '../services/useServicio';
import { cx, prefiereMenosMovimiento, Skeleton } from '../ui';
import s from './selector.module.css';

gsap.registerPlugin(useGSAP);

/** Cada cuánto avanza el reloj del barrio (ms). */
const PASO = 1400;

/** Estrellas fijas del cielo nocturno (posición en % y retardo del parpadeo). */
const ESTRELLAS = Array.from({ length: 18 }, (_, i) => ({
  x: (i * 37 + 11) % 100,
  y: (i * 23 + 7) % 42,
  d: (i % 6) * 0.5,
}));

function colorHora(h: number, sel: boolean, noche: boolean): string {
  const punta = esPunta(h);
  if (sel) return punta ? '#D56B00' : '#7AD400';
  if (punta) return noche ? '#8A4A12' : '#F2B27A';
  return noche ? '#2F5240' : '#B9CDAE';
}

/** Posición del sol o la luna en el cielo: recorre un arco de 6 a 18 h (sol) o de 18 a 6 h (luna). */
function astro(h: number): { x: number; y: number } {
  const t = esNoche(h) ? ((h + 6) % 24) / 12 : (h - 6) / 12;
  return { x: 8 + t * 84, y: 52 - Math.sin(t * Math.PI) * 32 };
}

/**
 * Escena de la portada: el barrio de los 22 hogares vive un día completo. Cada hora las ventanas se
 * encienden si el hogar gasta más que su promedio; el cielo pasa de día a noche. Se puede pausar o
 * elegir una hora; con «menos movimiento» arranca en pausa.
 */
export function EscenaPortada() {
  const r = useServicio(() => Promise.all([epmService.hogares(), epmService.sistema()]), []);
  const [h, setH] = useState(18);
  const [andando, setAndando] = useState(() => !prefiereMenosMovimiento());
  const noche = esNoche(h);
  const ref = useRef<HTMLElement>(null);
  const primera = useRef(true);

  useEffect(() => {
    if (!andando) return;
    const id = window.setInterval(() => setH((x) => (x + 1) % 24), PASO);
    return () => window.clearInterval(id);
  }, [andando]);

  useGSAP(
    () => {
      const bg = noche ? '#0E2A1C' : '#E3ECD9';
      if (primera.current || prefiereMenosMovimiento()) {
        gsap.set(ref.current, { backgroundColor: bg });
        primera.current = false;
      } else gsap.to(ref.current, { backgroundColor: bg, duration: 0.8, ease: 'power1.inOut' });
    },
    { dependencies: [noche] },
  );

  const listo = r.estado === 'listo';
  const hogares = listo ? r.datos[0] : null;
  const casas = useMemo(() => hogares?.map(aCasa) ?? [], [hogares]);
  const perfil = listo ? r.datos[1].perfilPromedio : null;
  const encendidas = (hh: number) => casas.filter((c) => ventanaEncendida(c.perfil24, hh)).length;
  const pos = astro(h);

  return (
    <section ref={ref} className={cx(s.escena, !noche && s.escenaDia)} aria-labelledby="portada-escena">
      <div className={s.cielo} aria-hidden="true">
        {ESTRELLAS.map((e) => (
          <i
            key={`${e.x}-${e.y}`}
            className={s.estrella}
            style={{ left: `${e.x}%`, top: `${e.y}%`, animationDelay: `${e.d}s` }}
          />
        ))}
        <span
          className={cx(s.astro, noche ? s.luna : s.sol)}
          style={{ '--ax': `${pos.x}%`, '--ay': `${pos.y}%` } as CSSProperties}
        />
      </div>

      <div className={s.cabeza}>
        <div className={cx('vidrio', !noche && 'vidrio-dia', s.reloj)}>
          <h2 id="portada-escena" className={s.relojSub}>
            Un día en el barrio
          </h2>
          <span className={s.relojHora}>{hora(h)}</span>
          <span className={s.relojSub}>
            {listo
              ? `${encendidas(h)} de ${casas.length} casas gastan más que su promedio`
              : 'Cargando los hogares…'}
          </span>
        </div>
        <button
          type="button"
          className={cx(s.pausa, !noche && s.pausaDia)}
          aria-pressed={!andando}
          onClick={() => setAndando((x) => !x)}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
            {andando ? (
              <path d="M3 2h3v10H3zM8 2h3v10H8z" fill="currentColor" />
            ) : (
              <path d="M3 1.5v11l9.5-5.5z" fill="currentColor" />
            )}
          </svg>
          <span className={s.pausaTexto}>{andando ? 'Pausar' : 'Reproducir'}</span>
        </button>
      </div>

      <div className={s.lienzo}>
        {listo ? (
          <Barrio3D
            casas={casas}
            hora={h}
            noche={noche}
            seleccion={null}
            soloVer
            descripcion={`Barrio de los ${casas.length} hogares a las ${hora(h)}: ${encendidas(h)} con la ventana encendida.`}
          />
        ) : (
          <Skeleton alto={240} style={{ opacity: 0.2 }} />
        )}
      </div>

      {perfil && (
        <div className={s.pieEscena}>
          <HourStrip
            valores={perfil}
            seleccion={h}
            onSeleccion={(hh) => {
              setH(hh);
              setAndando(false);
            }}
            oscuro={noche}
            alto={44}
            eje={EJE_24H_CORTO}
            color={(hh, sel) => colorHora(hh, sel, noche)}
            etiqueta={(hh) => `${hora(hh)}: ${num(perfil[hh], 2)} kWh promedio`}
            interpretar={(hh) =>
              `${encendidas(hh)} de ${casas.length} casas encienden la ventana.${hh === h ? '' : ' Clic para ver el barrio a esta hora.'}`
            }
            descripcion="Consumo promedio de los hogares por hora. Elige una hora para ver el barrio en ese momento."
          />
          <p className={s.pie}>
            Una ventana encendida es una casa que gasta más que su promedio a esa hora; en naranja, la hora
            punta.
          </p>
        </div>
      )}
    </section>
  );
}
