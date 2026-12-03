import type { CSSProperties, ReactNode } from 'react';
import { Bars } from '../../charts/Bars';
import { EJE_24H, Leyenda, LineChart } from '../../charts/LineChart';
import { useCaja } from '../../charts/useAncho';
import { BANDAS, CONCEPTOS, CONFIANZA, SENALES } from '../../domain/catalogo';
import { capital, mesAnio, num, pesos } from '../../domain/formato';
import { entradaDelHogar, simularCliente } from '../../domain/simuladorCliente';
import type { Banda, HogarCliente } from '../../domain/types';
import { cx, Ticks } from '../../ui';
import { Logo } from '../../ui/Logo';
import { mesesHastaReferencia } from '../hogar/consumo';
import { colorSub, textosSubindices, valorSub } from '../ice/textos';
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

const COLOR_BANDA: Record<Banda, string> = { bueno: '#007934', medio: '#D5A000', atencion: '#D56B00' };

/**
 * La nota en la hoja: cifra grande, su rango y un riel de 0 a 100 con los tres rangos, la marca del
 * hogar y la de hogares similares. Es HTML y CSS (sin medir), para que se imprima igual que se ve.
 */
function NotaHoja({ ice, similares, banda }: { ice: number; similares: number; banda: Banda }) {
  const marca = (v: number) => `${Math.max(2, Math.min(98, v))}%`;
  return (
    <div className={s.nota}>
      <div className={s.notaCifra}>
        <span className={s.texto}>Tu nota ICE</span>
        <span className={s.notaValor}>
          {ice}
          <small>/100</small>
        </span>
        <span className={s.notaBanda} style={{ color: COLOR_BANDA[banda] }}>
          {BANDAS[banda].chip}
        </span>
      </div>
      <div className={s.riel}>
        <div className={s.rielMarcas}>
          <span className={s.marcaTu} style={{ left: marca(ice) }}>
            Tú · {ice}
          </span>
          <span className={s.marcaSim} style={{ left: marca(similares) }}>
            Similares · {similares}
          </span>
        </div>
        <div className={s.rielBandas}>
          <span style={{ flexGrow: 40, background: COLOR_BANDA.atencion }}>Atención</span>
          <span style={{ flexGrow: 20, background: COLOR_BANDA.medio }}>Medio</span>
          <span style={{ flexGrow: 40, background: COLOR_BANDA.bueno }}>Bueno</span>
        </div>
        <div className={s.rielEje}>
          <span style={{ left: '0%' }}>0</span>
          <span style={{ left: '40%' }}>40</span>
          <span style={{ left: '60%' }}>60</span>
          <span style={{ left: '100%' }}>100</span>
        </div>
      </div>
    </div>
  );
}

/** Ancho al que se arma la hoja en la vista previa: más angosta que la carta para que se lea en pantalla. */
const ANCHO_PREVIA = 440;

/**
 * Informe del cliente: 3 páginas (nota y consumo, pistas y recibo, plan y simulación).
 * `previa`: hojas angostas de la vista previa en pantalla (gráficas más bajas, sin leyenda).
 */
export function paginasInformeCliente(
  h: HogarCliente,
  previa = false,
): { titulo: string; nodo: ReactNode }[] {
  const ref = h.mesReferencia;
  const subs = textosSubindices(h);
  const meses = mesesHastaReferencia(h);
  const full = simularCliente(entradaDelHogar(h), 1);
  const mes = capital(mesAnio(ref.mes));
  return [
    {
      titulo: 'Nota y consumo',
      nodo: (
        <Hoja derecha={mes} pagina={1} total={3} titulo="Nota y consumo">
          <h1>Informe del hogar {h.id}</h1>
          <NotaHoja ice={Math.round(h.ice)} similares={h.iceSimilares} banda={h.banda} />
          <div className={s.cajas}>
            <div className={s.caja}>
              <span className={s.texto}>Consumo de {mesAnio(ref.mes).split(' de ')[0]}</span>
              <span className={s.valor}>{num(ref.kwh)} kWh</span>
            </div>
            <div className={s.caja}>
              <span className={s.texto}>En hora punta</span>
              <span className={s.valor}>{num(h.pctPunta * 100)} %</span>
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
                  <Ticks valor={x.valor ?? 0} color={colorSub(x.valor)} />
                  <strong style={{ width: 28, textAlign: 'right' }}>{valorSub(x.valor)}</strong>
                </span>
              </li>
            ))}
          </ul>
          <span className={s.seccion}>Cuándo usas la energía</span>
          <LineChart
            anchoFijo={previa ? ANCHO_PREVIA - 44 : 640}
            alto={previa ? 64 : 180}
            eje={EJE_24H}
            series={[
              { id: 's', valores: h.similares.perfil24, color: '#5B615C', discontinua: true, grosor: 2 },
              { id: 't', valores: h.perfil24, color: '#007934' },
            ]}
            descripcion="Consumo por hora de tu hogar frente a hogares similares."
          />
          {!previa && (
            <Leyenda
              items={[
                { texto: 'Tú', color: '#007934' },
                { texto: 'Hogares similares', color: '#5B615C', tipo: 'discontinua' },
              ]}
            />
          )}
        </Hoja>
      ),
    },
    {
      titulo: 'Pistas y recibo',
      nodo: (
        <Hoja derecha={`Hogar ${h.id}`} pagina={2} total={3} titulo="Pistas y recibo">
          <span className={s.seccion}>Mes a mes</span>
          <Bars
            alto={previa ? 96 : 140}
            valores={meses.map((m) => m.kwh)}
            colores={(i) => (i === meses.length - 1 ? '#7AD400' : '#3E6E53')}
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
                  <strong>{c ? `${c.formato(c.valor)} ${c.corta}` : '—'}</strong>
                </li>
              );
            })}
            <li>
              <strong>Ahorro al mes</strong>
              <strong>
                {num(h.ahorro.kwhMes, 1)} kWh · {pesos(h.ahorro.pesosMes)}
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
              <span>Alza por El Niño (+15 %)</span>
              <strong>
                {pesos(full.sigoIgual.alza)} → {pesos(full.conPlan.alza)}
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
            hasta {mesAnio(ref.mes)} y el plan El Niño del escenario medio, no promesas. RITMO no vende ni
            contrata productos.
          </p>
        </Hoja>
      ),
    },
  ];
}

/** Hoja a escala para la vista previa en pantalla. */

/**
 * Miniatura de una hoja: se arma a 440 px de ancho y al alto de su tarjeta (el pie queda abajo), y se
 * escala al ancho de la tarjeta. El PDF y el visor grande usan la hoja carta de 720 px.
 */
export function HojaPrevia({ children, etiqueta }: { children: ReactNode; etiqueta: string }) {
  const [ref, { w, h }] = useCaja<HTMLDivElement>({ w: 240, h: 400 });
  const k = w / ANCHO_PREVIA;
  const estilo = {
    '--ancho-hoja': `${ANCHO_PREVIA}px`,
    '--alto-hoja': `${Math.floor(h / k)}px`,
  } as CSSProperties;
  return (
    <figure className={s.marco} style={{ margin: 0 }}>
      <div ref={ref} className={s.recorte} aria-hidden="true">
        <div className={cx(s.escala, s.escalaPrevia)} style={{ ...estilo, transform: `scale(${k})` }}>
          {children}
        </div>
      </div>
      <figcaption className="strong">{etiqueta}</figcaption>
    </figure>
  );
}
