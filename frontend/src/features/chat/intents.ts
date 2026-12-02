/**
 * Intenciones del chat. Cada una: patrones → consulta a los datos ya calculados → plantilla con cifra,
 * fuente y botones. Las cifras salen SIEMPRE de los datos o de las funciones de domain/; nunca se inventan.
 */
import { CONFIANZA, NIVEL_MORA, PRODUCTOS, SEGMENTOS, SENALES } from '../../domain/catalogo';
import { diaMesCorto, hora, mesAnio, mesNombre, num, pct, pesos } from '../../domain/formato';
import { simularCliente } from '../../domain/simuladorCliente';
import { ENTRADA_NINO_INICIAL, simularNino } from '../../domain/simuladorNino';
import type { HogarCliente, HogarDatos, Sistema } from '../../domain/types';
import { RUTAS } from '../../config/routes';
import { loQueMasBaja, textosSubindices } from '../ice/textos';
import { mesRecibo } from '../recibo/recibo';
import type { Accion, Respuesta } from './tipos';

export const normalizar = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[¿?¡!.,;:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** «la mitad» → 0,5; «30 %» → 0,3; «todo» → 1. */
export function porcentajeEn(t: string): number | null {
  const m = t.match(/(\d{1,3})\s*(%|por ?ciento)/);
  if (m) return Math.min(100, Number(m[1])) / 100;
  if (/\bmitad\b/.test(t)) return 0.5;
  if (/\b(un )?cuarto\b/.test(t)) return 0.25;
  if (/\btres cuartos\b/.test(t)) return 0.75;
  if (/\b(todo|completo|100)\b/.test(t)) return 1;
  return null;
}

const periodoTxt = (p: Sistema['periodo']) =>
  `${mesAnio(p.desde.slice(0, 7))} a ${mesAnio(p.hasta.slice(0, 7))}`;

// ------------------------------------------------------------------ Cliente
interface CtxCliente {
  hogar: HogarCliente;
  periodo: Sistema['periodo'];
}
export interface IntencionCliente {
  id: string;
  patrones: RegExp[];
  responder: (c: CtxCliente, t: string) => Respuesta;
}

export const SUGERENCIAS_CLIENTE = [
  '¿Por qué bajó mi nota?',
  '¿Cuánto podría ahorrar?',
  '¿Qué es el consumo permanente?',
  '¿Por qué me cobran reactiva?',
  '¿Y si cumplo la mitad del plan?',
];

export const INTENCIONES_CLIENTE: IntencionCliente[] = [
  {
    id: 'simular',
    patrones: [/\b(cumplo|cumpliera|simula|si hago)\b/, /\bmitad del plan\b/],
    responder: ({ hogar: h }, t) => {
      const c = porcentajeEn(t) ?? 0.5;
      const r = simularCliente(
        {
          consumoMes: h.mesReferencia.kwh,
          tarifa: h.tarifa,
          ahorroPlanKwh: h.ahorro.kwhMes,
          iceActual: h.ice,
          iceConPlan: h.iceConPlan,
          puntaMes: h.mesReferencia.kwhPunta,
          puntaAhorroKwh: h.ahorro.kwhPuntaMes,
        },
        c,
      );
      if (!h.plan.length)
        return {
          intencion: 'simular',
          partes: ['Tu plan no tiene pasos con ahorro: tu ritmo va bien.'],
          fuente: `plan del hogar ${h.id}`,
        };
      return {
        intencion: 'simular',
        partes: [
          `Si cumples el ${pct(c)} del plan, tu consumo pasaría de ${num(r.sigoIgual.consumo)} a `,
          { cifra: `${num(r.conPlan.consumo)} kWh` },
          ' al mes y ahorrarías cerca de ',
          { cifra: pesos(r.ahorroPesos) },
          `. Tu nota subiría a ${r.conPlan.nota}. Es una estimación, no una promesa.`,
        ],
        fuente: `simulador del plan · tarifa de tu último recibo (${pesos(h.tarifa)} por kWh)`,
        acciones: [{ tipo: 'ir', texto: 'Abrir simulador', to: RUTAS.cliente.simulador }],
      };
    },
  },
  {
    id: 'nota',
    patrones: [/\b(nota|ice|calificacion|puntaje)\b/],
    responder: ({ hogar: h, periodo }) => {
      const baja = loQueMasBaja(textosSubindices(h));
      return {
        intencion: 'nota',
        partes: [
          'Tu nota es ',
          { cifra: `${h.ice} de 100` },
          '. Lo que más la baja es ',
          { cifra: `${baja.nombre.toLowerCase()} (${baja.valor}/100)` },
          `: ${baja.detalle.charAt(0).toLowerCase()}${baja.detalle.slice(1)}`,
        ],
        marcas: h.ice,
        fuente: `tu consumo por hora, ${periodoTxt(periodo)}`,
        acciones: [
          { tipo: 'ir', texto: 'Ver mi nota', to: RUTAS.cliente.nota },
          { tipo: 'descargar', texto: 'Descargar informe', recurso: 'informe-cliente' },
        ],
      };
    },
  },
  {
    id: 'permanente',
    patrones: [/\b(permanente|carga base|espera|stand ?by|sin uso|nadie usa)\b/],
    responder: ({ hogar: h }) => {
      const base = h.pistas.find((p) => p.senal === 'base')!;
      return {
        intencion: 'permanente',
        partes: [
          'Es lo que tu casa gasta aunque nadie use nada: ',
          { cifra: `${num(h.permanenteKwh, 2)} kWh cada hora` },
          ', unos ',
          { cifra: `${num(h.permanenteKwh * 24 * 30.4)} kWh al mes` },
          `. ${base.accion}`,
        ],
        fuente: `pistas de uso del hogar ${h.id} · carga base, ${CONFIANZA[base.confianza].texto.toLowerCase()}`,
        acciones: [{ tipo: 'ir', texto: 'Ver mis pistas', to: RUTAS.cliente.pistas }],
      };
    },
  },
  {
    id: 'reactiva',
    patrones: [/\breactiva\b/, /\bmotor/],
    responder: ({ hogar: h }) => {
      const l = h.recibo?.lineas.find((x) => x.concepto === 'reactiva');
      if (!h.recibo || !l || l.total <= 0)
        return {
          intencion: 'reactiva',
          partes: ['Tu último recibo no tiene cobro de energía reactiva en exceso.'],
          fuente: 'tu último recibo',
        };
      return {
        intencion: 'reactiva',
        partes: [
          `En tu recibo de ${mesRecibo(h.recibo)} pagaste `,
          { cifra: pesos(l.total) },
          ' por ',
          { cifra: `${num(l.cantidad, 2)} kWh` },
          ` de energía reactiva en exceso (${pct(l.total / h.recibo.valor)} del recibo): energía que algunos motores toman y no convierten en trabajo.`,
        ],
        fuente: `tu recibo de ${mesRecibo(h.recibo)}`,
        acciones: [
          { tipo: 'ir', texto: 'Ver la pista de motores', to: RUTAS.cliente.pistas },
          { tipo: 'ir', texto: 'Ver mi recibo', to: RUTAS.cliente.recibo },
        ],
      };
    },
  },
  {
    id: 'ahorro',
    patrones: [/\b(ahorr|plan|que hago|que puedo hacer)/],
    responder: ({ hogar: h }) =>
      h.plan.length
        ? {
            intencion: 'ahorro',
            partes: [
              'Si cumples todo tu plan podrías ahorrar cerca de ',
              { cifra: `${num(h.ahorro.kwhMes)} kWh al mes` },
              ' (unos ',
              { cifra: pesos(h.ahorro.pesosMes) },
              `). El primer paso no cuesta nada: ${h.plan[0].titulo.toLowerCase()}. Es una estimación, no una promesa.`,
            ],
            fuente: `plan del hogar ${h.id} · tarifa de tu último recibo`,
            acciones: [
              { tipo: 'ir', texto: 'Ver mi plan', to: RUTAS.cliente.plan },
              { tipo: 'ir', texto: 'Simular', to: RUTAS.cliente.simulador },
            ],
          }
        : {
            intencion: 'ahorro',
            partes: ['Tu ritmo va bien: por ahora ningún producto mejora tu caso.'],
            fuente: `plan del hogar ${h.id}`,
          },
  },
  {
    id: 'punta',
    patrones: [/\b(punta|6 a 10|hora cara|nino|embalse)\b/],
    responder: ({ hogar: h }) => {
      const paso = h.plan.find((p) => p.kwPunta !== null);
      return {
        intencion: 'punta',
        partes: [
          'El ',
          { cifra: pct(h.pctPunta) },
          ' de tu energía se va entre 6 y 10 p. m., la hora más cara.',
          ...(paso
            ? [
                ` Con el paso ${paso.orden} bajarías `,
                { cifra: `${num(paso.kwPunta ?? 0, 2)} kW` },
                ' en esa hora.',
              ]
            : []),
        ],
        fuente: `tu consumo por hora · hogar ${h.id}`,
        acciones: [{ tipo: 'ir', texto: 'Ver cuándo consumo', to: RUTAS.cliente.consumo }],
      };
    },
  },
  {
    id: 'recibo',
    patrones: [/\b(recibo|factura|cuanto debo|pagar|pague|vence)\b/],
    responder: ({ hogar: h }) =>
      h.recibo
        ? {
            intencion: 'recibo',
            partes: [
              `Tu recibo de ${mesRecibo(h.recibo)} es de `,
              { cifra: pesos(h.recibo.valor) },
              h.recibo.estado === 'Pendiente'
                ? ` y vence el ${diaMesCorto(h.recibo.vence)}`
                : ` y está ${h.recibo.estado.toLowerCase()}`,
              '.',
            ],
            fuente: `tu recibo de ${mesRecibo(h.recibo)} · no es la factura oficial`,
            acciones: [
              { tipo: 'ir', texto: 'Ver mi recibo', to: RUTAS.cliente.recibo },
              { tipo: 'ir', texto: 'Mis pagos', to: RUTAS.cliente.pagos },
            ],
          }
        : { intencion: 'recibo', partes: ['Todavía no tengo un recibo tuyo.'], fuente: 'recibos del hogar' },
  },
  {
    id: 'pistas',
    patrones: [/\b(en que se va|pistas|senal|senales|nilm)\b/],
    responder: ({ hogar: h }) => ({
      intencion: 'pistas',
      partes: ['Estas son las pistas que leemos de tu medidor. Son señales, no aparatos:'],
      tabla: h.pistas.map((p) => [SENALES[p.senal].nombre, CONFIANZA[p.confianza].texto]),
      fuente: `pistas de uso del hogar ${h.id}`,
      acciones: [{ tipo: 'ir', texto: 'Ver mis pistas', to: RUTAS.cliente.pistas }],
    }),
  },
  {
    id: 'productos',
    patrones: [/\b(producto|recomienda|solar|eficiencia|prepago|bateria)/],
    responder: ({ hogar: h }) =>
      h.productos.length
        ? {
            intencion: 'productos',
            partes: [
              'Te sugerimos estos productos del portafolio, cada uno por una señal de tus datos. RITMO no vende ni contrata: solo recomienda.',
            ],
            tabla: h.productos.map((p) => [PRODUCTOS[p.id], p.senal]),
            fuente: `portafolio del reto · señales del hogar ${h.id}`,
            acciones: [{ tipo: 'ir', texto: 'Ver mi plan', to: RUTAS.cliente.plan }],
          }
        : {
            intencion: 'productos',
            partes: ['Tu ritmo va bien: por ahora ningún producto mejora tu caso.'],
            fuente: 'portafolio del reto',
          },
  },
  {
    id: 'consumo',
    patrones: [/\b(consum|gasto|gaste|kwh|cuanto uso)/],
    responder: ({ hogar: h }) => {
      const ref = h.mesReferencia;
      const pico = h.perfil24.indexOf(Math.max(...h.perfil24));
      return {
        intencion: 'consumo',
        partes: [
          `En ${mesAnio(ref.mes)} usaste `,
          { cifra: `${num(ref.kwh)} kWh` },
          ref.difPctAnterior !== null
            ? `, ${pct(Math.abs(ref.difPctAnterior))} ${ref.difPctAnterior >= 0 ? 'más' : 'menos'} que el mes anterior`
            : '',
          '. Tu hora de más consumo es ',
          { cifra: hora(pico) },
          '.',
        ],
        fuente: `tu consumo por hora · ${mesNombre(ref.mes)}`,
        acciones: [{ tipo: 'ir', texto: 'Ver mi consumo', to: RUTAS.cliente.consumo }],
      };
    },
  },
  {
    id: 'informe',
    patrones: [/\b(informe|pdf|descargar|reporte)\b/],
    responder: ({ hogar: h }) => ({
      intencion: 'informe',
      partes: [
        `Tu informe del hogar ${h.id} tiene 3 páginas: nota, consumo, pistas, recibo, plan y simulación. No es una factura oficial.`,
      ],
      fuente: 'informe del hogar',
      acciones: [{ tipo: 'descargar', texto: 'Descargar informe', recurso: 'informe-cliente' }],
    }),
  },
];

// ------------------------------------------------------------------ EPM
interface CtxEpm {
  hogares: HogarDatos[];
  sistema: Sistema;
}
export interface IntencionEpm {
  id: string;
  patrones: RegExp[];
  responder: (c: CtxEpm, t: string) => Respuesta;
}

export const SUGERENCIAS_EPM = [
  '¿Quién tiene más riesgo de mora?',
  '¿Qué hogares inyectan energía?',
  'Tabla ICE en Excel',
  '¿Cuántos MW evitamos si participa la mitad?',
  '¿A quién atiendo primero?',
];

const abrir = (id: string): Accion => ({
  tipo: 'ir',
  texto: `Abrir ${id}`,
  to: RUTAS.epm.hogar(id),
  estado: { desde: 'chat' },
});

export const INTENCIONES_EPM: IntencionEpm[] = [
  {
    id: 'hogar',
    patrones: [/\bh ?\d{1,4}\b/],
    responder: ({ hogares }, t) => {
      const m = t.match(/\bh ?(\d{1,4})\b/)!;
      const id = `H${m[1].padStart(2, '0')}`;
      const h = hogares.find((x) => x.id === id);
      if (!h)
        return {
          intencion: 'hogar',
          partes: [
            `No encontramos «${id}». Los hogares van de ${hogares[0].id} a ${hogares[hogares.length - 1].id}.`,
          ],
          fuente: 'hogares del reto',
          sinRespuesta: true,
          sugerencias: ['H21', '¿A quién atiendo primero?'],
        };
      return {
        intencion: 'hogar',
        partes: [
          `${h.id} · ${SEGMENTOS[h.segmento].nombre}: ICE `,
          { cifra: String(h.ice) },
          ', ',
          { cifra: `${num(h.kwhMes)} kWh/mes` },
          `, riesgo de mora ${NIVEL_MORA[h.mora.nivel].toLowerCase()} (${pct(h.mora.prob)}) y ahorro posible de `,
          { cifra: `${num(h.ahorro.kwhMes)} kWh/mes` },
          '.',
        ],
        fuente: 'ficha del hogar · ICE, mora y plan calculados',
        acciones: [
          abrir(h.id),
          { tipo: 'descargar', texto: 'Descargar ficha', recurso: 'ficha', hogar: h.id },
        ],
      };
    },
  },
  {
    id: 'mw',
    patrones: [/\b(mw|megavatio|participa|participacion)\b/],
    responder: ({ hogares, sistema }, t) => {
      const part = porcentajeEn(t) ?? ENTRADA_NINO_INICIAL.participacion;
      const r = simularNino(
        hogares.map((h) => ({
          kwPunta: h.kwPunta,
          ahorroKwhMes: h.ahorro.kwhMes,
          kwhMes: h.kwhMes,
          prob: h.mora.prob,
        })),
        { ...ENTRADA_NINO_INICIAL, participacion: part },
        sistema.supuestos,
      );
      return {
        intencion: 'mw',
        partes: [
          `Si participa el ${pct(part)} de ${num(ENTRADA_NINO_INICIAL.escala)} hogares, se evitan cerca de `,
          { cifra: `${num(r.mw, 1)} MW` },
          ' en hora punta y se ahorran ',
          { cifra: `${num(r.gwhAnio)} GWh al año` },
          '. Es una estimación.',
        ],
        fuente: `simulador El Niño · cada hogar baja ${pct(sistema.supuestos.reduccionPunta)} en punta`,
        acciones: [{ tipo: 'ir', texto: 'Abrir simulador', to: RUTAS.epm.ninoSimulador }],
      };
    },
  },
  {
    id: 'mora',
    patrones: [/\b(mora|riesgo|deuda|deben)\b/],
    responder: ({ hogares, sistema }) => {
      const top = [...hogares].sort((a, b) => b.mora.prob - a.mora.prob).slice(0, 5);
      const n = hogares.filter((h) => h.mora.nivel !== 'bajo').length;
      return {
        intencion: 'mora',
        partes: ['Hay ', { cifra: `${n} hogares` }, ` con riesgo medio o alto. Los 5 con más riesgo:`],
        tabla: top.map((h) => [
          h.id,
          NIVEL_MORA[h.mora.nivel],
          pct(h.mora.prob),
          `${h.mora.facturasMora} facturas con mora`,
        ]),
        fuente:
          sistema.moraFuente === 'notebook'
            ? 'modelo de mora del notebook (historial de pagos)'
            : 'historial de pagos del reto',
        acciones: [abrir(top[0].id), { tipo: 'ir', texto: 'Ver prioridades', to: RUTAS.epm.prioridades }],
      };
    },
  },
  {
    id: 'inyectan',
    patrones: [/\b(inyect|paneles|autogenera|solar)/],
    responder: ({ hogares }) => {
      const hs = hogares.filter((h) => h.inyecta);
      if (!hs.length)
        return {
          intencion: 'inyectan',
          partes: ['Ningún hogar entrega energía a la red en estos datos.'],
          fuente: 'consumo horario · inyección',
        };
      return {
        intencion: 'inyectan',
        partes: [
          { cifra: `${hs.length} ${hs.length === 1 ? 'hogar' : 'hogares'}` },
          ' entrega energía a la red:',
        ],
        tabla: hs.map((h) => [h.id, SEGMENTOS[h.segmento].nombre, `${num(h.kwhMes)} kWh/mes neto`]),
        fuente: 'consumo horario · columna de inyección',
        acciones: [abrir(hs[0].id)],
      };
    },
  },
  {
    id: 'tabla',
    patrones: [/\b(tabla|excel|csv|xlsx)\b/],
    responder: ({ hogares }) => ({
      intencion: 'tabla',
      partes: [
        'Aquí está la tabla ICE de los ',
        { cifra: `${hogares.length} hogares` },
        ' con sus 5 subíndices, segmento y riesgo de mora.',
      ],
      fuente: 'ICE calculado con los CSV del reto',
      acciones: [
        { tipo: 'descargar', texto: 'Descargar Excel', recurso: 'tabla-ice' },
        { tipo: 'ir', texto: 'Ver tabla', to: RUTAS.epm.hogares },
      ],
    }),
  },
  {
    id: 'prioridad',
    patrones: [/\b(primero|prioridad|prioridades|a quien|visita)/],
    responder: ({ hogares }) => {
      const top = hogares
        .filter((h) => h.prioridad)
        .sort((a, b) => a.prioridad!.puesto - b.prioridad!.puesto)
        .slice(0, 3);
      return {
        intencion: 'prioridad',
        partes: ['Por ahorro posible (60 %) y riesgo de mora (40 %), estos van primero:'],
        tabla: top.map((h) => [
          `${h.prioridad!.puesto}. ${h.id}`,
          h.prioridad!.razones[1] ?? h.prioridad!.razones[0],
        ]),
        fuente: 'lista de prioridades',
        acciones: [abrir(top[0].id), { tipo: 'descargar', texto: 'Descargar lista', recurso: 'prioridades' }],
      };
    },
  },
  {
    id: 'consumo',
    patrones: [/\b(mas consum|consumen mas|mayor consumo|ranking|top)/, /\bconsum/],
    responder: ({ hogares, sistema }) => {
      const top = [...hogares].sort((a, b) => b.kwhMes - a.kwhMes).slice(0, 5);
      const seg = top[0].segmento;
      const iguales = top.filter((h) => h.segmento === seg).length;
      return {
        intencion: 'consumo',
        partes: [
          'Estos son los 5 hogares con mayor consumo mensual. ',
          iguales === 5
            ? `Los 5 son del segmento ${SEGMENTOS[seg].nombre}.`
            : `${iguales} de 5 son del segmento ${SEGMENTOS[seg].nombre}.`,
        ],
        tabla: top.map((h) => [h.id, SEGMENTOS[h.segmento].nombre, `${num(h.kwhMes)} kWh`, `ICE ${h.ice}`]),
        fuente: `consumo horario, ${periodoTxt(sistema.periodo)}`,
        acciones: [abrir(top[0].id), { tipo: 'descargar', texto: 'Descargar reporte', recurso: 'tabla-ice' }],
      };
    },
  },
  {
    id: 'ice',
    patrones: [/\b(ice|nota)\b/],
    responder: ({ hogares }) => {
      const prom = hogares.reduce((a, h) => a + h.ice, 0) / hogares.length;
      const orden = [...hogares].sort((a, b) => a.ice - b.ice);
      return {
        intencion: 'ice',
        partes: [
          'El ICE promedio es ',
          { cifra: num(prom) },
          '. La nota más baja es de ',
          { cifra: `${orden[0].id} (${orden[0].ice})` },
          ' y la más alta de ',
          { cifra: `${orden[orden.length - 1].id} (${orden[orden.length - 1].ice})` },
          '.',
        ],
        fuente: 'tabla ICE',
        acciones: [{ tipo: 'ir', texto: 'Ver tabla ICE', to: RUTAS.epm.hogares }],
      };
    },
  },
  {
    id: 'segmentos',
    patrones: [/\b(segmento|grupo|ritmos)\b/],
    responder: ({ sistema }) => ({
      intencion: 'segmentos',
      partes: ['Los hogares se agrupan por cómo consumen, no por dónde viven:'],
      tabla: sistema.segmentos.map((s) => [SEGMENTOS[s.id].nombre, `${s.n} hogares`]),
      fuente: 'reglas sobre la forma del perfil de 24 h',
      acciones: [{ tipo: 'ir', texto: 'Ver patrones', to: RUTAS.epm.analisis }],
    }),
  },
  {
    id: 'productos',
    patrones: [/\b(producto|candidat|portafolio)/],
    responder: ({ hogares }) => ({
      intencion: 'productos',
      partes: ['Candidatos por producto (máximo 3 por hogar, cada uno con su señal):'],
      tabla: (Object.keys(PRODUCTOS) as (keyof typeof PRODUCTOS)[]).map((p) => [
        PRODUCTOS[p],
        `${hogares.filter((h) => h.productos.some((x) => x.id === p)).length} hogares`,
      ]),
      fuente: 'portafolio del reto',
      acciones: [{ tipo: 'ir', texto: 'Ver por producto', to: RUTAS.epm.productos }],
    }),
  },
];
