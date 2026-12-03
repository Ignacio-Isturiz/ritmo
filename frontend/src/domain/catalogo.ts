import type {
  CategoriaUso,
  Banda,
  ClaveSub,
  Confianza,
  ConceptoRecibo,
  NivelMora,
  ProductoId,
  SegmentoId,
  SenalId,
} from './types';

/** Segmentos del notebook, agrupados por su rasgo (cómo consumen, nunca dónde viven). */
export const SEGMENTOS: Record<SegmentoId, { nombre: string; color: string }> = {
  punta: { nombre: 'Punta alta', color: '#D56B00' },
  permanente: { nombre: 'Permanente alto', color: '#007934' },
  diurno: { nombre: 'Diurno alto', color: '#8A6200' },
  reactiva: { nombre: 'Reactiva alta', color: '#3F6F8F' },
  sinRasgo: { nombre: 'Sin rasgo dominante', color: '#5B615C' },
  autogenera: { nombre: 'Autogenera', color: '#0E2A1C' },
};
export const ORDEN_SEGMENTOS: SegmentoId[] = [
  'punta',
  'permanente',
  'diurno',
  'reactiva',
  'sinRasgo',
  'autogenera',
];

/** Pistas NILM del notebook. `glifo` es el SVG de src/assets/glifos que dibuja su forma. */
export type GlifoId = Exclude<SenalId, 'diurno'> | 'dia';
export const SENALES: Record<SenalId, { nombre: string; color: string; glifo: GlifoId }> = {
  base: { nombre: 'Carga permanente', color: '#007934', glifo: 'base' },
  punta: { nombre: 'Uso en hora punta', color: '#D56B00', glifo: 'punta' },
  potencia: { nombre: 'Alta potencia', color: '#D56B00', glifo: 'potencia' },
  motores: { nombre: 'Motores (reactiva)', color: '#3F6F8F', glifo: 'motores' },
  diurno: { nombre: 'Consumo de día', color: '#5B615C', glifo: 'dia' },
  solar: { nombre: 'Autogeneración solar', color: '#5B615C', glifo: 'solar' },
};

export const CONFIANZA: Record<Confianza, { texto: string; marcas: number }> = {
  alta: { texto: 'Confianza alta', marcas: 3 },
  media: { texto: 'Confianza media', marcas: 2 },
  baja: { texto: 'Confianza baja', marcas: 1 },
  sin: { texto: 'Sin evidencia', marcas: 0 },
  noEvaluable: { texto: 'No evaluable', marcas: 0 },
};
export const sinEvidencia = (c: Confianza) => c === 'sin' || c === 'noEvaluable';

/** Bandas del notebook. */
export const BANDAS: Record<Banda, { nombre: string; rango: string; chip: string }> = {
  bueno: { nombre: 'Bueno', rango: '60 a 100', chip: 'Ritmo bueno' },
  medio: { nombre: 'Medio', rango: '40 a 59', chip: 'Ritmo medio' },
  atencion: { nombre: 'Atención', rango: '0 a 39', chip: 'Ritmo en atención' },
};
export const ORDEN_BANDAS: Banda[] = ['bueno', 'medio', 'atencion'];

export const NIVEL_MORA: Record<NivelMora, string> = { bajo: 'Bajo', medio: 'Medio', alto: 'Alto' };

export const PRODUCTOS: Record<ProductoId, string> = {
  EFICIENCIA: 'Eficiencia energética',
  SOLAR: 'Solar',
  SOLAR_COMUNITARIA: 'Solar comunitaria',
  SOLAR_BATERIAS: 'Solar + Baterías',
  EPM_A_TU_PUERTA: 'EPM a tu puerta',
  PREPAGO: 'Energía prepago',
};

export const CONCEPTOS: Record<ConceptoRecibo, { nombre: string; color: string; explica: string }> = {
  activa: { nombre: 'Energía activa', color: '#007934', explica: 'Lo que usaste en el mes.' },
  reactiva: {
    nombre: 'Energía reactiva en exceso',
    color: '#D56B00',
    explica: 'Energía que algunos motores toman y no convierten en trabajo. Se cobra cuando pasa el límite.',
  },
  alumbrado: {
    nombre: 'Alumbrado público',
    color: '#8A6200',
    explica: 'Cargo fijo · Lo define el municipio.',
  },
  subsidio: {
    nombre: 'Subsidio',
    color: '#7AD400',
    explica: 'Por tu estrato · Descuento que te da el Estado.',
  },
  contribucion: { nombre: 'Contribución', color: '#E3E8DD', explica: 'Solo la pagan algunos estratos.' },
  otros: { nombre: 'Ajustes', color: '#5B615C', explica: 'Ajustes de facturas anteriores.' },
};

/** Pesos del ICE del notebook (pipeline/scoring.py). */
export const PESOS_ICE: { clave: ClaveSub; nombre: string; peso: number; color: string }[] = [
  { clave: 'permanente', nombre: 'Consumo permanente', peso: 0.3, color: '#007934' },
  { clave: 'pago', nombre: 'Pago', peso: 0.25, color: '#0E2A1C' },
  { clave: 'punta', nombre: 'Uso en hora punta', peso: 0.2, color: '#D56B00' },
  { clave: 'intensidad', nombre: 'Intensidad de consumo', peso: 0.15, color: '#8A6200' },
  { clave: 'reactiva', nombre: 'Energía reactiva', peso: 0.1, color: '#3F6F8F' },
];

/** Horas punta del notebook: de 6 a 9 p. m. (intervalos que empiezan a las 18, 19 y 20 h). */
export const HORAS_PUNTA = [18, 19, 20];
export const TEXTO_PUNTA = '6 a 9 p. m.';
export const esPunta = (h: number) => HORAS_PUNTA.includes(h);
/** De 6 p. m. a 6 a. m. el escenario es de noche. */
export const esNoche = (h: number) => h >= 18 || h < 6;

/** Qué hacer ante El Niño según dónde se va la energía. */
export const ACCION_USO: Record<CategoriaUso, string> = {
  base: 'Desconectar lo que queda en espera y revisar la nevera',
  noche: 'Apagar lo que no se usa y cambiar a LED',
  motores: 'Usarlos fuera de 6 a 9 p. m.',
  potentes: 'Usarlos fuera de 6 a 9 p. m.',
  sin_identificar: 'Sin acción específica',
};

/** Primera letra en minúscula, sin tocar siglas como «TV». */
export const enFrase = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

/** Categorías de uso del reto. Los nombres indican el uso probable: son una estimación. */
export const USOS: Record<CategoriaUso, { nombre: string; color: string }> = {
  base: { nombre: 'Nevera y aparatos en espera', color: '#007934' },
  potentes: { nombre: 'Ducha eléctrica y aparatos potentes', color: '#D56B00' },
  motores: { nombre: 'Lavadora y otros motores', color: '#3C6E9F' },
  noche: { nombre: 'Iluminación y TV', color: '#D5A000' },
  // Cítrico de la paleta (antes gris): se distingue del verde de «Nevera» y no parece «vacío»
  sin_identificar: { nombre: 'Otros equipos', color: '#7AD400' },
};

/** Nombres cortos para tarjetas estrechas (cliente). */
export const USOS_CORTO: Record<CategoriaUso, string> = {
  base: 'Nevera y en espera',
  potentes: 'Ducha y potentes',
  motores: 'Lavadora y motores',
  noche: 'Iluminación y TV',
  sin_identificar: 'Otros equipos',
};
