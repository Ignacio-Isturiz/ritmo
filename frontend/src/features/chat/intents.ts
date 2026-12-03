/**
 * Intenciones del chat. Cada una: patrones → consulta a los datos ya calculados → plantilla con cifra,
 * fuente y botones. Las cifras salen SIEMPRE de los datos (notebook) o de las funciones de domain/.
 */
import { RUTAS } from '../../config/routes';
import {
  ACCION_USO,
  CONFIANZA,
  enFrase,
  NIVEL_MORA,
  PRODUCTOS,
  SEGMENTOS,
  SENALES,
  TEXTO_PUNTA,
  USOS,
} from '../../domain/catalogo';
import { diaMes, diaMesCorto, hora, mesAnio, mesNombre, num, pct, pesos } from '../../domain/formato';
import { casasEnApuros, focos, usosDelSistema } from '../../domain/nino';
import { prioridades } from '../../domain/prioridad';
import { entradaDelHogar, simularCliente } from '../../domain/simuladorCliente';
import type { HogarCliente, HogarDatos, Sistema } from '../../domain/types';
import { loQueMasBaja, textosSubindices, valorSub } from '../ice/textos';
import { mesRecibo } from '../recibo/recibo';
import type { Accion, Parte, Respuesta } from './tipos';

export const normalizar = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replaceAll(/[̀-ͯ]/g, '')
    .replaceAll(/[¿?¡!.,;:]/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim();

/** «la mitad» → 0,5; «30 %» → 0,3; «todo» → 1. */
export function porcentajeEn(t: string): number | null {
  const m = /(\d{1,3})\s*(%|por ?ciento)/.exec(t);
  if (m) return Math.min(100, Number(m[1])) / 100;
  if (/\bmitad\b/.test(t)) return 0.5;
  if (/\btres cuartos\b/.test(t)) return 0.75;
  if (/\b(un )?cuarto\b/.test(t)) return 0.25;
  if (/\b(todo|completo|100)\b/.test(t)) return 1;
  return null;
}

const periodoTxt = (p: Sistema['periodo']) =>
  `${mesAnio(p.desde.slice(0, 7))} a ${mesAnio(p.hasta.slice(0, 7))}`;
const FUENTE_NOTEBOOK = 'notebook del equipo';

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
  '¿Cómo me afecta El Niño?',
  '¿En qué se va mi energía?',
  '¿Cuánto podría ahorrar?',
  '¿Qué es el consumo permanente?',
  '¿Por qué me cobran reactiva?',
  '¿Y si cumplo la mitad del plan?',
];

function simular({ hogar: h }: CtxCliente, t: string): Respuesta {
  const c = porcentajeEn(t) ?? 0.5;
  const r = simularCliente(entradaDelHogar(h), c);
  return {
    intencion: 'simular',
    partes: [
      `Si cumples el ${pct(c)} del plan, tu consumo pasaría de ${num(r.sigoIgual.consumo)} a `,
      { cifra: `${num(r.conPlan.consumo)} kWh` },
      ' al mes y ahorrarías cerca de ',
      { cifra: pesos(r.ahorroPesos) },
      '. Es una estimación, no una promesa.',
    ],
    fuente: `plan El Niño del ${FUENTE_NOTEBOOK} · tarifa de tu último recibo (${pesos(h.tarifa)} por kWh)`,
    acciones: [{ tipo: 'ir', texto: 'Abrir simulador', to: RUTAS.cliente.simulador }],
  };
}

function nota({ hogar: h }: CtxCliente): Respuesta {
  const baja = loQueMasBaja(textosSubindices(h));
  const detalle = `${baja.detalle.charAt(0).toLowerCase()}${baja.detalle.slice(1)}`;
  return {
    intencion: 'nota',
    partes: [
      'Tu nota es ',
      { cifra: `${Math.round(h.ice)} de 100` },
      '. Lo que más la baja es ',
      { cifra: `${baja.nombre.toLowerCase()} (${valorSub(baja.valor)}/100)` },
      `: ${detalle}`,
    ],
    marcas: h.ice,
    fuente: `ICE del ${FUENTE_NOTEBOOK} (partes de energía)`,
    acciones: [
      { tipo: 'ir', texto: 'Ver mi nota', to: RUTAS.cliente.nota },
      { tipo: 'descargar', texto: 'Descargar informe', recurso: 'informe-cliente' },
    ],
  };
}

