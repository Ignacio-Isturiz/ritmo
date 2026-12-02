/**
 * Repositorio del rol Cliente. Regla del reto aplicada aquí (no en los componentes):
 * - solo devuelve SU hogar;
 * - nunca la probabilidad de mora ni la prioridad;
 * - de los demás hogares, solo promedios anónimos (los «similares» ya vienen agregados).
 */
import type { HogarCliente, HogarDatos, ProductoPortafolio, Sistema } from '../domain/types';
import { cargarFuente, HogarNoEncontrado } from './datos';

export interface ContextoCliente {
  periodo: Sistema['periodo'];
  ventanaNota: Sistema['ventanaNota'];
  supuestos: Pick<
    Sistema['supuestos'],
    'reduccionPunta' | 'reduccionPermanente' | 'solarDia' | 'comunitariaPunta'
  >;
}

export function aCliente(h: HogarDatos): HogarCliente {
  // Se listan los campos permitidos (lista blanca): si el contrato crece, nada nuevo se filtra por error.
  return {
    id: h.id,
    segmento: h.segmento,
    kwhDia: h.kwhDia,
    kwhMes: h.kwhMes,
    permanenteKwh: h.permanenteKwh,
    pctPunta: h.pctPunta,
    pctDia: h.pctDia,
    reactivaPorKwh: h.reactivaPorKwh,
    diasConPicos: h.diasConPicos,
    inyecta: h.inyecta,
    ice: h.ice,
    banda: h.banda,
    sub: h.sub,
    iceConPlan: h.iceConPlan,
    similares: h.similares,
    perfil24: h.perfil24,
    perfilSemana: h.perfilSemana,
    maximo: h.maximo,
    meses: h.meses,
    mesReferencia: h.mesReferencia,
    pistas: h.pistas,
    productos: h.productos,
    plan: h.plan,
    ahorro: h.ahorro,
    kwPunta: h.kwPunta,
    tarifa: h.tarifa,
    tarifaReactiva: h.tarifaReactiva,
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
      return aCliente(h);
    },
    async contexto(): Promise<ContextoCliente> {
      const { sistema } = await cargarFuente();
      const { reduccionPunta, reduccionPermanente, solarDia, comunitariaPunta } = sistema.supuestos;
      return {
        periodo: sistema.periodo,
        ventanaNota: sistema.ventanaNota,
        supuestos: { reduccionPunta, reduccionPermanente, solarDia, comunitariaPunta },
      };
    },
    async portafolio(): Promise<ProductoPortafolio[]> {
      return (await cargarFuente()).portafolio;
    },
  };
}

export type ClienteService = ReturnType<typeof crearClienteService>;
