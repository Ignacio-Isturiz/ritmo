/**
 * Repositorio del rol Cliente. Reglas del reto aplicadas aquí (no en los componentes):
 * - solo devuelve SU hogar;
 * - nunca la probabilidad de mora: se quitan `mora`, el subíndice de pago (100 × (1 − probabilidad)) y el
 *   producto Prepago (su evidencia es la probabilidad), y la nota se calcula solo con las partes de energía;
 * - de los demás hogares, solo agregados anónimos (similares).
 */
import { banda, iceEnergia, mediana } from '../domain/ice';
import type { HogarCliente, HogarDatos, ProductoPortafolio, Sistema } from '../domain/types';
import { cargarFuente, HogarNoEncontrado } from './datos';

export interface ContextoCliente {
  periodo: Sistema['periodo'];
  ventanaNota: Sistema['ventanaNota'];
  /** Alza de la tarifa supuesta para El Niño (0,15 = +15 %). */
  alza: number;
  /** Curvas de referencia de los 2 ritmos (agregado, sin datos de ningún vecino). */
  ritmos: Sistema['ritmos'];
}

const SOLO_EPM = new Set(['PREPAGO']);

export function aCliente(h: HogarDatos, todos: HogarDatos[]): HogarCliente {
  const { permanente, punta, intensidad, reactiva } = h.sub;
  const nota = iceEnergia(h.sub);
  const mismos = todos.filter((x) => x.segmento === h.segmento && x.id !== h.id);
  const productos = h.productos.filter((p) => !SOLO_EPM.has(p.id));
  const plan = h.plan
    .filter((p) => !p.productoId || !SOLO_EPM.has(p.productoId))
    .map((p, i) => ({ ...p, orden: i + 1 }));
  // Lista blanca de campos: si el contrato crece, nada nuevo se filtra por error.
  return {
    id: h.id,
    segmento: h.segmento,
    segmentoTexto: h.segmentoTexto,
    nivelConsumo: h.nivelConsumo,
    kwhDia: h.kwhDia,
    kwhMes: h.kwhMes,
    permanenteKw: h.permanenteKw,
    pctPermanente: h.pctPermanente,
    pctPunta: h.pctPunta,
    kwhPuntaDia: h.kwhPuntaDia,
    reactivaPorKwh: h.reactivaPorKwh,
    inyecta: h.inyecta,
    ice: nota,
    banda: banda(nota),
    sub: { permanente, punta, intensidad, reactiva },
    ritmo: h.ritmo,
    iceSimilares: Math.round(mediana(mismos.map((x) => iceEnergia(x.sub)))),
    similares: h.similares,
    perfil24: h.perfil24,
    perfilSemana: h.perfilSemana,
    maximo: h.maximo,
    meses: h.meses,
    mesReferencia: h.mesReferencia,
    pistas: h.pistas,
    usos: h.usos,
    productos,
    plan,
    ahorro: h.ahorro,
    nino: { alzaSinPlan: h.nino.alzaSinPlan, alzaConPlan: h.nino.alzaConPlan },
    tarifa: h.tarifa,
    recibo: h.recibo,
    facturas: h.facturas,
    aviso: h.aviso,
    diasConDatos: h.diasConDatos,
  };
}

export function crearClienteService(hogarId: string) {
  return {
    hogarId,
    async hogar(): Promise<HogarCliente> {
      const { hogares } = await cargarFuente();
      const h = hogares.find((x) => x.id === hogarId);
      if (!h) throw new HogarNoEncontrado(hogarId);
      return aCliente(h, hogares);
    },
    async contexto(): Promise<ContextoCliente> {
      const { sistema } = await cargarFuente();
      return {
        periodo: sistema.periodo,
        ventanaNota: sistema.ventanaNota,
        alza: sistema.nino.alza,
        ritmos: sistema.ritmos,
      };
    },
    async portafolio(): Promise<ProductoPortafolio[]> {
      return (await cargarFuente()).portafolio;
    },
  };
}

export type ClienteService = ReturnType<typeof crearClienteService>;