function permanente({ hogar: h }: CtxCliente): Respuesta {
  const base = h.pistas.find((p) => p.senal === 'base');
  return {
    intencion: 'permanente',
    partes: [
      'Es lo que tu casa gasta aunque nadie use nada: ',
      { cifra: `${num(h.permanenteKw, 2)} kW` },
      ', el ',
      { cifra: pct(h.pctPermanente) },
      ` de tu consumo diario. ${base?.accion ?? ''}`,
    ],
    fuente: `pistas de uso del ${FUENTE_NOTEBOOK} · carga permanente, ${CONFIANZA[base?.confianza ?? 'sin'].texto.toLowerCase()}`,
    acciones: [{ tipo: 'ir', texto: 'Ver mis pistas', to: RUTAS.cliente.pistas }],
  };
}

function reactiva({ hogar: h }: CtxCliente): Respuesta {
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
}

function ahorro({ hogar: h }: CtxCliente): Respuesta {
  return {
    intencion: 'ahorro',
    partes: [
      'Si cumples todo tu plan podrías ahorrar cerca de ',
      { cifra: `${num(h.ahorro.kwhMes, 1)} kWh al mes` },
      ' (unos ',
      { cifra: pesos(h.ahorro.pesosMes) },
      `). El primer paso no cuesta nada: ${h.plan[0]?.titulo.toLowerCase() ?? 'cuidar tus hábitos'}. Es una estimación, no una promesa.`,
    ],
    fuente: `plan El Niño del ${FUENTE_NOTEBOOK} · tarifa de tu último recibo`,
    acciones: [
      { tipo: 'ir', texto: 'Ver mi plan', to: RUTAS.cliente.plan },
      { tipo: 'ir', texto: 'Simular', to: RUTAS.cliente.simulador },
    ],
  };
}

function punta({ hogar: h }: CtxCliente): Respuesta {
  const partes: Parte[] = [
    'El ',
    { cifra: pct(h.pctPunta) },
    ` de tu energía se va entre ${TEXTO_PUNTA}, la hora más cara.`,
  ];
  if (h.ahorro.movidoKwhMes > 0)
    partes.push(
      ' Con tu plan podrías sacar ',
      { cifra: `${num(h.ahorro.movidoKwhMes, 1)} kWh al mes` },
      ' de esa hora.',
    );
  return {
    intencion: 'punta',
    partes,
    fuente: `pistas de uso del ${FUENTE_NOTEBOOK} · hogar ${h.id}`,
    acciones: [{ tipo: 'ir', texto: 'Ver cuándo consumo', to: RUTAS.cliente.consumo }],
  };
}

/** Recibos pagados, del más reciente al más antiguo (sin cancelados ni pendientes). */
const pagadasDe = (h: HogarCliente) =>
  h.facturas.filter((f) => f.estado === 'Pagada').sort((a, b) => b.emitida.localeCompare(a.emitida));
const mesDe = (iso: string) => mesNombre(iso.slice(0, 7));

function alDia({ hogar: h }: CtxCliente): Respuesta {
  const pendiente = h.facturas.find((f) => f.estado === 'Pendiente') ?? null;
  const pagadas = pagadasDe(h).slice(0, 6);
  const aTiempo = pagadas.filter((f) => f.diasTarde <= 0).length;
  const tarde = pagadas.find((f) => f.diasTarde > 0);
  const partes: Parte[] = pendiente
    ? [
        'Tienes un recibo pendiente de ',
        { cifra: pesos(pendiente.valor) },
        ' que vence el ',
        { cifra: diaMes(pendiente.vence) },
        '. ',
      ]
    : ['Estás al día: no tienes recibos por pagar. '];
  if (pagadas.length)
    partes.push(
      `Los ${pagadas.length} anteriores los pagaste, `,
      { cifra: aTiempo === pagadas.length ? 'todos a tiempo' : `${aTiempo} de ellos a tiempo` },
      '.',
    );
  const ultimo = pendiente ?? pagadas[0];
  return {
    intencion: 'al-dia',
    partes,
    fuente:
      pagadas.length && ultimo
        ? `tus recibos de ${mesDe(pagadas.at(-1)!.emitida)} a ${mesDe(ultimo.emitida)}`
        : 'recibos del hogar',
    sugerencias: [
      '¿Cuánto pago en promedio?',
      ...(tarde ? [`¿Por qué ${mesDe(tarde.emitida)} salió tarde?`] : []),
    ],
  };
}

