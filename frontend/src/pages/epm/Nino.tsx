import { Link } from 'react-router-dom';
import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { RUTAS } from '../../config/routes';
import { ACCION_USO, TEXTO_PUNTA, USOS } from '../../domain/catalogo';
import { num, pct, pesos } from '../../domain/formato';
import { casasEnApuros, usosDelSistema } from '../../domain/nino';
import type { HogarDatos, Sistema } from '../../domain/types';
import s from '../../features/nino/nino.module.css';
import { documentoNino } from '../../features/reportes/acciones';
import { useImprimir } from '../../features/reportes/imprimir';
import { epmService } from '../../services/epmService';
import { useServicio } from '../../services/useServicio';
import { Aviso, Button, Card, CardTitle, Chip, cx } from '../../ui';

/** Una sola pantalla: cuánto se logra, dónde ahorrar y a quién ayudar. */
function Contenido({ hogares, sistema }: { hogares: HogarDatos[]; sistema: Sistema }) {
  const n = sistema.nino;
  const central = n.escenarios.find((e) => e.central)!;
  const usos = usosDelSistema(hogares);
  const casos = casasEnApuros(hogares);
  return (
    <>
      <Card tono="oscura" aria-labelledby="resumen">
        <h2 id="resumen" className={s.pregunta}>
          Si El Niño sube la energía {pct(n.alza)}
        </h2>
        <div className={s.cifras}>
          <div>
            <span>Se puede ahorrar al mes</span>
            <strong>{num(central.ahorroKwhMes)} kWh</strong>
            <span>
              {pct(central.parteAhorrada)} de lo que gastan las {hogares.length} casas
            </span>
          </div>
          <div>
            <span>Casas en apuros para pagar</span>
            <strong>
              {central.riesgoSin} → {central.riesgoCon}
            </strong>
            <span>sin plan → si todas cumplen</span>
          </div>
          <div>
            <span>Menos de {TEXTO_PUNTA}</span>
            <strong>{num(central.kwPunta, 2)} kW</strong>
            <span>de {num(n.kwPuntaBase, 1)} kW que piden juntas a esa hora</span>
          </div>
        </div>
      </Card>

      <Card aria-labelledby="donde">
        <CardTitle id="donde">1. ¿Dónde se puede ahorrar?</CardTitle>
        <div className={s.rueda}>
          <table className={s.tabla}>
            <thead>
              <tr>
                <th scope="col">En qué se va (estimación)</th>
                <th scope="col">Todo el día</th>
                <th scope="col">De {TEXTO_PUNTA}</th>
                <th scope="col">Qué hacer</th>
              </tr>
            </thead>
            <tbody>
              {usos.map((u) => (
                <tr key={u.categoria}>
                  <th scope="row">{USOS[u.categoria].nombre}</th>
                  {[u.parte, u.partePunta].map((v, i) => (
                    <td key={i}>
                      <span className={s.medida}>
                        <span className={s.pista} aria-hidden="true">
                          <i style={{ width: `${v * 100}%`, background: USOS[u.categoria].color }} />
                        </span>
                        <strong>{pct(v)}</strong>
                      </span>
                    </td>
                  ))}
                  <td>{ACCION_USO[u.categoria]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted">
          Entre las {hogares.length} casas: {num(n.kwhMes)} kWh al mes. Pasar toda la ducha y la lavadora
          fuera de {TEXTO_PUNTA} bajaría como máximo {pct(n.parteMovible)} esa hora, sin bajar el recibo.
        </p>
      </Card>

      <Card aria-labelledby="cuanto">
        <CardTitle id="cuanto">2. ¿Cuánto se puede lograr?</CardTitle>
        <div className={s.rueda}>
          <table className={s.tabla}>
            <thead>
              <tr>
                <th scope="col">Recorte en nevera y espera</th>
                <th scope="col">Ahorro al mes</th>
                <th scope="col">En pesos al mes</th>
                <th scope="col">Casas en apuros</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Sin plan</th>
                <td>0 kWh</td>
                <td>{pesos(0)}</td>
                <td>{central.riesgoSin}</td>
              </tr>
              {n.escenarios.map((e) => (
                <tr key={e.escenario} className={cx(e.central && s.central)}>
                  <th scope="row">
                    {pct(e.reduccion)} {e.central && <Chip tono="positivo">Plan</Chip>}
                  </th>
                  <td>{num(e.ahorroKwhMes)} kWh</td>
                  <td>{pesos(e.ahorroPesosMes)}</td>
                  <td>{e.riesgoCon}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted">
          Cada fila suma además un {pct(n.conducta)} de ahorro en el resto del consumo y supone que todas las
          casas cumplen.
        </p>
      </Card>

      <Card aria-labelledby="quien">
        <CardTitle id="quien">3. ¿A quién ayudar primero?</CardTitle>
        <div className={s.rueda}>
          <table className={s.tabla}>
            <thead>
              <tr>
                <th scope="col">Casa</th>
                <th scope="col">Dónde se le va más</th>
                <th scope="col">Ahorro al mes</th>
                <th scope="col">Recibo con alza: sin plan → con plan</th>
                <th scope="col">Máximo que ha pagado a tiempo</th>
                <th scope="col">¿Sale del apuro?</th>
              </tr>
            </thead>
            <tbody>
              {casos.map((c) => (
                <tr key={c.hogar.id}>
                  <th scope="row">
                    <Link to={RUTAS.epm.hogar(c.hogar.id)} state={{ desde: 'hogares' }}>
                      {c.hogar.id}
                    </Link>
                  </th>
                  <td>{c.focos.map((u) => `${USOS[u.categoria].nombre} ${pct(u.fraccion)}`).join(' · ')}</td>
                  <td>{num(c.hogar.ahorro.kwhMes, 1)} kWh</td>
                  <td>
                    {pesos(c.reciboSin)} → <strong>{pesos(c.reciboCon)}</strong>
                  </td>
                  <td>{pesos(c.hogar.nino.capacidad ?? 0)}</td>
                  <td>
                    <span className={c.sale ? s.si : s.no}>
                      {c.sale ? 'Sí, con el plan' : 'No: ofrecer apoyo de pago'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted">
          En apuros: el recibo con el alza supera el más alto que esa casa ya pagó a tiempo.
        </p>
      </Card>

      <Aviso chip="Estimación, no promesa">
        El alza y los recortes son supuestos, y el reparto por usos es una estimación sin medición por
        aparato. Valor real de las {hogares.length} casas con el plan: {num(central.mwhAnio, 1)} MWh al año (
        {num(central.gwhAnio, 4)} GWh) y {num(central.mwPunta, 5)} MW menos en hora punta.
      </Aviso>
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
