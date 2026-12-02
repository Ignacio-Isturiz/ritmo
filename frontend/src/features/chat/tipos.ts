import type { HogarCliente, HogarDatos, Sistema } from '../../domain/types';

/** Texto de una respuesta: las cifras clave van aparte para resaltarlas en cítrico. */
export type Parte = string | { cifra: string };

export type Accion =
  | { tipo: 'ir'; texto: string; to: string; estado?: Record<string, string> }
  | {
      tipo: 'descargar';
      texto: string;
      recurso: 'tabla-ice' | 'prioridades' | 'informe-cliente' | 'ficha';
      hogar?: string;
    };

export interface Respuesta {
  intencion: string;
  partes: Parte[];
  tabla?: string[][];
  /** Medidor de marcas (0 a 100), por ejemplo la nota. */
  marcas?: number;
  fuente: string;
  acciones?: Accion[];
  sugerencias?: string[];
  sinRespuesta?: boolean;
}

export type ContextoChat =
  | { rol: 'cliente'; hogar: HogarCliente; periodo: Sistema['periodo'] }
  | { rol: 'epm'; hogares: HogarDatos[]; sistema: Sistema };