function promedioPagos({ hogar: h }: CtxCliente): Respuesta {
  const pagadas = pagadasDe(h).slice(0, 6);
  if (!pagadas.length)
    return {
      intencion: 'promedio',
      partes: ['Todavía no tienes recibos pagados.'],
      fuente: 'recibos del hogar',
    };
  const prom = pagadas.reduce((a, f) => a + f.valor, 0) / pagadas.length;
  return {
    intencion: 'promedio',
    partes: [
      `En tus últimos ${pagadas.length} recibos pagaste en promedio `,
      { cifra: pesos(prom) },
      ' al mes.',
    ],
    fuente: `tus recibos de ${mesDe(pagadas.at(-1)!.emitida)} a ${mesAnio(pagadas[0].emitida.slice(0, 7))}`,
    acciones: [{ tipo: 'ir', texto: 'Mis pagos', to: RUTAS.cliente.pagos }],
  };
}

function pagoTarde({ hogar: h }: CtxCliente): Respuesta {
  const tarde = pagadasDe(h)
    .slice(0, 6)
    .find((f) => f.diasTarde > 0);
  if (!tarde)
    return {
      intencion: 'tarde',
      partes: ['Tus últimos recibos se pagaron a tiempo.'],
      fuente: 'recibos del hogar',
    };
  return {
    intencion: 'tarde',
    partes: [
      `Tu recibo de ${mesDe(tarde.emitida)} se pagó `,
      { cifra: `${tarde.diasTarde} ${tarde.diasTarde === 1 ? 'día' : 'días'} después de vencer` },
      '. Solo veo las fechas de pago, no la razón del retraso.',
    ],
    fuente: `tu recibo de ${mesAnio(tarde.emitida.slice(0, 7))}`,
  };
}

function recibo({ hogar: h }: CtxCliente): Respuesta {
  if (!h.recibo)
    return { intencion: 'recibo', partes: ['Todavía no tengo un recibo tuyo.'], fuente: 'recibos del hogar' };
  const estado =
    h.recibo.estado === 'Pendiente'
      ? ` y vence el ${diaMesCorto(h.recibo.vence)}`
      : ` y está ${h.recibo.estado.toLowerCase()}`;
  return {
    intencion: 'recibo',
    partes: [`Tu recibo de ${mesRecibo(h.recibo)} es de `, { cifra: pesos(h.recibo.valor) }, `${estado}.`],
    fuente: `tu recibo de ${mesRecibo(h.recibo)} · no es la factura oficial`,
    acciones: [
      { tipo: 'ir', texto: 'Ver mi recibo', to: RUTAS.cliente.recibo },
      { tipo: 'ir', texto: 'Mis pagos', to: RUTAS.cliente.pagos },
    ],
  };
}

function productos({ hogar: h }: CtxCliente): Respuesta {
  if (!h.productos.length)
    return {
      intencion: 'productos',
      partes: ['Tu ritmo va bien: por ahora ningún producto mejora tu caso.'],
      fuente: 'portafolio del reto',
    };
  return {
    intencion: 'productos',
    partes: [
      'Te sugerimos estos productos del portafolio, cada uno por una señal de tus datos. RITMO no vende ni contrata: solo recomienda.',
    ],
    tabla: h.productos.map((p) => [PRODUCTOS[p.id], CONFIANZA[p.confianza].texto]),
    fuente: `receta del ${FUENTE_NOTEBOOK}`,
    acciones: [{ tipo: 'ir', texto: 'Ver mi plan', to: RUTAS.cliente.plan }],
  };
}

