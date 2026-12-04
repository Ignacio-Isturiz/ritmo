import { useEffect } from 'react';
import { SelectorHogar } from '../app/SelectorHogar';
import { RUTAS } from '../config/routes';
import { useHogarElegido } from '../services/hogarElegido';
import { ButtonLink } from '../ui';
import { Logo } from '../ui/Logo';
import { EscenaPortada } from './EscenaPortada';
import s from './selector.module.css';

/** Entrada de la demo: qué es RITMO y selector de rol (no es un inicio de sesión real). */
export function Selector() {
  const [hogarId, elegirHogar] = useHogarElegido();
  useEffect(() => {
    document.title = 'RITMO · Revisa tu ritmo de energía';
  }, []);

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
            <ButtonLink
              to={RUTAS.epm.panel}
              variante="lime"
              pequeno
              className={s.entrar}
              aria-label="Entrar como EPM"
            >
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
            <ButtonLink
              to={RUTAS.cliente.inicio}
              pequeno
              className={s.entrar}
              aria-label="Entrar como cliente"
            >
              Entrar
            </ButtonLink>
          </section>
        </div>
        <p className="muted">Demo con datos del reto. No es un inicio de sesión real.</p>
      </div>

      <EscenaPortada />
    </main>
  );
}
