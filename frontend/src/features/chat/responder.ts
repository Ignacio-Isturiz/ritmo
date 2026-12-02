/**
 * Motor del chat: determinista. Primero las reglas (límites del reto), luego las intenciones por rol.
 * Si nada coincide, lo dice y sugiere preguntas que sí tienen datos detrás.
 */
import type { HogarCliente } from '../../domain/types';
import { num } from '../../domain/formato';
import {
  INTENCIONES_CLIENTE,
  INTENCIONES_EPM,
  normalizar,
  SUGERENCIAS_CLIENTE,
  SUGERENCIAS_EPM,
} from './intents';
import type { ContextoChat, Respuesta } from './tipos';

const APARATOS =
  /\b(marca|marcas|nevera|lavadora|televisor|tv de|licuadora|ducha|aire acondicionado|aparato|aparatos|electrodomestic\w*|bombillo|computador)\b/;
const UBICACION =
  /\b(barrio|barrios|direccion|ubicacion|donde vive|donde viven|mapa|comuna|ciudad|calle|vecino|vecinos|estrato)\b/;
const CONTRATAR = /\b(contrat\w*|comprar|compro|instalen|cotiz\w*|precio de los paneles)\b/;
const OTROS_HOGARES = /\b(otros hogares|otro hogar|los demas|quien consume mas|ranking)\b/;
const MORA = /\b(mora|moroso|riesgo de pago|probabilidad de pago|deudor)\b/;
const CODIGO = /\bh ?(\d{1,4})\b/;
const REGLAS = 'reglas del sistema';

function aparatos(hogar: HogarCliente | null): Respuesta {
  const partes: Respuesta['partes'] = ['No puedo saber qué aparatos ni marcas hay: solo veo pistas de uso.'];
  if (hogar)
    partes.push(' Sí veo una ', { cifra: `carga permanente de ${num(hogar.permanenteKw, 2)} kW` }, '.');
  return {
    intencion: 'regla:aparatos',
    partes,
    fuente: hogar ? `pistas de uso del hogar ${hogar.id}` : REGLAS,
    sugerencias: hogar
      ? ['¿Qué es el consumo permanente?', '¿Por qué bajó mi nota?']
      : SUGERENCIAS_EPM.slice(0, 2),
  };
}

/** Límites que aplican a los dos roles. */
function reglasGenerales(t: string, ctx: ContextoChat): Respuesta | null {
  if (APARATOS.test(t)) return aparatos(ctx.rol === 'cliente' ? ctx.hogar : null);
  if (UBICACION.test(t))
    return {
      intencion: 'regla:ubicacion',
      partes: [
        'No tengo esa información. RITMO no usa ubicación ni barrios: agrupa los hogares por su forma de consumir.',
      ],
      fuente: REGLAS,
    };
  if (CONTRATAR.test(t))
    return {
      intencion: 'regla:contratar',
      partes: [
        'RITMO no vende ni contrata productos: solo recomienda los del portafolio, cada uno con la señal que lo justifica.',
      ],
      fuente: REGLAS,
    };
  return null;
}

/** El cliente solo habla de su hogar y nunca de mora. */
function reglasCliente(t: string, hogar: HogarCliente): Respuesta | null {
  const otro = CODIGO.exec(t);
  const preguntaPorOtro = otro !== null && `H${otro[1].padStart(2, '0')}` !== hogar.id;
  if (preguntaPorOtro || OTROS_HOGARES.test(t))
    return {
      intencion: 'regla:solo-tu-hogar',
      partes: ['Solo puedo hablar de tu hogar. Te comparo con hogares parecidos, siempre de forma anónima.'],
      fuente: REGLAS,
      sugerencias: ['¿Cuánto podría ahorrar?', '¿Por qué bajó mi nota?'],
    };
  if (MORA.test(t))
    return {
      intencion: 'regla:sin-mora',
      partes: ['En este chat no hablo de mora. Sí puedo contarte cuánto vale tu recibo y cuándo vence.'],
      fuente: REGLAS,
      sugerencias: ['¿Cuánto debo pagar?', '¿Por qué me cobran reactiva?'],
    };
  return null;
}

function porIntencion(t: string, ctx: ContextoChat): Respuesta {
  if (ctx.rol === 'cliente') {
    const it = INTENCIONES_CLIENTE.find((i) => i.patrones.some((p) => p.test(t)));
    return it
      ? it.responder({ hogar: ctx.hogar, periodo: ctx.periodo }, t)
      : sinRespuesta(SUGERENCIAS_CLIENTE);
  }
  const it = INTENCIONES_EPM.find((i) => i.patrones.some((p) => p.test(t)));
  return it ? it.responder({ hogares: ctx.hogares, sistema: ctx.sistema }, t) : sinRespuesta(SUGERENCIAS_EPM);
}

export function responder(pregunta: string, ctx: ContextoChat): Respuesta {
  const t = normalizar(pregunta);
  const regla = reglasGenerales(t, ctx) ?? (ctx.rol === 'cliente' ? reglasCliente(t, ctx.hogar) : null);
  return regla ?? porIntencion(t, ctx);
}

/** Estado «Chat sin respuesta»: lo dice claro y ofrece preguntas con datos detrás. */
export function sinRespuesta(sugerencias: string[]): Respuesta {
  return {
    intencion: 'sin-respuesta',
    partes: ['Todavía no tengo evidencia para responder eso. ¿Te sirve alguna de estas?'],
    fuente: REGLAS,
    sugerencias: sugerencias.slice(0, 3),
    sinRespuesta: true,
  };
}