function consumo({ hogar: h }: CtxCliente): Respuesta {
  const ref = h.mesReferencia;
  const pico = h.perfil24.indexOf(Math.max(...h.perfil24));
  const d = ref.difPctAnterior;
  const sentido = d !== null && d >= 0 ? 'más' : 'menos';
  const comparacion = d === null ? '' : `, ${pct(Math.abs(d))} ${sentido} que el mes anterior`;
  return {
    intencion: 'consumo',
    partes: [
      `En ${mesAnio(ref.mes)} usaste `,
      { cifra: `${num(ref.kwh)} kWh` },
      `${comparacion}. Tu hora de más consumo es `,
      { cifra: hora(pico) },
      '.',
    ],
    fuente: `tu consumo por hora · ${mesNombre(ref.mes)}`,
    acciones: [{ tipo: 'ir', texto: 'Ver mi consumo', to: RUTAS.cliente.consumo }],
  };
}

const NOTA_USOS = 'reparto estimado (NILM): los datos no traen consumo por aparato';

function usosCliente({ hogar: h }: CtxCliente): Respuesta {
  return {
    intencion: 'usos',
    partes: ['Así se reparte tu energía en un mes. Es una estimación, no una medición por aparato:'],
    tabla: h.usos.map((u) => [USOS[u.categoria].nombre, pct(u.fraccion), `≈ ${pesos(u.kwhMes * h.tarifa)}`]),
    fuente: NOTA_USOS,
    acciones: [{ tipo: 'ir', texto: 'Ver mis pistas', to: RUTAS.cliente.pistas }],
  };
}

function ninoCliente({ hogar: h }: CtxCliente): Respuesta {
  const { alzaSinPlan, alzaConPlan } = h.nino;
  const [mayor] = focos(h.usos);
  const partes: Parte[] = [
    'Si El Niño encarece la energía como suponemos, tu recibo subiría cerca de ',
    { cifra: pesos(alzaSinPlan) },
    ' al mes. ',
  ];
  if (alzaConPlan <= 0) partes.push('Si cumples tu plan, pagarías igual o menos que hoy.');
  else partes.push('Si cumples tu plan, subiría solo ', { cifra: pesos(alzaConPlan) }, '.');
  if (mayor)
    partes.push(
      ` Donde más se te va es en ${enFrase(USOS[mayor.categoria].nombre)} (${pct(mayor.fraccion)}, estimación): ${enFrase(ACCION_USO[mayor.categoria])}.`,
    );
  return {
    intencion: 'nino',
    partes,
    fuente: `plan El Niño del ${FUENTE_NOTEBOOK} · alza supuesta · ${NOTA_USOS}`,
    acciones: [{ tipo: 'ir', texto: 'Ver mi plan', to: RUTAS.cliente.plan }],
  };
}

