import type { components } from './schema'

export type Schemas = components['schemas']

const BASE = import.meta.env.VITE_API_URL ?? ''

export class ApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

/** GET tipado contra la API. Los errores llegan con el formato único del backend. */
export async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${BASE}/api/v1${path}`, { signal, headers: { Accept: 'application/json' } })
  if (!res.ok) {
    const body: unknown = await res.json().catch(() => null)
    const err = (body as { error?: { code?: string; message?: string } } | null)?.error
    throw new ApiError(res.status, err?.code ?? 'http_error', err?.message ?? `Error ${res.status}`)
  }
  return (await res.json()) as T
}
