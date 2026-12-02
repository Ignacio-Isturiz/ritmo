import type { Banda, Confianza, ConceptoRecibo, NivelMora, ProductoId, SegmentoId, SenalId } from './types';

export const SEGMENTOS: Record<SegmentoId, { nombre: string; color: string }> = {
  noche: { nombre: 'Noche intensa', color: '#D56B00' },
  base: { nombre: 'Base alta', color: '#007934' },
  bajo: { nombre: 'Bajo y estable', color: '#3F6F8F' },
  dia: { nombre: 'Día activo', color: '#8A6200' },
  solar: { nombre: 'Con señal solar', color: '#0E2A1C' },
};
export const ORDEN_SEGMENTOS: SegmentoId[] = ['noche', 'base', 'bajo', 'dia', 'solar'];

export const SENALES: Record<SenalId, { nombre: string; color: string; forma: string }> = {
  base: { nombre: 'Carga base', color: '#007934', forma: 'Línea plana: consumo que nunca para' },
  iluminacion: { nombre: 'Iluminación y TV', color: '#8A6200', forma: 'Subida al anochecer' },
  potencia: { nombre: 'Alta potencia', color: '#D56B00', forma: 'Pico corto y alto' },
  motores: { nombre: 'Motores', color: '#3F6F8F', forma: 'Onda: energía que va y vuelve' },
  solar: { nombre: 'Solar', color: '#5B615C', forma: 'Caída bajo la línea: energía que sale' },
};

export const CONFIANZA: Record<Confianza, { texto: string; marcas: number }> = {
  alta: { texto: 'Confianza alta', marcas: 3 },
  media: { texto: 'Confianza media', marcas: 2 },
  baja: { texto: 'Confianza baja', marcas: 1 },
  sin: { texto: 'Confianza sin evidencia', marcas: 0 },
};

export const BANDAS: Record<Banda, { nombre: string; rango: string; chip: string }> = {
  eficiente: { nombre: 'Eficiente', rango: '80 a 100', chip: 'Ritmo eficiente' },
  estable: { nombre: 'Estable', rango: '60 a 79', chip: 'Ritmo estable' },
  ajustar: { nombre: 'Por ajustar', rango: '40 a 59', chip: 'Ritmo por ajustar' },
  desordenado: { nombre: 'Desordenado', rango: '0 a 39', chip: 'Ritmo desordenado' },
};
export const ORDEN_BANDAS: Banda[] = ['eficiente', 'estable', 'ajustar', 'desordenado'];

export const NIVEL_MORA: Record<NivelMora, string> = { bajo: 'Bajo', medio: 'Medio', alto: 'Alto' };

export const PRODUCTOS: Record<ProductoId, string> = {
  EFICIENCIA: 'Eficiencia energética',
  SOLAR: 'Solar',
  SOLAR_COMUNITARIA: 'Solar comunitaria',
  SOLAR_BATERIAS: 'Solar + Baterías',
  EPM_A_TU_PUERTA: 'EPM a tu puerta',
  PREPAGO: 'Energía prepago',
};
export const ORDEN_PRODUCTOS: ProductoId[] = [
  'EFICIENCIA',
  'SOLAR',
  'SOLAR_COMUNITARIA',
  'SOLAR_BATERIAS',
  'EPM_A_TU_PUERTA',
  'PREPAGO',
];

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
  contribucion: {
    nombre: 'Contribución',
    color: '#E3E8DD',
    explica: 'Solo la pagan algunos estratos.',
  },
  otros: { nombre: 'Ajustes', color: '#5B615C', explica: 'Ajustes de facturas anteriores.' },
};

/** Pesos del ICE (deben coincidir con scripts/build-data.ts). */
export const PESOS_ICE = [
  { clave: 'punta', nombre: 'Uso en hora punta', peso: 0.3, color: '#D56B00' },
  { clave: 'permanente', nombre: 'Consumo permanente', peso: 0.25, color: '#007934' },
  { clave: 'similares', nombre: 'Frente a hogares similares', peso: 0.2, color: '#3E6E53' },
  { clave: 'regularidad', nombre: 'Regularidad', peso: 0.15, color: '#8A6200' },
  { clave: 'reactiva', nombre: 'Energía reactiva', peso: 0.1, color: '#3F6F8F' },
] as const;

export const HORAS_PUNTA = [18, 19, 20, 21];
export const esPunta = (h: number) => HORAS_PUNTA.includes(h);
/** De 6 p. m. a 6 a. m. el escenario es de noche. */
export const esNoche = (h: number) => h >= 18 || h < 6;