export const INTENCIONES_CLIENTE: IntencionCliente[] = [
  {
    id: 'simular',
    patrones: [/\b(cumplo|cumpliera|simula|si hago)\b/, /\bmitad del plan\b/],
    responder: simular,
  },
  { id: 'nota', patrones: [/\b(nota|ice|calificacion|puntaje)\b/], responder: nota },
  { id: 'nino', patrones: [/\b(nino|alza|embalses?|sube la energia)\b/], responder: ninoCliente },
  {
    id: 'usos',
    patrones: [/\b(en que se (me )?(va|gasta)|usos?|nilm|nevera|lavadora|ducha|television)\b/],
    responder: usosCliente,
  },
  {
    id: 'permanente',
    patrones: [/\b(permanente|carga base|espera|stand ?by|sin uso|nadie usa)\b/],
    responder: permanente,
  },
  { id: 'reactiva', patrones: [/\breactiva\b/, /\bmotor/], responder: reactiva },
  { id: 'ahorro', patrones: [/\b(ahorr|plan|que hago|que puedo hacer)/], responder: ahorro },
  { id: 'punta', patrones: [/\b(punta|6 a 9|hora cara)\b/], responder: punta },
  { id: 'al-dia', patrones: [/\bal dia\b/, /\b(atrasad|me atrase|debo algo)/], responder: alDia },
  { id: 'promedio', patrones: [/\bpromedio\b/], responder: promedioPagos },
  { id: 'tarde', patrones: [/\b(salio|se pago|pague|pagaste|llego) tarde\b/], responder: pagoTarde },
  { id: 'recibo', patrones: [/\b(recibo|factura|cuanto debo|pagar|pague|vence)\b/], responder: recibo },
  {
    id: 'pistas',
    patrones: [/\b(pistas|senal|senales)\b/],
    responder: ({ hogar: h }) => ({
      intencion: 'pistas',
      partes: ['Estas son las pistas que leemos de tu medidor. Son señales, no aparatos:'],
      tabla: h.pistas.map((p) => [SENALES[p.senal].nombre, CONFIANZA[p.confianza].texto]),
      fuente: `pistas de uso (NILM) del ${FUENTE_NOTEBOOK}`,
      acciones: [{ tipo: 'ir', texto: 'Ver mis pistas', to: RUTAS.cliente.pistas }],
    }),
  },
  { id: 'productos', patrones: [/\b(producto|recomienda|solar|eficiencia|bateria)/], responder: productos },
  { id: 'consumo', patrones: [/\b(consum|gasto|gaste|kwh|cuanto uso)/], responder: consumo },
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
  '¿Cómo ayudamos ante El Niño?',
  '¿En qué se va la energía?',
  '¿Quién tiene más riesgo de mora?',
  '¿Qué hogares inyectan energía?',
  'Tabla ICE en Excel',
  '¿A quién atiendo primero?',
];

const abrir = (id: string): Accion => ({
  tipo: 'ir',
  texto: `Abrir ${id}`,
  to: RUTAS.epm.hogar(id),
  estado: { desde: 'chat' },
});

function hogarEpm({ hogares }: CtxEpm, t: string): Respuesta {
  const m = /\bh ?(\d{1,4})\b/.exec(t);
  const id = `H${(m?.[1] ?? '').padStart(2, '0')}`;
  const h = hogares.find((x) => x.id === id);
  if (!h)
    return {
      intencion: 'hogar',
      partes: [`No encontramos «${id}». Los hogares van de ${hogares[0].id} a ${hogares.at(-1)!.id}.`],
      fuente: 'hogares del reto',
      sinRespuesta: true,
      sugerencias: ['H21', '¿A quién atiendo primero?'],
    };
  return {
    intencion: 'hogar',
    partes: [
      `${h.id} · ${h.segmentoTexto}: ICE `,
      { cifra: num(h.ice, 1) },
      ', ',
      { cifra: `${num(h.kwhMes)} kWh/mes` },
      `, riesgo de mora ${NIVEL_MORA[h.mora.nivel].toLowerCase()} (${pct(h.mora.prob)}), donde más se le va: ${focos(
        h.usos,
      )
        .map((u) => `${enFrase(USOS[u.categoria].nombre)} ${pct(u.fraccion)}`)
        .join(' y ')} (estimación) y ahorro del plan El Niño de `,
      { cifra: `${num(h.ahorro.kwhMes, 1)} kWh/mes` },
      '.',
    ],
    fuente: `ficha del ${FUENTE_NOTEBOOK}`,
    acciones: [abrir(h.id), { tipo: 'descargar', texto: 'Descargar ficha', recurso: 'ficha', hogar: h.id }],
  };
}

