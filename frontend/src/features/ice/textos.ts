/** Textos de la nota, armados con las cifras del hogar. Tono: claro, honesto y cercano. */
import { PESOS_ICE } from '../../domain/catalogo';
import { num, pct } from '../../domain/formato';
import type { HogarCliente, Subindices } from '../../domain/types';

export type ClaveSub = keyof Subindices;

export interface TextoSub {
  clave: ClaveSub;
  nombre: string;
  peso: number;
  valor: number;
  /** Frase corta (Inicio). */
  corto: string;
  /** Explicación con la cifra (Mi nota). */
  detalle: string;
  subir: string;
}

export function textosSubindices(h: HogarCliente): TextoSub[] {
  const dif = h.similares.difPct;
  const t: Record<ClaveSub, Pick<TextoSub, 'corto' | 'detalle' | 'subir'>> = {
    punta: {
      corto: `${pct(h.pctPunta)} de tu energía, de 6 a 10 p. m.`,
      detalle:
        h.sub.punta < 50
          ? `Mucho consumo entre 6 y 10 p. m.: el ${pct(h.pctPunta)} de tu energía.`
          : `Poco consumo entre 6 y 10 p. m.: el ${pct(h.pctPunta)} de tu energía.`,
      subir: 'usa lo de alta potencia antes de las 6 p. m.',
    },
    permanente: {
      corto: `${num(h.permanenteKwh, 2)} kWh cada hora sin uso`,
      detalle: h.inyecta
        ? 'De día tus paneles cubren el consumo; de noche la base es baja.'
        : `Tu casa gasta ${num(h.permanenteKwh, 2)} kWh cada hora aunque nadie use nada.`,
      subir: 'desconecta de noche lo que queda en espera.',
    },
    similares: {
      corto: dif <= 0 ? 'Gastas algo menos por día' : 'Gastas algo más por día',
      detalle:
        dif <= 0
          ? `Gastas un ${pct(-dif)} menos por día que los hogares con tu ritmo.`
          : `Gastas un ${pct(dif)} más por día que los hogares con tu ritmo.`,
      subir: dif <= 0 ? 'mantén tus hábitos del día.' : 'revisa lo que queda encendido sin que nadie lo use.',
    },
    regularidad: {
      corto: h.sub.regularidad < 50 ? 'Tus horarios cambian mucho' : 'Tus horarios son parecidos',
      detalle:
        h.sub.regularidad < 50
          ? 'Tus horarios cambian mucho de un día a otro.'
          : 'Tus horarios se parecen de un día a otro.',
      subir: 'rutinas parecidas ayudan a planear y a ahorrar.',
    },
    reactiva: {
      corto: h.sub.reactiva >= 50 ? 'Poca reactiva en exceso' : 'Reactiva en exceso en algunas horas',
      detalle:
        h.sub.reactiva >= 50
          ? 'Poca energía reactiva en exceso para tu tipo de hogar.'
          : 'Energía reactiva en exceso en algunas horas del día.',
      subir: 'revisa que los motores tengan mantenimiento.',
    },
  };
  return PESOS_ICE.map((p) => ({
    clave: p.clave,
    nombre: p.nombre,
    peso: p.peso,
    valor: h.sub[p.clave],
    ...t[p.clave],
  }));
}

/** El subíndice que más resta: mayor (100 − valor) × peso. */
export function loQueMasBaja(subs: TextoSub[]): TextoSub {
  return [...subs].sort((a, b) => (100 - b.valor) * b.peso - (100 - a.valor) * a.peso)[0];
}

export const colorSub = (v: number) => (v < 50 ? 'var(--orange)' : 'var(--green)');
