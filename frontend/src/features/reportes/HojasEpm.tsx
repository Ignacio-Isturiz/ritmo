import { EJE_24H, Leyenda, LineChart } from '../../charts/LineChart';
import { CONFIANZA, NIVEL_MORA, SENALES } from '../../domain/catalogo';
import { capital, fechaCorta, mesAnio, num, pct, pesos } from '../../domain/formato';
import {
  curvaConPlan,
  type EntradaNino,
  type ModeloNino,
  type ResultadoNino,
} from '../../domain/simuladorNino';
import type { HogarDatos, Sistema } from '../../domain/types';
import { Ticks } from '../../ui';
import { textosSubindices, valorSub } from '../ice/textos';
import { cifraPaso } from '../plan/Paso';
import { resumenPagos } from '../recibo/recibo';
import s from './hoja.module.css';
import { Hoja } from './InformeCliente';

/** Ficha de un hogar en una página: consumo, pagos, ICE, pistas, productos con evidencia y plan en kWh y pesos. */
export function FichaHoja({ h, pagina = 1, total = 1 }: { h: HogarDatos; pagina?: number; total?: number }) {
  const subs = textosSubindices(h, false);
  const pagos = resumenPagos(h.facturas);
  return (
    <Hoja derecha={`Ficha del hogar ${h.id}`} pagina={pagina} total={total} titulo={`Ficha ${h.id}`}>
      <h1>
        {h.id} · {h.segmentoTexto}
      </h1>
      <div className={s.cajas} style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div className={s.caja}>
          <span className={s.texto}>ICE</span>
          <span className={s.valor}>{num(h.ice, 1)}/100</span>
        </div>
        <div className={s.caja}>
          <span className={s.texto}>Prob. de mora</span>
          <span className={s.valor}>{pct(h.mora.prob)}</span>
        </div>
        <div className={s.caja}>
          <span className={s.texto}>Consumo</span>
          <span className={s.valor}>{num(h.kwhMes)} kWh/mes</span>
        </div>
        <div className={`${s.caja} ${s.cajaOscura}`}>
          <span>Ahorro posible</span>
          <span className={s.valor}>{num(h.ahorro.kwhMes, 1)} kWh</span>
        </div>
      </div>
      <div className={s.dos}>
        <div>
          <span className={s.seccion}>ICE y subíndices</span>
          <ul className={s.filas}>
            {subs.map((x) => (
              <li key={x.clave}>
                <span>{x.nombre}</span>
                <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <Ticks valor={x.valor ?? 0} total={12} />
                  <strong>{valorSub(x.valor)}</strong>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <span className={s.seccion}>Pistas de uso</span>
          <ul className={s.filas}>
            {h.pistas.map((p) => (
              <li key={p.senal}>
                <span>{SENALES[p.senal].nombre}</span>
                <strong>{CONFIANZA[p.confianza].texto.replace('Confianza ', '')}</strong>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <span className={s.seccion}>Consumo por hora</span>
      <LineChart
        anchoFijo={640}
        alto={110}
        eje={EJE_24H}
        series={[
          { id: 's', valores: h.similares.perfil24, color: '#5B615C', discontinua: true, grosor: 2 },
          { id: 'h', valores: h.perfil24, color: '#007934' },
        ]}
        descripcion={`Consumo por hora de ${h.id} frente a su segmento.`}
      />
      <span className={s.seccion}>Productos con evidencia y plan El Niño</span>
      <ul className={s.filas}>
        {h.plan.map((p) => {
          const c = cifraPaso(p);
          return (
            <li key={p.orden}>
              <span>
                {p.orden}. {p.titulo} <span className={s.texto}>· {p.porque}</span>
              </span>
              <strong style={{ whiteSpace: 'nowrap' }}>{c ? `${c.formato(c.valor)} ${c.corta}` : '—'}</strong>
            </li>
          );
        })}
        <li>
          <strong>Ahorro al mes (estimación)</strong>
          <strong>
            {num(h.ahorro.kwhMes, 1)} kWh · {pesos(h.ahorro.pesosMes)}
          </strong>
        </li>
      </ul>
      <span className={s.seccion}>Pagos y mora</span>
      <p>
        {pagos.aTiempo} de {pagos.ultimas.length} recibos recientes a tiempo · {h.mora.facturasConMora} de{' '}
        {h.mora.facturasEtiquetadas} facturas con mora · riesgo {NIVEL_MORA[h.mora.nivel].toLowerCase()}
        {pagos.pendiente
          ? ` · por pagar ${pesos(pagos.pendiente.valor)}, vence ${fechaCorta(pagos.pendiente.vence)}`
          : ''}
        .
      </p>
    </Hoja>
  );
}

/** Aporte ante El Niño en una página, con sus supuestos. */
export function NinoHoja({
  r,
  e,
  m,
  sistema,
  equivalencias,
}: {
  r: ResultadoNino;
  e: EntradaNino;
  m: ModeloNino;
  sistema: Sistema;
  equivalencias: { hogaresApagados: number; hogaresAnio: number };
}) {
  const n = sistema.nino;
  const con = curvaConPlan(sistema.perfilPromedio, m, e.participacion, n.horasPunta, n.destinoDesplazamiento);
  return (
    <Hoja derecha="Aporte ante El Niño" pagina={1} total={1} titulo="Aporte ante El Niño">
      <h1>Aporte ante El Niño</h1>
      <div className={s.cajas}>
        <div className={`${s.caja} ${s.cajaOscura}`}>
          <span>Menos en hora punta</span>
          <span className={s.valor}>{num(r.mw, 1)} MW</span>
        </div>
        <div className={s.caja}>
          <span className={s.texto}>Energía ahorrada al año</span>
          <span className={s.valor}>{num(r.gwhAnio, 1)} GWh</span>
        </div>
        <div className={s.caja}>
          <span className={s.texto}>Clientes en riesgo por alza</span>
          <span className={s.valor}>
            {pct(r.riesgoCon)} <span className={s.texto}>(sin plan {pct(r.riesgoSin)})</span>
          </span>
        </div>
      </div>
      <p className={s.texto}>
        Como si {num(Math.round(equivalencias.hogaresApagados / 1000) * 1000)} hogares apagaran todo a las 8
        p. m. · lo que gastan {num(Math.round(equivalencias.hogaresAnio / 1000) * 1000)} hogares en un año.
      </p>
      <span className={s.seccion}>La hora punta, con y sin plan</span>
      <LineChart
        anchoFijo={640}
        alto={190}
        eje={EJE_24H}
        banda={{ desde: n.horasPunta[0], hasta: n.horasPunta.at(-1)! }}
        series={[
          { id: 'sin', valores: sistema.perfilPromedio, color: '#5B615C', discontinua: true, grosor: 2 },
          { id: 'con', valores: con, color: '#007934' },
        ]}
        descripcion="Curva promedio de 24 horas con y sin plan."
      />
      <Leyenda
        items={[
          { texto: 'Sin plan', color: '#5B615C', tipo: 'discontinua' },
          { texto: `Con plan · ${pct(e.participacion)} participa`, color: '#007934' },
        ]}
      />
      <span className={s.seccion}>Supuestos (pipeline/supuestos.py, escenario medio)</span>
      <ul className={s.filas}>
        <li>
          <span>Hogares (extrapolación lineal)</span>
          <strong>{num(e.escala)}</strong>
        </li>
        <li>
          <span>Participación</span>
          <strong>{pct(e.participacion)}</strong>
        </li>
        <li>
          <span>Ahorro de conducta durante El Niño</span>
          <strong>{pct(n.conducta)} del consumo no permanente</strong>
        </li>
        <li>
          <span>Consumo en punta que se mueve a la madrugada</span>
          <strong>{pct(n.desplazamiento)}</strong>
        </li>
        <li>
          <span>Carga permanente que quita Eficiencia energética</span>
          <strong>{pct(n.reduccionPermanente)}</strong>
        </li>
        <li>
          <span>Alza de tarifa</span>
          <strong>+{pct(e.alza)}</strong>
        </li>
      </ul>
      <p className={s.texto}>
        En riesgo por alza: la factura con el alza supera la mayor que el hogar ya pagó a tiempo (regla del
        notebook). Estimación con {sistema.hogares} hogares (
        {capital(mesAnio(sistema.periodo.desde.slice(0, 7)))} a {mesAnio(sistema.periodo.hasta.slice(0, 7))}).
        No es una promesa.
      </p>
    </Hoja>
  );
}
