import { EJE_24H, Leyenda, LineChart } from '../../charts/LineChart';
import { CONFIANZA, NIVEL_MORA, PRODUCTOS, SEGMENTOS, SENALES } from '../../domain/catalogo';
import { capital, fechaCorta, mesAnio, num, pct, pesos } from '../../domain/formato';
import { curvaConPlan, type EntradaNino, type ResultadoNino } from '../../domain/simuladorNino';
import type { HogarDatos, Sistema } from '../../domain/types';
import { Ticks } from '../../ui';
import { textosSubindices } from '../ice/textos';
import { cifraPaso } from '../plan/Paso';
import { resumenPagos } from '../recibo/recibo';
import s from './hoja.module.css';
import { Hoja } from './InformeCliente';

/** Ficha de un hogar en una página: consumo, pagos, ICE, pistas, productos con evidencia y plan en kWh y pesos. */
export function FichaHoja({ h, pagina = 1, total = 1 }: { h: HogarDatos; pagina?: number; total?: number }) {
  const subs = textosSubindices(h);
  const pagos = resumenPagos(h.facturas);
  return (
    <Hoja derecha={`Ficha del hogar ${h.id}`} pagina={pagina} total={total} titulo={`Ficha ${h.id}`}>
      <h1>
        {h.id} · {SEGMENTOS[h.segmento].nombre}
      </h1>
      <div className={s.cajas} style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div className={s.caja}>
          <span className={s.texto}>ICE</span>
          <span className={s.valor}>{h.ice}/100</span>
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
          <span className={s.valor}>{num(h.ahorro.kwhMes)} kWh</span>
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
                  <Ticks valor={x.valor} total={12} />
                  <strong>{x.valor}</strong>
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
        alto={120}
        eje={EJE_24H}
        series={[
          { id: 's', valores: h.similares.perfil24, color: '#5B615C', discontinua: true, grosor: 2 },
          { id: 'h', valores: h.perfil24, color: '#007934' },
        ]}
        descripcion={`Consumo por hora de ${h.id} frente a su segmento.`}
      />
      <span className={s.seccion}>Productos con evidencia y plan</span>
      <ul className={s.filas}>
        {h.plan.map((p) => {
          const c = cifraPaso(p);
          return (
            <li key={p.orden}>
              <span>
                {p.orden}. {p.titulo} <span className={s.texto}>· {p.porque}</span>
              </span>
              <strong style={{ whiteSpace: 'nowrap' }}>
                {c.formato(c.valor)} {c.unidad === 'kWh/mes' ? 'kWh' : c.unidad === 'kW' ? 'kW' : ''}
              </strong>
            </li>
          );
        })}
        {h.productos
          .filter((p) => p.id === 'PREPAGO')
          .map((p) => (
            <li key={p.id}>
              <span>
                {PRODUCTOS[p.id]} <span className={s.texto}>· {p.porque}</span>
              </span>
              <strong>Control del gasto</strong>
            </li>
          ))}
        <li>
          <strong>Ahorro al mes (estimación)</strong>
          <strong>
            {num(h.ahorro.kwhMes)} kWh · {pesos(h.ahorro.pesosMes)}
          </strong>
        </li>
      </ul>
      <span className={s.seccion}>Pagos y mora</span>
      <p>
        {pagos.aTiempo} de {pagos.ultimas.length} recibos recientes a tiempo · {h.mora.facturasMora} facturas
        con mora
        {h.mora.maxDias ? ` (la mayor, ${h.mora.maxDias} días)` : ''} · riesgo{' '}
        {NIVEL_MORA[h.mora.nivel].toLowerCase()}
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
  sistema,
  equivalencias,
}: {
  r: ResultadoNino;
  e: EntradaNino;
  sistema: Sistema;
  equivalencias: { hogaresApagados: number; hogaresAnio: number };
}) {
  const con = curvaConPlan(sistema.perfilPromedio, e.participacion, sistema.supuestos.reduccionPunta);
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
          <span className={s.valor}>{num(r.gwhAnio)} GWh</span>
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
        banda={{ desde: 18, hasta: 21 }}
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
      <span className={s.seccion}>Supuestos</span>
      <ul className={s.filas}>
        <li>
          <span>Hogares</span>
          <strong>{num(e.escala)}</strong>
        </li>
        <li>
          <span>Participación</span>
          <strong>{pct(e.participacion)}</strong>
        </li>
        <li>
          <span>Cada hogar que participa baja en punta</span>
          <strong>{pct(sistema.supuestos.reduccionPunta)}</strong>
        </li>
        <li>
          <span>Alza de tarifa</span>
          <strong>+{pct(e.alza)}</strong>
        </li>
        <li>
          <span>Efecto del alza sobre la probabilidad de mora</span>
          <strong>{num(sistema.supuestos.elasticidadMora, 1)} veces su porcentaje</strong>
        </li>
        <li>
          <span>Con el plan, el ahorro compensa el alza hasta</span>
          <strong>{pct(sistema.supuestos.reduccionEfectoMax)}</strong>
        </li>
      </ul>
      <p className={s.texto}>
        Estimación con la muestra de {sistema.hogares} hogares (
        {capital(mesAnio(sistema.periodo.desde.slice(0, 7)))} a {mesAnio(sistema.periodo.hasta.slice(0, 7))}),
        escalada. No es una promesa.
      </p>
    </Hoja>
  );
}
