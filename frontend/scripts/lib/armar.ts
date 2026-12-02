/**
 * Traduce los resultados del notebook al contrato del front: pistas en palabras simples, plan por pasos
 * y datos de El Niño. Solo reordena y redacta; las cifras son las del notebook.
 */
import type { Pista, PasoPlan, ProductoRecomendado, SenalId } from '../../src/domain/types.ts';
import { confianza, esProducto, SENAL_DE_PISTA, type FichaNotebook } from './notebook.ts';
import { coma, r1, type Fila } from './util.ts';

const HORAS_DIA = [9, 10, 11, 12, 13, 14, 15, 16];

const ACCIONES: Record<SenalId, string> = {
  base: 'Desconecta de noche lo que queda en espera.',
  punta: 'Usa lo de alta potencia antes de las 6 p. m.',
  potencia: 'Reparte los equipos de alta potencia en distintas horas.',
  motores: 'Revisa el mantenimiento de los equipos con motor.',
  diurno: 'De día es cuando la energía solar rinde: mira Solar en tu plan.',
  solar: 'Usa tus equipos mientras tus paneles producen.',
};

const hora12 = (h: number) => `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? 'a. m.' : 'p. m.'}`;

/** Cifra principal de la evidencia («76% del consumo diario» → 76; «0.44 kVArh» → 0,44). */
function cifra(senal: SenalId, evidencia: string): number | null {
  const patron = senal === 'potencia' ? /en (\d+)% de los días/ : /(\d+(?:\.\d+)?)/;
  const m = patron.exec(senal === 'potencia' ? evidencia : (evidencia.split(':')[1] ?? evidencia));
  return m ? Number(m[1]) : null;
}

function descripcion(senal: SenalId, valor: number | null, evidencia: string): string {
  if (valor === null) return evidencia;
  switch (senal) {
    case 'base':
      return `El ${valor} % de tu consumo diario es permanente: lo que gasta tu casa aunque nadie use nada.`;
    case 'punta':
      return `El ${valor} % de tu energía se usa entre 6 y 9 p. m., la hora más cara.`;
    case 'motores':
      return `${coma(valor)} kVArh de energía reactiva por cada kWh: la que toman algunos equipos con motor.`;
    case 'diurno':
      return `El ${valor} % de tu consumo es de día, de 9 a. m. a 5 p. m.`;
    case 'solar':
      return `Tu casa entrega ${coma(valor)} kWh por día a la red, solo de día.`;
    case 'potencia': {
      const h = /a las (\d+) h/.exec(evidencia);
      const cuando = h ? ` a las ${hora12(Number(h[1]))}` : '';
      return `Horas de consumo muy alto (3 veces lo normal) que se repiten${cuando} en el ${valor} % de los días.`;
    }
  }
}

function horasDe(senal: SenalId, evidencia: string, perfil: number[], punta: number[]): number[] {
  if (senal === 'punta') return punta;
  if (senal === 'diurno' || senal === 'solar') return HORAS_DIA;
  if (senal === 'potencia') {
    const h = /a las (\d+) h/.exec(evidencia);
    return h ? [Number(h[1])] : [];
  }
  if (senal === 'base') {
    const minimo = Math.min(...perfil);
    return perfil.flatMap((x, i) => (x <= minimo * 1.35 ? [i] : []));
  }
  return [];
}

const ORDEN_PISTAS: SenalId[] = ['base', 'punta', 'potencia', 'motores', 'diurno', 'solar'];

/** Las pistas NILM del notebook, en el orden del diseño. Sin autogeneración, «Solar» queda sin evidencia. */
export function pistasDe(ficha: FichaNotebook, perfil: number[], punta: number[]): Pista[] {
  const pistas: Pista[] = [];
  for (const p of ficha.pistas) {
    const senal = SENAL_DE_PISTA[p.pista];
    if (!senal) continue;
    const conf = confianza(p.confianza);
    const valor = conf === 'noEvaluable' ? null : cifra(senal, p.evidencia);
    pistas.push({
      senal,
      confianza: conf,
      valor,
      horas: conf === 'noEvaluable' ? [] : horasDe(senal, p.evidencia, perfil, punta),
      descripcion: descripcion(senal, valor, p.evidencia),
      evidencia: p.evidencia,
      accion: ACCIONES[senal],
    });
  }
  if (!pistas.some((p) => p.senal === 'solar')) {
    pistas.push({
      senal: 'solar',
      confianza: 'sin',
      valor: null,
      horas: [],
      descripcion: 'No vemos energía saliendo de tu casa hacia la red.',
      evidencia: 'Sin inyección a la red en los datos.',
      accion: 'Sin evidencia: no la usamos para recomendarte nada.',
    });
  }
  return pistas.sort((a, b) => ORDEN_PISTAS.indexOf(a.senal) - ORDEN_PISTAS.indexOf(b.senal));
}

