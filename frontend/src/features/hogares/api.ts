import type { LoaderFunctionArgs } from 'react-router'
import { getJson, type Schemas } from '../../shared/api/client'

export type PaginaHogares = Schemas['PaginaHogares']
export type HogarDetalle = Schemas['HogarDetalle']

export const BANDAS = ['bueno', 'medio', 'atención'] as const
export const TAMANO_PAGINA = 25

export async function hogaresLoader({ request }: LoaderFunctionArgs): Promise<PaginaHogares> {
  const url = new URL(request.url)
  const params = new URLSearchParams({ limit: String(TAMANO_PAGINA) })
  const banda = url.searchParams.get('banda')
  if (banda && (BANDAS as readonly string[]).includes(banda)) params.set('banda', banda)
  const pagina = Math.max(1, Number(url.searchParams.get('pagina')) || 1)
  params.set('offset', String((pagina - 1) * TAMANO_PAGINA))
  return getJson<PaginaHogares>(`/hogares?${params}`, request.signal)
}

export async function hogarLoader({ params, request }: LoaderFunctionArgs): Promise<HogarDetalle> {
  return getJson<HogarDetalle>(`/hogares/${encodeURIComponent(params.id ?? '')}`, request.signal)
}
