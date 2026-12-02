import { ConDatos } from '../../app/Estados';
import { Pagina } from '../../app/Pagina';
import { EJE_24H, Leyenda, LineChart } from '../../charts/LineChart';
import { RUTAS } from '../../config/routes';
import { TABS } from '../../config/tabs';
import { TEXTO_PUNTA } from '../../domain/catalogo';
import { num, pct } from '../../domain/formato';
import {
  curvaConPlan,
  ENTRADA_NINO_INICIAL,
  equivalencias,
  simularNino,
  type HogarNino,
  type ModeloNino,
} from '../../domain/simuladorNino';
import type { HogarDatos, Sistema } from '../../domain/types';
import { energia, potencia } from '../../features/nino/nino';
import { PasosNino } from '../../features/nino/PasosNino';
import { documentoNino } from '../../features/reportes/acciones';
import { useImprimir } from '../../features/reportes/imprimir';
import { epmService } from '../../services/epmService';
import { useServicio } from '../../services/useServicio';
import { Button, ButtonLink, Card, CardTitle, Cifra, cx, Stat, TabsRutas, Ticks } from '../../ui';
import g from '../pages.module.css';
import p from './epm.module.css';

interface Props {
  hogares: HogarNino[];
  modelo: ModeloNino;
  sistema: Sistema;
}

