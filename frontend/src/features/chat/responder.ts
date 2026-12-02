/**
 * Motor del chat: determinista. Primero las reglas (límites del reto), luego las intenciones por rol.
 * Si nada coincide, lo dice y sugiere preguntas que sí tienen datos detrás.
 */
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

export function responder(pregunta: string, ctx: ContextoChat): Respuesta {
  const t = normalizar(pregunta);

  if (APARATOS.test(t)) {
    const extra =
      ctx.rol === 'cliente'
        ? [' Sí veo una ', { cifra: `carga base de ${num(ctx.hogar.permanenteKwh, 2)} kWh cada hora` }, '.']
        : [];
    return {
      intencion: 'regla:aparatos',
      partes: ['No puedo saber qué aparatos ni marcas hay: solo veo pistas de uso.', ...extra],
      fuente: ctx.rol === 'cliente' ? `pistas de uso del hogar ${ctx.hogar.id}` : 'reglas del sistema',
      sugerencias:
        ctx.rol === 'cliente'
          ? ['¿Qué es el consumo permanente?', '¿Por qué bajó mi nota?']
          : SUGERENCIAS_EPM.slice(0, 2),
    };
  }
  if (UBICACION.test(t)) {
    return {
      intencion: 'regla:ubicacion',
      partes: [
        'No tengo esa información. RITMO no usa ubicación ni barrios: agrupa los hogares por su forma de consumir.',
      ],
      fuente: 'reglas del sistema',
    };
  }
  if (CONTRATAR.test(t)) {
    return {
      intencion: 'regla:contratar',
      partes: [
        'RITMO no vende ni contrata productos: solo recomienda los del portafolio, cada uno con la señal que lo justifica.',
      ],
      fuente: 'reglas del sistema',
    };
  }

  if (ctx.rol === 'cliente') {
    const otro = t.match(/\bh ?(\d{1,4})\b/);
    if ((otro && `H${otro[1].padStart(2, '0')}` !== ctx.hogar.id) || OTROS_HOGARES.test(t)) {
      return {
        intencion: 'regla:solo-tu-hogar',
        partes: [
          'Solo puedo hablar de tu hogar. Te comparo con hogares parecidos, siempre de forma anónima.',
        ],
        fuente: 'reglas del sistema',
        sugerencias: ['¿Cuánto podría ahorrar?', '¿Por qué bajó mi nota?'],
      };
    }
    if (MORA.test(t)) {
      return {
        intencion: 'regla:sin-mora',
        partes: ['En este chat no hablo de mora. Sí puedo contarte cuánto vale tu recibo y cuándo vence.'],
        fuente: 'reglas del sistema',
        sugerencias: ['¿Cuánto debo pagar?', '¿Por qué me cobran reactiva?'],
      };
    }
    const it = INTENCIONES_CLIENTE.find((i) => i.patrones.some((p) => p.test(t)));
    if (it) return it.responder({ hogar: ctx.hogar, periodo: ctx.periodo }, t);
    return sinRespuesta(SUGERENCIAS_CLIENTE);
  }

  const it = INTENCIONES_EPM.find((i) => i.patrones.some((p) => p.test(t)));
  if (it) return it.responder({ hogares: ctx.hogares, sistema: ctx.sistema }, t);
  return sinRespuesta(SUGERENCIAS_EPM);
}

/** Estado «Chat sin respuesta»: lo dice claro y ofrece preguntas con datos detrás. */
export function sinRespuesta(sugerencias: string[]): Respuesta {
  return {
    intencion: 'sin-respuesta',
    partes: ['Todavía no tengo evidencia para responder eso. ¿Te sirve alguna de estas?'],
    fuente: 'reglas del sistema',
    sugerencias: sugerencias.slice(0, 3),
    sinRespuesta: true,
  };
}
