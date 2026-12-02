import { CONFIANZA, SENALES, sinEvidencia } from '../../domain/catalogo';
import type { Pista } from '../../domain/types';
import { Confianza } from '../../ui';
import s from './usos.module.css';

/** Pistas NILM con evidencia, en una línea cada una, con su confianza. */
export function SenalesResumen({ pistas }: { pistas: Pista[] }) {
  const vistas = pistas
    .filter((p) => !sinEvidencia(p.confianza))
    .sort((a, b) => CONFIANZA[b.confianza].marcas - CONFIANZA[a.confianza].marcas);
  return (
    <div className={s.senales}>
      <h3>Señales del medidor</h3>
      {vistas.length === 0 ? (
        <p className={s.nota}>Ninguna señal aparece con fuerza en estos datos.</p>
      ) : (
        <ul>
          {vistas.map((p) => (
            <li key={p.senal}>
              <span>{SENALES[p.senal].nombre}</span>
              <Confianza marcas={CONFIANZA[p.confianza].marcas} texto={CONFIANZA[p.confianza].texto} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
