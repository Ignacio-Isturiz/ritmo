import { useEffect } from 'react';
import { EJE_24H_CORTO } from '../charts/LineChart';
import { HourStrip } from '../charts/HourStrip';
import { RhythmLines } from '../charts/RhythmLines';
import { esPunta } from '../domain/catalogo';
import { hora, num } from '../domain/formato';
import { SelectorHogar } from '../app/SelectorHogar';
import { RUTAS } from '../config/routes';
import { House3D } from '../features/hogar/House3D';
import { epmService } from '../services/epmService';
import { useHogarElegido } from '../services/hogarElegido';
import { useServicio } from '../services/useServicio';
import { ButtonLink, Skeleton } from '../ui';
import { Logo } from '../ui/Logo';
import s from './selector.module.css';

function colorPerfil(h: number, valle: Set<number>): string {
  if (esPunta(h)) return '#D56B00';
  return valle.has(h) ? '#7AD400' : '#3E6E53';
}

/** Entrada de la demo: qué es RITMO y selector de rol (no es un inicio de sesión real). */
export function Selector() {
  const [hogarId, elegirHogar] = useHogarElegido();
  useEffect(() => {
    document.title = 'RITMO · Revisa tu ritmo de energía';
  }, []);
  const r = useServicio(() => epmService.sistema().then((x) => x.perfilPromedio), []);
  const perfil = r.estado === 'listo' ? r.datos : null;
  const orden = perfil ? [...perfil.keys()].sort((a, b) => perfil[a] - perfil[b]) : [];
  const valle = new Set(orden.slice(0, 6));
  const hMin = orden[0];
  const hMax = orden.at(-1) ?? 0;

  return (
    <main className={s.pagina}>
      <div className={s.izq}>
        <Logo alto={40} />
        <div className={s.intro}>
          <h1 className="t-56">Revisa tu ritmo de energía.</h1>
          <p className="muted">
            Cada hogar tiene horarios, hábitos, picos y consumos que nunca paran. RITMO los lee hora a hora,
            les pone una nota y propone un plan para ahorrar, también pensando en El Niño.
          </p>
        </div>
        <h2>¿Cómo quieres entrar?</h2>
        <div className={s.roles}>
          <section className={`${s.rol} ${s.rolEpm}`} aria-labelledby="rol-epm">
            <span className={s.etiquetaLime}>Rol EPM</span>
            <h3 id="rol-epm">Ver todos los hogares</h3>
            <p>A quién atender primero, por qué y cuánto aporta cada plan ante El Niño.</p>
            <ButtonLink to={RUTAS.epm.panel} variante="lime" pequeno aria-label="Entrar como EPM">
              Entrar
            </ButtonLink>
          </section>
          <section className={s.rol} aria-labelledby="rol-cliente">
            <span className={s.etiquetaVerde}>Rol Cliente</span>
            <h3 id="rol-cliente">Ver mi hogar</h3>
            <p className="muted">
              Tu nota, en qué se va tu energía y tu plan de ahorro. Elige el hogar que quieres analizar.
            </p>
            <SelectorHogar valor={hogarId} onCambiar={elegirHogar} className={s.selectorHogar} />
            <ButtonLink to={RUTAS.cliente.inicio} pequeno aria-label="Entrar como cliente">
              Entrar
            </ButtonLink>
          </section>
        </div>
        <p className="muted">Demo con datos del reto. No es un inicio de sesión real.</p>
      </div>

      <section className={s.escena} aria-label="El ritmo promedio de los hogares">
        <House3D noche inyecta produce={false} descripcion="Casa de noche con las ventanas encendidas." />
        {perfil ? (
          <>
            <HourStrip
              valores={perfil}
              oscuro
              alto={56}
              eje={EJE_24H_CORTO}
              color={(h) => colorPerfil(h, valle)}
              etiqueta={(h) => `${hora(h)}: ${num(perfil[h], 2)} kWh`}
              descripcion={`Perfil promedio de 24 horas: valle a las ${hora(hMin)} y punta a las ${hora(hMax)}.`}
            />
            <p className={s.pie}>
              El perfil promedio de los hogares: el valle a las {hora(hMin)} y la punta a las {hora(hMax)}, en
              naranja.
            </p>
            <RhythmLines perfil={perfil} alto={70} opacidad={0.7} />
          </>
        ) : (
          <Skeleton alto={80} style={{ opacity: 0.2 }} />
        )}
      </section>
    </main>
  );
}
