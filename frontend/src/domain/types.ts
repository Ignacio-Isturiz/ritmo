/**
 * Contrato de datos de RITMO.
 *
 * `scripts/build-data.ts` genera `src/data/*.json` con esta forma, uniendo:
 * - Lo que calcula el notebook del equipo (`outputs/`): ICE y subíndices, segmento, pistas NILM,
 *   probabilidad de mora, receta de productos, plan El Niño, impacto y riesgo por alza.
 * - Lo descriptivo de los CSV del reto: perfiles por hora, consumo mes a mes, recibos y pagos.
 *
 * Si el notebook cambia, basta con regenerar los JSON: los componentes no se tocan.
 */

/** Rasgo del segmento del notebook («consumo medio · punta alta» → `punta`). */
export type SegmentoId = 'punta' | 'permanente' | 'diurno' | 'reactiva' | 'sinRasgo' | 'autogenera';
export type NivelConsumo = 'bajo' | 'medio' | 'alto';
/** Bandas del notebook: bueno ≥ 60, medio 40 a 59, atención < 40. */
export type Banda = 'bueno' | 'medio' | 'atencion';
export type NivelMora = 'bajo' | 'medio' | 'alto';
export type Confianza = 'alta' | 'media' | 'baja' | 'sin' | 'noEvaluable';
/** Pistas NILM del notebook. */
export type SenalId = 'base' | 'punta' | 'potencia' | 'motores' | 'diurno' | 'solar';
export type ProductoId =
  'EFICIENCIA' | 'SOLAR' | 'SOLAR_COMUNITARIA' | 'SOLAR_BATERIAS' | 'EPM_A_TU_PUERTA' | 'PREPAGO';

/** Los 5 subíndices del notebook, de 0 a 100 (más alto es mejor). `null` = no evaluable. */
export interface Subindices {
  permanente: number | null;
  pago: number | null;
  punta: number | null;
  intensidad: number | null;
  reactiva: number | null;
}
export type ClaveSub = keyof Subindices;

export type CategoriaUso = 'base' | 'potentes' | 'motores' | 'noche' | 'sin_identificar';

/** Reparto ESTIMADO del consumo por categoría de uso (NILM). No es una medición por aparato. */
export interface Uso {
  categoria: CategoriaUso;
  kwhMes: number;
  /** De esos kWh, los que caen de 6 a 9 p. m. */
  kwhPunta: number;
  /** Rango al cambiar los supuestos del reparto. */
  kwhMin: number;
  kwhMax: number;
  fraccion: number;
  /** Cuánto depende la cifra de los supuestos; no dice si acierta. */
  estabilidad: 'alta' | 'media' | 'baja';
}

/** Una pista de uso (NILM): una señal del medidor, nunca un aparato. */
export interface Pista {
  senal: SenalId;
  confianza: Confianza;
  /** Cifra principal de la evidencia (por ejemplo, 76 para «76 % del consumo diario»). */
  valor: number | null;
  /** Horas (0 a 23) que se resaltan en la tira de 24 h. */
  horas: number[];
  /** Explicación en palabras simples para el cliente. */
  descripcion: string;
  /** Texto original del notebook. */
  evidencia: string;
  accion: string;
}

export interface ProductoRecomendado {
  id: ProductoId;
  prioridad: number;
  confianza: Confianza;
  /** La señal que lo justifica, tal como la escribe el notebook. */
  evidencia: string;
  /** kWh al mes que ahorra en el plan El Niño (solo Eficiencia). */
  ahorroKwhMes: number | null;
  /** kWh al mes que saca de la hora punta (Solar comunitaria y baterías). */
  movidoKwhMes: number | null;
}

export interface PasoPlan {
  orden: number;
  tipo: 'accion' | 'producto';
  titulo: string;
  productoId: ProductoId | null;
  confianza: Confianza | null;
  kwhMes: number | null;
  pesosMes: number | null;
  movidoKwhMes: number | null;
  /** Parte del ahorro total (0 a 1). */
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
  emitida: string;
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
  /** Probabilidad del scoring final del notebook (0 a 1). Solo la ve EPM. */
  prob: number;
  nivel: NivelMora;
  facturasEtiquetadas: number;
  facturasConMora: number;
}

export interface Similares {
  n: number;
  kwhDia: number;
  perfil24: number[];
  /** Diferencia de consumo diario frente al promedio del segmento (0,09 = 9 % más). */
  difPct: number;
}

export interface MesReferencia {
  mes: string;
  kwh: number;
  difPctAnterior: number | null;
  /** kWh del mes en hora punta (6 a 9 p. m.). */
  kwhPunta: number;
}

export interface Ahorro {
  kwhMes: number;
  pesosMes: number;
  /** Recorte de nevera y aparatos en espera (categoría base del NILM). */
  baseKwhMes: number;
  /** Ahorro de conducta sobre el resto del consumo. */
  restoKwhMes: number;
  movidoKwhMes: number;
}