function Contenido({ hogares, modelo, sistema }: Props) {
  const e = ENTRADA_NINO_INICIAL;
  const n = sistema.nino;
  const r = simularNino(hogares, modelo, e);
  const muestra = n.escenarios.find((x) => x.escenario === 'medio')!;
  const eq = equivalencias(
    r,
    sistema.perfilPromedio[20],
    hogares.reduce((a, h) => a + h.kwhMes, 0) / hogares.length,
  );
  const con = curvaConPlan(
    sistema.perfilPromedio,
    modelo,
    e.participacion,
    n.horasPunta,
    n.destinoDesplazamiento,
  );
  const nCon = Math.round(r.riesgoCon * hogares.length);
  const gwh = energia(r.gwhAnio);
  const enMuestra = potencia(muestra.mw);
  const redondeo = (x: number) => num(Math.round(x / 1000) * 1000);
  const fuentes = [
    { t: 'Ahorrar energía', v: modelo.parteAhorro, d: 'de los kW evitados en punta' },
    { t: 'Mover consumo a la madrugada', v: 1 - modelo.parteAhorro, d: 'de los kW evitados en punta' },
    { t: 'Eficiencia energética', v: modelo.parteEficiencia, d: 'del ahorro anual (el resto es conducta)' },
  ];
  return (
    <>
      <PasosNino />
      <div className={g.grid}>
        <Card tono="oscura" className={g.c4} style={{ paddingBlock: 10 }}>
          <Stat label="Menos en hora punta">
            <Cifra valor={r.mw} formato={(x) => num(x, 1)} unidad="MW" color="var(--lime)" grandeEnMovil />
          </Stat>
          <span className={g.claro}>
            <span className="solo-pc">
              Como si {redondeo(eq.hogaresApagados)} hogares apagaran todo a las 8 p. m.
            </span>
            <span className="solo-movil">
              = {redondeo(eq.hogaresApagados)} hogares apagados a las 8 p. m.
            </span>
          </span>
          <span className={cx(g.claro, 'solo-pc')}>
            Notebook, 22 hogares: {enMuestra.formato(enMuestra.valor)} {enMuestra.unidad}
          </span>
        </Card>
        <Card className={cx(g.c4, g.m1)} style={{ paddingBlock: 10 }}>
          <Stat
            label={
              <>
                <span className="solo-pc">Energía ahorrada al año</span>
                <span className="solo-movil">Ahorro al año</span>
              </>
            }
          >
            <Cifra valor={gwh.valor} formato={gwh.formato} unidad={gwh.unidad} />
          </Stat>
          <span className="muted solo-pc">Lo que gastan {redondeo(eq.hogaresAnio)} hogares en un año</span>
          <span className="muted solo-pc">Notebook, 22 hogares: {num(muestra.gwhAnio * 1e6)} kWh al año</span>
        </Card>
        <Card className={cx(g.c4, g.m1)} style={{ paddingBlock: 10 }}>
          <Stat
            label={
              <>
                <span className="solo-pc">Clientes en riesgo por alza</span>
                <span className="solo-movil">En riesgo</span>
              </>
            }
          >
            <Cifra
              valor={r.riesgoCon * 100}
              formato={(x) => `${num(x)} %`}
              unidad={<span className="solo-movil">con plan</span>}
              color="var(--orange)"
            />
          </Stat>
          <span className="muted solo-pc">
            Con el plan. Sin plan serían {pct(r.riesgoSin)} ({r.enRiesgoSin} de {hogares.length}), con un alza
            de {pct(e.alza)}; {r.agravadosSin} además con mora alta.
          </span>
          <span className="solo-pc">
            <Ticks
              valor={nCon}
              max={hogares.length}
              total={hogares.length}
              color="var(--orange)"
              label={`${nCon} de ${hogares.length} hogares en riesgo con el plan`}
            />
          </span>
        </Card>
        <Card className={cx(g.c8, 'solo-pc')} aria-labelledby="punta">
          <CardTitle id="punta">La hora punta, con y sin plan</CardTitle>
          <Leyenda
            items={[
              { texto: 'Sin plan', color: '#5B615C', tipo: 'discontinua' },
              { texto: `Con plan · ${pct(e.participacion)} participa`, color: '#007934' },
            ]}
          />
          <LineChart
            alto={74}
            eje={EJE_24H}
            banda={{ desde: n.horasPunta[0], hasta: n.horasPunta.at(-1)! }}
            min={0}
            series={[
              { id: 'sin', valores: sistema.perfilPromedio, color: '#5B615C', discontinua: true, grosor: 2 },
              { id: 'con', valores: con, color: '#007934' },
            ]}
            descripcion={`Curva promedio de 24 horas. Con el plan baja la punta de ${TEXTO_PUNTA} y parte de ese consumo pasa a la madrugada.`}
          />
        </Card>
        <Card className={cx(g.c4, 'solo-pc')} aria-labelledby="sale">
          <CardTitle id="sale">De dónde sale</CardTitle>
          <ul className={p.fuentes}>
            {fuentes.map((x) => (
              <li key={x.t}>
                <span className="strong">{x.t}</span>
                <span className={p.fuentesPct}>{pct(x.v)}</span>
                <span
                  style={{
                    gridColumn: '1 / -1',
                    display: 'flex',
                    gap: 10,
                    alignItems: 'center',
                    flexWrap: 'wrap',
                  }}
                >
                  <Ticks valor={x.v * 100} color="var(--green)" />
                  <span className="muted">{x.d}</span>
                </span>
              </li>
            ))}
          </ul>
          <ButtonLink to={RUTAS.epm.ninoSimulador} variante="outline" bloque pequeno>
            Cambiar supuestos
          </ButtonLink>
        </Card>
      </div>
    </>
  );
}

export default function Nino() {
  const r = useServicio(() => Promise.all([epmService.datosNino(), epmService.hogares()]), []);
  const { imprimir, zona } = useImprimir();
  const descargar = (hs: HogarDatos[], s: Sistema) =>
    imprimir('Aporte RITMO ante El Niño', documentoNino(hs, s));
  return (
    <Pagina
      titulo="Impacto ante El Niño"
      tituloMovil="El Niño"
      subtitulo="MW evitados en punta, GWh ahorrados y clientes en riesgo por alza"
      accion={
        <Button
          variante="outline"
          disabled={r.estado !== 'listo'}
          onClick={() => r.estado === 'listo' && descargar(r.datos[1], r.datos[0].sistema)}
        >
          Descargar informe El Niño
        </Button>
      }
    >
      <TabsRutas label="El Niño" items={TABS.nino} />
      <ConDatos r={r}>
        {([d]) => <Contenido hogares={d.hogares} modelo={d.modelo} sistema={d.sistema} />}
      </ConDatos>
      {zona}
    </Pagina>
  );
}
