import type { ReactNode } from 'react';
import { Bars } from '../../charts/Bars';
import { EJE_24H, Leyenda, LineChart } from '../../charts/LineChart';
import { useAncho } from '../../charts/useAncho';
import { CONCEPTOS, CONFIANZA, SENALES } from '../../domain/catalogo';
import { capital, mesAnio, num, pesos } from '../../domain/formato';
import { simularCliente } from '../../domain/simuladorCliente';
import type { HogarCliente } from '../../domain/types';
import { Ticks } from '../../ui';
import { Logo } from '../../ui/Logo';
import { mesesHastaReferencia } from '../hogar/consumo';
import { textosSubindices } from '../ice/textos';
import { cifraPaso } from '../plan/Paso';
import { lineasOrdenadas, mesRecibo } from '../recibo/recibo';
import s from './hoja.module.css';

export const AVISO_DOC = 'Documento informativo · no es factura oficial';

export function Hoja({
  derecha,
  pagina,
  total,
  titulo,
  children,
}: {
  derecha: string;
  pagina: number;
  total: number;
  titulo?: string;
  children: ReactNode;
}) {
  return (
    <article className={s.hoja} aria-label={titulo ? `Página ${pagina}: ${titulo}` : `Página ${pagina}`}>
      <div className={s.cab}>
        <Logo alto={28} />
        <span>{derecha}</span>
      </div>
      {children}
      <div className={s.pie}>
        <span>{AVISO_DOC}</span>
        <span>
          {pagina} / {total}
        </span>
      </div>
    </article>
  );
}