// ------------------------------------------------------------------ receta y plan

/** El recorte de nevera y espera se cuelga de este producto cuando el hogar lo tiene. */
const PRODUCTOS_AHORRO = new Set(['EFICIENCIA']);
const PRODUCTOS_MOVER = new Set(['SOLAR_COMUNITARIA', 'SOLAR_BATERIAS']);

export function productosDe(receta: Fila[], plan: Fila): ProductoRecomendado[] {
  return receta
    .filter((r) => esProducto(r.codigo))
    .sort((a, b) => Number(a.prioridad) - Number(b.prioridad))
    .map((r) => ({
      id: r.codigo as ProductoRecomendado['id'],
      prioridad: Number(r.prioridad),
      confianza: confianza(r.confianza),
      evidencia: r.evidencia,
      ahorroKwhMes: PRODUCTOS_AHORRO.has(r.codigo) ? r1(Number(plan.ahorro_base_kwh_mes)) : null,
      movidoKwhMes: PRODUCTOS_MOVER.has(r.codigo) ? r1(Number(plan.movible_fuera_punta_kwh_mes)) : null,
    }));
}

export const NOMBRES: Record<ProductoRecomendado['id'], string> = {
  EFICIENCIA: 'Eficiencia energética',
  SOLAR: 'Solar',
  SOLAR_COMUNITARIA: 'Solar comunitaria',
  SOLAR_BATERIAS: 'Solar + Baterías',
  EPM_A_TU_PUERTA: 'EPM a tu puerta',
  PREPAGO: 'Energía prepago',
};

/**
 * Plan del hogar: primero las acciones sin compra del plan El Niño (nevera y espera, según el NILM, y el
 * resto del consumo) y luego los productos de la receta. Si el hogar tiene Eficiencia energética, el
 * recorte de nevera y espera va en ese producto. Pesos = kWh × tarifa del último recibo.
 */
export function planDe(
  productos: ProductoRecomendado[],
  plan: Fila,
  tarifa: number,
  supuestos: { conducta: number; reduccionBase: number },
): PasoPlan[] {
  const total = Number(plan.ahorro_total_kwh_mes) || 1;
  const base = Number(plan.ahorro_base_kwh_mes);
  const resto = Number(plan.ahorro_resto_kwh_mes);
  const reduce = `${Math.round(supuestos.reduccionBase * 100)} %`;
  const recorta = `${Math.round(supuestos.conducta * 100)} %`;
  const parteBase = Number(plan.base_kwh_mes) / Number(plan.kwh_mes);
  const pasos: PasoPlan[] = [];
  const accion = (titulo: string, kwh: number, porque: string) =>
    pasos.push({
      orden: pasos.length + 1,
      tipo: 'accion',
      titulo,
      productoId: null,
      confianza: null,
      kwhMes: r1(kwh),
      pesosMes: Math.round(r1(kwh) * tarifa),
      movidoKwhMes: null,
      parte: Math.round((kwh / total) * 100) / 100,
      porque,
    });
  if (!productos.some((p) => PRODUCTOS_AHORRO.has(p.id)))
    accion(
      `Reduce un ${reduce} nevera y aparatos en espera`,
      base,
      `Cerca del ${Math.round(parteBase * 100)} % de tu consumo (estimación). Desconecta lo que queda en espera y revisa la nevera.`,
    );
  accion(
    `Recorta un ${recorta} el resto de tu consumo`,
    resto,
    `Plan El Niño: apaga lo que no usas y usa con medida lo demás.`,
  );
  for (const p of productos) {
    pasos.push({
      orden: pasos.length + 1,
      tipo: 'producto',
      titulo: NOMBRES[p.id],
      productoId: p.id,
      confianza: p.confianza,
      kwhMes: p.ahorroKwhMes,
      pesosMes: p.ahorroKwhMes === null ? null : Math.round(p.ahorroKwhMes * tarifa),
      movidoKwhMes: p.movidoKwhMes,
      parte: p.ahorroKwhMes === null ? null : Math.round((base / total) * 100) / 100,
      porque: p.evidencia,
    });
  }
  return pasos;
}