function ninoEpm({ hogares, sistema }: CtxEpm): Respuesta {
  const n = sistema.nino;
  const e = n.escenarios.find((x) => x.central)!;
  const primero = casasEnApuros(hogares).filter((c) => !c.sale);
  return {
    intencion: 'nino',
    partes: [
      `Si la energía sube ${pct(n.alza)} por El Niño y las ${hogares.length} casas cumplen el plan, se ahorran `,
      { cifra: `${num(e.ahorroKwhMes)} kWh al mes` },
      ' y las casas en apuros para pagar pasan de ',
      { cifra: `${e.riesgoSin} a ${e.riesgoCon}` },
      `. En hora punta son ${num(e.kwPunta, 2)} kW menos (${num(e.mwPunta, 5)} MW) y al año ${num(e.mwhAnio, 1)} MWh (${num(e.gwhAnio, 4)} GWh). Necesitan además apoyo de pago:`,
    ],
    tabla: primero.map((c) => [c.hogar.id, `recibo con plan ${pesos(c.reciboCon)}`]),
    fuente: `plan El Niño del ${FUENTE_NOTEBOOK} · supuestos: alza ${pct(n.alza)}, recorte ${pct(e.reduccion)} en nevera y espera`,
    acciones: [{ tipo: 'ir', texto: 'Ver El Niño', to: RUTAS.epm.nino }],
  };
}

function usosEpm({ hogares }: CtxEpm): Respuesta {
  return {
    intencion: 'usos',
    partes: [
      'Entre todas las casas, así se reparte la energía (todo el día · de 6 a 9 p. m.). Es una estimación:',
    ],
    tabla: usosDelSistema(hogares).map((u) => [USOS[u.categoria].nombre, pct(u.parte), pct(u.partePunta)]),
    fuente: 'reparto estimado (NILM): los datos no traen consumo por aparato',
    acciones: [{ tipo: 'ir', texto: 'Ver El Niño', to: RUTAS.epm.nino }],
  };
}

function mora({ hogares, sistema }: CtxEpm): Respuesta {
  const top = [...hogares].sort((a, b) => b.mora.prob - a.mora.prob).slice(0, 5);
  const n = hogares.filter((h) => h.mora.nivel !== 'bajo').length;
  return {
    intencion: 'mora',
    partes: [
      'Hay ',
      { cifra: `${n} hogares` },
      ` sobre el umbral del modelo (${pct(sistema.mora.umbral)}). Los 5 con más riesgo:`,
    ],
    tabla: top.map((h) => [
      h.id,
      NIVEL_MORA[h.mora.nivel],
      pct(h.mora.prob),
      `${h.mora.facturasConMora} de ${h.mora.facturasEtiquetadas} con mora`,
    ]),
    fuente: sistema.mora.fuente,
    acciones: [abrir(top[0].id), { tipo: 'ir', texto: 'Ver prioridades', to: RUTAS.epm.prioridades }],
  };
}

function inyectan({ hogares }: CtxEpm): Respuesta {
  const hs = hogares.filter((h) => h.inyecta);
  if (!hs.length)
    return {
      intencion: 'inyectan',
      partes: ['Ningún hogar entrega energía a la red en estos datos.'],
      fuente: FUENTE_NOTEBOOK,
    };
  const cuantos = hs.length === 1 ? '1 hogar' : `${hs.length} hogares`;
  return {
    intencion: 'inyectan',
    partes: [{ cifra: cuantos }, ' entrega energía a la red:'],
    tabla: hs.map((h) => [h.id, h.segmentoTexto, `${num(h.kwhMes)} kWh/mes`]),
    fuente: `pista de autogeneración del ${FUENTE_NOTEBOOK}`,
    acciones: [abrir(hs[0].id)],
  };
}

function prioridad({ hogares }: CtxEpm): Respuesta {
  const top = prioridades(hogares).slice(0, 3);
  return {
    intencion: 'prioridad',
    partes: ['Por ahorro posible (60 %) y riesgo de mora (40 %), estos van primero:'],
    tabla: top.map((p) => [`${p.puesto}. ${p.hogar.id}`, p.razones[1] ?? p.razones[0]]),
    fuente: `ahorro y mora del ${FUENTE_NOTEBOOK}`,
    acciones: [
      abrir(top[0].hogar.id),
      { tipo: 'descargar', texto: 'Descargar lista', recurso: 'prioridades' },
    ],
  };
}