/** Informe del cliente: 3 páginas (nota y consumo, pistas y recibo, plan y simulación). */
export function paginasInformeCliente(h: HogarCliente): { titulo: string; nodo: ReactNode }[] {
  const ref = h.mesReferencia;
  const subs = textosSubindices(h);
  const meses = mesesHastaReferencia(h);
  const full = simularCliente(
    {
      consumoMes: ref.kwh,
      tarifa: h.tarifa,
      ahorroPlanKwh: h.ahorro.kwhMes,
      iceActual: h.ice,
      iceConPlan: h.iceConPlan,
      puntaMes: ref.kwhPunta,
      puntaAhorroKwh: h.ahorro.kwhPuntaMes,
    },
    1,
  );
  const mes = capital(mesAnio(ref.mes));
  return [
    {
      titulo: 'Nota y consumo',
      nodo: (
        <Hoja derecha={mes} pagina={1} total={3} titulo="Nota y consumo">
          <h1>Informe del hogar {h.id}</h1>
          <div className={s.cajas}>
            <div className={s.caja}>
              <span className={s.texto}>Nota ICE</span>
              <span className={s.valor}>{h.ice}/100</span>
            </div>
            <div className={s.caja}>
              <span className={s.texto}>Consumo</span>
              <span className={s.valor}>{num(ref.kwh)} kWh</span>
            </div>
            <div className={`${s.caja} ${s.cajaOscura}`}>
              <span>Ahorro posible</span>
              <span className={s.valor}>{num(h.ahorro.kwhMes)} kWh</span>
            </div>
          </div>
          <span className={s.seccion}>Tu nota y qué la mueve</span>
          <ul className={s.filas}>
            {subs.map((x) => (
              <li key={x.clave}>
                <span>{x.nombre}</span>
                <span style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <Ticks valor={x.valor} />
                  <strong style={{ width: 28, textAlign: 'right' }}>{x.valor}</strong>
                </span>
              </li>
            ))}
          </ul>
          <span className={s.seccion}>Cuándo usas la energía</span>
          <LineChart
            anchoFijo={640}
            alto={180}
            eje={EJE_24H}
            series={[
              { id: 's', valores: h.similares.perfil24, color: '#5B615C', discontinua: true, grosor: 2 },
              { id: 't', valores: h.perfil24, color: '#007934' },
            ]}
            descripcion="Consumo por hora de tu hogar frente a hogares similares."
          />
          <Leyenda
            items={[
              { texto: 'Tú', color: '#007934' },
              { texto: 'Hogares similares', color: '#5B615C', tipo: 'discontinua' },
            ]}
          />
        </Hoja>
      ),
    },
    {
      titulo: 'Pistas y recibo',
      nodo: (
        <Hoja derecha={`Hogar ${h.id}`} pagina={2} total={3} titulo="Pistas y recibo">
          <span className={s.seccion}>Mes a mes</span>
          <Bars
            alto={140}
            valores={meses.map((m) => m.kwh)}
            colores={() => '#3E6E53'}
            separacion={6}
            descripcion="Consumo mes a mes."
          />
          <span className={s.texto}>
            {capital(mesAnio(meses[0].mes))} a {mesAnio(ref.mes)}
          </span>
          <span className={s.seccion}>En qué podría irse tu energía</span>
          <ul className={s.filas}>
            {h.pistas.map((p) => (
              <li key={p.senal}>
                <span>{SENALES[p.senal].nombre}</span>
                <strong>{CONFIANZA[p.confianza].texto}</strong>
              </li>
            ))}
          </ul>
          {h.recibo && (
            <>
              <span className={s.seccion}>Tu recibo de {mesRecibo(h.recibo).split(' de ')[0]}</span>
              <ul className={s.filas}>
                {lineasOrdenadas(h.recibo)
                  .filter((l) => l.total !== 0)
                  .map((l) => (
                    <li key={l.concepto}>
                      <span>{CONCEPTOS[l.concepto].nombre}</span>
                      <strong>{pesos(l.total)}</strong>
                    </li>
                  ))}
                <li>
                  <strong>Total</strong>
                  <strong>{pesos(h.recibo.valor)}</strong>
                </li>
              </ul>
            </>
          )}
        </Hoja>
      ),
    },
    {
      titulo: 'Plan y simulación',
      nodo: (
        <Hoja derecha={`Hogar ${h.id}`} pagina={3} total={3} titulo="Plan y simulación">
          <span className={s.seccion}>Tu plan, de lo más fácil a lo más grande</span>
          <ul className={s.filas}>
            {h.plan.map((p) => {
              const c = cifraPaso(p);
              return (
                <li key={p.orden}>
                  <span>
                    {p.orden}. {p.titulo}
                  </span>
                  <strong>
                    {c.formato(c.valor)} {c.unidad === 'kWh/mes' ? 'kWh' : c.unidad === 'kW' ? 'kW' : ''}
                  </strong>
                </li>
              );
            })}
            <li>
              <strong>Ahorro al mes</strong>
              <strong>
                {num(h.ahorro.kwhMes)} kWh · {pesos(h.ahorro.pesosMes)}
              </strong>
            </li>
          </ul>
          {!h.plan.length && (
            <p className={s.texto}>Tu ritmo va bien: por ahora ningún producto mejora tu caso.</p>
          )}
          <span className={s.seccion}>Sigo igual o cumplo el plan</span>
          <ul className={s.filas}>
            <li>
              <span>Consumo al mes</span>
              <strong>
                {num(full.sigoIgual.consumo)} → {num(full.conPlan.consumo)} kWh
              </strong>
            </li>
            <li>
              <span>Pago estimado</span>
              <strong>
                {pesos(full.sigoIgual.pago)} → {pesos(full.conPlan.pago)}
              </strong>
            </li>
            <li>
              <span>Nota ICE</span>
              <strong>
                {full.sigoIgual.nota} → {full.conPlan.nota}
              </strong>
            </li>
            <li>
              <span>Consumo en punta</span>
              <strong>
                {num(full.sigoIgual.punta, 1)} → {num(full.conPlan.punta, 1)} kWh
              </strong>
            </li>
          </ul>
          <span className={s.seccion}>Supuestos</span>
          <p className={s.texto}>
            Tarifa de tu último recibo: {pesos(h.tarifa)} por kWh. Los ahorros son estimaciones con tus datos
            hasta {mesAnio(ref.mes)}, no promesas. RITMO no vende ni contrata productos.
          </p>
        </Hoja>
      ),
    },
  ];
}

/** Hoja a escala para la vista previa en pantalla. */
export function HojaPrevia({ children, etiqueta }: { children: ReactNode; etiqueta: string }) {
  const [ref, ancho] = useAncho<HTMLDivElement>(240);
  const k = ancho / 720;
  return (
    <figure className={s.marco} style={{ margin: 0 }}>
      <div ref={ref} className={s.recorte} style={{ height: 930 * k }} aria-hidden="true">
        <div className={s.escala} style={{ transform: `scale(${k})` }}>
          {children}
        </div>
      </div>
      <figcaption className="strong">{etiqueta}</figcaption>
    </figure>
  );
}
