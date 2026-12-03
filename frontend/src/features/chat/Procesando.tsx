/** «Ritmo está trabajando»: letras en onda y un mensaje que avanza mientras llega la respuesta. */
import { useEffect, useState } from 'react';
import s from './chat.module.css';

/** Mensajes de espera, según cuánto lleva esperando la persona. */
const ESPERA: [number, string][] = [
  [0, 'Pensando'],
  [3, 'Leyendo tus datos'],
  [7, 'Armando la respuesta'],
  [12, 'Ya casi'],
];

export function Procesando({ haciendo }: { haciendo: string | null }) {
  const [segundos, setSegundos] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setSegundos((x) => x + 1), 1000);
    return () => window.clearInterval(id);
  }, []);
  const espera = ESPERA.filter(([desde]) => segundos >= desde).at(-1)![1];
  const texto = haciendo ?? espera;
  return (
    <span className={s.haciendo} role="status" aria-label={`${texto}…`}>
      {/* key: al cambiar el mensaje, la onda arranca de nuevo */}
      <span key={texto} className={s.onda} aria-hidden="true">
        {[...`${texto}…`].map((c, i) => (
          <span key={i} style={{ animationDelay: `${i * 0.06}s` }}>
            {c === ' ' ? ' ' : c}
          </span>
        ))}
      </span>
    </span>
  );
}