function consumoEpm({ hogares, sistema }: CtxEpm): Respuesta {
  const top = [...hogares].sort((a, b) => b.kwhMes - a.kwhMes).slice(0, 5);
  const seg = top[0].segmento;
  const iguales = top.filter((h) => h.segmento === seg).length;
  const resumen = iguales === 5 ? 'Los 5 son' : `${iguales} de 5 son`;
  return {
    intencion: 'consumo',
    partes: [
      `Estos son los 5 hogares con mayor consumo mensual. ${resumen} del segmento ${SEGMENTOS[seg].nombre}.`,
    ],
    tabla: top.map((h) => [
      h.id,
      SEGMENTOS[h.segmento].nombre,
      `${num(h.kwhMes)} kWh`,
      `ICE ${num(h.ice, 1)}`,
    ]),
    fuente: `consumo horario, ${periodoTxt(sistema.periodo)}`,
    acciones: [abrir(top[0].id), { tipo: 'descargar', texto: 'Descargar reporte', recurso: 'tabla-ice' }],
  };
}

function iceEpm({ hogares }: CtxEpm): Respuesta {
  const prom = hogares.reduce((a, h) => a + h.ice, 0) / hogares.length;
  const orden = [...hogares].sort((a, b) => a.ice - b.ice);
  const peor = orden[0];
  const mejor = orden.at(-1)!;
  return {
    intencion: 'ice',
    partes: [
      'El ICE promedio es ',
      { cifra: num(prom, 1) },
      '. La nota más baja es de ',
      { cifra: `${peor.id} (${num(peor.ice, 1)})` },
      ' y la más alta de ',
      { cifra: `${mejor.id} (${num(mejor.ice, 1)})` },
      '.',
    ],
    fuente: `tabla ICE del ${FUENTE_NOTEBOOK}`,
    acciones: [{ tipo: 'ir', texto: 'Ver tabla ICE', to: RUTAS.epm.hogares }],
  };
}

export const INTENCIONES_EPM: IntencionEpm[] = [
  { id: 'hogar', patrones: [/\bh ?\d{1,4}\b/], responder: hogarEpm },
  {
    id: 'nino',
    patrones: [/\b(nino|alza|embalses?|apuros|mw|gwh|megavatio|ahorro total)\b/],
    responder: ninoEpm,
  },
  {
    id: 'usos',
    patrones: [/\b(en que se (va|gasta)|usos?|nilm|nevera|lavadora|ducha|television)\b/],
    responder: usosEpm,
  },
  { id: 'mora', patrones: [/\b(mora|riesgo|deuda|deben)\b/], responder: mora },
  { id: 'inyectan', patrones: [/\b(inyect|paneles|autogenera|solar)/], responder: inyectan },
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
      fuente: `tabla ICE del ${FUENTE_NOTEBOOK}`,
      acciones: [
        { tipo: 'descargar', texto: 'Descargar Excel', recurso: 'tabla-ice' },
        { tipo: 'ir', texto: 'Ver tabla', to: RUTAS.epm.hogares },
      ],
    }),
  },
  { id: 'prioridad', patrones: [/\b(primero|prioridad|prioridades|a quien|visita)/], responder: prioridad },
  {
    id: 'consumo',
    patrones: [/\b(mas consum|consumen mas|mayor consumo|ranking|top)/, /\bconsum/],
    responder: consumoEpm,
  },
  { id: 'ice', patrones: [/\b(ice|nota)\b/], responder: iceEpm },
  {
    id: 'segmentos',
    patrones: [/\b(segmento|grupo|ritmos)\b/],
    responder: ({ sistema }) => ({
      intencion: 'segmentos',
      partes: ['Los hogares se agrupan por cómo consumen, no por dónde viven:'],
      tabla: sistema.segmentos.filter((s) => s.n > 0).map((s) => [SEGMENTOS[s.id].nombre, `${s.n} hogares`]),
      fuente: `segmentos del ${FUENTE_NOTEBOOK} (rasgo NILM con confianza alta)`,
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
      fuente: `receta del ${FUENTE_NOTEBOOK}`,
      acciones: [{ tipo: 'ir', texto: 'Ver por producto', to: RUTAS.epm.productos }],
    }),
  },
];
