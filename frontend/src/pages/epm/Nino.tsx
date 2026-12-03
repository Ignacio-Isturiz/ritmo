import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { useGlobo } from '../../charts/Globo';
import { RUTAS } from '../../config/routes';
import { ACCION_USO, TEXTO_PUNTA, USOS } from '../../domain/catalogo';
import { num, pct, pesos } from '../../domain/formato';
import { casasEnApuros, usosDelSistema, type CasoNino, type UsoSistema } from '../../domain/nino';
import type { HogarDatos, Sistema } from '../../domain/types';
import s from '../../features/nino/nino.module.css';
import { documentoNino } from '../../features/reportes/acciones';
import { useImprimir } from '../../features/reportes/imprimir';
import { epmService } from '../../services/epmService';
import { useServicio } from '../../services/useServicio';
import { Button, Card, CardTitle, cx } from '../../ui';
import g from '../pages.module.css';

const SIN_PLAN = 'sin';

/* ------------------------------------------------------------ ¿Cuánto se puede lograr? */

/** Encabezado: una pregunta, un selector de recorte y cuatro cifras que responden. */
function Escenarios({ sistema, casas }: { sistema: Sistema; casas: number }) {
  const n = sistema.nino;
  const central = n.escenarios.find((e) => e.central)!;
  const [sel, setSel] = useState<string>(central.escenario);
  const e = n.escenarios.find((x) => x.escenario === sel);
  const opciones = [
    { id: SIN_PLAN, titulo: 'Sin plan', central: false },
    ...n.escenarios.map((x) => ({ id: x.escenario, titulo: `− ${pct(x.reduccion)}`, central: x.central })),
  ];
  const riesgoCon = e?.riesgoCon ?? central.riesgoSin;
  return (
    <Card tono="oscura" aria-labelledby="resumen">
      <div className={s.heroCab}>
        <div className={s.heroTitulo}>
          <span className={s.kicker}>Si El Niño sube la energía {pct(n.alza)}</span>
          <h2 id="resumen" className={s.pregunta}>
            ¿Cuánto pueden lograr las {casas} casas?
          </h2>
        </div>
        <div className={s.recorte}>
          <span id="recorte" className={s.recorteRotulo}>
            Recorte en nevera y aparatos en espera
          </span>
          <div className={s.pastillas} role="group" aria-labelledby="recorte">
            {opciones.map((o) => (
              <button
                key={o.id}
                type="button"
                className={s.pastilla}
                aria-pressed={sel === o.id}
                onClick={() => setSel(o.id)}
              >
                {o.titulo}
                {o.central && <span className={s.etiquetaPlan}>Plan</span>}
              </button>
            ))}
          </div>
        </div>
      </div>
      <dl className={s.cifras} aria-live="polite">
        <div>
          <dt>Ahorro al mes</dt>
          <dd>
            <strong>{num(e?.ahorroKwhMes ?? 0)} kWh</strong>
            <span>{pct(e?.parteAhorrada ?? 0, 1)} de lo que gastan</span>
          </dd>
        </div>
        <div>
          <dt>En pesos</dt>
          <dd>
            <strong>{pesos(e?.ahorroPesosMes ?? 0)}</strong>
            <span>al mes, con la tarifa de cada casa</span>
          </dd>
        </div>
        <div>
          <dt>Casas en apuros para pagar</dt>
          <dd>
            <strong>
              {central.riesgoSin} → {riesgoCon}
            </strong>
            <span className={s.puntos} aria-label={`${riesgoCon} de ${central.riesgoSin} siguen en apuros`}>
              {Array.from({ length: central.riesgoSin }, (_, i) => (
                <i key={i} className={i < riesgoCon ? s.puntoApuro : s.puntoSale} />
              ))}
            </span>
          </dd>
        </div>
        <div>
          <dt>Menos de {TEXTO_PUNTA}</dt>
          <dd>
            <strong>{num(e?.kwPunta ?? 0, 2)} kW</strong>
            <span>de {num(n.kwPuntaBase, 1)} kW que piden juntas</span>
          </dd>
        </div>
      </dl>
    </Card>
  );
}

/* ------------------------------------------------------------ ¿Dónde se puede ahorrar? */

const pesaEnPunta = (u: UsoSistema) => u.parte > 0 && u.partePunta / u.parte > 1.15;

function lecturaUso(u: UsoSistema): string {
  const r = u.parte ? u.partePunta / u.parte : 1;
  if (r > 1.15)
    return `Pesa más de ${TEXTO_PUNTA} (${pct(u.partePunta)}) que en el resto del día (${pct(u.parte)}): moverlo de hora alivia la punta.`;
  if (r < 0.85)
    return `Pesa menos de ${TEXTO_PUNTA} que en el resto del día: el ahorro está en el consumo total.`;
  return 'Pesa casi igual a toda hora.';
}

