import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { useGlobo } from '../../charts/Globo';
import { RUTAS } from '../../config/routes';
import { TEXTO_PUNTA, USOS } from '../../domain/catalogo';
import { num, pct, pesos } from '../../domain/formato';
import { casasEnApuros, usosDelSistema, type CasoNino, type UsoSistema } from '../../domain/nino';
import type { CategoriaUso, HogarDatos, Sistema } from '../../domain/types';
import s from '../../features/nino/nino.module.css';
import { documentoNino } from '../../features/reportes/acciones';
import { useImprimir } from '../../features/reportes/imprimir';
import { epmService } from '../../services/epmService';
import { useServicio } from '../../services/useServicio';
import { Card, Cifra, cx, IconTile, Ticks } from '../../ui';
import { BotonDescarga } from './CabeceraHogares';

const SIN_PLAN = 'sin';
const MUTED = 'var(--ink-muted)';

/** Qué hacer con cada uso, en una línea. */
const ACCION_CORTA: Record<CategoriaUso, string> = {
  base: 'Desconectar lo que queda en espera',
  noche: 'Apagar lo que no se usa; LED',
  motores: `Usarlos fuera de ${TEXTO_PUNTA}`,
  potentes: `Usarlos fuera de ${TEXTO_PUNTA}`,
  sin_identificar: 'Sin acción específica',
};

/* ------------------------------------------------------------ ¿Cuánto se puede lograr? */