/** Datos por hogar del plan y del riesgo por alza del notebook (escenario medio). */
export interface NinoHogar {
  /** kWh/mes que usa el notebook (kWh/día × 30). */
  kwhMes: number;
  /** $ por kWh que usa el notebook. */
  tarifa: number;
  alzaSinPlan: number;
  alzaConPlan: number;
  facturaRef: number;
  /** Mayor factura que el hogar pagó a tiempo; `null` si no tiene. */
  capacidad: number | null;
  /** La factura con el alza supera esa capacidad, sin plan y cumpliéndolo. */
  enRiesgoSin: boolean;
  enRiesgoCon: boolean;
}

export type PerfilRitmo = 'nocturno' | 'mixto' | 'diurno';

/** Mezcla de los 2 ritmos diarios del notebook (NMF). Valores 0-1: parecido a la curva «de día». */
export interface RitmoHogar {
  dia: number;
  /** Primera y segunda mitad del periodo. */
  mitad1: number;
  mitad2: number;
  perfil: PerfilRitmo;
  cambio: boolean;
}

export interface HogarDatos {
  id: string;
  segmento: SegmentoId;
  segmentoTexto: string;
  nivelConsumo: NivelConsumo;
  kwhDia: number;
  kwhMes: number;
  permanenteKw: number;
  pctPermanente: number;
  pctPunta: number;
  kwhPuntaDia: number;
  reactivaPorKwh: number | null;
  inyecta: boolean;
  ice: number;
  iceRango: { p5: number; p95: number };
  banda: Banda;
  puestoIce: number;
  sub: Subindices;
  /** `null`: no evaluable (la autogeneración oculta el consumo de día). */
  ritmo: RitmoHogar | null;
  similares: Similares;
  perfil24: number[];
  perfilSemana: number[][];
  maximo: { dia: number; hora: number };
  meses: MesConsumo[];
  mesReferencia: MesReferencia;
  pistas: Pista[];
  usos: Uso[];
  productos: ProductoRecomendado[];
  plan: PasoPlan[];
  ahorro: Ahorro;
  nino: NinoHogar;
  tarifa: number;
  recibo: Recibo | null;
  facturas: Factura[];
  /** Días con consumo casi cero (pista «caída de consumo» del notebook). */
  aviso: { dias: number } | null;
  diasConDatos: number;
  mora: Mora;
}

/**
 * Lo que recibe el rol Cliente: sin mora, sin el subíndice de pago (es 1 − probabilidad de mora) y con
 * la nota calculada solo con las 4 partes de energía. Lo arma `clienteService`.
 */
export type HogarCliente = Omit<HogarDatos, 'mora' | 'nino' | 'sub' | 'iceRango' | 'puestoIce'> & {
  sub: Omit<Subindices, 'pago'>;
  /** Mediana de la nota de energía de los hogares del mismo segmento (dato agregado y anónimo). */
  iceSimilares: number;
  nino: Pick<NinoHogar, 'alzaSinPlan' | 'alzaConPlan'>;
};

export interface Alerta {
  hogar: string | null;
  texto: string;
  tono: 'alto' | 'medio' | 'neutro';
}

export interface SegmentoResumen {
  id: SegmentoId;
  n: number;
  perfil24: number[];
}

/** Los 22 hogares juntos si todos cumplen, para un recorte de nevera y espera. */
export interface EscenarioNino {
  escenario: 'bajo' | 'medio' | 'alto';
  /** El que se muestra como cifra principal. */
  central: boolean;
  reduccion: number;
  ahorroKwhMes: number;
  parteAhorrada: number;
  ahorroPesosMes: number;
  mwhAnio: number;
  gwhAnio: number;
  kwPunta: number;
  mwPunta: number;
  riesgoSin: number;
  riesgoCon: number;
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
  ceros: { total: number; hogar: string; parte: number };
  caidas: { hogar: string; dias: number }[];
  perfilPromedio: number[];
  perfilLaborable: number[];
  perfilFinde: number[];
  calor: number[][];
  mesesPromedio: MesConsumo[];
  segmentos: SegmentoResumen[];
  /** Las 2 curvas de ritmo (cada una suma 1) y la parte de la variación entre días que explican. */
  ritmos: { dia: number[]; noche: number[]; explica: number };
  correlaciones: { variables: string[]; matriz: number[][] };
  alertas: Alerta[];
  /** Plan El Niño del notebook (`outputs/nino_resumen.csv` y `pipeline/supuestos.py`). */
  nino: {
    horasPunta: number[];
    alza: number;
    /** Ahorro de conducta sobre lo que no es nevera y espera. */
    conducta: number;
    kwhMes: number;
    kwPuntaBase: number;
    /** Parte máxima del consumo en punta que se podría mover (ducha y motores). */
    parteMovible: number;
    escenarios: EscenarioNino[];
  };
  mora: { umbral: number; fuente: string };
  resumenModelo: string[];
}

export interface ProductoPortafolio {
  id: ProductoId;
  nombre: string;
  queEs: string;
}