function DondeAhorrar({ usos, sistema, casas }: { usos: UsoSistema[]; sistema: Sistema; casas: number }) {
  const { ref, enElemento, cerrar, globo } = useGlobo<HTMLDivElement>();
  const orden = [...usos].sort((a, b) => b.parte - a.parte);
  const n = sistema.nino;
  const central = n.escenarios.find((e) => e.central)!;
  return (
    <Card className={cx(g.c5, g.estrechoIgual)} aria-labelledby="donde">
      <div className={s.cab}>
        <CardTitle id="donde">¿Dónde se puede ahorrar?</CardTitle>
        <span className="muted">Parte del consumo de las {casas} casas</span>
      </div>
      <div ref={ref} className={cx(s.caja, s.cajaUsos)}>
        <ul className={s.usos} onMouseLeave={cerrar}>
          {orden.map((u) => {
            const uso = USOS[u.categoria];
            return (
              <li
                key={u.categoria}
                onMouseEnter={(ev) =>
                  enElemento(ev.currentTarget, {
                    titulo: uso.nombre,
                    filas: [
                      { nombre: 'Todo el día', valor: pct(u.parte), color: uso.color },
                      { nombre: `De ${TEXTO_PUNTA}`, valor: pct(u.partePunta), color: uso.color },
                      { nombre: 'Al mes entre las casas', valor: `${num(u.kwhMes)} kWh` },
                    ],
                    texto: lecturaUso(u),
                  })
                }
              >
                <span className={s.usoNombre}>
                  <i style={{ background: uso.color }} aria-hidden="true" />
                  <span>
                    <strong>{uso.nombre}</strong>
                    <span className={s.accion}>{ACCION_USO[u.categoria]}</span>
                  </span>
                </span>
                <span className={s.usoCifra}>
                  <strong>{pct(u.parte)}</strong>
                  <span className={s.pista} aria-hidden="true">
                    <i style={{ width: `${u.parte * 100}%`, background: uso.color }} />
                  </span>
                  {pesaEnPunta(u) && (
                    <span className={s.enPunta}>
                      {pct(u.partePunta)} de {TEXTO_PUNTA}
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
        {globo}
      </div>
      <p className={cx('muted', s.pie)}>
        Entre las {casas} casas gastan {num(sistema.nino.kwhMes)} kWh al mes. Mover la ducha y la lavadora
        fuera de {TEXTO_PUNTA} bajaría esa hora hasta un {pct(sistema.nino.parteMovible)}, pero no el recibo.
      </p>
      <details className={s.supuestos}>
        <summary>Estimación, no promesa: ver supuestos</summary>Supone que todas las casas cumplen y que cada
        recorte suma un {pct(n.conducta)} de ahorro en el resto del consumo; el reparto por usos se estima sin
        medir cada aparato. Con el plan ahorran {num(central.mwhAnio, 1)} MWh al año (
        {num(central.gwhAnio, 4)} GWh) y piden {num(central.mwPunta, 5)} MW menos en hora punta.
      </details>
    </Card>
  );
}

/* ------------------------------------------------------------ ¿A quién ayudar primero? */

function lecturaCaso(c: CasoNino): string {
  const tope = c.hogar.nino.capacidad ?? 0;
  const base = `Con el alza su recibo llegaría a ${pesos(c.reciboSin)}, por encima de los ${pesos(tope)} que ya ha pagado a tiempo.`;
  return c.sale
    ? `${base} Con el plan baja a ${pesos(c.reciboCon)} y queda dentro de lo que puede pagar.`
    : `${base} Aun con el plan (${pesos(c.reciboCon)}) sigue por encima: conviene ofrecer apoyo de pago.`;
}

function Grupo({
  titulo,
  casos,
  sale,
  max,
  onCaso,
}: {
  titulo: string;
  casos: CasoNino[];
  sale: boolean;
  max: number;
  onCaso: (el: HTMLElement, c: CasoNino) => void;
}) {
  if (!casos.length) return null;
  const w = (v: number) => `${Math.min(100, (v / max) * 100)}%`;
  return (
    <section className={s.grupo} aria-label={titulo}>
      <h3 className={cx(s.grupoTitulo, sale ? s.si : s.no)}>
        {titulo} <span>{casos.length}</span>
      </h3>
      <ul className={s.casos}>
        {casos.map((c) => {
          const tope = c.hogar.nino.capacidad ?? 0;
          const diferencia = tope - c.reciboCon;
          return (
            <li key={c.hogar.id} className={s.caso} onMouseEnter={(ev) => onCaso(ev.currentTarget, c)}>
              <Link to={RUTAS.epm.hogar(c.hogar.id)} state={{ desde: 'hogares' }} className={s.casaId}>
                {c.hogar.id}
              </Link>
              <span className={s.reciboPista} aria-hidden="true">
                <i className={sale ? s.reciboSi : s.reciboNo} style={{ width: w(c.reciboCon) }} />
                <i className={s.reciboTope} style={{ left: w(tope) }} />
              </span>
              <span className={cx(s.diferencia, diferencia >= 0 ? s.difSi : s.difNo)}>
                {diferencia >= 0 ? 'le sobran ' : 'le faltan '}
                <strong>{pesos(Math.abs(diferencia))}</strong>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function AQuienAyudar({ casos }: { casos: CasoNino[] }) {
  const { ref, enElemento, cerrar, globo } = useGlobo<HTMLDivElement>();
  const max = Math.max(...casos.flatMap((c) => [c.reciboCon, c.hogar.nino.capacidad ?? 0])) * 1.05 || 1;
  const mostrar = (el: HTMLElement, c: CasoNino) =>
    enElemento(el, {
      titulo: `${c.hogar.id} · recibo con el alza`,
      filas: [
        { nombre: 'Sin plan', valor: pesos(c.reciboSin), color: '#F2B37A' },
        { nombre: 'Con plan', valor: pesos(c.reciboCon), color: c.sale ? '#007934' : '#D56B00' },
        { nombre: 'Máximo pagado a tiempo', valor: pesos(c.hogar.nino.capacidad ?? 0), color: '#FFFFFF' },
        { nombre: 'Ahorro con el plan', valor: `${num(c.hogar.ahorro.kwhMes, 1)} kWh/mes` },
        ...c.focos.map((u) => ({
          nombre: USOS[u.categoria].nombre,
          valor: pct(u.fraccion),
          color: USOS[u.categoria].color,
        })),
      ],
      texto: lecturaCaso(c),
    });
  return (
    <Card className={cx(g.c7, g.estrechoIgual)} aria-labelledby="quien">
      <div className={s.cab}>
        <CardTitle id="quien">¿A quién ayudar primero?</CardTitle>
        <span className="muted">
          Casas cuyo recibo con el alza supera el más alto que ya pagaron a tiempo
        </span>
      </div>
      <p className={s.leyenda} aria-hidden="true">
        <span>
          <i className={s.mBarra} /> Recibo con el alza y el plan
        </span>
        <span>
          <i className={s.mTope} /> Lo más alto que ya pagó a tiempo
        </span>
      </p>
      <div ref={ref} className={s.caja} onMouseLeave={cerrar}>
        <div className={s.grupos}>
          <Grupo
            titulo="Necesitan apoyo de pago"
            casos={casos.filter((c) => !c.sale)}
            sale={false}
            max={max}
            onCaso={mostrar}
          />
          <Grupo
            titulo="Salen del apuro con el plan"
            casos={casos.filter((c) => c.sale)}
            sale
            max={max}
            onCaso={mostrar}
          />
        </div>
        {globo}
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------ Pantalla */

/** Cuánto se logra (arriba); dónde ahorrar y a quién ayudar (lado a lado). */
function Contenido({ hogares, sistema }: { hogares: HogarDatos[]; sistema: Sistema }) {
  return (
    <>
      <Escenarios sistema={sistema} casas={hogares.length} />
      <div className={g.grid}>
        <DondeAhorrar usos={usosDelSistema(hogares)} sistema={sistema} casas={hogares.length} />
        <AQuienAyudar casos={casasEnApuros(hogares)} />
      </div>
    </>
  );
}

export default function Nino() {
  const r = useServicio(() => Promise.all([epmService.hogares(), epmService.sistema()]), []);
  const { imprimir, zona } = useImprimir();
  return (
    <Pagina
      titulo="El Niño: dónde ahorrar y a quién ayudar"
      tituloMovil="El Niño"
      subtitulo="Menos lluvia, energía más escasa y cara: qué pueden hacer estas casas"
      accion={
        <Button
          variante="outline"
          disabled={r.estado !== 'listo'}
          onClick={() =>
            r.estado === 'listo' && imprimir('Aporte RITMO ante El Niño', documentoNino(...r.datos))
          }
        >
          Descargar informe El Niño
        </Button>
      }
    >
      <ConDatos r={r}>{([hogares, sistema]) => <Contenido hogares={hogares} sistema={sistema} />}</ConDatos>
      {zona}
    </Pagina>
  );
}
