/**
 * Contrato de datos de RITMO.
 *
 * `scripts/build-data.ts` genera `src/data/*.json` con esta forma. Si el modelo real del
 * equipo cambia, basta con producir JSON que cumpla estos tipos: los componentes no se tocan.
 */

export type HogarId = string; // "H01" … "H22"

export type SegmentoId = 'noche' | 'base' | 'bajo' | 'dia' | 'solar';
export type Banda = 'eficiente' | 'estable' | 'ajustar' | 'desordenado';
export type NivelMora = 'bajo' | 'medio' | 'alto';
export type Confianza = 'alta' | 'media' | 'baja' | 'sin';
export type SenalId = 'base' | 'potencia' | 'motores' | 'iluminacion' | 'solar';
export type ProductoId =
  'EFICIENCIA' | 'SOLAR' | 'SOLAR_COMUNITARIA' | 'SOLAR_BATERIAS' | 'EPM_A_TU_PUERTA' | 'PREPAGO';

/** Los 5 subíndices del ICE, de 0 a 100; más alto es mejor. */
export interface Subindices {
  punta: number;
  permanente: number;
  similares: number;
  regularidad: number;
  reactiva: number;
}

/** Una pista de uso (NILM): una señal del medidor, nunca un aparato. */
export interface Pista {
  senal: SenalId;
  confianza: Confianza;
  /** Horas (0 a 23) en que aparece la señal. */
  horas: number[];
  descripcion: string;
  accion: string;
}

export interface ProductoRecomendado {
  id: ProductoId;
  /** La señal que lo justifica, en pocas palabras: «Carga base alta». */
  senal: string;
  porque: string;
  ahorroKwhMes: number | null;
  ahorroPesosMes: number | null;
}

export interface PasoPlan {
  orden: number;
  tipo: 'accion' | 'producto';
  titulo: string;
  productoId: ProductoId | null;
  senal: SenalId | null;
  confianza: Confianza | null;
  /** kWh al mes que ahorra (null si solo mueve consumo). */
  kwhMes: number | null;
  pesosMes: number | null;
  /** kW menos en hora punta (solo para pasos que mueven consumo). */
  kwPunta: number | null;
  /** Parte del ahorro total (0 a 1), o de la punta en pasos que mueven consumo. */
  parte: number | null;
  porque: string;
}

export interface MesConsumo {
  mes: string; // "2025-05"
  kwh: number;
  completo: boolean;
}

export type EstadoFactura = 'Pagada' | 'Pendiente' | 'Cancelada';

export interface Factura {
  emitida: string; // ISO "2026-09-08"
  vence: string;
  pagada: string | null;
  valor: number;
  estado: EstadoFactura;
  medio: string | null;
  diasTarde: number;
}

export type ConceptoRecibo = 'activa' | 'reactiva' | 'alumbrado' | 'subsidio' | 'contribucion' | 'otros';

export interface LineaRecibo {
  concepto: ConceptoRecibo;
  cantidad: number;
  unitario: number;
  total: number;
}

export interface Recibo {
  emitida: string;
  vence: string;
  valor: number;
  estado: EstadoFactura;
  lineas: LineaRecibo[];
}

export interface Mora {
  /** Probabilidad de mora (0 a 1). Solo la ve EPM. */
  prob: number;
  nivel: NivelMora;
  /** Facturas abiertas con mora al corte. */
  facturasMora: number;
  maxDias: number;
}

export interface Similares {
  n: number;
  ice: number;
  kwhDia: number;
  perfil24: number[];
  /** Diferencia de consumo diario frente a similares (0,09 = 9 % más). */
  difPct: number;
}

export interface MesReferencia {
  mes: string;
  kwh: number;
  difPctAnterior: number | null;
  kwhPunta: number;
}

export interface Aviso {
  tipo: 'caida';
  desde: string;
}

/** Todo lo que se sabe de un hogar. El rol Cliente recibe `HogarCliente` (sin mora ni prioridad). */
export interface HogarDatos {
  id: HogarId;
  segmento: SegmentoId;
  kwhDia: number;
  kwhMes: number;
  /** Consumo permanente: percentil 10 del consumo horario, en kWh cada hora. */
  permanenteKwh: number;
  pctPunta: number;
  pctDia: number;
  reactivaPorKwh: number;
  /** Parte de los días con al menos una hora de alta potencia. */
  diasConPicos: number;
  inyecta: boolean;
  ice: number;
  banda: Banda;
  sub: Subindices;
  /** Nota estimada si cumple todo el plan. */
  iceConPlan: number;
  similares: Similares;
  perfil24: number[];
  /** 7 × 24, lunes primero. */
  perfilSemana: number[][];
  /** Hora con más consumo en la semana típica. */
  maximo: { dia: number; hora: number };
  meses: MesConsumo[];
  mesReferencia: MesReferencia;
  pistas: Pista[];
  productos: ProductoRecomendado[];
  plan: PasoPlan[];
  ahorro: { kwhMes: number; pesosMes: number; kwPunta: number; kwhPuntaMes: number };
  /** Demanda media en hora punta (kW). */
  kwPunta: number;
  tarifa: number;
  tarifaReactiva: number;
  recibo: Recibo | null;
  facturas: Factura[];
  aviso: Aviso | null;
  diasConDatos: number;
  mora: Mora;
  /** Puesto por puntaje (60 % ahorro + 40 % mora) entre todos los hogares; la lista muestra los 8 primeros. */
  prioridad: { puesto: number; puntaje: number; razones: string[] } | null;
}

export type HogarCliente = Omit<HogarDatos, 'mora' | 'prioridad'>;

export interface Alerta {
  hogar: HogarId | null;
  texto: string;
  tono: 'alto' | 'medio' | 'neutro';
}

export interface SegmentoResumen {
  id: SegmentoId;
  n: number;
  perfil24: number[];
}

export interface Sistema {
  generado: string;
  fuente: string;
  periodo: { desde: string; hasta: string; meses: number };
  ventanaNota: { desde: string; hasta: string };
  lecturas: number;
  duplicados: number;
  negativos: number;
  hogares: number;
  horasConDato: number;
  facturas: { total: number; pagadas: number; pendientes: number; canceladas: number };
  ceros: { total: number; hogar: HogarId; parte: number };
  caidas: { hogar: HogarId; desde: string }[];
  perfilPromedio: number[];
  perfilLaborable: number[];
  perfilFinde: number[];
  calor: number[][];
  mesesPromedio: MesConsumo[];
  segmentos: SegmentoResumen[];
  correlaciones: { variables: string[]; matriz: number[][] };
  alertas: Alerta[];
  supuestos: {
    reduccionPunta: number;
    reduccionPermanente: number;
    solarDia: number;
    comunitariaPunta: number;
    reactivaEpm: number;
    elasticidadMora: number;
    reduccionEfectoMax: number;
    umbralRiesgo: number;
    umbralMoraAlta: number;
  };
  moraFuente: 'notebook' | 'historial';
}

export interface ProductoPortafolio {
  id: ProductoId;
  nombre: string;
  queEs: string;
}
