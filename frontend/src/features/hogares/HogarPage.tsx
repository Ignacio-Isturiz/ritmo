import { Link, useLoaderData } from 'react-router'
import { fmtNum, fmtPct, fmtPesos } from '../../shared/lib/formato'
import type { hogarLoader } from './api'
import { BandaChip } from './components/BandaChip'

const SUBINDICES = [
  ['permanente', 'Consumo permanente'],
  ['pago', 'Pago'],
  ['punta', 'Uso en punta'],
  ['intensidad', 'Intensidad'],
  ['reactiva', 'Reactiva'],
] as const

export function HogarPage() {
  const h = useLoaderData<typeof hogarLoader>()
  return (
    <article className="ficha">
      <Link to="/">← Hogares</Link>
      <h1>
        {h.id_service} · ICE {fmtNum(h.ice)} <BandaChip banda={h.banda} />
      </h1>
      <p className="ayuda">
        Puesto {h.puesto} de 22 · rango con otros pesos {fmtNum(h.ice_p5)}–{fmtNum(h.ice_p95)} · {h.segmento}
      </p>

      <section aria-labelledby="t-sub">
        <h2 id="t-sub">Subíndices (0-100, más es mejor)</h2>
        <ul className="barras">
          {SUBINDICES.map(([k, nombre]) => {
            const v = h.subindices[k]
            return (
              <li key={k}>
                <span>{nombre}</span>
                <span className="barra" aria-hidden="true"><span style={{ width: `${v ?? 0}%` }} /></span>
                <span className="num">{v == null ? 'no medible' : fmtNum(v, 0)}</span>
              </li>
            )
          })}
        </ul>
      </section>

      <section aria-labelledby="t-mora">
        <h2 id="t-mora">Mora</h2>
        <p>
          Probabilidad del scoring final: <strong>{fmtPct(h.prob_mora_final)}</strong>
          {h.prob_fuera_muestra_media != null && (
            <> · evaluada fuera de muestra: {fmtPct(h.prob_fuera_muestra_media)} en {h.facturas_fuera_muestra} facturas</>
          )}
        </p>
      </section>

      <section aria-labelledby="t-prod">
        <h2 id="t-prod">Productos recomendados</h2>
        {h.recomendaciones.length === 0 ? (
          <p className="vacio">Ninguno: no hay evidencia suficiente para recomendar un producto.</p>
        ) : (
          <ol className="recomendaciones">
            {h.recomendaciones.map((r) => (
              <li key={r.codigo}>
                <strong>{r.producto}</strong> <span className="chip">{r.confianza}</span>
                <p>{r.evidencia}</p>
              </li>
            ))}
          </ol>
        )}
      </section>

      {h.plan_nino && (
        <section aria-labelledby="t-nino">
          <h2 id="t-nino">Plan El Niño (escenario medio, si lo adopta)</h2>
          <dl className="datos">
            <dt>Ahorrar</dt>
            <dd>{fmtNum(h.plan_nino.ahorro_total_kwh_mes)} kWh/mes ≈ {fmtPesos(h.plan_nino.ahorro_pesos_mes)}/mes</dd>
            <dt>Mover fuera de punta</dt>
            <dd>{fmtNum(h.plan_nino.movible_fuera_punta_kwh_mes)} kWh/mes (no baja la factura con tarifa plana)</dd>
            <dt>Alza de la factura</dt>
            <dd>{fmtPesos(h.plan_nino.alza_sin_plan_pesos_mes)}/mes sin plan · {fmtPesos(h.plan_nino.alza_con_plan_pesos_mes)}/mes con plan</dd>
          </dl>
        </section>
      )}

      <section aria-labelledby="t-riesgo">
        <h2 id="t-riesgo">Riesgo por alza</h2>
        <div className="tabla-scroll">
          <table>
            <thead>
              <tr><th scope="col">Alza</th><th scope="col">Factura proyectada</th><th scope="col">Mayor pagada a tiempo</th><th scope="col">¿En riesgo?</th></tr>
            </thead>
            <tbody>
              {h.riesgo_alza.map((r) => (
                <tr key={r.escenario}>
                  <td>{r.escenario} (+{fmtPct(r.alza)})</td>
                  <td className="num">{fmtPesos(r.factura_proyectada)}</td>
                  <td className="num">{fmtPesos(r.mayor_pagada_a_tiempo)}</td>
                  <td>{r.en_riesgo ? (r.riesgo_agravado ? 'Sí, agravado' : 'Sí') : 'No'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </article>
  )
}
