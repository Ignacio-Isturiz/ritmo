import type { LoaderFunctionArgs } from 'react-router'
import { getJson, type Schemas } from '../../shared/api/client'

export type Escenario = Schemas['EscenarioImpacto']

export async function impactoLoader({ request }: LoaderFunctionArgs): Promise<Escenario[]> {
  return getJson<Escenario[]>('/impacto', request.signal)
}
