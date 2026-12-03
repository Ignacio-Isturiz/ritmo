/** Textos de la nota, armados con las cifras del notebook. Tono: claro, honesto y cercano. */
import { PESOS_ICE, TEXTO_PUNTA } from '../../domain/catalogo';
import { num, pct } from '../../domain/formato';
import { iceEnergia, pesosEnergia } from '../../domain/ice';
import type { ClaveSub, HogarCliente, Subindices } from '../../domain/types';

export interface TextoSub {
  clave: ClaveSub;
  nombre: string;
  peso: number;
  valor: number | null;
  /** Frase corta (Inicio). */
  corto: string;
  /** Explicación con la cifra (Mi nota). */
  detalle: string;
  subir: string;
}

type Datos = Pick<
  HogarCliente,
  'pctPermanente' | 'permanenteKw' | 'pctPunta' | 'kwhDia' | 'reactivaPorKwh' | 'inyecta'
> & {
  sub: Partial<Subindices>;
};

const NO_EVALUABLE = 'No se puede medir: tus paneles tapan el consumo real de día.';

function textos(h: Datos): Record<ClaveSub, Pick<TextoSub, 'corto' | 'detalle' | 'subir'>> {
  const reactiva = h.reactivaPorKwh ?? 0;
  return {
    permanente: {
      corto: `${pct(h.pctPermanente)} de tu consumo es permanente`,
      detalle:
        h.sub.permanente === null
          ? NO_EVALUABLE
          : `El ${pct(h.pctPermanente)} de lo que gastas es permanente: ${num(h.permanenteKw, 2)} kW aunque nadie use nada.`,
      subir: 'desconecta de noche lo que queda en espera.',
    },
    punta: {
      corto: `${pct(h.pctPunta)} de tu energía, de ${TEXTO_PUNTA}`,
      detalle: `El ${pct(h.pctPunta)} de tu energía se va entre ${TEXTO_PUNTA}, la hora más cara.`,
      subir: 'usa lo de alta potencia antes de las 6 p. m.',
    },
    intensidad: {
      corto: `${num(h.kwhDia, 1)} kWh por día`,
      detalle: `Usas ${num(h.kwhDia, 1)} kWh por día. Más kWh es más exposición al precio de la energía.`,
      subir: 'recorta un poco el consumo que sí controlas.',
    },
    reactiva: {
      corto: reactiva >= 0.45 ? 'Reactiva alta en algunas horas' : 'Poca reactiva',
      detalle: `${num(reactiva, 2)} kVArh de energía reactiva por cada kWh: la que toman algunos equipos con motor.`,
      subir: 'revisa que los motores tengan mantenimiento.',
    },
    pago: {
      corto: 'Historial de pagos',
      detalle: 'Sale de la probabilidad de mora del modelo del notebook.',
      subir: 'acompañar con opciones de pago.',
    },
  };
}

/** Subíndices con su texto. `sinPago` deja solo las 4 partes de energía (lo que ve el cliente). */
export function textosSubindices(h: Datos, sinPago = true): TextoSub[] {
  const t = textos(h);
  const partes = sinPago ? pesosEnergia() : PESOS_ICE;
  return partes.map((p) => ({
    clave: p.clave,
    nombre: p.nombre,
    peso: p.peso,
    valor: h.sub[p.clave] ?? null,
    ...t[p.clave],
  }));
}

/** El subíndice que más resta: mayor (100 − valor) × peso. */
export function loQueMasBaja(subs: TextoSub[]): TextoSub {
  const resta = (x: TextoSub) => (x.valor === null ? 0 : (100 - x.valor) * x.peso);
  return [...subs].sort((a, b) => resta(b) - resta(a))[0];
}

/** Nivel al que se propone llevar cada parte: donde empieza el rango «Bueno». */
export const OBJETIVO_PARTE = 60;

/**
 * Nota que tendría el hogar si las partes elegidas llegaran a OBJETIVO_PARTE, con la misma fórmula del
 * ICE (promedio ponderado de las partes de energía).
 */
export function notaConMejoras(sub: Partial<Subindices>, mejoras: Iterable<ClaveSub>): number {
  const nuevo: Partial<Subindices> = { ...sub };
  for (const k of mejoras) {
    const v = sub[k];
    if (v !== null && v !== undefined) nuevo[k] = Math.max(v, OBJETIVO_PARTE);
  }
  return iceEnergia(nuevo);
}

/** Puntos que suma a la nota llevar una sola parte a OBJETIVO_PARTE. */
export const puntosParte = (sub: Partial<Subindices>, k: ClaveSub) =>
  Math.round((notaConMejoras(sub, [k]) - iceEnergia(sub)) * 10) / 10;

export function colorSub(v: number | null): string {
  if (v === null) return 'var(--gray)';
  // Color del rango, como en el termómetro (el ámbar, oscurecido para leerse a 24 px)
  if (v >= 60) return 'var(--green)';
  if (v >= 40) return '#A07800';
  return 'var(--orange)';
}
export const valorSub = (v: number | null) => (v === null ? 's/d' : String(Math.round(v)));
