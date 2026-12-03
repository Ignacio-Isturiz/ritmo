import { EJE_24H_CORTO } from '../../charts/LineChart';
import { lecturaHora } from '../../charts/Globo';
import { HourStrip } from '../../charts/HourStrip';
import { CONFIANZA, SENALES, sinEvidencia } from '../../domain/catalogo';
import { hora, num } from '../../domain/formato';
import type { Pista } from '../../domain/types';
import { Card, Confianza, cx, SinEvidencia } from '../../ui';
import { Glyph } from '../../ui/Glyph';
import s from './nilm.module.css';

/**
 * Cabecera de una pista: glifo (la forma es la señal), nombre y confianza en marcas + texto.
 * `neutra` (pantalla del cliente): glifo en tinta sobre gris; la confianza «Sin evidencia» va apagada.
 */
export function PistaCabeza({ p, neutra }: { p: Pista; neutra?: boolean }) {
  const sen = SENALES[p.senal];
  const conf = CONFIANZA[p.confianza];
  const sin = sinEvidencia(p.confianza);
  const glifo = neutra ? '#0E2A1C' : sen.color;
  return (
    <div className={s.cabeza}>
      <Glyph name={sen.glifo} color={sin ? '#5B615C' : glifo} />
      <div className={s.titulos}>
        <h3 className={s.nombre}>{sen.nombre}</h3>
        <Confianza
          marcas={conf.marcas}
          texto={conf.texto}
          color={neutra && sin ? 'var(--gray)' : 'var(--ink)'}
        />
      </div>
    </div>
  );
}

function textoSinEvidencia(p: Pista, compacta?: boolean): string {
  if (p.confianza === 'noEvaluable')
    return compacta
      ? 'No se puede medir con estos datos. No se usa para recomendar.'
      : 'No se puede medir con tus datos. No la usamos para recomendarte nada.';
  return compacta
    ? 'No aparece con fuerza. No se usa para recomendar.'
    : 'No aparece con fuerza en tus datos. No la usamos para recomendarte nada.';
}

/** Las descripciones le hablan al cliente («tu consumo»); en la ficha EPM van en tercera persona. */
const enTercera = (t: string) =>
  t
    .replaceAll(/\btus\b/g, 'sus')
    .replaceAll(/\btu\b/g, 'su')
    .replaceAll(/\bTus\b/g, 'Sus')
    .replaceAll(/\bTu\b/g, 'Su');

/**
 * Tarjeta de pista: qué se ve, a qué horas aparece y qué se puede hacer.
 * `compacta` (ficha EPM): tira corta sin eje, «Qué puede hacer» en una línea y textos en tercera persona.
 */
export function PistaCard({ p, perfil24, compacta }: { p: Pista; perfil24: number[]; compacta?: boolean }) {
  const sen = SENALES[p.senal];
  const sin = sinEvidencia(p.confianza);
  const sinTexto = textoSinEvidencia(p, compacta);

  // Los motores no tienen horas: su señal es la reactiva por kWh.
  const reactiva = compacta && !sin && p.senal === 'motores' && p.valor != null;
  return (
    <Card
      className={cx(s.card, compacta && s.compacta, sin && s.cardSin)}
      aria-label={`${sen.nombre}: ${CONFIANZA[p.confianza].texto}`}
    >
      <PistaCabeza p={p} neutra={!compacta} />
      <p className="solo-pc">{compacta ? enTercera(p.descripcion) : p.descripcion}</p>
      <div className={`${s.grafica} solo-pc`}>
        {sin && <SinEvidencia className={compacta ? s.sinCompacta : undefined}>{sinTexto}</SinEvidencia>}
        {reactiva && (
          <p className={s.valorPista}>
            <strong>{num(p.valor!, 2)}</strong> kVArh por kWh
          </p>
        )}
        {!sin && !reactiva && (
          <HourStrip
            valores={perfil24}
            alto={compacta ? 30 : 128}
            eje={compacta ? null : EJE_24H_CORTO}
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
      {compacta
        ? !sin && (
            <p className={s.accion}>
              <span className={s.accionTitulo}>Qué puede hacer:</span> {p.accion}
            </p>
          )
        : !sin && (
            <div className={s.accion}>
              <span className={`${s.accionTitulo} solo-pc`}>Qué puedes hacer</span>
              <span>{p.accion}</span>
            </div>
          )}
    </Card>
  );
}