/** Encabezado: una pregunta, un selector de recorte y cuatro cifras que responden. */
function Escenarios({ sistema, casas }: { sistema: Sistema; casas: number }) {
  const n = sistema.nino;
  const central = n.escenarios.find((e) => e.central)!;
  const [sel, setSel] = useState<string>(central.escenario);
  const e = n.escenarios.find((x) => x.escenario === sel);
  const opciones = [
    { id: SIN_PLAN, titulo: 'Sin plan', central: false },
    ...n.escenarios.map((x) => ({ id: x.escenario, titulo: `- ${pct(x.reduccion)}`, central: x.central })),
  ];
  const riesgoCon = e?.riesgoCon ?? central.riesgoSin;
  return (
    <Card tono="oscura" className={s.hero} aria-labelledby="resumen">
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
            <Cifra
              valor={e?.ahorroKwhMes ?? 0}
              formato={(x) => num(x)}
              unidad="kWh"
              color="var(--lime)"
              colorUnidad={MUTED}
              grandeEnMovil
            />
            <span>{pct(e?.parteAhorrada ?? 0, 1)} de lo que gastan</span>
          </dd>
        </div>
        <div>
          <dt>En pesos al mes</dt>
          <dd>
            <Cifra
              valor={e?.ahorroPesosMes ?? 0}
              formato={(x) => num(x)}
              prefijo={<span className={s.prefijo}>$</span>}
              color="var(--lime)"
              grandeEnMovil
            />
            <span>con la tarifa de cada casa</span>
          </dd>
        </div>
        <div>
          <dt>Casas en apuros para pagar</dt>
          <dd>
            <Cifra
              valor={riesgoCon}
              formato={() => `${central.riesgoSin} → ${riesgoCon}`}
              color="var(--lime)"
              grandeEnMovil
            />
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
            <Cifra
              valor={e?.kwPunta ?? 0}
              formato={(x) => num(x, 2)}
              unidad="kW"
              color="var(--lime)"
              colorUnidad={MUTED}
              grandeEnMovil
            />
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
  const [supuestos, setSupuestos] = useState(false);
  const orden = [...usos].sort((a, b) => b.parte - a.parte);
  const n = sistema.nino;
  const central = n.escenarios.find((e) => e.central)!;
  const textoSupuestos = `Supone que todas las casas cumplen y que cada recorte suma un ${pct(n.conducta)} de ahorro en el resto del consumo; el reparto por usos se estima sin medir cada aparato. Con el plan ahorran ${num(central.mwhAnio, 1)} MWh al año (${num(central.gwhAnio, 4)} GWh) y piden ${num(central.mwPunta, 5)} MW menos en hora punta.`;
  const verSupuestos = (el: Element) => {
    if (supuestos) {
      setSupuestos(false);
      cerrar();
      return;
    }
    setSupuestos(true);
    enElemento(el, { titulo: 'Estimación, no promesa', texto: textoSupuestos });
  };
  return (
    <Card className={s.donde} aria-labelledby="donde">
      <div className={s.cab}>
        <IconTile name="energia" />
        <div>
          <h2 id="donde" className="t-24">
            ¿Dónde se puede ahorrar?
          </h2>
          <span className="muted">Parte del consumo de las {casas} casas</span>
        </div>
      </div>
      <div
        ref={ref}
        className={cx(s.caja, s.cajaUsos)}
        onMouseLeave={() => {
          if (!supuestos) cerrar();
        }}
      >
        <ul className={s.usos}>
          {orden.map((u) => {
            const uso = USOS[u.categoria];
            return (
              <li
                key={u.categoria}
                onMouseEnter={(ev) => {
                  setSupuestos(false);
                  enElemento(ev.currentTarget, {
                    titulo: uso.nombre,
                    filas: [
                      { nombre: 'Todo el día', valor: pct(u.parte), color: uso.color },
                      { nombre: `De ${TEXTO_PUNTA}`, valor: pct(u.partePunta), color: uso.color },
                      { nombre: 'Al mes entre las casas', valor: `${num(u.kwhMes)} kWh` },
                    ],
                    texto: lecturaUso(u),
                  });
                }}
              >
                <span className={s.usoNombre}>
                  <i style={{ background: uso.color }} aria-hidden="true" />
                  <span>
                    <strong>{uso.nombre}</strong>
                    <span className={s.accion}>{ACCION_CORTA[u.categoria]}</span>
                  </span>
                </span>
                <span className={s.usoCifra}>
                  <strong>{pct(u.parte)}</strong>
                  <Ticks valor={u.parte * 100} total={20} color={uso.color} alto={14} label={pct(u.parte)} />
                  {pesaEnPunta(u) && <span className={s.enPunta}>{pct(u.partePunta)} de la punta</span>}
                </span>
              </li>
            );
          })}
        </ul>
        <div className={s.pie}>
          <span>
            Las {casas} casas gastan {num(n.kwhMes)} kWh al mes. Mover ducha y lavadora fuera de {TEXTO_PUNTA}{' '}
            baja esa hora hasta {pct(n.parteMovible)}, no el recibo.
          </span>
          <button
            type="button"
            className={s.verSupuestos}
            aria-expanded={supuestos}
            onClick={(ev) => verSupuestos(ev.currentTarget)}
          >
            Estimación, no promesa: ver supuestos ›
          </button>
        </div>
        {globo}
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------ ¿A quién ayudar primero? */

function lecturaCaso(c: CasoNino): string {
  return c.sale
    ? 'Con el plan queda dentro de lo que ya ha pagado a tiempo.'
    : 'Ni cumpliendo el plan alcanza a pagar.';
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
        <span className={s.grupoChip}>{titulo}</span>
        {casos.length} {casos.length === 1 ? 'casa' : 'casas'}
      </h3>
      <ul className={s.casos}>
        {casos.map((c) => {
          const tope = c.hogar.nino.capacidad ?? 0;
          const diferencia = tope - c.reciboCon;
          return (
            <li key={c.hogar.id} className={s.caso} onMouseEnter={(ev) => onCaso(ev.currentTarget, c)}>
              <Link
                to={RUTAS.epm.hogar(c.hogar.id)}
                state={{ desde: 'hogares' }}
                className={s.casaId}
                onFocus={(ev) => onCaso(ev.currentTarget.parentElement!, c)}
              >
                {c.hogar.id}
              </Link>
              <span className={s.reciboPista} aria-hidden="true">
                <i className={sale ? s.reciboSi : s.reciboNo} style={{ width: w(c.reciboCon) }} />
                <i className={s.reciboTope} style={{ left: w(tope) }} />
              </span>
              <span className={s.diferencia}>
                {diferencia >= 0 ? 'le sobran ' : 'le faltan '}
                <strong className={diferencia >= 0 ? s.difSi : s.difNo}>{pesos(Math.abs(diferencia))}</strong>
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
    enElemento(el.querySelector(`.${s.reciboPista}`) ?? el, {
      titulo: `${c.hogar.id} · con el alza y el plan`,
      filas: [
        { nombre: 'Recibo esperado', valor: pesos(c.reciboCon), color: c.sale ? '#7AD400' : '#D56B00' },
        { nombre: 'Lo más alto que pagó a tiempo', valor: pesos(c.hogar.nino.capacidad ?? 0) },
        { nombre: 'Recibo con el alza, sin plan', valor: pesos(c.reciboSin) },
      ],
      texto: lecturaCaso(c),
    });
  return (
    <Card className={s.quien} aria-labelledby="quien">
      <div className={s.cab}>
        <IconTile name="hogares" />
        <div>
          <h2 id="quien" className="t-24">
            ¿A quién ayudar primero?
          </h2>
          <span className="muted">
            Casas cuyo recibo con el alza supera lo más alto que ya pagaron a tiempo
          </span>
        </div>
      </div>
      <p className={s.leyenda} aria-hidden="true">
        <span>
          <i className={s.mBarra} /> Recibo con el alza y el plan
        </span>
        <span>
          <i className={s.mTope} /> Lo más alto que pagó a tiempo
        </span>
      </p>
      <div ref={ref} className={cx(s.caja, s.cajaCasos)} onMouseLeave={cerrar}>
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
        {globo}
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------ Pantalla */

/** Cuánto se logra (arriba); dónde ahorrar y a quién ayudar (lado a lado). */
function Contenido({ hogares, sistema }: { hogares: HogarDatos[]; sistema: Sistema }) {
  return (
    <div className={s.pantalla}>
      <Escenarios sistema={sistema} casas={hogares.length} />
      <div className={s.abajo}>
        <DondeAhorrar usos={usosDelSistema(hogares)} sistema={sistema} casas={hogares.length} />
        <AQuienAyudar casos={casasEnApuros(hogares)} />
      </div>
    </div>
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
        <BotonDescarga
          texto="Informe El Niño"
          label="Descargar el informe El Niño"
          onClick={() =>
            r.estado === 'listo' && imprimir('Aporte RITMO ante El Niño', documentoNino(...r.datos))
          }
        />
      }
    >
      <ConDatos r={r}>{([hogares, sistema]) => <Contenido hogares={hogares} sistema={sistema} />}</ConDatos>
      {zona}
    </Pagina>
  );
}
