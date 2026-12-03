import { EJE_24H_CORTO } from '../../charts/LineChart';
import { lecturaHora } from '../../charts/Globo';
import { HourStrip } from '../../charts/HourStrip';
import { CONFIANZA, SENALES, sinEvidencia } from '../../domain/catalogo';
import { hora, num } from '../../domain/formato';
import type { Pista } from '../../domain/types';
import { Card, Confianza, SinEvidencia } from '../../ui';
import { Glyph } from '../../ui/Glyph';
import s from './nilm.module.css';

/** Cabecera de una pista: glifo (la forma es la señal), nombre y confianza en marcas + texto. */
export function PistaCabeza({ p }: { p: Pista }) {
  const sen = SENALES[p.senal];
  const conf = CONFIANZA[p.confianza];
  return (
    <div className={s.cabeza}>
      <Glyph name={sen.glifo} color={sinEvidencia(p.confianza) ? '#5B615C' : sen.color} />
      <div className={s.titulos}>
        <h3 className={s.nombre}>{sen.nombre}</h3>
        <Confianza marcas={conf.marcas} texto={conf.texto} color="var(--ink)" />
      </div>
    </div>
  );
}

/** Tarjeta de pista: qué se ve, a qué horas aparece y qué se puede hacer. */
export function PistaCard({ p, perfil24 }: { p: Pista; perfil24: number[] }) {
  const sen = SENALES[p.senal];
  const sin = sinEvidencia(p.confianza);
  return (
    <Card className={s.card} aria-label={`${sen.nombre}: ${CONFIANZA[p.confianza].texto}`}>
      <PistaCabeza p={p} />
      <p className="solo-pc">{p.descripcion}</p>
      <div className={`${s.grafica} solo-pc`}>
        {sin ? (
          <SinEvidencia>
            {p.confianza === 'noEvaluable'
              ? 'No se puede medir con tus datos. No la usamos para recomendarte nada.'
              : 'No aparece con fuerza en tus datos. No la usamos para recomendarte nada.'}
          </SinEvidencia>
        ) : (
          <HourStrip
            valores={perfil24}
            alto={52}
            eje={EJE_24H_CORTO}
            color={(h) => (p.horas.includes(h) ? sen.color : '#DDE3D6')}
            etiqueta={(h) => `${hora(h)}: ${num(perfil24[h], 2)} kWh`}
            interpretar={(h) =>
              p.horas.includes(h)
                ? `Aquí aparece la señal «${sen.nombre.toLowerCase()}». ${lecturaHora(perfil24, h)}`
                : `La señal no aparece a esta hora. ${lecturaHora(perfil24, h)}`
            }
            descripcion={`Horas en que aparece: ${p.horas.map(hora).join(', ') || 'ninguna'}.`}
          />
        )}
      </div>
      <div className={s.accion}>
        <span className={`${s.accionTitulo} solo-pc`}>Qué puedes hacer</span>
        <span>{p.accion}</span>
      </div>
    </Card>
  );
}
