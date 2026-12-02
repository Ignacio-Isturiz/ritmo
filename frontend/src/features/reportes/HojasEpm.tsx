import { EJE_24H, LineChart } from '../../charts/LineChart';
import { CONFIANZA, NIVEL_MORA, SENALES, USOS } from '../../domain/catalogo';
import { fechaCorta, num, pct, pesos } from '../../domain/formato';
import { casasEnApuros, usosDelSistema } from '../../domain/nino';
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
export function NinoHoja({ hogares, sistema }: { hogares: HogarDatos[]; sistema: Sistema }) {
  const n = sistema.nino;
  const central = n.escenarios.find((e) => e.central)!;
  return (
    <Hoja derecha="Aporte ante El Niño" pagina={1} total={1} titulo="Aporte ante El Niño">
      <h1>Aporte ante El Niño</h1>
      <div className={s.cajas}>
        <div className={`${s.caja} ${s.cajaOscura}`}>
          <span>Ahorro al mes</span>
          <span className={s.valor}>{num(central.ahorroKwhMes)} kWh</span>
        </div>
        <div className={s.caja}>
          <span className={s.texto}>Casas en apuros (alza {pct(n.alza)})</span>
          <span className={s.valor}>
            {central.riesgoSin} → {central.riesgoCon}
          </span>
        </div>
        <div className={s.caja}>
          <span className={s.texto}>Menos de 6 a 9 p. m.</span>
          <span className={s.valor}>{num(central.kwPunta, 2)} kW</span>
        </div>
      </div>
      <span className={s.seccion}>Dónde se puede ahorrar (reparto estimado: todo el día · 6 a 9 p. m.)</span>
      <ul className={s.filas}>
        {usosDelSistema(hogares).map((u) => (
          <li key={u.categoria}>
            <span>{USOS[u.categoria].nombre}</span>
            <strong>
              {pct(u.parte)} · {pct(u.partePunta)}
            </strong>
          </li>
        ))}
      </ul>
      <span className={s.seccion}>A quién ayudar primero</span>
      <ul className={s.filas}>
        {casasEnApuros(hogares).map((c) => (
          <li key={c.hogar.id}>
            <span>
              {c.hogar.id} · recibo {pesos(c.reciboSin)} → {pesos(c.reciboCon)}
            </span>
            <strong>{c.sale ? 'Sale con el plan' : 'Apoyo de pago'}</strong>
          </li>
        ))}
      </ul>
      <p className={s.texto}>
        Supuestos: alza de {pct(n.alza)}; todas las casas recortan {pct(central.reduccion)} de nevera y espera
        y {pct(n.conducta)} del resto. Total de las {hogares.length} casas: {num(central.mwhAnio, 1)} MWh al
        año ({num(central.gwhAnio, 4)} GWh) y {num(central.mwPunta, 5)} MW en punta. El reparto por usos es
        una estimación. No es una promesa.
      </p>
    </Hoja>
  );
}
