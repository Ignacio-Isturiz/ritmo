import { Link, isRouteErrorResponse, useRouteError } from 'react-router'
import { ApiError } from '../api/client'

export function ErrorPage() {
  const error = useRouteError()
  let titulo = 'Algo salió mal'
  let detalle = 'Intenta de nuevo en un momento.'
  if (error instanceof ApiError) {
    titulo = error.status === 404 ? 'No encontrado' : error.status === 503 ? 'Datos no disponibles' : titulo
    detalle = error.message
  } else if (isRouteErrorResponse(error)) {
    titulo = error.status === 404 ? 'Página no encontrada' : `Error ${error.status}`
  } else if (error instanceof TypeError) {
    detalle = 'No se pudo conectar con la API. ¿Está corriendo el backend?'
  }
  return (
    <section className="error" role="alert">
      <h1>{titulo}</h1>
      <p>{detalle}</p>
      <Link to="/">Volver a hogares</Link>
    </section>
  )
}
