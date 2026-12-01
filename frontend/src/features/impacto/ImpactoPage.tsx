import { useLoaderData } from 'react-router'
import { fmtNum } from '../../shared/lib/formato'
import type { impactoLoader } from './api'

export function ImpactoPage() {
  const escenarios = useLoaderData<typeof impactoLoader>()
  return (
    <section>
      <h1>Impacto (22 hogares)</h1>
      <p className="ayuda">
        Simulación hora a hora con la demanda simultánea de los 22 hogares. <strong>Ahorrar</strong> baja los kWh;
        <strong> mover</strong> solo cambia la hora. Los parámetros son supuestos con escenarios.
      </p>
      {escenarios.length === 0 ? (
        <p className="vacio">No hay escenarios.</p>
      ) : (
        <div className="tabla-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">Punta</th><th scope="col">Escenario</th><th scope="col">Ahorro (MWh/año)</th>
                <th scope="col">Movido (kWh/año)</th><th scope="col">kW evitados por ahorrar</th>
                <th scope="col">kW evitados por mover</th><th scope="col">MW evitados</th>
              </tr>
            </thead>
            <tbody>
              {escenarios.map((e) => (
                <tr key={`${e.punta}-${e.escenario}`}>
                  <td>{e.punta}</td>
                  <td>{e.escenario}</td>
                  <td className="num">{fmtNum(e.ahorro_total_mwh_ano, 2)}</td>
                  <td className="num">{fmtNum(e.movido_kwh_ano, 0)}</td>
                  <td className="num">{fmtNum(e.kw_evitados_ahorro_media, 3)}</td>
                  <td className="num">{fmtNum(e.kw_evitados_mover_media, 3)}</td>
                  <td className="num">{fmtNum(e.mw_evitados_punta_media, 5)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
