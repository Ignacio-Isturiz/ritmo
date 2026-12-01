import { Link, useLoaderData, useSearchParams } from 'react-router'
import { fmtNum, fmtPct } from '../../shared/lib/formato'
import { BANDAS, TAMANO_PAGINA, type hogaresLoader } from './api'
import { BandaChip } from './components/BandaChip'

export function HogaresPage() {
  const { items, total, offset } = useLoaderData<typeof hogaresLoader>()
  const [params] = useSearchParams()
  const banda = params.get('banda') ?? ''
  const pagina = Math.floor(offset / TAMANO_PAGINA) + 1
  const paginas = Math.max(1, Math.ceil(total / TAMANO_PAGINA))

  const enlace = (cambios: Record<string, string | null>) => {
    const p = new URLSearchParams(params)
    for (const [k, v] of Object.entries(cambios)) {
      if (v) p.set(k, v)
      else p.delete(k)
    }
    const q = p.toString()
    return q ? `?${q}` : '.'
  }

  return (
    <section>
      <h1>Hogares por ICE</h1>
      <p className="ayuda">ICE de 0 a 100 (más es mejor). El rango muestra cómo cambia con otros pesos razonables.</p>

      <nav className="filtros" aria-label="Filtrar por banda">
        <Link to={enlace({ banda: null, pagina: null })} aria-current={!banda ? 'page' : undefined}>Todas</Link>
        {BANDAS.map((b) => (
          <Link key={b} to={enlace({ banda: b, pagina: null })} aria-current={banda === b ? 'page' : undefined}>{b}</Link>
        ))}
      </nav>

      {items.length === 0 ? (
        <p className="vacio">No hay hogares en esta banda.</p>
      ) : (
        <div className="tabla-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">#</th><th scope="col">Hogar</th><th scope="col">ICE</th><th scope="col">Rango</th>
                <th scope="col">Banda</th><th scope="col">Segmento</th><th scope="col">kWh/día</th>
                <th scope="col">Prob. mora</th>
              </tr>
            </thead>
            <tbody>
              {items.map((h) => (
                <tr key={h.id_service}>
                  <td>{h.puesto}</td>
                  <td><Link to={`/hogares/${h.id_service}`}>{h.id_service}</Link>{h.autogeneracion && <span title="Tiene autogeneración"> ☀</span>}</td>
                  <td className="num">{fmtNum(h.ice)}</td>
                  <td className="num">{fmtNum(h.ice_p5)}–{fmtNum(h.ice_p95)}</td>
                  <td><BandaChip banda={h.banda} /></td>
                  <td>{h.segmento}</td>
                  <td className="num">{fmtNum(h.kwh_dia, 2)}</td>
                  <td className="num">{fmtPct(h.prob_mora_final)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {paginas > 1 && (
        <nav className="paginacion" aria-label="Paginación">
          {pagina > 1 && <Link to={enlace({ pagina: String(pagina - 1) })}>← Anterior</Link>}
          <span>Página {pagina} de {paginas}</span>
          {pagina < paginas && <Link to={enlace({ pagina: String(pagina + 1) })}>Siguiente →</Link>}
        </nav>
      )}
      <p className="ayuda">{total} hogares.</p>
    </section>
  )
}
